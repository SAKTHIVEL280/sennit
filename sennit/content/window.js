/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/* The window controller: applies the layout to one browser window and brings hidden bars back. */

"use strict";

var gSennit = {
  /** How long the pointer rests at an edge before a bar opens, and how long it stays after. */
  OPEN_DELAY: 120,
  CLOSE_DELAY: 300,
  /** How long the address shows after the page changed while its bar is hidden. */
  ADDRESS_TIME: 1600,

  root: document.documentElement,
  timers: {},

  init() {
    ({ Layout: this.Layout } = ChromeUtils.importESModule(
      "resource:///modules/sennit/Layout.sys.mjs"
    ));
    if (window.toolbar.visible === false || this.root.hasAttribute("taskbartab")) {
      return; // A small window that a website opened keeps Firefox's plain toolbar.
    }
    this.root.setAttribute("sennit", "");
    this.stopListening = this.Layout.listen(() => this.apply(true));
    window.addEventListener("resize", () => this.apply());
    window.addEventListener("unload", () => this.stopListening(), {
      once: true,
    });
    this.addMenu();
    this.addFindButton();
    this.hideFirefoxTools();
    this.apply();
    this.watchEdges();
    this.watchEssentials();
    this.watchAddress();
  },

  /** Puts the layout on the window. A change of place fades, everything else is immediate. */
  apply(changed = false) {
    const saved = this.Layout.get();
    const now = this.Layout.resolve(saved, window.innerWidth);
    const key = JSON.stringify(now);
    if (key == this.applied) {
      return;
    }
    this.applied = key;
    this.now = now;
    const set = (name, value) =>
      value === false || value === ""
        ? this.root.removeAttribute(name)
        : this.root.setAttribute(name, value === true ? "" : value);
    set("sennit-edge", now.edge);
    set("sennit-column", now.column);
    set("sennit-rail", now.rail);
    set("sennit-short", now.short);
    set("sennit-hide-tabs", now.hideTabs);
    set("sennit-hide-bar", now.hideBar);
    set("sennit-floating", now.floating);
    set("sennit-density", now.spacing == "comfortable" ? "" : now.spacing);
    set("sennit-bookmarks", now.bookmarks);

    const prefs = Services.prefs;
    prefs.setBoolPref("sidebar.verticalTabs", now.side);
    if (now.side) {
      prefs.setBoolPref("sidebar.position_start", now.edge == "left");
      this.whenColumnReady(() => {
        SidebarController._state.launcherExpanded = !this.now.rail;
        this.measureColumn();
      });
    }
    prefs.setStringPref(
      "browser.toolbars.bookmarks.visibility",
      now.bookmarks ? "always" : "never"
    );
    for (const side of ["tabs", "bar"]) {
      this.show(side, false);
    }
    if (changed) {
      this.fade(document.getElementById("navigator-toolbox"));
      this.fade(document.getElementById("sidebar-container"));
    }
  },

  /** The address above the tabs, and the column over the page, are as wide as the tabs. */
  measureColumn() {
    this.columnSize ??= new ResizeObserver(([entry]) => {
      const width = entry.borderBoxSize[0].inlineSize;
      if (width && !this.now.rail) {
        this.root.style.setProperty("--sennit-side", `${width}px`);
      }
    });
    this.columnSize.observe(document.getElementById("sidebar-container"));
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

  // Compact mode. A hidden bar slides over the page, which never moves.

  /** @returns {Element[]} what a hidden "tabs" or "bar" consists of */
  parts(side) {
    if (side == "tabs") {
      return [
        document.getElementById(
          this.now.side ? "sidebar-container" : "TabsToolbar"
        ),
        ...(this.now.column ? [document.getElementById("nav-bar")] : []),
      ];
    }
    return this.now.column
      ? [document.getElementById("PersonalToolbar")]
      : [
          document.getElementById("nav-bar"),
          document.getElementById("PersonalToolbar"),
        ];
  },

  isHidden(side) {
    return side == "tabs" ? this.now.hideTabs : this.now.hideBar;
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
    this.root.toggleAttribute(
      `sennit-show-${side}`,
      on && this.isHidden(side)
    );
  },

  /** A bar stays while someone uses it: focus, an open menu, a prompt or a dragged tab. */
  isHeld(side) {
    const parts = this.parts(side);
    if (parts.some(p => p?.contains(document.activeElement))) {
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
  leave(side, wait = this.CLOSE_DELAY) {
    clearTimeout(this.timers[side]);
    this.timers[side] = setTimeout(() => {
      if (this.isHeld(side) || this.pointerIn(side)) {
        this.leave(side);
      } else {
        this.show(side, false);
      }
    }, wait);
  },

  pointerIn(side) {
    return this.parts(side).some(p => p?.matches(":hover"));
  },

  /** @returns {string} the bar whose edge the pointer touches, or an empty text */
  edgeAt(x, y) {
    const rtl = this.root.matches(":-moz-locale-dir(rtl)");
    const near = {
      top: y <= 1,
      bottom: y >= window.innerHeight - 2,
      left: x <= 1,
      right: x >= window.innerWidth - 2,
    };
    const start = this.now.edge == "left" ? "left" : "right";
    const tabsEdge = !this.now.side
      ? this.now.edge
      : rtl
        ? { left: "right", right: "left" }[start]
        : start;
    if (this.now.hideTabs && near[tabsEdge]) {
      return "tabs";
    }
    if (this.now.hideBar && near.top) {
      return "bar";
    }
    return "";
  },

  watchEdges() {
    let waiting = "";
    const open = (x, y) => {
      const side = this.edgeAt(x, y);
      if (side == waiting) {
        return;
      }
      waiting = side;
      clearTimeout(this.timers.open);
      if (side) {
        this.timers.open = setTimeout(() => {
          this.show(side, true);
          this.leave(side);
        }, this.OPEN_DELAY);
      }
    };
    window.addEventListener("mousemove", e => open(e.clientX, e.clientY), true);
    window.addEventListener("dragover", e => open(e.clientX, e.clientY), true);
    this.root.addEventListener("mouseleave", () => open(-9, -9));
    // The keyboard brings a hidden bar back as soon as the focus enters it.
    window.addEventListener(
      "focusin",
      e => {
        for (const side of ["tabs", "bar"]) {
          if (
            this.isHidden(side) &&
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

  /** While the address is hidden, it appears whenever the page changes to another site or tab. */
  watchAddress() {
    let last = "";
    const changed = () => {
      let host = "";
      try {
        host = gBrowser.currentURI.host;
      } catch (e) {
        host = gBrowser.currentURI.spec;
      }
      const key = gBrowser.selectedTab.linkedPanel + host;
      if (key != last && last && this.isHidden(this.addressSide)) {
        this.show(this.addressSide, true);
        this.leave(this.addressSide, this.ADDRESS_TIME);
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
    // A prompt brings the address with it and keeps it until it is answered.
    PopupNotifications.panel.addEventListener("popupshowing", () => {
      if (this.isHidden(this.addressSide)) {
        this.show(this.addressSide, true);
        this.leave(this.addressSide);
      }
    });
  },

  /** Firefox lists its panels below the tabs. They stay in View > Sidebar, and Spaces stand there. */
  hideFirefoxTools() {
    this.whenColumnReady(() => {
      const sheet = new CSSStyleSheet();
      sheet.replaceSync(
        ".buttons-wrapper, #sidebar-tools-and-extensions-splitter { display: none }"
      );
      document.querySelector("sidebar-main").shadowRoot.adoptedStyleSheets.push(sheet);
    });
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

  // Essentials fill their rows: at most four in a row, as even as possible, and every row full.

  spans(count) {
    const rows = Math.ceil(count / 4);
    const spans = [];
    for (let row = 0; row < rows; row++) {
      const inRow = Math.floor(count / rows) + (row < count % rows ? 1 : 0);
      spans.push(...Array(inRow).fill(12 / inRow));
    }
    return spans;
  },

  layEssentials() {
    const tabs = gBrowser.tabs.filter(t => t.pinned && !t.hidden);
    const spans = this.spans(tabs.length);
    tabs.forEach((tab, i) => (tab.style.gridColumn = `span ${spans[i]}`));
  },

  watchEssentials() {
    for (const event of ["TabPinned", "TabUnpinned", "TabClose", "TabShow", "TabHide", "TabMove"]) {
      gBrowser.tabContainer.addEventListener(event, e => {
        if (event == "TabUnpinned") {
          e.target.style.gridColumn = "";
        }
        setTimeout(() => this.layEssentials());
      });
    }
    this.layEssentials();
  },

  // View > Layout

  MENU: [
    ["edge", "Tabs", { top: "On top", bottom: "At the bottom", left: "On the left", right: "On the right" }],
    ["address", "Address", { bar: "In a bar on top", column: "In the tab column" }],
    ["hide", "Compact mode hides", { both: "Tabs and top bar", tabs: "Tabs", bar: "Top bar", titles: "Tab titles" }],
    ["spacing", "Spacing", { comfortable: "Comfortable", dense: "Dense", touch: "Touch" }],
  ],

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
    popup.replaceChildren();
    for (const [name, label, values] of this.MENU) {
      const menu = document.createXULElement("menu");
      menu.setAttribute("label", label);
      menu.disabled = name == "address" && !side;
      const inner = document.createXULElement("menupopup");
      for (const [value, text] of Object.entries(values)) {
        const impossible =
          value == "titles" && side && layout.address == "column";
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
      item("Bookmarks bar", () => this.Layout.set({ bookmarks: !layout.bookmarks }), {
        type: "checkbox",
        checked: layout.bookmarks,
      }),
      document.createXULElement("menuseparator"),
      item("Undo layout change", () => this.Layout.undo(), {
        disabled: !this.Layout.canUndo,
      }),
      item("Reset layout", () => this.Layout.reset())
    );
  },
};

{
  const start = (subject, topic) => {
    if (subject == window) {
      Services.obs.removeObserver(start, topic);
      gSennit.init();
    }
  };
  Services.obs.addObserver(start, "browser-delayed-startup-finished");
}
