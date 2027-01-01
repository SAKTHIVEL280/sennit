/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/**
 * Bookmarks as files.
 *
 *   await BookmarkFiles.write("json");      // everything: folders, order, tags, reasons, collections, unread
 *   await BookmarkFiles.write("html");      // for other browsers. Loses collections and the unread mark.
 *   const plan = await BookmarkFiles.read(text);        // either format. Only looks: plan.fresh, there, refused
 *   const { undo } = await plan.apply();
 *
 * Undo leaves what was saved into an imported folder since.
 *
 * A bookmark whose address is already there stays where it is, and only gets what it lacks. Separators only go into
 * folders that were empty, so reading a file twice does not double them. A file is
 * strangers' data: it is never shown as a page, nothing in it is fetched, and only web addresses get in.
 */

import { Bookmarks } from "./Bookmarks.sys.mjs";
import { LibraryRules } from "./LibraryRules.sys.mjs";
import { LibraryStore } from "./Library.sys.mjs";

const lazy = {};
ChromeUtils.defineESModuleGetters(lazy, {
  PlacesUtils: "resource://gre/modules/PlacesUtils.sys.mjs",
});

const MOST = 100000;
const DEEPEST = 50;
const roots = () => {
  const { toolbarGuid, menuGuid, unfiledGuid } = lazy.PlacesUtils.bookmarks;
  return { toolbar: toolbarGuid, menu: menuGuid, other: unfiledGuid };
};
const refuse = why => {
  throw new LibraryRules.Invalid(why);
};

// Both formats become { toolbar: [node], menu: [node], other: [node] }. A node is { title, children } or
// { title, url, added, tags, reason, unread, collections }, with collections by name, or { separator: true }.

async function current() {
  const known = new Map((await Bookmarks.list()).map(b => [b.guid, b]));
  const names = new Map((await LibraryStore.list("collection")).map(c => [c.id, c.title]));
  const walk = nodes =>
    (nodes ?? []).flatMap(node => {
      if (node.type == lazy.PlacesUtils.TYPE_X_MOZ_PLACE_CONTAINER) {
        return { title: node.title ?? "", children: walk(node.children) };
      }
      if (node.type == lazy.PlacesUtils.TYPE_X_MOZ_PLACE_SEPARATOR) {
        return { separator: true };
      }
      const b = known.get(node.guid);
      return b ? pickNode(b, b.collections.map(id => names.get(id)).filter(Boolean)) : [];
    });
  const found = {};
  for (const [name, guid] of Object.entries(roots())) {
    found[name] = walk((await lazy.PlacesUtils.promiseBookmarksTree(guid)).children);
  }
  return found;
}

const pickNode = ({ title, url, added, tags, reason, unread }, collections) => ({ title, url, added, tags, reason, unread, collections });

function toHtml(tree) {
  const safe = text => text.replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
  const date = ms => Math.floor(ms / 1000);
  const walk = (nodes, pad) =>
    nodes
      .map(n =>
        n.separator
          ? `${pad}<HR>\n`
          : n.children
          ? `${pad}<DT><H3>${safe(n.title)}</H3>\n${pad}<DL><p>\n${walk(n.children, `${pad}    `)}${pad}</DL><p>\n`
          : `${pad}<DT><A HREF="${safe(n.url)}" ADD_DATE="${date(n.added)}"${n.tags.length ? ` TAGS="${safe(n.tags.join(","))}"` : ""}>${safe(n.title)}</A>\n` +
            (n.reason ? `${pad}<DD>${safe(n.reason)}\n` : "")
      )
      .join("");
  const folder = (mark, title, nodes) => `    <DT><H3 ${mark}="true">${title}</H3>\n    <DL><p>\n${walk(nodes, "        ")}    </DL><p>\n`;
  return `<!DOCTYPE NETSCAPE-Bookmark-file-1>
<META HTTP-EQUIV="Content-Type" CONTENT="text/html; charset=UTF-8">
<TITLE>Bookmarks</TITLE>
<H1>Bookmarks</H1>

<DL><p>
${folder("PERSONAL_TOOLBAR_FOLDER", "Bookmarks bar", tree.toolbar)}${walk(tree.menu, "    ")}${folder("UNFILED_BOOKMARKS_FOLDER", "Other bookmarks", tree.other)}</DL>
`;
}

/** The parser builds a document that is never shown: no script runs and no picture is loaded. */
function fromHtml(text) {
  const page = new DOMParser().parseFromString(text, "text/html");
  const found = { toolbar: [], menu: [], other: [] };
  const walk = (list, into, top) => {
    let last = null;
    // Nothing closes a <dt> or <dd> before an <hr>, so the parser puts the line inside the item above it.
    const lines = child => child.querySelectorAll(":scope > hr").forEach(() => into.push({ separator: true }));
    for (const child of list.children) {
      if (child.localName == "hr") {
        into.push({ separator: true });
      }
      if (child.localName == "dd") {
        lines(child);
      }
      if (child.localName == "dd" && last) {
        last.reason = child.textContent.trim();
      }
      if (child.localName != "dt") {
        continue;
      }
      const link = child.querySelector(":scope > a[href]");
      const title = child.querySelector(":scope > h3");
      last = null;
      if (link) {
        last = {
          title: link.textContent,
          url: link.getAttribute("href"),
          added: Number(link.getAttribute("add_date")) * 1000,
          tags: (link.getAttribute("tags") ?? "").split(",").filter(Boolean),
        };
        into.push(last);
      } else if (title) {
        const inside = child.querySelector(":scope > dl");
        let place = into;
        if (top && title.getAttribute("personal_toolbar_folder") == "true") {
          place = found.toolbar;
        } else if (top && title.getAttribute("unfiled_bookmarks_folder") == "true") {
          place = found.other;
        } else {
          const folder = { title: title.textContent, children: [] };
          into.push(folder);
          place = folder.children;
        }
        if (inside) {
          walk(inside, place, false);
        }
      }
      lines(child);
    }
  };
  const first = page.querySelector("dl");
  if (!first) {
    refuse("no bookmarks");
  }
  // Only Sennit and Firefox mark their other bookmarks. Loose ones of another browser belong there.
  const marked = page.querySelector("h3[unfiled_bookmarks_folder]");
  walk(first, marked ? found.menu : found.other, true);
  return found;
}

function parse(text) {
  if (typeof text != "string" || text.length > 200_000_000) {
    refuse("too large");
  }
  if (/^\s*</.test(text)) {
    return fromHtml(text);
  }
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    refuse("neither format");
  }
  if (data?.format !== "sennit-bookmarks" || data.version !== 1 || !data.roots || typeof data.roots != "object") {
    refuse("not a file this version reads");
  }
  return data.roots;
}

/** Checks every node and lists what is left out. */
function clean(tree) {
  let count = 0;
  const left = [];
  const words = list => (Array.isArray(list) ? list.filter(t => typeof t == "string" && t.trim()).map(t => t.trim().slice(0, 100)) : []);
  const walk = (nodes, depth) => {
    if (depth > DEEPEST || !Array.isArray(nodes)) {
      refuse("folders");
    }
    return nodes.flatMap(node => {
      if (++count > MOST) {
        refuse("too many");
      }
      if (node?.separator === true) {
        return { separator: true };
      }
      const title = typeof node?.title == "string" ? node.title.replaceAll("\0", "").slice(0, 4096) : "";
      if (node?.children) {
        return { title, children: walk(node.children, depth + 1) };
      }
      try {
        const { url, reason, unread } = LibraryRules.check("bookmark", {
          guid: "____________",
          url: URL.parse(node.url)?.href ?? "",
          reason: node.reason,
          unread: node.unread,
        });
        const added = Number.isSafeInteger(node.added) && node.added > 0 ? Math.min(node.added, Date.now()) : Date.now();
        return { title, url, reason, unread, added, tags: words(node.tags), collections: words(node.collections) };
      } catch {
        left.push({ title, url: typeof node?.url == "string" ? node.url.slice(0, 200) : "" });
        return [];
      }
    });
  };
  const nodes = Object.fromEntries(Object.keys(roots()).map(name => [name, walk(tree[name] ?? [], 0)]));
  return { nodes, left };
}

export const BookmarkFiles = {
  async write(format) {
    const tree = await current();
    return format == "html" ? toHtml(tree) : JSON.stringify({ format: "sennit-bookmarks", version: 1, roots: tree });
  },

  read: async text => BookmarkFiles.plan(parse(text)),

  /** The same for bookmarks that are no file (OtherBrowsers.sys.mjs). */
  async plan(tree) {
    const { nodes, left } = clean(tree);
    const there = new Map((await Bookmarks.list()).map(b => [b.url, b]));
    let fresh = 0;
    let known = 0;
    const count = list => list.filter(n => !n.separator).forEach(n => (n.children ? count(n.children) : there.has(n.url) ? known++ : fresh++));
    Object.values(nodes).forEach(count);
    return { fresh, there: known, refused: left.length, left, apply: () => apply(nodes) };
  },
};

async function apply(nodes) {
  const { bookmarks, history } = lazy.PlacesUtils;
  const there = new Map((await Bookmarks.list()).map(b => [b.url, b]));
  const collections = new Map((await LibraryStore.list("collection")).map(c => [c.title, c.id]));
  const now = Date.now();
  const made = []; // parents before their children
  const records = [];
  const undos = [];
  const newId = () => Services.uuid.generateUUID().toString().slice(1, -1);
  const add = (kind, fields) => {
    const id = newId();
    records.push({ id, kind, state: "open", created: now, changed: now, ...fields });
    return id;
  };
  const extras = n => ({
    reason: n.reason,
    unread: n.unread,
    collections: n.collections.map(title => collections.get(title) ?? collections.set(title, add("collection", { title })).get(title)),
  });
  const hasExtras = n => n.reason || n.unread || n.collections.length;

  /** Folders with the same name become one, so a file from this browser finds its place again. */
  const walk = async (list, parentGuid) => {
    const inside = (await lazy.PlacesUtils.promiseBookmarksTree(parentGuid)).children ?? [];
    const children = new Map(
      inside
        .filter(c => c.type == lazy.PlacesUtils.TYPE_X_MOZ_PLACE_CONTAINER)
        .map(c => [c.title ?? "", c.guid])
    );
    const fresh = [];
    const later = [];
    for (const node of list) {
      if (node.separator) {
        if (!inside.length) {
          fresh.push({ guid: history.makeGuid(), type: bookmarks.TYPE_SEPARATOR });
        }
      } else if (node.children) {
        let guid = children.get(node.title);
        if (!guid) {
          guid = history.makeGuid();
          fresh.push({ guid, type: bookmarks.TYPE_FOLDER, title: node.title });
          children.set(node.title, guid);
        }
        later.push([node.children, guid]);
      } else if (!there.has(node.url)) {
        const guid = history.makeGuid();
        fresh.push({ guid, url: node.url, title: node.title, dateAdded: new Date(node.added), ...(node.tags.length && { tags: node.tags }) });
        if (hasExtras(node)) {
          add("bookmark", { guid, url: node.url, title: node.title, ...extras(node) });
        }
      } else {
        const own = there.get(node.url);
        const { reason, tags, collections: names } = node;
        const lacking = {
          ...(reason && !own.reason && { reason }),
          ...(tags.length && !own.tags.length && { tags }),
          ...(names.length && !own.collections.length && { collections: extras(node).collections }),
        };
        if (Object.keys(lacking).length) {
          const { bookmark, undo: takeBack } = await Bookmarks.change(own, lacking);
          undos.push(takeBack);
          there.set(node.url, bookmark);
        }
      }
    }
    if (fresh.length) {
      await bookmarks.insertTree({ guid: parentGuid, children: fresh, source: bookmarks.SOURCES.IMPORT });
      made.push(...fresh);
    }
    for (const [nodesInside, guid] of later) {
      await walk(nodesInside, guid);
    }
  };
  const undo = async () => {
    for (const takeBack of undos.toReversed()) {
      try {
        await takeBack();
      } catch (error) {
        if (!(error instanceof LibraryStore.Conflict)) {
          throw error; // What was changed since stays as it is.
        }
      }
    }
    // A record that is still there was changed since, so its bookmark stays too.
    const changed = new Set((await LibraryStore.list("bookmark")).map(record => record.guid));
    for (const { guid, type } of made.toReversed()) {
      // Gone already, or a folder that something was saved into since.
      const stays = type == bookmarks.TYPE_FOLDER && (await bookmarks.fetch({ parentGuid: guid, index: 0 }));
      if (!stays && !changed.has(guid) && (await bookmarks.fetch(guid))) {
        await bookmarks.remove(guid, { preventRemovalOfNonEmptyFolders: true });
      }
    }
  };
  try {
    for (const [name, guid] of Object.entries(roots())) {
      await walk(nodes[name], guid);
    }
    // Firefox's half first. If the browser stops here, reading the file again adds the reasons to what is there.
    const plan = await LibraryStore.import(JSON.stringify({ format: "sennit-library", version: 1, records }));
    undos.push((await plan.apply()).undo);
  } catch (error) {
    await undo();
    throw error;
  }
  return { undo };
}
