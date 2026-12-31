/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/* The screens of the one list of bookmarks: saving, the list, one bookmark, import and export. Every way in that
   Firefox has leads here (docs/engineering/architecture.md, "One of each"). */

"use strict";

{
  const { Bookmarks } = ChromeUtils.importESModule("resource:///modules/sennit/Bookmarks.sys.mjs");
  const { BookmarkFiles } = ChromeUtils.importESModule("resource:///modules/sennit/BookmarkFiles.sys.mjs");
  const { Containers } = ChromeUtils.importESModule("resource:///modules/sennit/Containers.sys.mjs");
  const { h, icon, button, library, spaces } = gSennit;

  const TAB = "application/x-moz-tabbrowser-tab";
  const ACROSS = 4; // tiles in one row of the shelf, as in spaces.css
  const AT_ONCE = 100; // rows drawn before "Show more"
  const LARGEST_FILE = 100 * 1024 * 1024;

  const isWeb = url => /^https?:\/\/[^/]/i.test(url);
  const hostOf = url => (isWeb(url) ? new URL(url).host : url);
  const count = (n, one, many) => `${n} ${n == 1 ? one : many}`;
  const words = text => [...new Set(text.split(",").map(word => word.trim()).filter(Boolean))];
  const same = (a, b) => JSON.stringify(a) == JSON.stringify(b);
  const collections = async () => (await library.store.list("collection")).sort((a, b) => a.title.localeCompare(b.title));
  const labeled = (text, field, note) =>
    h("div", {}, h("label", { class: "name", for: field.id }, text), field, note && h("p", { class: "note" }, note));
  const tick = (value, checked, text) =>
    h("label", { class: "sennit-choice" }, h("input", { type: "checkbox", value, checked }), h("span", { dir: "auto" }, text));

  gSennit.bookmarks = {
    init() {
      if (gSennit.private.isOn) {
        return; // private.js closes the same doors
      }
      const { bookmarkPage, bookmarkLink, bookmarkTabs, showPlacesOrganizer } = PlacesCommandHook;
      if (![bookmarkPage, bookmarkLink, bookmarkTabs, showPlacesOrganizer].every(Boolean)) {
        throw new Error("Firefox opens its bookmarks in another way now"); // an update must not bring its windows back unseen
      }
      Object.assign(PlacesCommandHook, {
        bookmarkPage: () => this.savePage(),
        bookmarkLink: (url, title) => this.savePages([{ url: String(url), title }]),
        bookmarkTabs: tabs => this.saveTabs(tabs),
        showPlacesOrganizer: item => {
          if (item == "Downloads") {
            switchToTabHavingURI("about:downloads", true);
          } else if (item == "History") {
            gSennit.panel.open("history");
          } else {
            this.open();
          }
        },
      });
      Bookmarks.replaceDialog();
    },

    // Saving

    savePage() {
      gURLBar.handleRevert();
      return this.saveTabs([gBrowser.selectedTab]);
    },

    saveTabs(tabs = gBrowser.visibleTabs.filter(tab => !tab.pinned)) {
      return this.savePages(tabs.map(gSennit.pickUp.pageOf));
    },

    /** One page that is there already opens its bookmark. Several are counted. */
    async savePages(pages) {
      pages = pages.filter(page => page && isWeb(page.url));
      if (!pages.length) {
        gSennit.say("Only web pages can be saved");
        return;
      }
      const saved = [];
      let failed = "";
      try {
        for (const page of pages) {
          saved.push(await Bookmarks.save({ container: gBrowser.selectedTab.userContextId, ...page, space: spaces.now.id }));
        }
      } catch (error) {
        failed = library.explain(error);
      }
      if (!saved.length) {
        gSennit.say(failed);
        return;
      }
      const fresh = saved.filter(one => !one.existed);
      const [{ bookmark }] = saved;
      if (saved.length == 1 && !fresh.length) {
        await this.edit(bookmark);
        return;
      }
      const undo = () => library.did("Not saved after all", Promise.all(fresh.map(one => one.undo())).then(([one]) => one));
      const there = saved.length - fresh.length;
      const text = saved.length == 1 ? "Saved to your bookmarks" : `Saved ${count(fresh.length, "bookmark", "bookmarks")}${there ? `, ${count(there, "was", "were")} there already` : ""}`;
      gSennit.say(
        failed ? `${text}. ${failed}` : text,
        fresh.length && undo,
        saved.length == 1 && [
          ["Add a reason", () => this.edit(bookmark, { focus: "reason" })],
          ["Add to a collection", () => this.edit(bookmark, { focus: "collection" })],
        ]
      );
    },

    // The shelf: bookmarks as tiles, one click away in every layout. It takes no room while it is closed.

    /** The button that opens it. A tab dropped on it is saved. A private window has none. */
    ribbon() {
      if (gSennit.private.isOn) {
        return [];
      }
      const one = h(
        "button",
        { class: "sennit-ribbon", "aria-label": "Bookmarks", onmouseenter: () => (one.title = `Bookmarks ${gSennit.keyFor("viewBookmarksToolbarKb")}`.trim()), "aria-expanded": "false", onclick: () => this.toggleShelf() },
        icon("bookmark", 18)
      );
      const dragged = event => event.dataTransfer.mozItemCount && event.dataTransfer.mozGetDataAt(TAB, 0);
      one.addEventListener("dragover", event => {
        if (dragged(event)) {
          event.preventDefault();
          event.stopPropagation();
          one.classList.add("over");
        }
      });
      one.addEventListener("dragleave", () => one.classList.remove("over"));
      one.addEventListener("drop", event => {
        one.classList.remove("over");
        if (dragged(event)) {
          event.preventDefault();
          event.stopPropagation();
          this.saveTabs([dragged(event)]);
        }
      });
      return [one];
    },

    toggleShelf() {
      return this.shelf ? this.closeShelf() : this.openShelf();
    },

    closeShelf() {
      gSennit.dismiss(this.shelf);
      this.shelf = null;
      document.querySelectorAll(".sennit-ribbon").forEach(one => one.setAttribute("aria-expanded", "false"));
    },

    async openShelf(show = "all") {
      await Bookmarks.start();
      const all = await collections();
      this.closeShelf();
      gSennit.customize.close();
      spaces.closeForm();
      spaces.leavePops(this);
      const front = PlacesUtils.bookmarks.toolbarGuid; // Firefox's bar. What stood there in another browser comes first here.
      const find = h("input", { class: "sennit-field", type: "search", placeholder: "Find a bookmark", "aria-label": "Find a bookmark" });
      const results = h("div", { class: "tiles" });
      const none = h("p", { class: "note", role: "status" });
      const kinds = h(
        "div",
        { class: "kinds" },
        ...[["all", "All"], ["unread", "Reading list"], ...all.map(c => [c.id, c.title])].map(([id, name]) =>
          h("button", { type: "button", dir: "auto", "aria-pressed": String(id == show), onclick: event => ((show = id), [...kinds.children].forEach(k => k.setAttribute("aria-pressed", String(k == event.target))), draw()) }, name)
        )
      );
      const go = (bookmark, event) => {
        this.closeShelf();
        this.visit(bookmark, event);
      };
      const menu = (bookmark, event) => {
        const kept = bookmark.folder == front;
        const change = async (text, wanted) => {
          await library.did(text, Bookmarks.change(bookmark, wanted));
          draw();
        };
        spaces.openPopup(
          [
            kept
              ? gSennit.item("Do not keep in front", () => change("No longer in front", { folder: PlacesUtils.bookmarks.unfiledGuid }))
              : gSennit.item("Keep in front", () => change("It stays in front now", { folder: front })),
            gSennit.item("Edit bookmark", () => (this.closeShelf(), this.edit(bookmark))),
            gSennit.item("Delete bookmark", () => (this.closeShelf(), this.remove(bookmark, () => {}))),
          ],
          event.currentTarget,
          event
        );
      };
      const tileOf = bookmark => {
        const { url, title, reason } = bookmark;
        const name = title || hostOf(url);
        const element = h(
          "button",
          {
            type: "button",
            title: [name, url, reason].filter(Boolean).join("\n"),
            onclick: event => go(bookmark, event),
            onauxclick: event => event.button == 1 && go(bookmark, event),
            oncontextmenu: event => menu(bookmark, event),
          },
          h("img", { src: `page-icon:${url}`, alt: "" }),
          h("span", { dir: "auto" }, name)
        );
        gSennit.colorTile(element, `page-icon:${url}`);
        return element;
      };
      let turn = 0;
      const draw = async () => {
        const mine = ++turn;
        const found = await Bookmarks.list({ search: find.value, ...(show == "unread" ? { unread: true } : show != "all" && { collection: show }) });
        if (mine != turn) {
          return; // Someone typed on.
        }
        const sorted = [...found.filter(b => b.folder == front), ...found.filter(b => b.folder != front)];
        results.replaceChildren(...sorted.slice(0, AT_ONCE).map(tileOf));
        results.hidden = !found.length;
        none.hidden = !!found.length;
        none.textContent = find.value.trim() ? "Nothing found." : show == "all" ? `Drag a tab onto the ribbon. ${gSennit.saveHint} It stands here from then on.` : "Nothing here yet.";
      };
      find.addEventListener("input", draw);
      const tab = gBrowser.selectedTab;
      this.shelf = h(
        "div",
        { id: "sennit-shelf", tabindex: -1, class: "sennit-pop", popover: "manual", role: "dialog", "aria-label": "Bookmarks", onkeydown: event => this.moveOnShelf(event, find, results) },
        find,
        kinds,
        results,
        none,
        h(
          "div",
          { class: "foot" },
          button("Save this page", () => (this.closeShelf(), this.savePage()), { disabled: !gSennit.pickUp.pageOf(tab) }),
          button("All bookmarks", () => (this.closeShelf(), this.open()))
        )
      );
      const { shelf } = this;
      await draw();
      if (this.shelf != shelf) {
        return; // It was closed while the bookmarks were read.
      }
      document.body.append(shelf);
      shelf.showPopover();
      shelf.style.minHeight = `${shelf.offsetHeight}px`; // Its field stays where it is while someone types.
      gSennit.arrive(shelf);
      document.querySelectorAll(".sennit-ribbon").forEach(one => one.setAttribute("aria-expanded", "true"));
      find.focus();
      gSennit.clickAway(shelf, ".sennit-ribbon", () => this.closeShelf());
    },

    /** Down leads from the field to the tiles, the arrows move between them, Enter opens the first one found. */
    moveOnShelf(event, find, results) {
      const tiles = [...results.children];
      const at = tiles.indexOf(document.activeElement);
      const side = gSennit.root.matches(":-moz-locale-dir(rtl)") ? -1 : 1;
      if (event.key == "Escape") {
        event.preventDefault();
        this.closeShelf();
        document.querySelectorAll(".sennit-ribbon").forEach(one => one.checkVisibility() && one.focus());
      } else if (document.activeElement == find && event.key == "Enter" && !event.isComposing) {
        tiles[0]?.click();
      } else if (document.activeElement == find && event.key == "ArrowDown") {
        event.preventDefault();
        tiles[0]?.focus();
      } else if (at >= 0) {
        const step = { ArrowLeft: -side, ArrowRight: side, ArrowUp: -ACROSS, ArrowDown: ACROSS }[event.key];
        if (step) {
          event.preventDefault();
          (tiles[at + step] ?? (step < 0 ? find : tiles.at(-1))).focus();
        }
      }
    },

    // The list

    /** The container it opens with. A bookmark from elsewhere has none of its own and takes that of the Space. */
    loginsOf: bookmark => (bookmark.record ? bookmark.container : spaces.now.container),

    /** Whether the container it was saved with was deleted. `spaces.askWhere` finds another one. */
    isLost: bookmark => !!bookmark.record && !!bookmark.container && !Containers.all.some(c => c.id == bookmark.container),

    visit(bookmark, event) {
      this.openAt(bookmark, BrowserUtils.whereToOpenLink(event, false, true));
    },

    openAt(bookmark, where) {
      if (this.isLost(bookmark)) {
        spaces.askWhere([bookmark], ([found]) => this.openAt(found, where));
        return;
      }
      const isPage = isWeb(bookmark.url);
      if (!where.startsWith("tabshifted")) {
        spaces.closeForm();
      }
      // A bookmark can also be a small script, which runs on the page that is open, as in Firefox.
      openTrustedLinkIn(bookmark.url, isPage && where == "current" ? "tab" : where, {
        allowInheritPrincipal: true,
        userContextId: this.loginsOf(bookmark),
      });
    },

    async open({ search = "", show = "all" } = {}) {
      await Bookmarks.start();
      const [all, lost] = await Promise.all([collections(), Bookmarks.lost()]);
      const names = new Map(all.map(c => [c.id, c.title]));
      const find = h("input", { class: "sennit-field", id: "sennit-find-bookmark", type: "search", value: search, placeholder: "Title, address, reason or tag", "aria-label": "Search bookmarks" });
      const pick = h(
        "select",
        { class: "sennit-field", "aria-label": "Show" },
        ...[["all", "All bookmarks"], ["unread", "Reading list"], ...names].map(([value, text]) => h("option", { value, selected: value == show }, text))
      );
      const results = h("div", { "aria-live": "polite" });
      const here = () => ({ search: find.value, show: pick.value });
      const line = bookmark => {
        const { url, title, reason, container } = bookmark;
        const login = container && Containers.all.find(c => c.id == container)?.name;
        const more = [title && hostOf(url), login, ...bookmark.collections.map(id => names.get(id)), reason].filter(Boolean);
        const act = event => this.visit(bookmark, event);
        return h(
          "li",
          {},
          h("span", { class: "sennit-sign" }, h("img", { src: `page-icon:${url}`, alt: "", width: 16, height: 16 })),
          h(
            "button",
            { type: "button", class: "text", title: url, onclick: act, onauxclick: e => e.button == 1 && act(e) },
            h("span", { class: "cut", dir: "auto" }, title || url),
            h("span", { class: "note facts" }, ...more.map(fact => h("span", { class: "cut", dir: "auto" }, fact)))
          ),
          button("Edit", () => this.edit(bookmark, { from: here() }), { "aria-label": `Edit ${title || url}` })
        );
      };
      let most = AT_ONCE;
      let turn = 0;
      const draw = async () => {
        const mine = ++turn;
        const wanted = pick.value;
        const found = await Bookmarks.list({
          search: find.value,
          ...(wanted == "unread" ? { unread: true } : wanted != "all" && { collection: wanted }),
        });
        if (mine != turn) {
          return; // Someone typed on.
        }
        const nothing = find.value.trim()
          ? ["search", "Nothing found", "Search for another word, or for part of the address."]
          : wanted == "all"
            ? ["bookmark", "No bookmarks yet", gSennit.saveHint]
            : ["bookmark", "Nothing here yet", "Open a bookmark with Edit to put it here."];
        results.replaceChildren(
          h("ul", { class: "sennit-list" }, ...(found.length ? found.slice(0, most).map(line) : [gSennit.row(...nothing)])),
          ...(found.length > most ? [button(`Show more of ${found.length}`, () => ((most += AT_ONCE), draw()))] : [])
        );
        drop.hidden = !names.has(wanted);
      };
      const drop = button("Delete this collection", async () => {
        const one = all.find(c => c.id == pick.value);
        await library.did(`Deleted the collection ${one.title}. Its bookmarks stay`, library.store.remove(one));
        this.open({ search: find.value });
      });
      find.addEventListener("input", draw);
      pick.addEventListener("change", draw);
      await draw();
      spaces.openSheet(
        [
          h("h1", {}, "Bookmarks"),
          lost.length > 0 && this.lostOnes(lost, here),
          h("div", { class: "sennit-row sennit-filter" }, find, pick),
          results,
          h("div", { class: "sennit-row" }, button("Done", () => spaces.closeForm(), { class: "sennit-button main" }), button("Import or export", () => this.files()), drop),
        ],
        find
      );
    },

    /** An extension or another program deleted them, and only Sennit still knows the reason. */
    lostOnes(lost, here) {
      const settled = async (text, change) => {
        await library.did(text, change);
        this.open(here());
      };
      return h(
        "section",
        {},
        h("h3", {}, "Deleted outside Sennit, with your notes"),
        h(
          "ul",
          { class: "sennit-list" },
          ...lost.map(one =>
            h(
              "li",
              {},
              h("span", { class: "text" }, h("span", { dir: "auto" }, one.title || one.url), h("span", { class: "note", dir: "auto" }, one.reason)),
              button("Bring back", gSennit.once(() => settled("Brought back", Bookmarks.recover(one).then(bookmark => ({ undo: () => Bookmarks.remove(bookmark) }))))),
              button("Forget", gSennit.once(() => settled("Forgotten", library.store.remove(one.record))))
            )
          )
        )
      );
    },

    // One bookmark

    /** @param {object} options from: where the list was, to go back there. focus: "reason" or "collection" */
    async edit(bookmark, { from = null, focus = "" } = {}) {
      const [all, folders] = await Promise.all([collections(), Bookmarks.folders()]);
      const back = () => (from ? this.open(from) : spaces.closeForm());
      const field = (id, value, more = {}) => h("input", { class: "sennit-field", id: `sennit-bookmark-${id}`, dir: "auto", value, ...more });
      const title = field("title", bookmark.title, { maxlength: 4096 });
      const url = field("url", bookmark.url, { dir: "ltr", maxlength: 8192 });
      const wrong = h("p", { class: "sennit-wrong", role: "alert", hidden: true }, "A web address starts with http:// or https:// and holds no password.");
      const reason = h("textarea", { class: "sennit-field", id: "sennit-bookmark-reason", rows: 3, maxlength: 2000, dir: "auto" });
      reason.value = bookmark.reason;
      reason.addEventListener("keydown", event => {
        if (event.key == "Enter" && !event.shiftKey && !event.isComposing) {
          event.preventDefault();
          reason.form.requestSubmit();
        }
      });
      const tags = field("tags", bookmark.tags.join(", "));
      const fresh = field("collection", "", { maxlength: 500 });
      const boxes = all.map(c => tick(c.id, bookmark.collections.includes(c.id), c.title));
      const unread = tick("unread", bookmark.unread, "Read later");
      let remind = bookmark.remind ?? null;
      const reminder = button("", () =>
        gSennit.remind.open({ title: title.value || bookmark.url, remind, opener: reminder, save: chosen => ((remind = chosen.remind), named(), true) })
      );
      const named = () => (reminder.textContent = remind ? gSennit.remind.text(remind) : "Remind me");
      named();
      const folder = h(
        "select",
        { class: "sennit-field", id: "sennit-bookmark-folder" },
        ...folders.map(f => h("option", { value: f.guid, selected: f.guid == bookmark.folder }, `${"\u2003".repeat(f.depth)}${f.title}`))
      );
      const save = async event => {
        event.preventDefault();
        const form = event.target;
        if (form.inert) {
          return;
        }
        const address = url.value.trim();
        const parsed = URL.parse(address);
        wrong.hidden = address == bookmark.url || (isWeb(address) && !!parsed && !parsed.username && !parsed.password);
        if (!wrong.hidden) {
          url.focus();
          return;
        }
        const at = document.activeElement;
        form.inert = true; // Two presses save once.
        const again = () => {
          form.inert = false;
          at.focus();
        };
        const chosen = boxes.map(box => box.firstChild).filter(box => box.checked).map(box => box.value);
        const name = fresh.value.trim();
        if (name) {
          const there = all.find(c => c.title.toLowerCase() == name.toLowerCase());
          const made = there ? { record: there } : await library.tried(library.store.add("collection", { title: name }));
          if (!made) {
            again();
            return;
          }
          chosen.push(made.record.id);
        }
        const now = {
          title: title.value.trim(),
          url: address,
          reason: reason.value.trim(),
          tags: words(tags.value),
          collections: [...new Set(chosen)],
          unread: unread.firstChild.checked,
          folder: folder.value,
          remind,
        };
        const wanted = Object.fromEntries(Object.entries(now).filter(([key, value]) => !same(value, bookmark[key] ?? null)));
        if (!Object.keys(wanted).length || (await library.did("Changed the bookmark", Bookmarks.change(bookmark, wanted)))) {
          back();
        } else {
          again();
        }
      };
      spaces.openSheet(
        [
          h("h1", {}, "Bookmark"),
          labeled("Why did I save this?", reason),
          labeled("Title", title),
          h("div", {}, labeled("Address", url), wrong),
          h("fieldset", {}, h("legend", {}, "Collections"), ...boxes, h("label", { class: "note", for: fresh.id }, "Add to a new collection"), fresh),
          labeled("Tags", tags, "Separate them with commas"),
          labeled("Folder", folder),
          h("div", {}, h("span", { class: "name", id: "sennit-bookmark-remind" }, "Reminder"), reminder),
          unread,
          h(
            "div",
            { class: "sennit-row" },
            h("button", { class: "sennit-button main" }, "Save changes"),
            button("Cancel", back),
            button("Delete bookmark", () => this.remove(bookmark, back), { class: "sennit-button danger" })
          ),
        ],
        { reason, collection: fresh }[focus] ?? title,
        save
      );
    },

    /** Tasks and next steps that point to it are never deleted unasked. */
    async remove(bookmark, back) {
      const gone = async tasks => {
        await library.did("Deleted the bookmark", Bookmarks.remove(bookmark, { tasks }));
        back();
      };
      const uses = await Bookmarks.uses(bookmark);
      if (!uses.length) {
        await gone(false);
        return;
      }
      const steps = uses.filter(use => use.kind == "step").length;
      const tasks = uses.length - steps;
      const what = [tasks && count(tasks, "task", "tasks"), steps && count(steps, "next step", "next steps")].filter(Boolean).join(" and ");
      const keep = button("Delete only the bookmark", () => gone(false));
      spaces.openSheet(
        [
          h("h1", { dir: "auto" }, `Delete ${bookmark.title || bookmark.url}?`),
          h("p", {}, `${what} ${uses.length == 1 ? "belongs" : "belong"} to it. What you keep stays as plain text.`),
          h("ul", { class: "sennit-list" }, ...uses.map(use => h("li", { dir: "auto" }, use.title ?? use.text))),
          h("div", { class: "sennit-row" }, keep, button(uses.length == 1 ? "Delete it too" : "Delete them too", () => gone(true), { class: "sennit-button danger" }), button("Cancel", back)),
        ],
        keep
      );
    },

    // Files

    files() {
      const main = button("Import", () => this.importFile(), { class: "sennit-button main", "aria-label": "Import from a file" });
      const to = (kind, name) => button("Export", () => this.exportFile(kind), { "aria-label": name });
      spaces.openSheet(
        [
          h("h1", {}, "Import or export bookmarks"),
          h(
            "ul",
            { class: "sennit-list" },
            gSennit.row("folder", "From a file", "Bookmarks of any browser. You see what is new before anything is added.", main),
            gSennit.row("world", "For other browsers", "Titles, addresses, folders, tags and reasons, without collections and Read later.", to("html", "Export for other browsers")),
            gSennit.row("books", "Everything", "The complete file, for Sennit.", to("json", "Export everything"))
          ),
          h("div", { class: "sennit-row" }, button("Back", () => this.open())),
        ],
        main
      );
    },

    async importFile(path = null) {
      path ??= await library.pickFile("Import bookmarks", "Bookmarks", "*.html; *.htm; *.json");
      if (!path) {
        return;
      }
      let plan;
      try {
        if ((await IOUtils.stat(path)).size > LARGEST_FILE) {
          throw new Error("too large");
        }
        plan = await BookmarkFiles.read(await IOUtils.readUTF8(path));
      } catch (error) {
        gSennit.say("This file holds no bookmarks that Sennit can read");
        return;
      }
      const [act, done] = plan.fresh
        ? [`Import ${count(plan.fresh, "bookmark", "bookmarks")}`, `Imported ${count(plan.fresh, "bookmark", "bookmarks")}`]
        : [plan.there == 1 ? "Add what it lacks" : "Add what they lack", "Added what your bookmarks lacked"];
      const go = button(act, async () => {
        go.disabled = true;
        await library.did(done, plan.apply());
        this.open();
      }, { class: "sennit-button main" });
      const stop = button("Cancel", () => this.files());
      spaces.openSheet(
        [
          h("h1", {}, "Import bookmarks"),
          h(
            "ul",
            { class: "sennit-list" },
            h("li", {}, `${plan.fresh} new`),
            plan.there > 0 &&
              h("li", {}, `${plan.there} there already. ${plan.there == 1 ? "It stays where it is and only gets what it lacks" : "They stay where they are and only get what they lack"}.`),
            plan.refused > 0 && h("li", {}, `${plan.refused} left out, because ${plan.refused == 1 ? "it is not a web address" : "they are not web addresses"}`)
          ),
          h("div", { class: "sennit-row" }, plan.fresh + plan.there > 0 && go, stop),
        ],
        stop
      );
    },

    async exportFile(format, path = null) {
      const text = () => BookmarkFiles.write(format);
      await library.saveFile({ title: "Export bookmarks", kind: "Bookmarks", name: `Sennit bookmarks.${format}`, text, done: "Exported your bookmarks" }, path);
    },
  };
}
