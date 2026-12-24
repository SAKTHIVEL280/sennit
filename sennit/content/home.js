/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/* Home in one window: when it shows, and what it shows. The rules stand in docs/home.md and HomeRules.
   Behind Home is always a blank page of Firefox, so Home covers no website and no warning. */

"use strict";

{
  const { HomeRules } = ChromeUtils.importESModule("resource:///modules/sennit/HomeRules.sys.mjs");
  const { HomePage } = ChromeUtils.importESModule("resource:///modules/HomePage.sys.mjs");
  const { h, spaces } = gSennit;

  const byId = id => document.getElementById(id);

  gSennit.home = {
    private: PrivateBrowsingUtils.isWindowPrivate(window),
    /** The tab that Home was opened over, while it is. */
    below: null,

    init() {
      this.element = h("div", { id: "sennit-home", role: "region", "aria-label": "Home", hidden: true });
      byId("tabbrowser-tabbox").append(this.element);
      // Firefox's menu, button and shortcut for Home all end here.
      BrowserCommands.home = event => event?.button != 2 && this.command();
      window.addEventListener("keydown", event => this.key(event), true);
      gBrowser.tabContainer.addEventListener("TabClose", event => this.closed(event));
      const widgets = { onWidgetAdded: id => id == "home-button" && this.drawButton() };
      CustomizableUI.addListener(widgets);
      window.addEventListener("unload", () => CustomizableUI.removeListener(widgets), { once: true });
    },

    get isOver() {
      return !!this.below;
    },

    /** The surface in front, in the words of the table in docs/home.md. */
    get surface() {
      if (spaces.isEmptyPage(gBrowser.selectedTab)) {
        const event = spaces.isEmpty ? "enter" : "home";
        return HomeRules.outcome(event, { here: spaces.isEmpty ? "empty" : "awake", private: this.private });
      }
      if (["about:newtab", "about:privatebrowsing"].includes(gBrowser.currentURI.spec)) {
        const target = Services.prefs.getBoolPref("sennit.newtab.blank", false) ? "blank" : "local";
        return HomeRules.outcome("new", { private: this.private, target });
      }
      return "tabs";
    },

    /** The Home button, Alt+Home and Firefox's own menu entry. */
    command() {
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
      }
      gURLBar.focus();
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
      const popup = () => [...document.querySelectorAll("panel, menupopup")].some(p => p.state == "open");
      if (event.key != "Escape" || !this.isOver || spaces.sheet || popup()) {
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
      this.element.replaceChildren(...(this.private ? [this.privateNote()] : []));
      this.drawButton();
    },

    privateNote() {
      return h(
        "div",
        { class: "sennit-private" },
        h("h1", {}, "Private window"),
        h(
          "p",
          {},
          "Sennit forgets the pages, searches and logins of this window when you close it. Files you download and bookmarks you save stay."
        )
      );
    },

    drawButton() {
      byId("home-button")?.setAttribute("aria-pressed", /^(empty|overlay)/.test(this.surface));
    },
  };
}
