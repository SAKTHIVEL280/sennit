/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/**
 * The one list of bookmarks. Firefox keeps the address, title, folder and tags, so its address bar, bookmarks
 * bar, extensions and imports go on working. The Library keeps the reason, collections, unread mark, container
 * and Space, beside a copy of the address and title (docs/adr/0006-firefox-keeps-the-bookmarks.md).
 *
 *   const { bookmark, existed, undo } = await Bookmarks.save({ url, title, container, space, icon });
 *       // An address that is there gives the bookmark there is, with existed: true. another: true saves a copy.
 *   await Bookmarks.list({ search, collection, unread });    // newest first
 *   await Bookmarks.find(url);                               // or null
 *   await Bookmarks.change(bookmark, { title, url, folder, tags, reason, collections, unread });
 *   await Bookmarks.uses(bookmark);                          // tasks and next steps that point to it
 *   await Bookmarks.remove(bookmark, { tasks: false });      // true deletes those tasks and steps too
 *   await Bookmarks.lost();                                  // deleted without Sennit, but with a reason
 *   await Bookmarks.recover(bookmark);
 *
 * A bookmark is { guid, url, title, folder, folderName, added, tags, reason, collections, unread, container,
 * space, id }. `id` is its record in the Library, or null when Sennit has nothing to add. change and remove
 * give { undo }. They throw what the Library throws: Conflict, NotSaved, Invalid. LibraryStore.listen tells of
 * every change to a record, and Bookmarks.listen of changes on Firefox's side.
 *
 * A save writes the Library first, marked `pending`, then Firefox, then clears the mark. Whatever stops it,
 * start() finishes it the next time.
 */

import { LibraryRules } from "./LibraryRules.sys.mjs";
import { LibraryStore } from "./Library.sys.mjs";

const lazy = {};
ChromeUtils.defineESModuleGetters(lazy, {
  PlacesUIUtils: "moz-src:///browser/components/places/PlacesUIUtils.sys.mjs",
  PlacesUtils: "resource://gre/modules/PlacesUtils.sys.mjs",
});

const ADDED = ["reason", "collections", "unread", "container", "space", "remind"];
const EVENTS = ["bookmark-added", "bookmark-removed", "bookmark-title-changed", "bookmark-url-changed", "bookmark-moved", "bookmark-tags-changed"];
const listeners = new Set();
let started = false;
let replaced = false;

const pick = (from, names) => Object.fromEntries(names.filter(n => from[n] !== undefined).map(n => [n, from[n]]));

/** Firefox's half of the bookmarks, by guid. Its saved searches (place:) are no bookmarks. */
async function fromFirefox(where = "TRUE", values = {}) {
  const db = await lazy.PlacesUtils.promiseDBConnection();
  const rows = await db.executeCached(
    `SELECT b.guid, h.url, IFNULL(b.title, '') AS title, p.guid AS folder, p.title AS folderName, b.dateAdded / 1000 AS added,
       (SELECT json_group_array(t.title ORDER BY t.title) FROM moz_bookmarks x JOIN moz_bookmarks t ON t.id = x.parent
        JOIN moz_bookmarks r ON r.id = t.parent WHERE x.fk = b.fk AND r.guid = :tags) AS tags
     FROM moz_bookmarks b JOIN moz_places h ON h.id = b.fk JOIN moz_bookmarks p ON p.id = b.parent JOIN moz_bookmarks r ON r.id = p.parent
     WHERE r.guid <> :tags AND h.url NOT BETWEEN 'place:' AND 'place;' AND ${where} ORDER BY b.dateAdded DESC, b.id DESC`,
    { tags: lazy.PlacesUtils.bookmarks.tagsGuid, ...values }
  );
  return new Map(
    rows.map(row => {
      const own = Object.fromEntries(["guid", "url", "title", "folder", "folderName", "added"].map(n => [n, row.getResultByName(n)]));
      return [own.guid, { ...own, tags: JSON.parse(row.getResultByName("tags")) }];
    })
  );
}

const records = async () => new Map((await LibraryStore.list("bookmark")).map(r => [r.guid, r]));

const join = (own, record) => ({
  ...own,
  reason: "",
  collections: [],
  unread: false,
  container: 0,
  space: null,
  ...(record && pick(record, ADDED)),
  id: record?.id ?? null,
  record: record ?? null,
});

const lostOne = record => join(pick(record, ["guid", "url", "title"]), record);

async function read(where, values) {
  const [firefox, library] = await Promise.all([fromFirefox(where, values), records()]);
  return [...firefox.values()].map(own => join(own, library.get(own.guid)));
}

async function byGuid(guid) {
  const [found] = await read("b.guid = :guid", { guid });
  const record = found ? null : (await records()).get(guid);
  return found ?? (record ? lostOne(record) : null);
}

/** Refuses a copy that is out of date, so nothing newer is overwritten or deleted. */
async function mustBeCurrent(bookmark) {
  const now = await byGuid(bookmark.guid);
  const print = b => JSON.stringify([b.record?.revision, b.url, b.title, b.folder, b.tags]);
  if (!now || print(now) != print(bookmark)) {
    throw new LibraryStore.Conflict(now);
  }
}

/** The folder, or Firefox's folder for everything else when that one is gone. */
async function folderFor(guid) {
  const { bookmarks } = lazy.PlacesUtils;
  return guid && (await bookmarks.fetch(guid)) ? guid : bookmarks.unfiledGuid;
}

/** Brings Firefox to what a pending record says, then clears the mark. */
async function finish(record, folder) {
  const { bookmarks } = lazy.PlacesUtils;
  const { guid, url, title } = record;
  if (await bookmarks.fetch(guid)) {
    await bookmarks.update({ guid, url, title });
  } else {
    await bookmarks.insert({ guid, url, title, parentGuid: await folderFor(folder) });
  }
  await LibraryStore.change(record, { pending: false, lost: false });
}

function setTags(url, tags) {
  const uri = Services.io.newURI(url);
  const { tagging } = lazy.PlacesUtils;
  const now = tagging.getTagsForURI(uri);
  const fresh = tags.filter(tag => !now.includes(tag));
  const old = now.filter(tag => !tags.includes(tag));
  if (old.length) {
    tagging.untagURI(uri, old);
  }
  if (fresh.length) {
    tagging.tagURI(uri, fresh);
  }
}

const stepsOf = async id => (await LibraryStore.list("step")).filter(step => step.bookmarks.includes(id));

/** Brings a record to what Firefox has. A bookmark that went away is only asked about when there is something to lose. */
async function follow(record, own) {
  if (own && (record.lost || own.title != record.title || own.url != record.url)) {
    try {
      await LibraryStore.change(record, { title: own.title, url: own.url, lost: false });
    } catch (error) {
      if (!(error instanceof LibraryRules.Invalid)) {
        throw error; // Firefox takes addresses the Library does not. The copy then stays as it was.
      }
    }
  } else if (!own && !record.lost) {
    const needed = record.reason || record.collections.length || record.unread || (await stepsOf(record.id)).length;
    await (needed ? LibraryStore.change(record, { lost: true }) : LibraryStore.remove(record));
  }
}

async function catchUp() {
  const [firefox, library] = await Promise.all([fromFirefox(), records()]);
  for (const record of library.values()) {
    await (record.pending ? finish(record) : follow(record, firefox.get(record.guid)));
  }
}

/** Extensions, imports and the bookmarks bar change Firefox's half directly. */
async function heard(events) {
  const known = await records();
  const changed = [...new Set(events.filter(e => !e.isTagging).map(e => e.guid))].map(guid => known.get(guid));
  if (changed.some(record => record && !record.pending)) {
    const firefox = await fromFirefox();
    for (const record of changed) {
      if (record && !record.pending) {
        await follow(record, firefox.get(record.guid));
      }
    }
  }
}

// Every write waits for the one before, so pressing Ctrl+D twice finds what the first press saved, and what Sennit
// does itself is complete before the news of it from Firefox is read.
let last = Promise.resolve();
function inTurn(work) {
  const done = last.then(work);
  last = done.catch(() => {});
  return done;
}

const onEvents = events =>
  inTurn(() => heard(events))
    .catch(error => console.error("Sennit: bookmarks", error.name))
    .then(() => listeners.forEach(listener => listener()));

/** Firefox gives an icon to the address that was there when it found the icon. A page can change its address after that. */
async function keepIcon(url, icon) {
  const { favicons } = lazy.PlacesUtils;
  const page = Services.io.newURI(url);
  if (icon?.startsWith("data:") && !(await favicons.getFaviconForPage(page))) {
    await favicons.setFaviconForPage(page, Services.io.newURI(`fake-favicon-uri:${url}`), Services.io.newURI(icon)); // As Firefox names one it imports.
  }
}

async function save({ url, title = "", container, space, folder, icon, another = false }) {
  url = URL.parse(url)?.href ?? url;
  const fields = LibraryRules.check("bookmark", {
    guid: lazy.PlacesUtils.history.makeGuid(),
    url,
    title,
    container,
    space,
    pending: true,
  });
  const there = another ? null : await Bookmarks.find(url);
  if (there) {
    return { bookmark: there, existed: true, undo: null };
  }
  const { record } = await LibraryStore.add("bookmark", fields);
  await finish(record, folder);
  await keepIcon(url, icon).catch(error => console.error("Sennit: icon of a bookmark", error.name));
  const bookmark = await byGuid(record.guid);
  return { bookmark, existed: false, undo: () => Bookmarks.remove(bookmark) };
}

async function change(bookmark, wanted) {
  await mustBeCurrent(bookmark);
  const { bookmarks, tagging } = lazy.PlacesUtils;
  const { guid } = bookmark;
  const added = pick(wanted, ADDED);
  const own = pick(wanted, ["url", "title"]);
  let { record } = bookmark;
  if (Object.keys(added).length || record) {
    const fields = { ...added, ...own, pending: !!Object.keys(own).length };
    ({ record } = record
      ? await LibraryStore.change(record, fields)
      : await LibraryStore.add("bookmark", { guid, ...pick(bookmark, ["url", "title"]), ...fields }));
    if (record.pending) {
      await finish(record);
    }
  } else if (Object.keys(own).length) {
    await bookmarks.update({ guid, ...own });
  }
  if (wanted.folder && wanted.folder != bookmark.folder) {
    await bookmarks.update({ guid, parentGuid: wanted.folder, index: -1 });
  }
  const now = await byGuid(guid);
  if (wanted.tags) {
    setTags(now.url, wanted.tags);
  } else if (now.url != bookmark.url) {
    setTags(now.url, [...now.tags, ...bookmark.tags]);
  }
  if (now.url != bookmark.url && !(await Bookmarks.find(bookmark.url))) {
    setTags(bookmark.url, []);
  }
  const after = await byGuid(guid);
  return { bookmark: after, undo: () => Bookmarks.change(after, pick(bookmark, Object.keys(wanted))) };
}

async function remove(bookmark, tasks) {
  await mustBeCurrent(bookmark);
  const { bookmarks } = lazy.PlacesUtils;
  const own = await bookmarks.fetch(bookmark.guid);
  const undos = [];
  const undo = async () => {
    for (const step of undos.toReversed()) {
      await step();
    }
  };
  try {
    for (const use of await Bookmarks.uses(bookmark)) {
      const without = use.kind == "step" ? { bookmarks: use.bookmarks.filter(id => id != bookmark.id) } : { bookmark: null };
      undos.push((await (tasks ? LibraryStore.remove(use) : LibraryStore.change(use, without))).undo);
    }
    // Firefox first. A stop here leaves the reason in the Library, and the next start asks what to do with it.
    if (own) {
      await bookmarks.remove(bookmark.guid);
      undos.push(async () => {
        await bookmarks.insert({ ...pick(own, ["guid", "index", "url", "title", "dateAdded"]), parentGuid: await folderFor(own.parentGuid) });
        setTags(bookmark.url, bookmark.tags);
      });
    }
    if (bookmark.record) {
      undos.push((await LibraryStore.remove(bookmark.record)).undo);
    }
  } catch (error) {
    await undo();
    throw error;
  }
  return { undo: () => inTurn(undo) };
}

export const Bookmarks = {
  /** Finishes what a sudden stop left half done, and notices what changed meanwhile. */
  start() {
    if (!started) {
      started = true;
      lazy.PlacesUtils.observers.addListener(EVENTS, onEvents);
    }
    return inTurn(catchUp);
  },

  listen(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },

  async list({ search = "", collection, unread } = {}) {
    const names = new Map((await LibraryStore.list("collection")).map(c => [c.id, c.title]));
    return (await read()).filter(
      b =>
        (collection === undefined || b.collections.includes(collection)) &&
        (unread === undefined || b.unread == unread) &&
        (!search.trim() ||
          LibraryRules.matches([b.title, b.url, b.reason, b.tags, b.collections.map(id => names.get(id) ?? "")], search))
    );
  },

  async find(url) {
    return (await read("h.url_hash = hash(:url) AND h.url = :url", { url }))[0] ?? null;
  },

  /** Every folder with its depth, in the order Firefox shows them. */
  async folders() {
    const { toolbarGuid, menuGuid, unfiledGuid } = lazy.PlacesUtils.bookmarks;
    const own = { [toolbarGuid]: "In front on the shelf", [menuGuid]: "Bookmarks menu", [unfiledGuid]: "Other bookmarks" };
    const db = await lazy.PlacesUtils.promiseDBConnection();
    const rows = await db.executeCached(
      `WITH RECURSIVE folder(id, guid, title, depth, position) AS (
         SELECT id, guid, title, 0, position FROM moz_bookmarks WHERE guid IN (:bar, :menu, :other)
         UNION ALL SELECT b.id, b.guid, b.title, depth + 1, b.position FROM moz_bookmarks b JOIN folder ON b.parent = folder.id
         WHERE b.type = 2 ORDER BY 4 DESC, 5)
       SELECT guid, title, depth FROM folder`,
      { bar: toolbarGuid, menu: menuGuid, other: unfiledGuid }
    );
    return rows.map(row => {
      const guid = row.getResultByName("guid");
      return { guid, title: own[guid] ?? row.getResultByName("title") ?? "", depth: row.getResultByName("depth") };
    });
  },

  /** Firefox's menus edit a bookmark in a window of their own. Sennit's form opens instead. Folders keep Firefox's. */
  replaceDialog() {
    if (replaced) {
      return;
    }
    replaced = true;
    const { showBookmarkDialog } = lazy.PlacesUIUtils;
    lazy.PlacesUIUtils.showBookmarkDialog = async function (info, parent) {
      const screens = (parent ?? Services.wm.getMostRecentWindow("navigator:browser"))?.gSennit?.bookmarks;
      const bookmark = info.action == "edit" && screens && info.node?.bookmarkGuid && (await byGuid(info.node.bookmarkGuid));
      return bookmark ? screens.edit(bookmark) : showBookmarkDialog.call(this, info, parent);
    };
  },

  save: page => inTurn(() => save(page)),
  change: (bookmark, wanted) => inTurn(() => change(bookmark, wanted)),
  remove: (bookmark, { tasks = false } = {}) => inTurn(() => remove(bookmark, tasks)),

  async uses(bookmark) {
    const { id } = bookmark;
    return id ? [...(await LibraryStore.list("task")).filter(task => task.bookmark == id), ...(await stepsOf(id))] : [];
  },

  async lost() {
    return [...(await records()).values()].filter(r => r.lost).map(lostOne);
  },

  recover: ({ record }) =>
    inTurn(async () => {
      await finish((await LibraryStore.change(record, { pending: true })).record);
      return byGuid(record.guid);
    }),
};
