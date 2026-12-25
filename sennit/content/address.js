/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/* The floating address bar. See docs/layouts.md.
   It is Firefox's own field, which already lies above the window as a popover. Here it only gets another place, so
   no letter, search setting or warning can get lost on the way. The dark behind it covers the tabs too, and no page
   can draw that. */

"use strict";

gSennit.address = {
  /** The tab in front while the bar asks where a new one should go. */
  askedOn: null,

  get isOpen() {
    return gSennit.root.hasAttribute("sennit-seek");
  },

  init() {
    const field = gURLBar.inputField;
    // The field must not move between the press and the release of the button, or the mouse marks half the address.
    const press = event => {
      const isAddress = event.button == 0 && event.target.closest?.(".urlbar-input-box");
      if (isAddress && gSennit.now.floating && !this.isOpen) {
        event.preventDefault();
        event.stopPropagation();
        if (event.type == "click") {
          this.open("mouse");
        }
      }
    };
    gURLBar.parentNode.addEventListener("mousedown", press, true);
    gURLBar.parentNode.addEventListener("click", press, true);
    document.getElementById("Browser:OpenLocation").addEventListener("command", () => this.open(), true);
    // An input method is not disturbed in the middle of a word.
    const typed = event => !event.isComposing && this.show();
    field.addEventListener("input", typed);
    field.addEventListener("compositionend", typed);

    const { openTab } = BrowserCommands;
    BrowserCommands.openTab = options => (this.asks(options) ? this.ask(options?.event) : openTab.call(BrowserCommands, options));
    const whereToOpen = gURLBar._whereToOpen;
    gURLBar._whereToOpen = event => {
      const where = whereToOpen.call(gURLBar, event);
      return this.askedOn && where == "current" ? "tab" : where;
    };

    field.addEventListener("blur", () => document.activeElement != field && this.close());
    gBrowser.tabContainer.addEventListener("TabSelect", () => this.close());
    // Only the field takes clicks while it is open. Every other one ends here and closes it.
    window.addEventListener("mousedown", e => this.isOpen && !gURLBar.contains(e.target) && this.leave(e, "mouse"), true);
    window.addEventListener("keydown", e => this.key(e), true);
  },

  /** @param {string} by "mouse" fades. With the keyboard it is there at once. */
  open(by = "keyboard") {
    if (gSennit.now.floating && !this.isOpen) {
      this.show(by);
      gURLBar.select();
      gURLBar.view.autoOpen({ event: new CustomEvent("focus") });
    }
  },

  /** A new tab begins with its address. One that has it already, a new window and an add-on's own page do not. */
  asks({ url, event } = {}) {
    const here = !event || ["current", "tab"].includes(BrowserUtils.whereToOpenLink(event, false, true));
    return gSennit.now?.floating && !url && here && !AboutNewTab.newTabURLOverridden;
  },

  /** Opens the empty bar. The tab comes with Enter, in the logins of the Space. Asking again closes the bar. */
  ask(event) {
    const { selectedTab } = gBrowser;
    const again = this.askedOn;
    this.close();
    if (again) {
      return;
    }
    this.show(event?.detail ? "mouse" : "keyboard");
    if (!gSennit.spaces.isEmptyPage(selectedTab)) {
      this.askedOn = selectedTab; // Behind Home is an empty page that takes the address itself.
      gSennit.spaces.showLogin(gSennit.spaces.container);
    }
    gURLBar.searchMode = null;
    gURLBar.value = "";
    gURLBar.focus();
    gURLBar.view.autoOpen({ event: new CustomEvent("focus") });
  },

  show(by = "keyboard") {
    if (gSennit.now.floating && !this.isOpen) {
      gSennit.root.setAttribute("sennit-seek", by);
      if (by == "mouse") {
        gSennit.animate(gURLBar, [{ opacity: 0 }, { opacity: 1 }], "base", "out");
      }
    }
  },

  close() {
    gSennit.root.removeAttribute("sennit-seek");
    const tab = this.askedOn;
    this.askedOn = null;
    if (tab && !tab.closing) {
      tab.linkedBrowser.userTypedValue = null; // What was typed was never meant for this page.
      if (tab.selected) {
        gURLBar.handleRevert();
        gSennit.spaces.showLogin(tab.userContextId);
      }
    }
  },

  /** Back to the page. The typed words stay with the tab. */
  leave(event) {
    event.preventDefault();
    event.stopPropagation();
    gURLBar.view.close();
    this.close();
    if (gSennit.spaces.isEmptyPage(gBrowser.selectedTab)) {
      gURLBar.blur();
    } else {
      gBrowser.selectedBrowser.focus();
    }
  },

  key(event) {
    if (event.key == "Escape" && this.isOpen && !event.isComposing && gURLBar.focused) {
      gURLBar.searchMode = null;
      gURLBar.handleRevert();
      this.leave(event);
    }
  },
};
