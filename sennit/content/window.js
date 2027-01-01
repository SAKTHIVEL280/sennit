/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/* The window controller: applies the layout to one browser window and brings hidden bars back. */

"use strict";

var gSennit = {
  /** How long the pointer rests at an edge before a bar opens, and how long it stays after. */
  OPEN_DELAY: 120,
  pointer: [-9, -9], // outside the window
  CLOSE_DELAY: 300,
  /** The same for the window buttons in the corner, which open at once. */
  CORNER_DELAY: 200,
  /** How far the corner reaches along both edges, and how deep: the frame around the page (theme.css, --page-edge). */
  CORNER: { reach: 48, depth: 8 },
  /** Where a finger may start, also over the whole screen, where Windows takes about the first 20, and how far it goes before it means the bar. */
  FINGER: { edge: 20, screen: 40, pull: 8 },
  /** How long the address shows after the page changed while its bar is hidden. */
  ADDRESS_TIME: 1600,

  root: document.documentElement,
  timers: {},

  init() {
    window.DevelopmentHelpers = { init() {} }; // Else Firefox adds "Restart (Developer)", which restarts without a question on Ctrl+Alt+R.
    ({ Shortcuts: this.Shortcuts } = ChromeUtils.importESModule("resource:///modules/sennit/Shortcuts.sys.mjs"));
    ({ Layout: this.Layout } = ChromeUtils.importESModule(
      "resource:///modules/sennit/Layout.sys.mjs"
    ));
    this.Layout = this.Layout.forWindow(() => window);
    window.addEventListener("SSWindowRestored", () => this.Layout.restore());
    window.addEventListener("unload", () => this.Layout.forget(), { once: true });
    ({ SpaceRules: this.SpaceRules } = ChromeUtils.importESModule(
      "resource:///modules/sennit/SpaceRules.sys.mjs"
    ));
    ({ tint: this.tint, css: this.css } = ChromeUtils.importESModule("resource:///modules/sennit/Color.sys.mjs"));
    const { Sleep } = ChromeUtils.importESModule("resource:///modules/sennit/Sleep.sys.mjs");
    Sleep.start();
    window.addEventListener("SSWindowRestored", () => Sleep.wakeRecent(window));
    window.addEventListener("SSWindowRestored", () => this.sayNew());
    ChromeUtils.importESModule("resource:///modules/sennit/Accounts.sys.mjs").Accounts.start();
    ({ Pages: this.Pages } = ChromeUtils.importESModule("resource:///modules/sennit/Pages.sys.mjs"));
    this.Pages.start();
    if (window.toolbar.visible === false || this.root.hasAttribute("taskbartab")) {
      return; // A small window that a website opened keeps Firefox's plain toolbar.
    }
    this.root.setAttribute("sennit", "");
    this.stopListening = this.Layout.listen(() => this.apply(true));
    window.addEventListener("resize", () => this.apply());
    window.addEventListener("unload", () => this.stopListening(), {
      once: true,
    });
    this.windowButtons = document.querySelector(
      "#nav-bar > .titlebar-buttonbox-container"
    );
    this.divider = document.getElementById("sidebar-launcher-splitter");
    this.watchDivider();
    document.getElementById("forward-button").removeAttribute("overflows"); // Back and Reload always stay.
    this.addMenu();
    this.addFindButton();
    this.reachButtons();
    this.hideFirefoxTools();
    this.private.init();
    this.addCorner();
    this.apply();
    this.watchEdges();
    this.watchEssentials();
    this.watchTabs();
    this.watchNotices();
    delayedStartupPromise.then(() => this.watchDownloads());
    this.watchAddress();
    this.address.init();
    this.home.init();
    this.spaces.init();
    this.peek.init();
    this.split.init();
    this.bookmarks.init();
    this.pickUp.init();
    this.note.init();
    this.panel.init();
    this.gestures.init();
    this.Shortcuts.addTo(window);
    window.addEventListener("unload", this.Shortcuts.listen(() => this.renewKeys()), { once: true });
    this.remind.init();
    this.missed.init();
    this.timerLine.init();
    this.day.init();
    this.focus.init();
    this.addCustomize();
    this.profiles.init();
    // The lower edge of a split page calls 127.0.0.1 "Not Secure", while the shield calls it secure.
    gBrowser.addTabsProgressListener({
      onSecurityChange: browser => browser.closest(".browserContainer")?.toggleAttribute("sennit-local", this.isLocal(browser)),
    });
    window.addEventListener("popupshowing", ({ target }) => target.localName == "menupopup" && this.tidyMenu(target));
    this.growPanels();
    window.addEventListener("popupshowing", ({ target }) => {
      if (target.id == "tab-preview-panel" && !target.sennit) {
        target.sennit = true;
        const address = target.querySelector(".tab-preview-uri");
        const clear = () => /^about:(newtab|blank|home)$/.test(address.textContent) && (address.textContent = "");
        new MutationObserver(clear).observe(address, { childList: true, characterData: true, subtree: true });
        clear();
      }
    });
    window.addEventListener("ViewShown", ({ target }) => this.tidyWords(target));
    window.addEventListener("customizationready", () => this.tidyWords(document.getElementById("customization-container")));

    // Firefox leaves the cursor in a field of the window when someone clicks beside it. On a page it goes away, and here too.
    // A form keeps the keyboard, see its tabindex, and a command may need what is typed in the address field.
    document.addEventListener("mousedown", ({ target }) => {
      const field = document.activeElement;
      const own = field == gURLBar.inputField ? gURLBar : field?.matches("#sennit-home :is(input, textarea)") && field;
      if (own && !own.contains(target) && !target.closest("toolbarbutton, button, menupopup, panel")) {
        setTimeout(() => document.activeElement == field && field.blur()); // What was clicked may take the focus itself.
      }
    });

    // Ctrl+Shift+B opens the shelf. There is no bookmarks bar (owner decision, 25 December 2026).
    BookmarkingUI.toggleBookmarksToolbar = () => this.bookmarks.toggleShelf();
    Services.prefs.setStringPref("browser.toolbars.bookmarks.visibility", "never");
    setToolbarVisibility(BookmarkingUI.toolbar, false, false, false);
    this.askFirst();
  },

  /** Puts the layout on the window. A change of place fades, everything else is immediate. */
  apply(changed = false) {
    const saved = this.Layout.get();
    if (this.spaces?.toggle) {
      this.spaces.drawToggle();
    }
    const now = this.focus.lay(this.Layout.resolve(saved, window.innerWidth));
    const key = JSON.stringify(now);
    if (key == this.applied) {
      return;
    }
    this.applied = key;
    const { hideTabs, hideBar, edge, column } = this.now ?? {};
    const stays = edge == now.edge && column == now.column;
    const glide = changed && stays && (hideTabs != now.hideTabs || hideBar != now.hideBar) && this.glide(now.hideTabs || now.hideBar ? "base" : "moderate");
    this.now = now;
    this.address.close();
    this.spaces?.leavePops?.(); // They stand beside buttons that go to another place now.
    const set = (name, value) =>
      value === false || value === ""
        ? this.root.removeAttribute(name)
        : this.root.setAttribute(name, value === true ? "" : value);
    this.showWidth(now.width);
    set("sennit-edge", now.edge);
    set("sennit-focus", now.focus ?? "");
    set("sennit-column", now.column);
    set("sennit-rail", now.rail);
    set("sennit-short", now.short);
    set("sennit-hide-tabs", now.hideTabs);
    set("sennit-hide-bar", now.hideBar);
    set("sennit-corner", now.corner);
    set("sennit-floating", now.floating);
    set("sennit-corners", now.corners == "soft" ? "" : now.corners);
    set("sennit-density", now.spacing == "comfortable" ? "" : now.spacing);
    set("sennit-essentials", now.essentials == "plain" ? "" : now.essentials);
    set("sennit-names", now.names);
    set("sennit-close", now.close == "always" ? "always" : "");

    const family = this.Layout.familyOf(now.font);
    for (const name of ["ui", "display"]) {
      family ? this.root.style.setProperty(`--sennit-font-${name}`, family) : this.root.style.removeProperty(`--sennit-font-${name}`);
    }
    this.Pages.setFont(family);

    document.getElementById("nav-bar").append(this.windowButtons); // In one column the empty bar of the tabs has its own.

    const prefs = Services.prefs;
    prefs.setBoolPref("sidebar.verticalTabs", now.side);
    if (now.side) {
      // Firefox asks one setting for all windows, in two places. Here each window answers for itself, because one can have its own side.
      const get = () => this.now.edge == "left";
      Object.defineProperty(SidebarController, "_positionStart", { configurable: true, get });
      Object.defineProperty(gBrowser.tabContainer, "_sidebarPositionStart", { configurable: true, get });
      this.Layout.isOwn || prefs.setBoolPref("sidebar.position_start", now.edge == "left");
      edge != now.edge && SidebarController.sidebarMain && SidebarController.setPosition();
      this.whenColumnReady(() => {
        SidebarController._state.launcherExpanded = !this.now.rail;
      });
    }
    for (const side of ["tabs", "bar"]) {
      this.show(side, false);
    }
    this.tell();
    this.fitButtons();
    if (edge) {
      this.address.renew(); // Not the first time, when no address is there yet. Moving the field takes the emphasis off the domain.
    }
    if (changed) {
      this.layEssentials();
      if (glide) {
        glide();
      } else if (!stays || hideTabs != now.hideTabs || hideBar != now.hideBar) {
        this.fade(document.getElementById("navigator-toolbox"));
        this.fade(now.side && !now.hideTabs && document.getElementById("sidebar-container")); // One that goes away does not come first.
      }
    }
    if (changed && !now.focus && !hideTabs && !hideBar && BrowserWindowTracker.getTopWindow() == window) {
      this.sayHidden();
    }
  },

  /** Whoever hides everything is told the way back, once and in the window they are using. */
  sayHidden() {
    const { hideTabs, hideBar } = this.now;
    if ((hideTabs || hideBar) && !this.setup?.element) {
      const edges = new Set([hideTabs && this.tabsEdge, hideBar && "top"].filter(Boolean));
      this.say(`Move to the ${[...edges].join(" or ")} edge to see the hidden bars`, () => this.Layout.set({ compact: false }));
    }
  },

  /** After an update, once and in one window. Nothing is asked of anyone before the click. */
  sayNew() {
    const SEEN = "sennit.version.seen";
    const now = Services.prefs.getStringPref("sennit.version", "").replace(/ \(.*/, ""); // without the commit
    const before = Services.prefs.getStringPref(SEEN, "");
    if (!now || now == before) {
      return;
    }
    Services.prefs.setStringPref(SEEN, now);
    before && this.say(`This is Sennit ${now}`, null, [["What’s new", () => openTrustedLinkIn(Services.prefs.getStringPref("app.update.url.details"), "tab")]]);
  },

  /** The twelve questions of the first start (setup.js), also from Settings and the Layout menu. */
  setUp({ first = false } = {}) {
    if (!this.setup) {
      Services.scriptloader.loadSubScript("chrome://browser/content/sennit/setup.js", window);
    }
    first || BrowserCommands.home();
    this.setup.open(first);
  },

  /** By itself only in a new profile, once, also when its window is closed halfway. A profile made inside Sennit has its answers already. */
  get isFirst() {
    if (PrivateBrowsingUtils.isWindowPrivate(window) || Services.prefs.getBoolPref("sennit.setup.asked", false)) {
      return false;
    }
    const { Profiles } = ChromeUtils.importESModule("resource:///modules/sennit/Profiles.sys.mjs");
    return Cc["@mozilla.org/browser/clh;1"].getService(Ci.nsIBrowserHandler).firstRunProfile && !Profiles.expected;
  },

  askFirst() {
    const { isFirst } = this;
    PrivateBrowsingUtils.isWindowPrivate(window) || Services.prefs.setBoolPref("sennit.setup.asked", true);
    isFirst && this.setUp({ first: true });
  },

  /** A window without a place of its own yet opens in the middle of the screen. Firefox puts it into the upper left corner. */
  center() {
    if (!window.toolbar.visible || Services.xulStore.hasValue(document.URL, "main-window", "screenX")) {
      return; // A small window of a page stands where the page puts it.
    }
    this.root.removeAttribute("screenX");
    this.root.removeAttribute("screenY");
    if (this.isFirst) {
      this.isSmall = this.root.getAttribute("sizemode") == "maximized"; // Firefox fills a small screen. setup.js does that after the questions.
      this.root.setAttribute("sizemode", "normal");
      this.root.setAttribute("height", Math.min(this.root.getAttribute("height"), 800)); // Firefox's 1040 would leave them half empty.
    }
    const { treeOwner } = window.docShell;
    treeOwner.QueryInterface(Ci.nsIInterfaceRequestor).getInterface(Ci.nsIAppWindow).center(null, true, false);
  },

  /** Firefox's menus with one line between two parts, and with Sennit's way of writing. */
  tidyMenu(menu) {
    let line = null, seen = false;
    for (const entry of menu.children) {
      const isLine = entry.localName == "menuseparator";
      isLine && entry.removeAttribute("sennit-double");
      if (entry.hidden || entry.collapsed || (!isLine && getComputedStyle(entry).display == "none")) {
        continue;
      }
      if (!isLine) {
        line = null;
        seen = true;
      } else if (line || !seen) {
        entry.setAttribute("sennit-double", "");
      } else {
        line = entry;
      }
    }
    line?.setAttribute("sennit-double", "");
    this.tidyWords(menu);
    if (!this.tidied.has(menu)) {
      this.tidied.add(menu);
      new MutationObserver(() => this.tidyWords(menu)).observe(menu, { attributeFilter: ["label"], subtree: true }); // Some words come late.
    }
  },

  tidied: new WeakSet(),

  /** A page of this computer, as Firefox's shield sees it. A https page with broken protection is a "secure context" too, but no local page. */
  isLocal({ securityUI, currentURI }) {
    return currentURI.schemeIs("http") && !!securityUI?.isSecureContext && !(securityUI.state & Ci.nsIWebProgressListener.STATE_IS_BROKEN);
  },

  /** The address of the page itself, also in reader view, where the browser is at about:reader?url=… */
  pageURI({ currentURI } = gBrowser.selectedBrowser) {
    const original = ReaderMode.getOriginalUrl(currentURI.spec);
    return (original && URL.parse(original)?.URI) || currentURI;
  },

  /** “Open Link in New Tab” becomes “Open link in new tab”. Names keep their capitals, also those Firefox fills in. */
  tidyWords(part) {
    if (!Services.locale.appLocaleAsBCP47.startsWith("en")) {
      return;
    }
    const names = /^(Sennit|Firefox|Mozilla|Google|Windows|Chrome|Bing|Wikipedia|Essentials|Spaces?|Home|Settings|I)$/;
    for (const entry of part.querySelectorAll("[data-l10n-id], #tabContextMenu > [id^=context_], #toolbar-context-menu > *, #paste-and-go, #customization-palette > toolbarpaletteitem")) {
      const filled = entry.getAttribute("data-l10n-args") ?? "";
      const tidy = text =>
        text
          .replace(/Overflow Menu/i, "» menu")
          .replace(/(?<=\S\s+)\p{Lu}\p{Ll}+/gu, word => (names.test(word) || filled.includes(word) ? word : word.toLowerCase()));
      const label = entry.getAttribute("label");
      if (entry.localName == "toolbarpaletteitem") {
        entry.setAttribute("title", tidy(entry.getAttribute("title") ?? "").replace(/ Space$/, " space")); // the name below a button to drag. Here a space is only a gap.
      } else if (label) {
        tidy(label) != label && entry.setAttribute("label", tidy(label));
        const letter = entry.getAttribute("accesskey");
        letter && !label.toLowerCase().includes(letter.toLowerCase()) && entry.removeAttribute("accesskey"); // Windows would write “(Q)” behind it.
      } else if (part.id == "customization-container" && entry.localName != "button" && entry.childElementCount == 0 && /overflow menu/i.test(entry.textContent)) {
        entry.textContent = entry.textContent.replace(/overflow menu/i, "» menu");
      }
    }
  },

  /** Shows a width at once. The tabs, the address above them and the page all follow it. */
  showWidth(width) {
    this.width = this.Layout.clampWidth(width);
    this.root.style.setProperty("--sennit-side", `${this.width}px`);
    this.divider.setAttribute("aria-valuenow", this.width);
    // Between the two lines of the tabs, each 24 pixels from an edge, fit so many buttons of 34 pixels or a little more.
    const steps = Math.floor((this.width - 48) / 34);
    this.root.style.setProperty("--sennit-button", `${(this.width - 48) / steps}px`);
    if (steps != this.steps) {
      this.steps = steps;
      this.root.toggleAttribute("sennit-tight", steps < 6); // No room for all seven, so "Pick up here" stays in the menu.
      this.fitButtons();
    }
  },

  /**
   * Buttons without room go behind the ». Firefox looks only when the window changes, and it counts the » itself
   * before it lets one back (CustomizableUI.sys.mjs, #moveItemsBackToTheirOrigin). So all come back first, as they do
   * around its own Customize Toolbar, and then it counts afresh.
   */
  fitButtons() {
    const bar = document.getElementById("nav-bar");
    if (!bar.hasAttribute("customizing")) {
      bar.overflowable?.handleEvent({ type: "customizationstarting" });
      bar.overflowable?.handleEvent({ type: "aftercustomization" });
    }
  },

  /** Notices stand above the page in every layout, and the page makes room for them (theme.css). */
  watchNotices() {
    const notices = document.getElementById("notifications-toolbar");
    document.getElementById("tabbrowser-tabbox").append(notices);
    new ResizeObserver(() => this.root.style.setProperty("--sennit-notice", `${notices.getBoundingClientRect().height}px`)).observe(notices);
  },

  /**
   * The button for downloads comes with the first download, so the row has to be counted again. Firefox opens the list
   * only from a bar whose box has a size (indicator.js, _getAnchorInternal). In the column that box is laid out with
   * "display: contents" and has none, and then neither a download nor a click opened anything.
   */
  watchDownloads() {
    const button = document.getElementById("downloads-button");
    const watcher = new MutationObserver(() => {
      if (!button.hidden) {
        this.fitButtons();
        watcher.takeRecords(); // Counting moves the button, which is no news.
      }
    });
    if (button) {
      watcher.observe(button, { attributeFilter: ["hidden"] });
    }
    const { getAnchor } = DownloadsButton;
    DownloadsButton.getAnchor = function () {
      const anchor = getAnchor.call(this);
      gSennit.show(gSennit.addressSide, true); // A hidden bar comes, and the open list holds it (isHeld).
      gSennit.leave(gSennit.addressSide);
      const { indicator } = DownloadsIndicatorView;
      if (anchor?.checkVisibility() || !indicator || this._customizing) {
        return anchor;
      }
      return indicator.checkVisibility() ? DownloadsIndicatorView.indicatorAnchor : document.getElementById("nav-bar-overflow-button").icon;
    };
  },

  /**
   * The line between the column and the page changes the column's width. Firefox's own divider
   * needs a flex box around it (nsSplitterFrame.cpp, IsValidParentBox) and this window is a grid.
   */
  watchDivider() {
    const { min, max, start } = this.Layout.WIDTH;
    const divider = this.divider;
    for (const [name, value] of Object.entries({
      role: "separator",
      tabindex: 0,
      "aria-orientation": "vertical",
      "aria-label": "Width of the tab column",
      "aria-valuemin": min,
      "aria-valuemax": max,
    })) {
      divider.setAttribute(name, value);
    }
    this.watchPull(divider, {
      get: () => this.width,
      put: width => this.showWidth(width),
      save: () => this.Layout.set({ width: this.width }),
      start,
      isLeft: () => document.getElementById("sidebar-container").getBoundingClientRect().left < window.innerWidth / 2,
    });
  },

  /**
   * Pulling a line changes the width beside it, and so do the arrow keys on it. A double click brings the first width back.
   * One pull, or one held key, is saved once, so it is also one step to undo.
   *
   * @param {Element} line
   * @param {object} what
   * @param {Function} what.get the width now
   * @param {Function} what.put shows another one
   * @param {Function} what.save
   * @param {number} what.start
   * @param {Function} what.isLeft whether the part that gets wider lies left of the line
   */
  watchPull(line, { get, put, save, start, isLeft }) {
    let grab = null;
    line.addEventListener("pointerdown", event => {
      if (event.button == 0) {
        grab = { x: event.clientX, width: get() };
        line.setPointerCapture(event.pointerId);
      }
    });
    line.addEventListener("mousedown", event => event.preventDefault()); // The mouse leaves no focus on it.
    line.addEventListener("pointermove", event => {
      if (grab) {
        const moved = event.clientX - grab.x;
        put(grab.width + (isLeft() ? moved : -moved));
      }
    });
    line.addEventListener("lostpointercapture", () => {
      grab = null;
      save();
    });
    line.addEventListener("dblclick", () => {
      put(start);
      save();
    });
    line.addEventListener("keydown", event => {
      const step = { ArrowLeft: -8, ArrowRight: 8 }[event.key];
      if (step) {
        event.preventDefault();
        put(get() + (isLeft() ? step : -step));
      }
    });
    line.addEventListener("keyup", save);
    line.addEventListener("blur", save);
  },

  whenColumnReady(callback) {
    SidebarController.promiseInitialized.then(() => {
      if (!window.closed && this.now.side) {
        callback();
      }
    });
  },

  // Motion. Only rows from docs/motion.md, and nothing moves after a key press.

  token(name) {
    return getComputedStyle(this.root)
      .getPropertyValue(`--sennit-${name}`)
      .trim();
  },

  animate(element, frames, duration, ease) {
    if (!element) {
      return null;
    }
    this.leaving.get(element)?.(); // It is wanted again.
    let time = parseFloat(this.token(`duration-${duration}`));
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      time = Math.min(time, 100);
      frames = frames.map(({ transform, ...rest }) => rest);
      if (!Object.keys(frames[0]).length) {
        return null;
      }
    }
    return element.animate(frames, {
      duration: time,
      easing: this.token(`ease-${ease}`),
    });
  },

  fade(element) {
    return this.animate(element, [{ opacity: 0 }, { opacity: 1 }], "fast", "fade");
  },

  /**
   * The tabs or the bar make room for the page after a click, or take it back. Everything has its new place at once and
   * glides there from the old one, together.
   *
   * @returns {Function|null} starts it, once the new places are set
   */
  glide(duration) {
    if (!this.byMouse || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return null;
    }
    const parts = ["sidebar-container", "TabsToolbar", "nav-bar", "tabbrowser-tabbox"].map(id => document.getElementById(id)).filter(part => part.checkVisibility());
    const place = part => part.getBoundingClientRect();
    const from = parts.map(place);
    this.gliding?.forEach(one => one.cancel()); // A second click in the middle of the way
    this.root.toggleAttribute("sennit-gliding", true); // Their own transitions wait.
    return () => {
      const to = parts.map(place);
      const ends = parts.map(part => getComputedStyle(part).transform.replace("none", ""));
      const moves = parts.map((part, i) => {
        const [x, y] = [from[i].left - to[i].left, from[i].top - to[i].top];
        const isLeaving = !i && this.now.hideTabs; // The tabs go straight out, although their place out of sight begins lower.
        const end = `${isLeaving ? `translate(0, ${y}px) ` : ""}${ends[i]}`;
        part.classList.toggle("sennit-glides", !!(x || y));
        return (x || y) && this.animate(part, [{ transform: `translate(${x}px, ${y}px) ${ends[i]}` }, { transform: end || "none" }], duration, "out");
      });
      // The tabs can begin lower than before and still end at the bottom. So the row of Spaces there stays at its height.
      const lower = parts[0].id == "sidebar-container" && from[0].top - to[0].top;
      const row = this.spaces?.row;
      if (lower && row?.checkVisibility()) {
        moves.push(this.animate(row, [{ transform: `translateY(${-lower}px)` }, { transform: `translateY(${this.now.hideTabs ? -lower : 0}px)` }], duration, "out"));
      }
      // Firefox draws the address in a layer of its own, so it does not move with its bar and has to go the same way.
      const bar = document.getElementById("nav-bar");
      const at = parts.indexOf(bar);
      const field = document.getElementById("urlbar");
      if (moves[at] && field.matches(":popover-open")) {
        const [x, y] = [from[at].left - to[at].left, from[at].top - to[at].top];
        const { m41, m42 } = new DOMMatrix(ends[at]).multiply(new DOMMatrix(getComputedStyle(bar.closest("#navigator-toolbox")).transform));
        moves.push(this.animate(field, [{ transform: `translate(${m41 + x}px, ${m42 + y}px)` }, { transform: `translate(${m41}px, ${m42}px)` }], duration, "out"));
      }
      const now = (this.gliding = moves.filter(Boolean));
      Promise.allSettled(now.map(one => one.finished)).then(() => {
        if (this.gliding == now) {
          this.root.removeAttribute("sennit-gliding");
          parts.forEach(part => part.classList.remove("sennit-glides"));
        }
      });
    };
  },

  /** What opens at a click grows from that place. After a key it only fades. */
  arrive(element, duration = "base") {
    if (!element || !this.byMouse) {
      return this.fade(element);
    }
    const { left, top, width, height } = element.getBoundingClientRect();
    const [x, y] = [this.pressedAt[0] - left - width / 2, this.pressedAt[1] - top - height / 2].map(way => way * 0.04);
    return this.animate(element, [{ opacity: 0, transform: `translate(${x}px, ${y}px) scale(0.96)` }, { opacity: 1, transform: "none" }], duration, "out");
  },

  leaving: new WeakMap(),

  /** What a click closes fades away. It is closed at once, just as if it were gone. After a key it is gone. */
  dismiss(element, frames = [{ opacity: 1 }, { opacity: 0 }], duration = "fast", ease = "fade") {
    const going = element?.isConnected && this.byMouse && this.animate(element, frames, duration, ease);
    if (!going) {
      element?.remove();
      return;
    }
    if (element.contains(document.activeElement)) {
      const quiet = event => event.stopImmediatePropagation(); // A field that is taken away saves nothing.
      const told = ["change", "blur", "focusout"];
      told.forEach(type => element.addEventListener(type, quiet, true));
      Services.focus.clearFocus(window);
      told.forEach(type => element.removeEventListener(type, quiet, true));
    }
    element.toggleAttribute("sennit-leaving", true); // Not inert, which means that a form is saved.
    const stay = () => {
      this.leaving.delete(element);
      going.onfinish = null;
      going.cancel();
      element.removeAttribute("sennit-leaving");
    };
    this.leaving.set(element, stay);
    going.onfinish = () => {
      element.remove();
      stay();
    };
  },

  /** The same for Firefox's own panels, which have their animation in theme.css. What comes by pointing alone has no click. */
  growPanels() {
    const grows = panel => this.byMouse && panel.matches(':is([type="arrow"], .animatable-menupopup):not([id$="preview-panel"])');
    window.addEventListener("popupshowing", ({ target }) => target.toggleAttribute("sennit-grow", grows(target)), true);
    // Now it has its place, and nobody has seen it yet.
    window.addEventListener("popuppositioned", ({ target }) => {
      if (target.hasAttribute("sennit-grow")) {
        target.style.transformOrigin = ""; // It starts smaller around its middle, so only the middle is where it will be.
        const { left, top, width, height } = target.getBoundingClientRect();
        const [x, y] = [this.pressedAt[0] - left - width / 2, this.pressedAt[1] - top - height / 2];
        target.style.transformOrigin = `calc(50% + ${x}px) calc(50% + ${y}px)`;
      }
    }, true);
  },

  /** A whole screen, or a message. It comes up a little. */
  rise(element, always = this.byMouse) {
    return always ? this.animate(element, [{ opacity: 0, transform: "translateY(8px)" }, { opacity: 1, transform: "none" }], "base", "out") : this.fade(element);
  },

  /** Tabs make room for a new one and close the gap of an old one. Firefox would do it by their width, frame by frame. */
  watchTabs() {
    const firefoxMoves = on => (window.gReduceMotionOverride = on ? undefined : true); // Undefined asks Windows.
    firefoxMoves(false);
    // Only while a tab is dragged, Firefox moves the others.
    window.addEventListener("dragstart", () => firefoxMoves(true), true);
    window.addEventListener("dragend", () => firefoxMoves(false), true);
    window.addEventListener("keydown", () => (this.pressed = 0), true);
    window.addEventListener("mousedown", event => {
      this.pressed = Date.now();
      this.pressedAt = [event.screenX - window.mozInnerScreenX, event.screenY - window.mozInnerScreenY]; // A page counts from its own corner.
      this.places = this.tabPlaces(); // Now, because Firefox lays out the row before it tells of a new tab.
      firefoxMoves(false); // A tab that left for another window never tells its end.
    }, true);
    for (const name of ["TabOpen", "TabClose", "TabGroupExpand", "TabGroupCollapse"]) {
      gBrowser.tabContainer.addEventListener(name, event => this.slideTabs(event.target));
    }
  },

  /** Firefox writes a key into its menus and tooltips once per window. After a change it has to do that again. */
  renewKeys() {
    for (const root of [document, document.getElementById("appMenu-viewCache")?.content].filter(Boolean)) {
      root.querySelectorAll("[added-shortcuts]").forEach(view => view.removeAttribute("added-shortcuts"));
      root.querySelectorAll("toolbarbutton[shortcut]").forEach(button => button.removeAttribute("shortcut"));
    }
    DynamicShortcutTooltip.cache.clear();
  },

  /** The key of a command as people can have changed it, such as "(Ctrl+D)", or nothing. */
  keyFor(id) {
    const key = this.Shortcuts.text(window, id);
    return key && `(${key})`;
  },

  get saveHint() {
    const key = this.Shortcuts.text(window, "addBookmarkAsKb");
    return key ? `Press ${key} on a page to save it.` : "The star in the address saves a page.";
  },

  /** Whether a click just now is the reason for what happens. */
  get byMouse() {
    return Date.now() - (this.pressed ?? 0) < 1000;
  },

  /** The tabs in view, the names of their groups and the button after them, with their places when they were last drawn. */
  tabPlaces(measure = element => window.windowUtils.getBoundsWithoutFlushing(element)) {
    const strip = measure(gBrowser.tabContainer);
    return new Map(
      [...gBrowser.visibleTabs, ...gBrowser.tabGroups.map(group => group.querySelector(".tab-group-label-container")), document.getElementById("tabbrowser-arrowscrollbox-periphery")]
        .map(element => [element, measure(element)])
        .filter(([, r]) => r.width && r.right > strip.left && r.left < strip.right && r.bottom > strip.top && r.top < strip.bottom)
    );
  },

  slideTabs(changed) {
    if (!this.byMouse || this.sliding) {
      return;
    }
    this.sliding = true;
    requestAnimationFrame(() => {
      this.sliding = false;
      this.slideFrom(this.places, changed);
    });
  },

  /**
   * @param {Map} before where each tab comes from
   * @param {Element} [changed] the new tab, or the group that opened
   */
  slideFrom(before, changed) {
    this.slides?.forEach(slide => slide?.cancel());
    this.slides = [];
    this.places = this.tabPlaces(e => e.getBoundingClientRect());
    for (const [element, now] of this.places) {
      const old = before.get(element);
      const [x, y] = old ? [old.left - now.left, old.top - now.top] : [0, 0];
      if (x || y) {
        this.slides.push(this.animate(element, [{ transform: `translate(${x}px, ${y}px)` }, { transform: "none" }], "base", "out"));
      } else if (element == changed || (!old && changed?.tabs?.includes(element))) {
        this.slides.push(this.animate(element, [{ opacity: 0 }, { opacity: 1 }], "base", "out"));
      }
    }
  },

  /** The tabs of another Space come from its side. Essentials belong to every Space and stay. */
  slideSpace(forward) {
    if (!this.byMouse) {
      return;
    }
    if (this.home.element?.checkVisibility()) {
      this.animate(this.home.grid, [{ opacity: 0 }, { opacity: 1 }], "base", "fade");
    }
    const x = forward == window.RTL_UI ? -16 : 16;
    for (const element of this.tabPlaces(e => e.getBoundingClientRect()).keys()) {
      if (!element.pinned && element.localName == "tab") {
        this.animate(element, [{ opacity: 0, transform: `translateX(${x}px)` }, { opacity: 1, transform: "none" }], "moderate", "in-out");
      }
    }
  },

  // Compact mode. A hidden bar slides over the page, which never moves.

  /** @returns {Element[]} what a hidden "tabs" or "bar" consists of */
  parts(side) {
    if (side == "tabs") {
      return [
        document.getElementById(
          this.now.side ? "sidebar-container" : "TabsToolbar"
        ),
        ...(this.now.column ? [document.getElementById("nav-bar")] : []),
        ...(this.now.corner && this.now.edge == "right" ? [document.getElementById("TabsToolbar")] : []), // the buttons above it
      ];
    }
    return [document.getElementById(this.now.column ? "TabsToolbar" : "nav-bar")];
  },

  isHidden(side) {
    return side == "tabs" ? this.now.hideTabs : this.now.hideBar || this.now.corner == "line";
  },

  isShown(side) {
    return this.root.hasAttribute(`sennit-show-${side}`);
  },

  /** The bar that holds the address and the prompts. */
  get addressSide() {
    return this.now.column ? "tabs" : "bar";
  },

  show(side, on) {
    clearTimeout(this.timers[side]);
    const was = this.isShown(side);
    this.root.toggleAttribute(
      `sennit-show-${side}`,
      on && this.isHidden(side)
    );
    was != this.isShown(side) && this.slideAddress();
  },

  /** Firefox draws the address in a layer of its own, so it does not move with a bar that slides (theme.css, --bar-move). It goes the same way at the same time. */
  slideAddress() {
    this.addressMove?.cancel();
    const parts = ["nav-bar", "navigator-toolbox"].map(id => document.getElementById(id));
    const slide = parts.flatMap(part => part.getAnimations()).find(one => one.transitionProperty == "transform");
    if (!slide || gURLBar.focused || this.address.isOpen || gURLBar.getAnimations().length) {
      return; // With only the tabs on top hidden, the address has its own transition.
    }
    const { duration } = slide.effect.getTiming();
    const now = slide.currentTime; // The other bar may come or leave in the middle of the way.
    const at = time => {
      slide.currentTime = time;
      return getComputedStyle(slide.effect.target).transform;
    };
    const to = at(duration * 0.9999);
    const from = at(0);
    slide.currentTime = now;
    this.addressMove = gURLBar.animate([{ transform: from, opacity: 1 }, { transform: to, opacity: 1 }], { duration, easing: this.token("ease-out") });
    this.addressMove.currentTime = now;
  },

  /** A bar stays while someone uses it: focus, an open menu, a prompt or a dragged tab. */
  isHeld(side) {
    const parts = this.parts(side);
    if (!this.address.isOpen && parts.some(p => p?.contains(document.activeElement))) {
      return true;
    }
    if (gBrowser.tabContainer.hasAttribute("movingtab")) {
      return true;
    }
    if (side == this.addressSide && this.needsAnswer) {
      return true;
    }
    return [...document.querySelectorAll("panel, menupopup")].some(
      popup =>
        (popup.state == "open" || popup.state == "showing") &&
        parts.some(
          p =>
            p?.contains(popup) ||
            p?.contains(popup.anchorNode) ||
            p?.contains(popup.triggerNode)
        )
    );
  },

  /** A permission prompt or another question that waits for an answer. */
  get needsAnswer() {
    return PopupNotifications.isPanelOpen;
  },

  /** Closes a bar after a wait, unless it is in use. Then it asks again. */
  leave(side, wait = side == "bar" && this.now.corner ? this.CORNER_DELAY : this.CLOSE_DELAY) {
    clearTimeout(this.timers[side]);
    this.timers[side] = setTimeout(() => {
      if (this.isHeld(side) || this.pointerIn(side)) {
        this.leave(side);
      } else {
        this.show(side, false);
      }
    }, wait);
  },

  /** Asks for the place, because :hover does not notice a bar that slides under a pointer that is held still. */
  pointerIn(side) {
    const [x, y] = this.pointer;
    if (side == "bar" && this.now.corner == "line" && this.inCorner(x, y)) {
      return true;
    }
    // The way from the top edge to the bar leads over the tabs, if they stand there.
    const way = side == "bar" && this.now.edge == "top" ? [document.getElementById("TabsToolbar")] : [];
    return [...this.parts(side), ...way].some(part => {
      const box = part?.getBoundingClientRect();
      return (!this.finger && part?.matches(":hover")) || (box && x >= box.left && x < box.right && y >= box.top && y < box.bottom);
    });
  },

  /** Where the tabs are on the screen. A right-to-left window is mirrored. */
  get tabsEdge() {
    const { edge, side } = this.now;
    return side && this.root.matches(":-moz-locale-dir(rtl)") ? { left: "right", right: "left" }[edge] : edge;
  },

  /** Only the frame around the page belongs to the corner, never the page (owner decision, 26 December 2026). In full screen there is no frame, only the edge. */
  inCorner(x, y) {
    const { reach, depth } = this.CORNER;
    const deep = this.root.hasAttribute("inFullscreen") ? 1 : depth;
    const across = window.RTL_UI ? x : window.innerWidth - 1 - x;
    return across >= 0 && y >= 0 && across < reach && y < reach && (across < deep || y < deep);
  },

  /**
   * @param {number} [reach] how wide the edges are for a finger, which cannot rest on the last pixel
   * @returns {string} the bar whose edge the pointer touches, or an empty text
   */
  edgeAt(x, y, reach = 0) {
    if (this.now.corner == "line" && this.inCorner(x, y)) {
      return "bar";
    }
    // Around a window that is not maximized Windows takes the pointer for changing its size, 8 px deep at the top.
    const loose = window.windowState == window.STATE_NORMAL;
    const near = {
      top: y <= Math.max(reach, loose ? 12 : 1),
      bottom: y >= window.innerHeight - Math.max(reach, 2),
      left: x <= Math.max(reach, loose ? 5 : 1),
      right: x >= window.innerWidth - Math.max(reach, 2),
    };
    if (this.now.hideTabs && near[this.tabsEdge]) {
      return "tabs";
    }
    if (this.now.hideBar && near.top) {
      return "bar";
    }
    return "";
  },

  watchEdges() {
    let waiting = "";
    const inside = {};
    const open = (x, y) => {
      this.pointer = [x, y];
      for (const bar of ["tabs", "bar"]) {
        const now = this.isShown(bar) && this.pointerIn(bar);
        if (inside[bar] && !now) {
          this.leave(bar); // The whole wait begins when the pointer leaves.
        }
        inside[bar] = now;
      }
      const side = this.edgeAt(x, y);
      if (side == waiting) {
        return;
      }
      waiting = side;
      clearTimeout(this.timers.open);
      const come = () => {
        this.show(side, true);
        this.leave(side);
      };
      if (side == "bar" && this.now.corner) {
        come(); // A click thrown into the corner follows at once, and is Close.
      } else if (side) {
        this.timers.open = setTimeout(come, this.OPEN_DELAY);
      }
    };
    window.addEventListener("mousemove", e => {
      this.finger &&= e.mozInputSource != MouseEvent.MOZ_SOURCE_MOUSE;
      open(e.clientX, e.clientY);
    }, true);
    this.watchFinger(open);
    window.addEventListener("dragover", e => open(e.clientX, e.clientY), true);
    this.root.addEventListener("mouseleave", ({ clientX, clientY }) => {
      const inside = clientX >= 0 && clientY >= 0 && clientX < window.innerWidth && clientY < window.innerHeight; // on the edge that Windows takes
      inside ? open(clientX, clientY) : open(-9, -9);
    });
    // Alt opens the menus, which are part of the hidden bar when everything is on top. They take no focus.
    window.addEventListener("DOMMenuBarActive", () => {
      for (const side of ["tabs", "bar"]) {
        if (this.isHidden(side) && !this.now.side) {
          this.show(side, true);
        }
      }
    });
    window.addEventListener("DOMMenuBarInactive", () => ["tabs", "bar"].forEach(side => this.leave(side)));
    // The keyboard brings a hidden bar back as soon as the focus enters it.
    window.addEventListener(
      "focusin",
      e => {
        for (const side of ["tabs", "bar"]) {
          if (
            this.isHidden(side) &&
            !this.address.isOpen &&
            this.parts(side).some(p => p?.contains(e.target))
          ) {
            this.show(side, true);
            this.leave(side);
          }
        }
      },
      true
    );
  },

  /** A finger pulls a hidden bar in from its edge. It stays until something else is touched, because a finger does not hover. */
  watchFinger(open) {
    let pull = null;
    window.addEventListener("pointerdown", ({ pointerType, clientX: x, clientY: y }) => {
      pull = null;
      this.finger = pointerType != "mouse";
      if (this.finger) {
        open(x, y);
        clearTimeout(this.timers.open); // Resting at the edge is for a pointer.
        ["tabs", "bar"].filter(bar => this.isShown(bar) && !this.pointerIn(bar)).forEach(bar => this.leave(bar));
        const isWindow = window.windowState == window.STATE_NORMAL;
        pull = { side: this.edgeAt(x, y, isWindow ? this.FINGER.edge : this.FINGER.screen), x, y };
      }
    }, true);
    window.addEventListener("pointermove", ({ clientX, clientY }) => {
      if (!pull?.side || this.isShown(pull.side)) {
        return;
      }
      const { side } = pull;
      const [x, y] = [clientX - pull.x, clientY - pull.y];
      const edge = side == "tabs" ? this.tabsEdge : "top";
      const inward = { left: x, right: -x, top: y, bottom: -y }[edge];
      const along = Math.abs(edge == "left" || edge == "right" ? y : x);
      if (inward >= this.FINGER.pull && inward > along) {
        pull = null;
        this.show(side, true);
      } else if (along >= this.FINGER.pull) {
        pull = null; // It scrolls.
      }
    }, true);
  },

  /** The curved line that stands for the window buttons, and what tells Windows that these are away (theme.css). */
  addCorner() {
    const { h } = this;
    const [line, rect] = ["svg", "rect"].map(name => document.createElementNS("http://www.w3.org/2000/svg", name));
    line.append(rect);
    document.body.append(h("div", { id: "sennit-corner", "aria-hidden": "true" }, line), h("div", { id: "sennit-away", "aria-hidden": "true" }, h("i"), h("i"), h("i")));
    this.watchNotes();
  },

  /** What nobody can know by themselves is told once: when it is true, the words, and a second answer. */
  TOLD: {
    corner: {
      due: gSennit => gSennit.now.corner == "line",
      words: ["The window buttons are in this corner.", " Go to the curved line, or throw the pointer into the corner."],
      answers: [["told", "Got it"], ["strip", "Always show them", { buttons: "strip" }]],
    },
    motion: {
      due: gSennit => gSennit.Layout.get().motion == "windows" && gSennit.stillness.matches,
      words: ["Sennit is standing still.", " Windows shows no animations on this computer, so Sennit does not either."],
      answers: [["move", "Let Sennit move", { motion: "full" }], ["told", "Keep it still"]],
    },
  },
  stillness: matchMedia("(prefers-reduced-motion: reduce)"),

  watchNotes() {
    const tell = () => this.tell();
    const prefs = Object.keys(this.TOLD).map(name => `sennit.${name}.told`);
    prefs.forEach(pref => Services.prefs.addObserver(pref, tell));
    this.stillness.addEventListener("change", tell);
    window.addEventListener("unload", () => prefs.forEach(pref => Services.prefs.removeObserver(pref, tell)), { once: true });
  },

  /** A note stays until it is answered, in one window for all. The next one waits for that. */
  tell() {
    const { h } = this;
    const { button } = this.controls;
    const isTold = name => Services.prefs.getBoolPref(`sennit.${name}.told`, false);
    const name = this.now.focus || this.setup?.element ? null : Object.keys(this.TOLD).find(one => !isTold(one) && this.TOLD[one].due(this));
    const id = `sennit-${name}-note`;
    const old = document.querySelector(".sennit-told:not([sennit-leaving])");
    if (old?.id == id) {
      return;
    }
    this.dismiss(old);
    if (!name) {
      return;
    }
    const { words: [first, rest], answers } = this.TOLD[name];
    const answer = change => {
      Services.prefs.setBoolPref(`sennit.${name}.told`, true);
      if (change) {
        this.Layout.set(change);
      }
    };
    const note = h(
      "div",
      { id, class: "sennit-pop sennit-told", role: "status", onkeydown: event => event.key == "Escape" && answer() },
      h("p", {}, h("b", {}, first), rest),
      h("div", { class: "sennit-row" }, ...answers.map(([key, text, change], at) => button(key, text, () => answer(change), { class: `sennit-button${at ? "" : " main"}` })))
    );
    document.getElementById("tabbrowser-tabbox").append(note);
    this.fade(note);
  },

  /** While the address is hidden, it appears whenever the page changes to another site or tab. */
  watchAddress() {
    let last = "";
    const come = () => {
      const side = this.addressSide;
      clearTimeout(this.timers.address);
      // The bar comes over the top of the tabs. It waits while the pointer is there, or the next click would be one on Back.
      const inTheWay = side == "bar" && this.now.side && !this.isShown(side) && this.isShown("tabs") && this.pointerIn("tabs") && this.pointer[1] < document.getElementById("navigator-toolbox").offsetHeight;
      if (inTheWay) {
        this.timers.address = setTimeout(come, this.OPEN_DELAY);
        return;
      }
      this.show(side, true);
      this.leave(side, this.ADDRESS_TIME);
    };
    const changed = () => {
      let host = "";
      try {
        host = gBrowser.currentURI.host;
      } catch (e) {
        host = gBrowser.currentURI.spec;
      }
      const key = gBrowser.selectedTab.linkedPanel + host;
      if (key != last && last && this.isHidden(this.addressSide)) {
        come();
      }
      last = key;
    };
    const listener = {
      onLocationChange(progress) {
        if (progress.isTopLevel) {
          changed();
        }
      },
    };
    gBrowser.addProgressListener(listener);
    window.addEventListener(
      "unload",
      () => gBrowser.removeProgressListener(listener),
      { once: true }
    );
    // A prompt brings the address with it and keeps it until it is answered. So does a window of a button in it, such as the one
    // for translating, and that button stays with it: without the button Firefox would close the window at once.
    const bar = document.getElementById("nav-bar");
    const actions = document.getElementById("page-action-buttons");
    window.addEventListener("popupshowing", ({ target }) => {
      const own = target.localName == "panel" && actions.contains(target.anchorNode);
      if (own) {
        bar.setAttribute("sennit-answers", target.id);
      }
      if ((own || target == PopupNotifications.panel) && this.isHidden(this.addressSide)) {
        this.show(this.addressSide, true);
        this.leave(this.addressSide);
      }
    });
    window.addEventListener("popuphidden", ({ target }) => target.id && bar.getAttribute("sennit-answers") == target.id && bar.removeAttribute("sennit-answers"));
  },

  /** Firefox lists its panels below the tabs. They stay in View > Sidebar, and Spaces stand there. */
  async hideFirefoxTools() {
    await customElements.whenDefined("sidebar-main"); // before the first paint
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(
      ".buttons-wrapper, #sidebar-tools-and-extensions-splitter { display: none } .wrapper { width: 100% !important }"
    );
    document.querySelector("sidebar-main").shadowRoot.adoptedStyleSheets.push(sheet);
  },

  /**
   * In one column the box around the buttons is `display: contents`. Firefox takes that for a hidden box, and the keyboard
   * would skip everything in it.
   */
  reachButtons() {
    const bar = document.getElementById("nav-bar");
    const { filter } = ToolbarKeyboardNavigator._getWalker(bar);
    bar._toolbarKeyNavWalker = document.createTreeWalker(bar, NodeFilter.SHOW_ELEMENT, node =>
      getComputedStyle(node).display == "contents" ? NodeFilter.FILTER_SKIP : filter(node)
    );
  },

  /** Search all tabs, beside New tab. Firefox's own list opens from it. */
  addFindButton() {
    for (const id of ["tabs-newtab-button", "vertical-tabs-newtab-button"]) {
      const button = document.createXULElement("toolbarbutton");
      button.className = "sennit-find toolbarbutton-1";
      button.setAttribute("aria-label", "Search all tabs");
      button.setAttribute("tooltiptext", "Search all tabs");
      button.addEventListener("command", () =>
        gURLBar.search("% ", { searchModeEntry: "tabmenu" })
      );
      document.getElementById(id).after(button);
    }
  },

  // Essentials fill their rows, see SpaceRules.rows.

  layEssentials() {
    const tabs = gBrowser.tabs.filter(t => t.pinned && !t.hidden);
    const spans = this.SpaceRules.rows(tabs.length);
    tabs.forEach((tab, i) => {
      tab.style.gridColumn = `span ${spans[i]}`;
      tab.toggleAttribute("sennit-wide", spans[i] >= 6); // Room for a name.
    });
    this.colorEssentials(tabs);
  },

  /** The color of each site's icon goes into the gray tile, as strong as the name stays readable on it. */
  async colorEssentials(tabs) {
    if (this.now.essentials != "site") {
      return;
    }
    for (const tab of tabs) {
      await this.colorTile(tab, gBrowser.getIcon(tab));
    }
  },

  async colorTile(element, address) {
    const color = await this.siteColor(address);
    const mixed = color && this.essentialColor && this.tint(this.essentialColor, [color], 0.24);
    for (const part of ["frame", "hover", "text"]) {
      mixed ? element.style.setProperty(`--sennit-site-${part}`, this.css(mixed[part])) : element.style.removeProperty(`--sennit-site-${part}`);
    }
  },

  /** @returns {Promise<?number[]>} the middle of an icon's colors. Null for black, white and gray, and for colors that make gray together. */
  async siteColor(address) {
    const picture = new Image();
    picture.src = address ?? "";
    try {
      await picture.decode();
    } catch (e) {
      return null; // No icon, or a broken one.
    }
    const size = 16;
    const drawing = new OffscreenCanvas(size, size).getContext("2d");
    drawing.drawImage(picture, 0, 0, size, size);
    const { data } = drawing.getImageData(0, 0, size, size);
    const sum = [0, 0, 0];
    let [all, drawn, strong] = [0, 0, 0];
    const strength = dot => (Math.max(...dot) - Math.min(...dot)) / 255;
    for (let i = 0; i < data.length; i += 4) {
      const dot = [data[i], data[i + 1], data[i + 2]];
      const solid = data[i + 3] / 255;
      const colorful = solid * strength(dot);
      dot.forEach((value, n) => (sum[n] += value * colorful));
      all += colorful;
      drawn += solid;
      strong += colorful * strength(dot);
    }
    const middle = sum.map(value => value / all);
    return all > drawn * 0.05 && strength(middle) > (strong / all) * 0.5 ? middle : null;
  },

  watchEssentials() {
    for (const event of ["TabPinned", "TabUnpinned", "TabClose", "TabShow", "TabHide", "TabMove"]) {
      gBrowser.tabContainer.addEventListener(event, e => {
        if (event == "TabUnpinned") {
          e.target.style.gridColumn = "";
          e.target.removeAttribute("sennit-wide");
        }
        setTimeout(() => this.layEssentials());
      });
    }
    gBrowser.tabContainer.addEventListener("TabAttrModified", e => {
      if (e.target.pinned && e.detail.changed.includes("image")) {
        this.colorEssentials([e.target]);
      }
    });
    this.layEssentials();
  },

  // View > Layout

  /**
   * Above Settings in the main menu, whose window Firefox builds when it is first needed. Firefox's own panel for
   * its sidebar opens Sennit's instead, and its Restore Defaults leaves the layout alone.
   */
  addCustomize() {
    const settings = PanelMultiView.getViewNode(document, "appMenu-settings-button");
    const button = document.createXULElement("toolbarbutton");
    button.id = "sennit-menu-customize";
    button.className = "subviewbutton";
    button.setAttribute("label", "Customize");
    button.addEventListener("command", () => this.customize.open());
    settings.before(button);
    const strip = document.getElementById("toolbar-context-customize-sidebar");
    strip.removeAttribute("data-l10n-id");
    strip.setAttribute("label", "Customize");
    const { show } = SidebarController;
    SidebarController.show = function (id, ...rest) {
      return id == "viewCustomizeSidebar" ? gSennit.customize.open() : show.call(this, id, ...rest);
    };
    document.getElementById("navigator-toolbox").addEventListener("aftercustomization", () => {
      this.applied = null;
      this.apply();
    });
  },

  addMenu() {
    const menu = document.createXULElement("menu");
    menu.id = "sennit-layout-menu";
    menu.setAttribute("label", "Layout");
    menu.setAttribute("accesskey", "L");
    const popup = document.createXULElement("menupopup");
    popup.addEventListener("popupshowing", e => {
      if (e.target == popup) {
        this.fillMenu(popup);
      }
    });
    menu.append(popup);
    document.getElementById("view-menu").menupopup.prepend(menu);
  },

  fillMenu(popup) {
    const layout = this.Layout.get();
    const side = layout.edge == "left" || layout.edge == "right";
    const item = (label, act, { type = "", checked = false, disabled = false } = {}) => {
      const element = document.createXULElement("menuitem");
      element.setAttribute("label", label);
      if (type) {
        element.setAttribute("type", type);
        element.toggleAttribute("checked", checked);
      }
      element.disabled = disabled;
      element.addEventListener("command", act);
      return element;
    };
    const { isOwn } = this.Layout;
    popup.replaceChildren(
      item("Only in this window", () => this.Layout.setOwn(!isOwn), { type: "checkbox", checked: isOwn }),
      document.createXULElement("menuseparator")
    );
    for (const [name, label, values] of this.Layout.MENU) {
      const menu = document.createXULElement("menu");
      menu.setAttribute("label", label);
      menu.disabled = (name == "address" && !side) || (name == "buttons" && !(side && layout.address == "column"));
      const inner = document.createXULElement("menupopup");
      for (const [value, text] of Object.entries(values)) {
        const impossible =
          (value == "titles" && side && layout.address == "column") || (isOwn && name == "edge" && ["left", "right"].includes(value) != side);
        inner.append(
          item(text, () => this.Layout.set({ [name]: value }), {
            type: "radio",
            checked: layout[name] == value,
            disabled: impossible,
          })
        );
      }
      menu.append(inner);
      popup.append(menu);
    }
    popup.append(
      item("Compact mode", () => this.Layout.set({ compact: !layout.compact }), {
        type: "checkbox",
        checked: layout.compact,
      }),
      document.createXULElement("menuseparator"),
      item("Undo layout change", () => this.Layout.undo(), {
        disabled: !this.Layout.canUndo,
      }),
      item("Reset layout", () => this.say("The layout is reset", this.resetLayout())),
      document.createXULElement("menuseparator"),
      item("Set up Sennit again", () => this.setUp(), { disabled: PrivateBrowsingUtils.isWindowPrivate(window) })
    );
  },

  /**
   * Also brings back buttons that someone took off the toolbar, or moved.
   *
   * @returns {Function} the way back
   */
  resetLayout() {
    const areas = CustomizableUI.areas.filter(area => CustomizableUI.getAreaType(area) == "toolbar");
    const before = CustomizableUI.inDefaultState ? [] : areas.map(area => [area, CustomizableUI.getWidgetIdsInArea(area)]);
    const undoLayout = this.Layout.reset();
    if (before.length) {
      CustomizableUI.reset();
    }
    return () => {
      undoLayout(); // Not a change of its own, or the next Undo would bring the reset back.
      for (const [area, buttons] of before) {
        const gone = CustomizableUI.getWidgetIdsInArea(area).filter(id => !buttons.includes(id));
        gone.filter(id => CustomizableUI.isWidgetRemovable(id)).forEach(id => CustomizableUI.removeWidgetFromArea(id));
        buttons.forEach((id, i) => CustomizableUI.addWidgetToArea(id, area, i));
      }
    };
  },
};

// Firefox shows the window after this event, so its own look is never seen.
window.addEventListener("load", () => gSennit.init(), { once: true });
// Firefox sets the size of a new window in this event too, before this. The window itself then moves, before it is shown.
window.addEventListener("MozBeforeInitialXULLayout", () => gSennit.center(), { once: true });
