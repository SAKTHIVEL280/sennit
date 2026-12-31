/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/* The side panel (docs/customization.md): bookmarks, the reading list, history, downloads or notes beside the page, on
   the side a person chose. It shows what is kept elsewhere and keeps nothing itself. */

"use strict";

{
  const { Bookmarks } = ChromeUtils.importESModule("resource:///modules/sennit/Bookmarks.sys.mjs");
  const { addButton } = ChromeUtils.importESModule("resource:///modules/sennit/Buttons.sys.mjs");
  const lazy = {};
  ChromeUtils.defineESModuleGetters(lazy, {
    DownloadsCommon: "moz-src:///browser/components/downloads/DownloadsCommon.sys.mjs",
    DownloadsViewUI: "moz-src:///browser/components/downloads/DownloadsViewUI.sys.mjs",
    DownloadUtils: "resource://gre/modules/DownloadUtils.sys.mjs",
    PlacesQuery: "resource://gre/modules/PlacesQuery.sys.mjs",
    Sanitizer: "resource:///modules/Sanitizer.sys.mjs",
  });
  const { h, icon, button, item, library, spaces } = gSennit;

  const KEPT = "sennit.panel"; // the side and the width, for every window
  const WIDTH = { min: 256, start: 304, max: 480 };
  const PAGE = 400; // px a page keeps beside it. With less the panel lies over the page.
  const AT_ONCE = 100; // rows drawn before "Show more"
  const DAYS = 90; // of history in the list. The search finds everything.

  const hostOf = url => URL.parse(url)?.host || url;
  const site = url => h("img", { src: `page-icon:${url}`, alt: "", width: 16, height: 16 });
  const startOfDay = date => new Date(date).setHours(0, 0, 0, 0);
  const tool = (name, label, act, more = {}) => h("button", { type: "button", class: "sennit-icon-button", title: label, "aria-label": label, onclick: act, ...more }, icon(name));

  /**
   * One line of a list.
   *
   * @param {object} line
   * @param {string} line.key what it is, so that it keeps the focus when the list is drawn again
   * @param {Element} line.picture
   * @param {string} line.title
   * @param {string} [line.note] smaller, under or after the title
   * @param {string} [line.tip] what its tooltip adds
   * @param {Function} line.act
   * @param {Element[]} [line.tools]
   * @param {Function} [line.menu] gives the entries of its menu
   * @param {number} [line.part] how much of it is done, from 0 to 1
   */
  const row = ({ key, picture, title, note = "", tip = "", act, tools = [], menu, part }) => {
    const open = event => {
      const from = event.currentTarget.closest("li").querySelector("[aria-haspopup]");
      spaces.openPopup(menu(), event.type == "contextmenu" ? event.currentTarget : from, event);
    };
    return h(
      "li",
      menu ? { oncontextmenu: open } : {},
      picture,
      h(
        "button",
        { type: "button", class: "text", "data-key": key, title: [title, tip].filter(Boolean).join("\n"), onclick: act, onauxclick: event => event.button == 1 && act(event) },
        h("span", { class: "cut", dir: "auto" }, title),
        note && h("span", { class: "note cut", dir: "auto" }, note)
      ),
      h("span", { class: "tools" }, ...tools, menu && tool("dots", `More for ${title}`, open, { "aria-haspopup": "menu" })),
      part != null && h("span", { class: "part", style: `scale: ${part} 1`, "aria-hidden": "true" })
    );
  };

  /** Pages open as from every list of Sennit: in a tab of their own, with the logins of this Space. */
  const visit = (url, event) => {
    const where = BrowserUtils.whereToOpenLink(event, false, true);
    openTrustedLinkIn(url, where == "current" ? "tab" : where, { userContextId: spaces.now.container });
  };

  const bookmarkRow = (bookmark, tools = []) => {
    const { url, title, reason } = bookmark;
    return row({
      key: bookmark.guid,
      picture: site(url),
      title: title || hostOf(url),
      note: reason || (title && hostOf(url)),
      tip: url,
      act: event => gSennit.bookmarks.visit(bookmark, event),
      tools,
      menu: () => [item("Edit bookmark", () => gSennit.bookmarks.edit(bookmark)), item("Delete bookmark", () => gSennit.bookmarks.remove(bookmark, () => {}))],
    });
  };

  const fromBookmarks = {
    start: async draw => {
      await Bookmarks.start();
      const stops = [Bookmarks.listen(draw), library.store.listen(({ kind }) => (!kind || kind == "bookmark") && draw())]; // Firefox's part and ours
      return () => stops.forEach(stop => stop());
    },
  };

  /** What the panel can show. rows() gives lines and headings, start() tells of changes and returns how to stop that. */
  const SECTIONS = {
    bookmarks: {
      title: "Bookmarks",
      picture: "bookmark",
      find: "Find a bookmark",
      get none() {
        return `No bookmarks yet. ${gSennit.saveHint}`;
      },
      ...fromBookmarks,
      rows: async search => {
        const front = PlacesUtils.bookmarks.toolbarGuid;
        const all = await Bookmarks.list({ search });
        return [...all.filter(one => one.folder == front), ...all.filter(one => one.folder != front)].map(one => () => bookmarkRow(one));
      },
      foot: () => [button("All bookmarks", () => gSennit.bookmarks.open())],
    },
    reading: {
      title: "Reading list",
      picture: "book-2",
      find: "Find a page to read",
      none: "Nothing to read. Add the page in front, or mark a bookmark to read later.",
      ...fromBookmarks,
      rows: async search => (await Bookmarks.list({ search, unread: true })).map(one => () => bookmarkRow(one, [tool("check", `Mark ${one.title || hostOf(one.url)} as read`, gSennit.once(() => library.did("Read", Bookmarks.change(one, { unread: false }))))])),
      foot: () => [button("Add this page", () => gSennit.panel.keepForLater())],
    },
    history: {
      title: "History",
      picture: "history",
      find: "Find a page you saw",
      none: "No pages yet.",
      async start(draw) {
        const query = (this.query = new lazy.PlacesQuery());
        query.observeHistory(draw);
        return () => query.close();
      },
      async rows(search) {
        const { format } = gSennit.cardParts;
        const kept = await this.query.getHistory({ daysOld: DAYS });
        const visits = search ? await this.query.searchHistory(search, 5 * AT_ONCE) : [...(kept?.values() ?? [])].flat();
        const today = startOfDay(Date.now());
        const dayOf = day => {
          const ago = Math.round((today - day) / 864e5);
          return ago < 2 ? ["Today", "Yesterday"][Math.max(ago, 0)] : format(new Date(day), { weekday: ago < 7 ? "long" : undefined, day: ago < 7 ? undefined : "numeric", month: ago < 7 ? undefined : "long", year: ago > 300 ? "numeric" : undefined });
        };
        let last = null;
        return visits.flatMap(({ date, title, url }) => {
          const day = startOfDay(date);
          const line = () =>
            row({
              key: `${url} ${day}`,
              picture: site(url),
              title: title || hostOf(url),
              note: `${format(date, { timeStyle: "short" })}, ${hostOf(url)}`,
              tip: url,
              act: event => visit(url, event),
              menu: () => [
                item("Save as a bookmark", () => gSennit.bookmarks.savePages([{ url, title }])),
                item("Delete from history", async () => {
                  await PlacesUtils.history.remove(url);
                  gSennit.say("Deleted from your history");
                }),
              ],
            });
          const isNew = day != last;
          last = day;
          return isNew ? [() => h("h3", {}, dayOf(day)), line] : [line];
        });
      },
      foot: () => [button("Clear history", () => lazy.Sanitizer.showUI(window))],
    },
    downloads: {
      title: "Downloads",
      picture: "download",
      find: "Find a file",
      none: "No downloads yet.",
      async start(draw) {
        const all = (this.all = new Set());
        this.looked = new WeakSet();
        const data = lazy.DownloadsCommon.getData(window, true);
        const view = {
          onDownloadAdded: download => (all.add(download), draw()),
          onDownloadChanged: draw,
          onDownloadRemoved: download => (all.delete(download), draw()),
        };
        data.addView(view);
        return () => data.removeView(view);
      },
      async rows(search) {
        const words = search.toLowerCase();
        const nameOf = download => lazy.DownloadsViewUI.getDisplayName(download);
        const when = download => download.endTime ?? +(download.startTime ?? 0);
        return [...this.all]
          .filter(download => `${nameOf(download)} ${download.source.url}`.toLowerCase().includes(words))
          .sort((a, b) => a.stopped - b.stopped || when(b) - when(a))
          .map(download => () => this.row(download, nameOf(download)));
      },
      row(download, name) {
        const { stopped, succeeded, canceled, error, target, source, hasProgress, currentBytes, totalBytes, speed } = download;
        const open = () => lazy.DownloadsCommon.openDownload(download);
        const page = () => switchToTabHavingURI("about:downloads", true); // Firefox asks there before it lets a dangerous file through.
        const isBlocked = !!(error?.becauseBlocked || error?.becauseBlockedByReputationCheck || error?.becauseBlockedByParentalControls);
        const isThere = succeeded && target.exists !== false;
        if (succeeded && target.exists === undefined && !this.looked.has(download)) {
          this.looked.add(download); // Nobody looked yet whether a file of an earlier day is still there.
          download.refresh?.().catch(console.error);
        }
        const state = !stopped
          ? lazy.DownloadUtils.getDownloadStatus(currentBytes, hasProgress ? totalBytes : -1, speed)[0]
          : isThere
            ? [lazy.DownloadsViewUI.getSizeWithUnits(download), hostOf(source.url)].filter(Boolean).join(", ")
            : succeeded
              ? "Moved or deleted"
              : isBlocked
                ? "Blocked, it may be dangerous"
                : canceled
                  ? `Canceled, ${hostOf(source.url)}`
                  : `Failed, ${hostOf(source.url)}`;
        const again = !succeeded && !isBlocked && download.start;
        return row({
          key: target.path,
          picture: h("img", { src: `moz-icon://${target.path}?size=16`, alt: "", width: 16, height: 16 }),
          title: name,
          note: state,
          tip: source.url,
          act: isThere ? open : isBlocked ? page : () => gSennit.say(stopped ? "This file is not there" : "It is still on its way"),
          tools: [
            !stopped && tool("x", `Cancel ${name}`, () => (download.cancel(), download.removePartialData?.())),
            isThere && tool("folder", `Show ${name} in its folder`, () => lazy.DownloadsCommon.showDownloadedFile(new FileUtils.File(target.path))),
            stopped && again && tool("refresh", `Try ${name} again`, () => download.start().catch(() => {})),
          ],
          menu: () => [
            item("Copy the address", () => lazy.DownloadsCommon.copyDownloadLink(download)),
            stopped && item("Take off this list", () => lazy.DownloadsCommon.deleteDownload(download).catch(console.error)),
          ].filter(Boolean),
          part: !stopped && hasProgress ? currentBytes / totalBytes : undefined,
        });
      },
      foot: () => [button("All downloads", () => switchToTabHavingURI("about:downloads", true))],
    },
    notes: {
      title: "Notes",
      picture: "notes",
      find: "Find a note",
      none: "No notes yet.",
      start: async draw => library.store.listen(({ kind }) => (!kind || kind == "note") && draw()),
      rows: async search => {
        const notes = await library.store.list("note", { search });
        return notes
          .sort((a, b) => !!b.pinned - !!a.pinned)
          .map(note => () => {
            const [first, ...rest] = [note.title, ...note.text.split("\n")].map(line => line?.trim()).filter(Boolean);
            return row({
              key: note.id,
              picture: icon("notes"),
              title: first ?? "Empty note",
              note: rest.join(" ").slice(0, 200),
              act: () => gSennit.panel.write(note.id),
              menu: () => [
                item(note.pinned ? "Unpin" : "Pin", () => library.tried(library.store.change(note, { pinned: !note.pinned }))),
                item("Delete note", () => library.did("Deleted the note", library.store.remove(note))),
              ],
            });
          });
      },
      foot: () => [button("New note", () => gSennit.panel.write())],
    },
  };

  gSennit.panel = {
    now: null, // the name of what it shows
    pad: null, // the note that is open in it

    init() {
      if (gSennit.private.isOn) {
        return;
      }
      const { show, showInitially, toggle } = SidebarController;
      if (![show, showInitially, toggle].every(Boolean)) {
        throw new Error("Firefox opens its side panel in another way now"); // an update must not bring its lists back unseen
      }
      const own = { viewHistorySidebar: "history", viewBookmarksSidebar: "bookmarks" };
      SidebarController.show = function (id, ...rest) {
        if (own[id]) {
          return gSennit.panel.open(own[id]);
        }
        gSennit.panel.close(); // The sidebar of an extension takes its place.
        return show.call(this, id, ...rest);
      };
      SidebarController.showInitially = function (id, ...rest) {
        return own[id] ? gSennit.panel.open(own[id], { focus: false }) : showInitially.call(this, id, ...rest);
      };
      SidebarController.toggle = function (id, ...rest) {
        return own[id] ? gSennit.panel.toggle(own[id]) : toggle.call(this, id, ...rest);
      };
      addButton({ id: "sennit-side-panel", label: "Side panel", tooltiptext: "Bookmarks, history, downloads and notes beside the page", area: null, act: win => win.gSennit.panel.toggle() });
      this.addMenu();
      new ResizeObserver(() => this.now && this.fit()).observe(document.getElementById("tabbrowser-tabbox"));
      const again = () => {
        const name = SessionStore.getCustomWindowValue(window, KEPT);
        if (Object.hasOwn(SECTIONS, name)) {
          this.open(name, { focus: false });
        }
      };
      window.addEventListener("SSWindowRestored", again);
      const heard = () => this.now && this.fit();
      Services.prefs.addObserver(KEPT, heard);
      window.addEventListener(
        "unload",
        () => {
          Services.prefs.removeObserver(KEPT, heard);
          this.stop?.();
          this.pad?.close();
        },
        { once: true }
      );
    },

    get kept() {
      let kept = {};
      try {
        kept = JSON.parse(Services.prefs.getStringPref(KEPT, "{}"));
      } catch {} // Someone changed it by hand.
      const { side, width } = kept ?? {};
      return {
        side: ["left", "right"].includes(side) ? side : gSennit.now.edge == "right" ? "left" : "right", // away from the tabs
        width: Number.isFinite(width) ? Math.min(WIDTH.max, Math.max(WIDTH.min, width)) : WIDTH.start,
      };
    },

    keep(change) {
      Services.prefs.setStringPref(KEPT, JSON.stringify({ ...this.kept, ...change }));
    },

    // Opening and closing

    toggle(name = this.last ?? "bookmarks") {
      return this.now == name ? this.close() : this.open(name);
    },

    async open(name, { focus = true } = {}) {
      if (gSennit.private.isOn) {
        return; // It shows only what a normal window keeps.
      }
      const isNew = !this.element;
      if (isNew) {
        SidebarController.hide(); // That of an extension
      }
      this.element ??= this.build();
      this.stop?.();
      this.pad?.close();
      this.pad = this.stop = null;
      this.now = this.last = name;
      SessionStore.setCustomWindowValue(window, KEPT, name);
      const section = SECTIONS[name];
      const { element } = this;
      element.querySelector("h2").textContent = section.title;
      element.querySelectorAll(".kinds > button").forEach(one => one.setAttribute("aria-pressed", String(one.dataset.name == name)));
      this.most = AT_ONCE;
      this.field = h("input", { class: "sennit-field", type: "search", placeholder: section.find, "aria-label": section.find, oninput: () => ((this.most = AT_ONCE), this.draw()) });
      this.list = h("ul", {});
      this.none = h("p", { class: "note", role: "status", hidden: true });
      this.body.replaceChildren(this.field, h("div", { class: "rows" }, this.list, this.none), h("div", { class: "sennit-row" }, ...section.foot()));
      if (isNew) {
        document.getElementById("tabbrowser-tabbox").append(element);
      }
      this.fit();
      if (isNew && focus) {
        const x = this.kept.side == "left" ? -16 : 16;
        gSennit.byMouse ? gSennit.animate(element, [{ opacity: 0, transform: `translateX(${x}px)` }, { opacity: 1, transform: "none" }], "moderate", "out") : gSennit.fade(element);
      }
      if (focus) {
        this.field.focus();
      }
      // A file on its way tells of itself many times a second.
      const draw = () => {
        this.soon ??= setTimeout(() => {
          this.soon = null;
          this.now && this.draw();
        }, 100);
      };
      const turn = (this.opened = {});
      const stop = await section.start(draw);
      if (this.opened != turn || this.element != element || window.closed) {
        stop();
        return;
      }
      this.stop = stop;
      await this.draw();
    },

    close() {
      const { element } = this;
      if (!element) {
        return;
      }
      const inside = element.contains(document.activeElement);
      this.stop?.();
      this.pad?.close();
      this.element = this.now = this.pad = this.stop = null;
      SessionStore.deleteCustomWindowValue(window, KEPT);
      gSennit.dismiss(element);
      this.fit();
      if (inside) {
        gBrowser.selectedBrowser.focus();
      }
    },

    build() {
      const line = h("div", { class: "line", role: "separator", tabindex: 0, "aria-orientation": "vertical", "aria-label": "Width of the panel", "aria-valuemin": WIDTH.min, "aria-valuemax": WIDTH.max });
      gSennit.watchPull(line, {
        get: () => this.width,
        put: width => this.show(width),
        save: () => this.keep({ width: this.width }),
        start: WIDTH.start,
        isLeft: () => this.kept.side == "left",
      });
      this.turn = tool("layout-sidebar", "", () => this.keep({ side: this.kept.side == "left" ? "right" : "left" }));
      this.body = h("div", { class: "body" });
      const kinds = Object.entries(SECTIONS).map(([name, { title, picture }]) => tool(picture, title, () => this.open(name), { "data-name": name, "aria-pressed": "false" }));
      return h(
        "div",
        { id: "sennit-panel", role: "complementary", "aria-label": "Side panel", onkeydown: event => this.key(event), onpointerdown: () => this.hold() },
        h("div", { class: "kinds" }, ...kinds, h("span", { class: "gap" }), this.turn, tool("x", "Close the panel", () => this.close())),
        h("h2", {}),
        this.body,
        line
      );
    },

    /** The list waits while a button is pressed on it. */
    hold() {
      this.held = "pressed";
      const letGo = () => {
        for (const type of ["pointerup", "pointercancel", "dragend"]) {
          window.removeEventListener(type, letGo, true);
        }
        setTimeout(() => {
          const isLate = this.held == "late"; // After the click
          this.held = null;
          if (isLate && this.now) {
            this.draw();
          }
        });
      };
      for (const type of ["pointerup", "pointercancel", "dragend"]) {
        window.addEventListener(type, letGo, true);
      }
    },

    // Its place

    /** What it takes from the page, for others that share the room beside it. */
    get room() {
      return this.now && !gSennit.root.hasAttribute("sennit-panel-over") && !gSennit.root.hasAttribute("sennit-focus") ? this.width + 8 : 0;
    },

    show(width) {
      this.width = Math.min(WIDTH.max, Math.max(WIDTH.min, width));
      gSennit.root.style.setProperty("--panel", `${this.width}px`);
      this.element?.querySelector(".line").setAttribute("aria-valuenow", this.width);
    },

    fit() {
      const { root } = gSennit;
      const { side, width } = this.kept;
      if (!this.now) {
        root.removeAttribute("sennit-panel");
        root.removeAttribute("sennit-panel-over");
        return;
      }
      this.show(width);
      root.setAttribute("sennit-panel", side);
      const all = window.windowUtils.getBoundsWithoutFlushing(document.getElementById("tabbrowser-tabbox")).width;
      root.toggleAttribute("sennit-panel-over", all - this.width - 24 < PAGE);
      const label = `Move the panel to the ${side == "left" ? "right" : "left"}`;
      this.turn.title = label;
      this.turn.setAttribute("aria-label", label);
      this.turn.firstChild.replaceWith(icon(side == "left" ? "layout-sidebar-right" : "layout-sidebar"));
      gSennit.note.show();
    },

    // What it shows

    async draw() {
      const { now, field, list, none, element } = this;
      if (this.pad) {
        return; // The list comes back when the note is left.
      }
      if (this.held) {
        this.held = "late"; // A line that is replaced under a pressed button never hears the click.
        return;
      }
      const turn = (this.turnOf = {});
      const search = field.value.trim();
      const rows = await SECTIONS[now].rows(search);
      if (turn != this.turnOf || this.element != element) {
        return; // Someone typed on, or it shows something else.
      }
      if (this.held) {
        this.held = "late";
        return;
      }
      const key = list.contains(document.activeElement) && document.activeElement.closest("li")?.querySelector(".text")?.dataset.key;
      list.replaceChildren(...rows.slice(0, this.most).map(line => line()));
      if (rows.length > this.most) {
        list.append(h("li", {}, button("Show more", () => this.showMore())));
      }
      if (key) {
        (list.querySelector(`[data-key="${CSS.escape(key)}"]`) ?? field).focus({ preventScroll: true });
      }
      none.hidden = !!rows.length;
      none.textContent = search ? "Nothing found." : SECTIONS[now].none;
    },

    async showMore() {
      const { list } = this;
      const old = list.querySelectorAll(".text").length;
      this.most += AT_ONCE;
      await this.draw();
      list.querySelectorAll(".text")[old]?.focus({ preventScroll: true }); // The first new one
    },

    async keepForLater() {
      const page = gSennit.pickUp.pageOf(gBrowser.selectedTab);
      if (!page) {
        gSennit.say("Only web pages can be saved");
        return;
      }
      const saved = await library.tried(Bookmarks.save({ container: gBrowser.selectedTab.userContextId, ...page, space: spaces.now.id }));
      if (saved) {
        await library.did("On your reading list", Bookmarks.change(saved.bookmark, { unread: true }));
      }
    },

    /** A note to read and go on with, or an empty page. */
    write(id = "") {
      const card = { id: "", record: id };
      this.pad = gSennit.notePad({ card }, () => this.open("notes"));
      this.body.replaceChildren(...this.pad.parts);
      id ? this.pad.show(id) : this.pad.begin();
      this.pad.field.focus();
    },

    key(event) {
      const rows = [...this.element.querySelectorAll(".rows .text")];
      const at = rows.indexOf(document.activeElement);
      const inField = document.activeElement == this.field;
      if (event.key == "Escape" && !event.isComposing && !event.defaultPrevented) {
        event.preventDefault();
        gBrowser.selectedBrowser.focus();
      } else if (inField && event.key == "Enter" && !event.isComposing) {
        rows[0]?.click();
      } else if ((inField || at >= 0) && ["ArrowDown", "ArrowUp"].includes(event.key)) {
        event.preventDefault();
        (event.key == "ArrowDown" ? (rows[at + 1] ?? document.activeElement) : (rows[at - 1] ?? this.field)).focus();
      }
    },

    /** The entry in the main menu, and those of View > Sidebar */
    addMenu() {
      const main = document.createXULElement("toolbarbutton");
      main.id = "sennit-menu-panel";
      main.className = "subviewbutton";
      main.setAttribute("label", "Side panel");
      main.addEventListener("command", () => this.toggle());
      PanelMultiView.getViewNode(document, "appMenu-passwords-button").before(main);
      const menu = document.getElementById("viewSidebarMenu");
      menu.addEventListener("popupshowing", () => {
        for (const [name, { title }] of Object.entries(SECTIONS)) {
          let entry = document.getElementById(`sennit-view-${name}`);
          if (!entry) {
            entry = document.createXULElement("menuitem");
            entry.id = `sennit-view-${name}`;
            entry.setAttribute("type", "checkbox");
            entry.setAttribute("autocheck", "false");
            entry.setAttribute("label", title);
            entry.addEventListener("command", () => this.toggle(name));
          }
          entry.toggleAttribute("checked", this.now == name);
          menu.append(entry);
        }
      });
    },
  };
}
