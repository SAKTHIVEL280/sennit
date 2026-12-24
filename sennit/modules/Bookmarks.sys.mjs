/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/**
 * The one list of bookmarks. Firefox keeps the address, title, folder and tags, so its address bar, bookmarks
 * bar, extensions and imports go on working. The Library keeps the reason, collections, unread mark, container
 * and Space, beside a copy of the address and title (docs/adr/0006-firefox-keeps-the-bookmarks.md).
 *
 *   const { bookmark, existed, undo } = await Bookmarks.save({ url, title, container, space });
 *   await Bookmarks.list({ search, collection, unread });    // newest first
 *   await Bookmarks.find(url);                               // or null
 *   await Bookmarks.change(bookmark, { title, url, folder, tags, reason, collections, unread });
 *   await Bookmarks.uses(bookmark);                          // tasks that point to it
 *   await Bookmarks.remove(bookmark, { tasks: false });      // true deletes those tasks as well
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
  PlacesUtils: "resource://gre/modules/PlacesUtils.sys.mjs",
});

const ADDED = ["reason", "collections", "unread", "container", "space"];
const EVENTS = ["bookmark-added", "bookmark-removed", "bookmark-title-changed", "bookmark-url-changed", "bookmark-moved", "bookmark-tags-changed"];
const listeners = new Set();
const ours = new Set(); // guids Sennit itself is deleting right now
let started = false;

const pick = (from, names) => Object.fromEntries(names.filter(n => from[n] !== undefined).map(n => [n, from[n]]));
const undoAll = undos => async () => {
  for (const undo of undos.toReversed()) {
    await undo();
  }
};

/** Firefox's half of every bookmark, by guid. */
async function fromFirefox() {
  const db = await lazy.PlacesUtils.promiseDBConnection();
  const tags = Map.groupBy(
    await db.executeCached(
      `SELECT b.fk, t.title FROM moz_bookmarks b JOIN moz_bookmarks t ON t.id = b.parent JOIN moz_bookmarks r ON r.id = t.parent
       WHERE r.guid = :tags ORDER BY t.title`,
      { tags: lazy.PlacesUtils.bookmarks.tagsGuid }
    ),
    row => row.getResultByIndex(0)
  );
  const rows = await db.executeCached(
    `SELECT b.guid, h.url, b.title, p.guid AS folder, p.title AS folderName, b.dateAdded / 1000 AS added, b.fk
     FROM moz_bookmarks b JOIN moz_places h ON h.id = b.fk JOIN moz_bookmarks p ON p.id = b.parent JOIN moz_bookmarks r ON r.id = p.parent
     WHERE r.guid <> :tags ORDER BY b.dateAdded DESC, b.id DESC`,
    { tags: lazy.PlacesUtils.bookmarks.tagsGuid }
  );
  return new Map(
    rows.map(row => {
      const own = Object.fromEntries(["guid", "url", "title", "folder", "folderName", "added"].map(n => [n, row.getResultByName(n)]));
      own.title ??= "";
      own.tags = (tags.get(row.getResultByName("fk")) ?? []).map(tag => tag.getResultByIndex(1));
      return [own.guid, own];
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

async function all() {
  const [firefox, library] = await Promise.all([fromFirefox(), records()]);
  return [...firefox.values()].map(own => join(own, library.get(own.guid)));
}

const byGuid = async guid => (await all()).find(b => b.guid == guid) ?? null;

/** Brings Firefox to what a pending record says, then clears the mark. */
async function finish(record, folder) {
  const { bookmarks } = lazy.PlacesUtils;
  const { guid, url, title } = record;
  if (await bookmarks.fetch(guid)) {
    await bookmarks.update({ guid, url, title });
  } else {
    await bookmarks.insert({ guid, url, title, parentGuid: folder ?? bookmarks.unfiledGuid });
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

/** Extensions, imports and the bookmarks bar change Firefox's half directly. */
async function heard(events) {
  const known = await records();
  for (const event of events) {
    const record = known.get(event.guid);
    if (!record || event.isTagging || ours.has(event.guid)) {
      continue;
    }
    const now = await lazy.PlacesUtils.bookmarks.fetch(event.guid);
    const [title, url] = [now?.title ?? record.title, now?.url.href ?? record.url];
    if (!now && !record.pending && !record.lost) {
      await (record.reason || record.collections.length || record.unread ? LibraryStore.change(record, { lost: true }) : LibraryStore.remove(record));
    } else if (now && !record.pending && (record.lost || title != record.title || url != record.url)) {
      await LibraryStore.change(record, { title, url, lost: false }).catch(() => {}); // an address the Library does not take
    }
  }
}

let hearing = Promise.resolve();
const onEvents = events => {
  hearing = hearing.then(() => heard(events)).catch(error => console.error("Sennit: bookmarks", error.name));
  hearing.then(() => listeners.forEach(listener => listener()));
};

export const Bookmarks = {
  /** Finishes what a sudden stop left half done, and notices what was deleted meanwhile. */
  async start() {
    const [firefox, library] = await Promise.all([fromFirefox(), records()]);
    for (const record of library.values()) {
      if (record.pending) {
        await finish(record);
      } else if (!firefox.has(record.guid) != record.lost) {
        await LibraryStore.change(record, { lost: !record.lost });
      }
    }
    if (!started) {
      started = true;
      lazy.PlacesUtils.observers.addListener(EVENTS, onEvents);
    }
  },

  listen(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },

  async list({ search = "", collection, unread } = {}) {
    const names = new Map((await LibraryStore.list("collection")).map(c => [c.id, c.title]));
    return (await all()).filter(
      b =>
        (collection === undefined || b.collections.includes(collection)) &&
        (unread === undefined || b.unread == unread) &&
        (!search.trim() ||
          LibraryRules.matches([b.title, b.url, b.reason, b.tags, b.collections.map(id => names.get(id) ?? "")], search))
    );
  },

  async find(url) {
    return (await all()).find(b => b.url == url) ?? null;
  },

  async save({ url, title = "", container, space, folder }) {
    url = URL.parse(url)?.href ?? url;
    const fields = LibraryRules.check("bookmark", {
      guid: lazy.PlacesUtils.history.makeGuid(),
      url,
      title,
      container,
      space,
      pending: true,
    });
    const there = await this.find(url);
    if (there) {
      return { bookmark: there, existed: true, undo: null };
    }
    const { record } = await LibraryStore.add("bookmark", fields);
    await finish(record, folder);
    const bookmark = await byGuid(record.guid);
    return { bookmark, existed: false, undo: async () => this.remove(await byGuid(record.guid)) };
  },

  async change(bookmark, change) {
    const { guid } = bookmark;
    const before = bookmark;
    const added = pick(change, ADDED);
    const own = pick(change, ["url", "title"]);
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
      await lazy.PlacesUtils.bookmarks.update({ guid, ...own });
    }
    if (change.folder && change.folder != before.folder) {
      await lazy.PlacesUtils.bookmarks.update({ guid, parentGuid: change.folder, index: -1 });
    }
    if (change.tags || (change.url && before.tags.length)) {
      setTags(change.url ?? before.url, change.tags ?? before.tags);
    }
    const names = Object.keys(change);
    return {
      bookmark: await byGuid(guid),
      undo: async () => this.change(await byGuid(guid), pick(before, names)),
    };
  },

  async uses(bookmark) {
    return bookmark.id ? (await LibraryStore.list("task")).filter(t => t.bookmark == bookmark.id) : [];
  },

  async remove(bookmark, { tasks = false } = {}) {
    const { bookmarks } = lazy.PlacesUtils;
    const undos = [];
    const own = await bookmarks.fetch(bookmark.guid);
    for (const task of await this.uses(bookmark)) {
      undos.push((await (tasks ? LibraryStore.remove(task) : LibraryStore.change(task, { bookmark: null }))).undo);
    }
    ours.add(bookmark.guid);
    try {
      // Firefox first. A stop here leaves the reason in the Library, and the next start asks what to do with it.
      if (own) {
        await bookmarks.remove(bookmark.guid);
        undos.push(async () => {
          await bookmarks.insert(pick(own, ["guid", "parentGuid", "index", "url", "title", "dateAdded"]));
          setTags(bookmark.url, bookmark.tags);
        });
      }
      if (bookmark.record) {
        undos.push((await LibraryStore.remove(bookmark.record)).undo);
      }
      await hearing;
    } finally {
      ours.delete(bookmark.guid);
    }
    return { undo: undoAll(undos) };
  },

  async lost() {
    return [...(await records()).values()].filter(r => r.lost).map(record => join(pick(record, ["guid", "url", "title"]), record));
  },

  async recover({ record }) {
    const { record: pending } = await LibraryStore.change(record, { pending: true });
    await finish(pending);
    return byGuid(record.guid);
  },
};
