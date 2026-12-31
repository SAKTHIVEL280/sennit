/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/* Home in one window: when it shows, and what it shows. The rules stand in docs/home.md and HomeRules.
   Behind Home is always a blank page of Firefox, so Home covers no website and no warning. */

"use strict";

{
  const { HomePictures } = ChromeUtils.importESModule("resource:///modules/sennit/HomePictures.sys.mjs");
  const { HomeRules } = ChromeUtils.importESModule("resource:///modules/sennit/HomeRules.sys.mjs");
  const { HomePage } = ChromeUtils.importESModule("resource:///modules/HomePage.sys.mjs");
  const { Spaces } = ChromeUtils.importESModule("resource:///modules/sennit/Spaces.sys.mjs");
  const { SpaceRules } = ChromeUtils.importESModule("resource:///modules/sennit/SpaceRules.sys.mjs");
  const { palette, rgb } = ChromeUtils.importESModule("resource:///modules/sennit/Color.sys.mjs");
  const { blend, pattern } = ChromeUtils.importESModule("resource:///modules/sennit/Paint.sys.mjs");
  const { h, spaces } = gSennit;

  const DARK = "(prefers-color-scheme: dark)";

  /** What can change a card although no tab or Space did. */
  const NEWS = ["sessionstore-closed-objects-changed", "wake_notification", "intl:app-locales-changed"];

  const byId = id => document.getElementById(id);

  /** Puts these elements inside. One that is there already is never taken out, so typing in it goes on. */
  const fill = (inside, parts) => {
    for (const old of [...inside.children]) {
      if (!parts.includes(old)) {
        old.remove();
      }
    }
    for (const [at, part] of parts.entries()) {
      if (inside.children[at] != part) {
        inside.insertBefore(part, inside.children[at] ?? null);
      }
    }
  };

  gSennit.home = {
    private: PrivateBrowsingUtils.isWindowPrivate(window),
    /** The tab that Home was opened over, while it is. */
    below: null,
    /** The cards on the page, by id: the element, its inside, and what it showed last. */
    boxes: new Map(),
    /** Home while a card or a slider is being dragged. It is saved when the pointer lets go. */
    draft: null,

    init() {
      // Firefox shows the title of an HTML element only inside a XUL element that names this tooltip.
      this.element = document.createXULElement("vbox");
      for (const [name, value] of Object.entries({ id: "sennit-home", role: "region", "aria-label": "Home", tabindex: -1, tooltip: "aHTMLTooltip" })) {
        this.element.setAttribute(name, value);
      }
      this.element.hidden = true;
      byId("tabbrowser-tabbox").append(this.element);
      this.private ? this.element.append(this.privateNote()) : this.build();
      // Firefox's menu, button and shortcut for Home all end here.
      BrowserCommands.home = event => event?.button != 2 && this.command(event);
      window.addEventListener("keydown", event => this.key(event), true);
      gBrowser.tabContainer.addEventListener("TabClose", event => this.closed(event));
      // Firefox gives the keyboard to the page of the tab that came. Here that is the one beneath Home.
      gBrowser.addEventListener("TabSwitchDone", () => {
        if (!this.element.hidden && document.activeElement == gBrowser.selectedBrowser) {
          this.element.focus({ focusVisible: false });
        }
      });
      const widgets = { onWidgetAdded: id => id == "home-button" && this.drawButton() };
      CustomizableUI.addListener(widgets);
      window.addEventListener("unload", () => CustomizableUI.removeListener(widgets), { once: true });
    },

    build() {
      this.grid = h("div", { class: "cards" });
      this.editButton = h("button", { onclick: event => this.edit(!this.editing, event) });
      this.page = h("div", { class: "page" }, this.grid, h("div", { class: "foot" }, this.editButton));
      this.scroller = h("div", { class: "scroller" }, this.page);
      this.element.append(this.scroller);
      this.drawEditButton();
      this.watchPointer();
      this.addShortcutItem();
      HomePictures.dropOld();
      new ResizeObserver(() => this.place()).observe(this.scroller);
      // While there is more of Home below, the way to edit it is an icon beside the cards.
      const more = () => this.page.toggleAttribute("more", this.scroller.scrollHeight - this.scroller.clientHeight - this.scroller.scrollTop > 8);
      this.scroller.addEventListener("scroll", more, { passive: true });
      const sizes = new ResizeObserver(more);
      [this.scroller, this.page].forEach(element => sizes.observe(element));
      const refresh = () => this.refresh();
      window.addEventListener("activate", refresh);
      gSennit.tellTimer(); // It may have run out while Sennit was closed.
      matchMedia(DARK).addEventListener("change", () => this.drawCards());
      for (const topic of NEWS) {
        Services.obs.addObserver(refresh, topic);
      }
      window.addEventListener(
        "unload",
        () => {
          clearTimeout(this.timer);
          for (const topic of NEWS) {
            Services.obs.removeObserver(refresh, topic);
          }
        },
        { once: true }
      );
    },

    /** The Home of this Space: its own, or the one that Spaces share. */
    get saved() {
      return this.draft ?? spaces.now.home ?? Spaces.data.home;
    },

    /** Home as it is saved, with a place for every card that this version can show. */
    settled(home = spaces.now.home ?? Spaces.data.home) {
      const copy = structuredClone(home);
      HomeRules.settle(copy.cards.filter(card => gSennit.cards[card.kind]));
      return copy;
    },

    /**
     * Changes the cards or the look of Home.
     *
     * @param {Function} change gets the saved Home and changes it
     * @returns {Function} puts this Home back as it was and returns true. Once it was changed again it returns false.
     */
    change(change) {
      this.draft = null;
      const own = spaces.now.home && spaces.now.id;
      const homeOf = data => (own ? data.spaces.find(s => s.id == own)?.home : data.home);
      const before = this.saved;
      const wanted = this.settled(); // So the gap that a removed card leaves stays.
      change(wanted);
      const after = this.settled(HomeRules.clean(wanted));
      const put = (data, home) => (own ? SpaceRules.editSpace(data, own, { home }) : (data.home = home));
      let undone = false;
      const back = Spaces.change(data => {
        put(data, after);
        return later => {
          undone = homeOf(later) == after;
          if (undone) {
            put(later, before);
          }
        };
      });
      return () => (back(), undone);
    },

    /** The shared Home for a Space that wants its own. Its cards show the same records. */
    copy: () => structuredClone(Spaces.data.home),

    get isOver() {
      return !!this.below;
    },

    /** The surface in front, in the words of the table in docs/home.md. */
    get surface() {
      if (spaces.isEmptyPage(gBrowser.selectedTab)) {
        const event = spaces.isEmpty ? "enter" : "home";
        return HomeRules.outcome(event, { here: spaces.isEmpty ? "empty" : "awake", private: this.private });
      }
      if (["about:newtab", "about:home", "about:privatebrowsing"].includes(gBrowser.currentURI.spec)) {
        const target = Services.prefs.getBoolPref("sennit.newtab.blank", false) ? "blank" : "local";
        return HomeRules.outcome("new", { private: this.private, target });
      }
      return "tabs";
    },

    /** The Home button, Alt+Home and Firefox's own menu entry. A key or a menu comes without a pointer event. */
    command(event) {
      const isCovered = spaces.sheet && spaces.isEmptyPage(gBrowser.selectedTab);
      spaces.closeForm();
      if (isCovered) {
        gURLBar.focus();
        return;
      }
      if (this.isOver) {
        this.goBack();
        return;
      }
      const site = HomePage.get(window);
      const target = isBlankPageURL(site) || site == "about:home" ? "local" : "site";
      const here = spaces.isEmpty ? "empty" : "awake";
      if (HomeRules.outcome("home", { here, private: this.private, target }) == "tab-site") {
        for (const url of site.split("|")) {
          openTrustedLinkIn(url, "tab");
        }
        return;
      }
      const tab = gBrowser.selectedTab;
      if (!spaces.isEmptyPage(tab)) {
        this.below = here == "empty" ? null : tab;
        gBrowser.selectedTab = spaces.emptyPage();
        if (event?.detail) {
          gSennit.animate(this.grid, [{ opacity: 0 }, { opacity: 1 }], "base", "fade");
        }
      }
      gURLBar.focus();
    },

    /** Shows Home, ready to be changed, from anywhere. */
    customize() {
      spaces.closeForm();
      if (!spaces.isEmptyPage(gBrowser.selectedTab)) {
        this.command();
      }
      this.edit(true);
    },

    /** Leaves Home for the page it was opened over. */
    goBack() {
      const tab = this.below;
      this.below = null;
      if (tab && !tab.closing && !tab.hidden) {
        gBrowser.selectedTab = tab;
      } else if (spaces.on) {
        spaces.switchTo(spaces.now);
      } else {
        gBrowser.selectedTab = gBrowser.visibleTabs.at(-1);
      }
    },

    /** Something was asked to close the page behind Home. Only Home over a page has anything to leave. */
    close() {
      if (HomeRules.close(this.surface, true) == "dismiss") {
        this.goBack();
      }
    },

    /** Escape leaves Home once nothing in front of it, such as a form, a menu or a text field, needs the key. */
    key(event) {
      if (event.key == "Escape" && this.dragging) {
        event.preventDefault();
        event.stopPropagation();
        this.dragging.stop();
        return;
      }
      // Firefox's F6 goes from page to page. Here the page is the blank one beneath, so Home takes its place.
      if (event.key == "F6" && !event.ctrlKey && !event.altKey && !this.element.hidden && !spaces.sheet && !this.element.contains(document.activeElement)) {
        event.preventDefault();
        event.stopPropagation();
        this.element.focus({ focusVisible: false });
        return;
      }
      const popup = () => this.element.querySelector(":popover-open") || [...document.querySelectorAll("panel, menupopup")].some(p => p.state == "open");
      if (event.key != "Escape" || spaces.sheet || popup()) {
        return;
      }
      if (this.editing && this.element.contains(event.target)) {
        event.preventDefault();
        this.edit(false);
        return;
      }
      if (!this.isOver) {
        return;
      }
      const inAddress = gURLBar.focused && !gURLBar.value && !gURLBar.view.isOpen;
      if (inAddress || !event.target.closest("input, textarea, [contenteditable]")) {
        event.preventDefault();
        this.goBack();
      }
    },

    /** For people who chose that the window closes with its last tab. */
    closed({ target: tab, detail }) {
      if (detail.adoptedBy || !Services.prefs.getBoolPref("browser.tabs.closeWindowWithLastTab")) {
        return;
      }
      setTimeout(() => {
        const elsewhere = spaces.on && spaces.tabs.some(t => t != tab && spaces.describe(t).live);
        const here = spaces.isEmpty ? "empty" : "awake";
        if (HomeRules.outcome("closed", { here, elsewhere, private: this.private, lastExit: true }) == "exit") {
          BrowserCommands.tryToCloseWindow();
        }
      });
    },

    draw() {
      const { surface } = this;
      if (!surface.startsWith("overlay")) {
        this.below = null;
      }
      this.element.hidden = surface == "tabs";
      this.cover(this.element.hidden ? null : gBrowser.selectedBrowser);
      if (!this.private) {
        this.page.hidden = !surface.endsWith("-local");
        if (this.editing && (this.element.hidden || this.page.hidden || spaces.now.id != this.editing)) {
          this.edit(false);
        }
        this.drawCards();
      }
      this.drawButton();
    },

    /**
     * Nobody sees the blank page beneath Home, so Tab and a screen reader pass it. `inert` does nothing in XUL. Hiding it
     * would be too much: Firefox gives it the keyboard when an address is opened from Home, and the next page keeps that.
     */
    cover(page) {
      this.beneath?.removeAttribute("tabindex");
      this.beneath = page;
      page?.setAttribute("tabindex", "-1");
      page ? gBrowser.tabpanels.setAttribute("aria-hidden", "true") : gBrowser.tabpanels.removeAttribute("aria-hidden");
    },

    /**
     * Which cards have nothing to say now. They keep their place in what is saved, and all are there while someone edits.
     * A new window shows no card until each knows, or everything below a late one would jump. After half a second it does.
     */
    findEmpty() {
      const empty = this.editing ? [] : this.saved.cards.map(card => [card.id, gSennit.cards[card.kind]?.isEmpty?.()]);
      this.isKnown ||= !empty.some(([, is]) => is === null);
      if (!this.isKnown && !this.grid.hasAttribute("waiting")) {
        setTimeout(() => {
          this.isKnown = true;
          this.refresh();
        }, 500);
      }
      this.grid.toggleAttribute("waiting", !this.isKnown);
      return empty.filter(([, is]) => is || is === null).map(([id]) => id);
    },

    /** Draws the cards from top to bottom. One that is there already stays the same element, with what is typed in it. */
    drawCards() {
      const home = spaces.now.home ? spaces.now.id : "";
      const hidden = this.findEmpty();
      const now = JSON.stringify([home, hidden, this.saved, spaces.now.color, spaces.now.theme, matchMedia(DARK).matches]);
      if (this.element.hidden || this.page.hidden || now == this.drawn) {
        this.refresh();
        return;
      }
      this.drawn = now;
      this.gone = String(hidden);
      const old = this.boxes;
      this.boxes = new Map();
      const all = this.settled(this.saved).cards.filter(card => gSennit.cards[card.kind]).sort(HomeRules.inOrder);
      const shown = HomeRules.without(all, hidden);
      for (const [at, card] of shown.entries()) {
        // Ids are unique within one Home only, and Spaces can have their own.
        const same = old.get(card.id)?.home == home && old.get(card.id).card.kind == card.kind;
        const box = same ? old.get(card.id) : this.makeBox(card, home);
        if (same) {
          old.delete(card.id);
        }
        box.card = card;
        this.boxes.set(card.id, box);
        const stands = card.frame == "auto" ? HomeRules.DESIGNS[this.saved.look.design].frame : card.frame;
        for (const frame of Object.keys(HomeRules.FRAMES)) {
          box.element.classList.toggle(`in-${frame}`, frame == stands);
        }
        box.element.style.setProperty("--tint", card.tint || `var(--sennit-mark-${spaces.now.color})`);
        this.drawTools(box);
        const there = this.grid.children[at];
        if (there != box.element) {
          // Moving, unlike inserting again, keeps the focus and the place in a list.
          box.element.isConnected ? this.grid.moveBefore(box.element, there) : this.grid.insertBefore(box.element, there ?? null);
        }
      }
      for (const { element, pad } of old.values()) {
        pad?.close();
        element.remove();
      }
      this.paint(this.saved.look);
      this.refresh();
      this.place();
      this.drawPanel();
    },

    makeBox(card, home) {
      const { name } = HomeRules.CARDS[card.kind];
      const inside = h("div", { class: "in" });
      const element = h(
        "section",
        { class: "card", "aria-label": name, "data-kind": card.kind },
        h("header", {}, h("h3", { class: "cut" }, name)),
        inside
      );
      return this.addTools({ card, home, name, element, inside });
    },

    /** Its colors, pattern, lettering and spacing. Text stays readable, see Color.sys.mjs. */
    paint(look) {
      const { page } = this;
      const contrast = matchMedia("(forced-colors)").matches;
      const mode = contrast ? "plain" : look.mode;
      const ink = mode == "own" && look.pattern ? (look.ink ?? 9) / 100 : 0; // Else it has the pattern of the window.
      const own = mode == "own" && !!gSennit.ground && palette(gSennit.ground.base, look.colors.map(rgb), look.strength / 100, ink, gSennit.ground);
      for (const name of this.painted ?? []) {
        page.style.removeProperty(name);
      }
      this.painted = Object.keys(own.tokens ?? {}).map(name => `--sennit-color-${name}`);
      this.painted.forEach((name, i) => page.style.setProperty(name, Object.values(own.tokens)[i]));
            const images = own ? [ink && pattern(look.pattern, own.text, ink), blend(own.ends, look)].filter(Boolean) : [];
      page.style.backgroundImage = images.join() || "none";
      page.style.setProperty("--scale", look.scale);
      page.toggleAttribute("tint", !!own);
      page.toggleAttribute("picture", mode == "picture" && !!look.picture);
      this.element.toggleAttribute("apart", !!own || (mode == "picture" && !!look.picture)); // A card of its own, as a page is
      page.toggleAttribute("narrow", look.width == "narrow");
      page.toggleAttribute("bare", !look.names);
      page.setAttribute("face", look.face);
      page.setAttribute("design", look.design);
      this.weaker = !!own && own.weaker;
      const picture = mode == "picture" && look.picture ? PathUtils.toFileURI(HomePictures.path(look.picture)) : "";
      if (this.wall?.src != picture) {
        this.wall?.remove();
        this.wall = picture ? h("img", { class: "wall", src: picture, alt: "" }) : null;
        page.prepend(...(this.wall ? [this.wall] : []));
      }
    },

    repaint() {
      if (this.page && this.saved) {
        this.paint(this.saved.look);
      }
    },

    /** Draws the cards that have something new to show, and waits for the next minute or second if one shows the time. */
    refresh() {
      clearTimeout(this.timer);
      this.timer = 0;
      if (this.element.hidden || this.page.hidden) {
        return;
      }
      if (String(this.findEmpty()) != this.gone) {
        this.drawCards();
        return;
      }
      let grew = false;
      let step = Infinity;
      for (const box of this.boxes.values()) {
        const { card, inside } = box;
        const { id, x, y, w, h: height, frame, tint, ...own } = card; // Only what is left changes the inside.
        const kind = gSennit.cards[card.kind];
        const data = kind.read(card);
        const now = JSON.stringify([own, data]);
        const every = kind.every?.(card);
        const whole = { second: 1000, minute: 60000 }[every];
        step = Math.min(step, whole ? whole - (Date.now() % whole) : every || Infinity);
        if (box.showed != now) {
          const key = inside.contains(document.activeElement) && document.activeElement.dataset.key;
          fill(inside, kind.draw(card, data, box).filter(Boolean));
          if (key && document.activeElement.dataset?.key != key) {
            inside.querySelector(`[data-key="${CSS.escape(key)}"]`)?.focus();
          }
          box.showed = now;
          grew = true;
        }
      }
      if (step < Infinity) {
        this.timer = setTimeout(() => this.refresh(), step);
      }
      if (grew) {
        this.place();
      }
    },

    get ticking() {
      return !!this.timer;
    },

    /**
     * Shows every card in its place. Home has eight columns, so a card keeps its share of the page in every window.
     * Below 560 pixels there are fewer, and cards follow each other and grow to fill them. What is saved never changes here.
     */
    place() {
      const { grid, scroller } = this;
      this.element.toggleAttribute("low", this.element.clientWidth < 760);
      const width = grid.clientWidth;
      if (!width) {
        return;
      }
      const { look } = this.saved;
      const cols = width >= 560 ? HomeRules.WIDE : width >= 400 ? 4 : 2;
      const wide = cols == HomeRules.WIDE;
      const gap = Math.min(HomeRules.DESIGNS[look.design].gap[look.gap], width < 820 ? 16 : 48);
      const boxes = [...this.boxes.values()];
      const sizes = boxes.map(({ card }) => [wide ? card.w : Math.max(2, Math.round((card.w * cols) / HomeRules.WIDE)), card.h]);
      grid.style.gap = `${gap}px`;
      grid.style.gridTemplateColumns = `repeat(${cols}, minmax(0, 1fr))`;
      grid.toggleAttribute("wide", wide);
      this.wide = wide;
      const { scrollTop } = scroller; // The first turn can be shorter than the last, which pushes the end of the page up.
      const around = 120; // The margins of the page and the line below the cards.
      // Rows stretch a little to use a tall page. A card whose words do not fit gets more rows, a list scrolls instead.
      for (let turn = 0; turn < 6; turn++) {
        let places = wide
          ? HomeRules.spread([], boxes.map(({ card: { x, y, w } }, i) => ({ x, y, w, h: sizes[i][1] })))
          : HomeRules.pack(sizes, cols, true);
        if (wide && look.fill == "grow" && !this.draft) {
          places = HomeRules.fill(places, cols); // While a card is being moved, the real gaps show.
        }
        const rows = Math.max(1, ...places.map(p => p.y + p.h));
        const room = (scroller.clientHeight - around - (rows - 1) * gap) / rows;
        // They keep their height under a card that is being dragged, or it would jump to and fro.
        const row = this.dragging?.row ?? (wide ? Math.max(56, Math.min(76, Math.floor(room))) : 56);
        this.row = row;
        grid.style.gridAutoRows = `${row}px`;
        for (const [i, p] of places.entries()) {
          boxes[i].element.style.gridArea = `${p.y + 1} / ${p.x + 1} / span ${p.h} / span ${p.w}`;
        }
        for (const [i, corners] of HomeRules.joints(places).entries()) {
          boxes[i].element.setAttribute("joined", corners.join(" "));
        }
        // All reading comes after all writing, so this lays the page out once a turn.
        const more = boxes.map(({ inside }) => {
          const end = Math.max(0, ...[...inside.children].map(part => part.offsetTop + part.offsetHeight));
          return Math.max(0, end - inside.clientHeight - 1);
        });
        if (!more.some(Boolean)) {
          break;
        }
        for (const [i, missing] of more.entries()) {
          if (missing) {
            sizes[i][1] = places[i].h + Math.ceil(missing / (row + gap));
          }
        }
      }
      scroller.scrollTop = scrollTop;
    },

    privateNote() {
      return h(
        "div",
        { class: "sennit-private" },
        h("h1", {}, "Private window"),
        h(
          "p",
          {},
          "Sennit forgets the pages, searches and logins of this window when you close it. Files you download stay. Bookmarks cannot be saved from here."
        )
      );
    },

    drawButton() {
      byId("home-button")?.setAttribute("aria-pressed", /^(empty|overlay)/.test(this.surface));
      gSennit.pickUp.drawButton();
    },
  };
}
