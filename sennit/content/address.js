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

    this.shorten();
    this.addCopy();
    field.addEventListener("focus", () => {
      this.full();
      // In its small place nobody could read what they edit. So whatever leads into a full address, such as F6, opens it.
      if (gSennit.now?.floating && !this.isOpen && !this.menu && !gSennit.spaces.isEmptyPage(gBrowser.selectedTab)) {
        this.open();
      }
    });
    // A right click opens only its menu, and afterwards the page has the focus again.
    gURLBar.parentNode.addEventListener("mousedown", event => (this.menu = event.button == 2 && !this.isOpen), true);
    window.addEventListener("popuphidden", event => {
      if (this.menu && event.target.localName == "menupopup") {
        setTimeout(() => {
          this.menu = false;
          if (gURLBar.focused && !this.isOpen) {
            gBrowser.selectedBrowser.focus(); // Pasting opens the field, and then it stays.
          }
        }, 200);
      }
    });
    field.addEventListener("blur", () => {
      if (document.activeElement != field) {
        this.close();
        this.renew();
      }
    });
    gBrowser.tabContainer.addEventListener("TabSelect", ({ target }) => {
      this.close();
      if (gSennit.now?.floating && !gSennit.spaces.isEmptyPage(target)) {
        gURLBar.getBrowserState(target.linkedBrowser).urlbarFocused = false; // Firefox would edit where someone left off.
      }
    });
    // Only the field takes clicks while it is open. Every other one ends here and closes it, except on the window buttons.
    window.addEventListener("mousedown", e => this.isOpen && !gURLBar.contains(e.target) && !e.target.closest?.(".titlebar-button") && this.leave(e, "mouse"), true);
    window.addEventListener("keydown", e => this.key(e), true);
  },

  // In the tab column the address is the name of the site only, as in Zen. Everything else of it comes with a click.

  /** What the column shows in place of the whole address, or null. */
  site: null,

  /** The search engine Firefox last named in the empty field. */
  engine: null,

  shorten() {
    const trim = gURLBar._trimValue;
    const format = gURLBar.formatValue;
    const field = gURLBar.inputField;
    gURLBar._trimValue = value => {
      const usual = trim.call(gURLBar, value);
      this.site = gSennit.now?.column && !gURLBar.focused && gBrowser.userTypedValue === null ? this.siteOf(value, usual) : null;
      return this.site ?? usual;
    };
    // Firefox wants to find the very host of the page in the field. Without "www." it would write the whole address back.
    gURLBar.formatValue = () => {
      if (!this.site || field.value != this.site) {
        format.call(gURLBar);
        return;
      }
      requestAnimationFrame(toEnd); // after Firefox has grayed parts of the address before, which it does in the next frame
    };
    const toEnd = () => {
      if (this.site && field.value == this.site) {
        for (const gray of ["SELECTION_URLSECONDARY", "SELECTION_URLSTRIKEOUT"]) {
          gURLBar.editor?.selectionController.getSelection(Ci.nsISelectionController[gray]).removeAllRanges();
        }
        field.scrollLeft = field.scrollLeftMax; // The end of a long name says whose site it is.
        gURLBar.updateTextOverflow();
      }
    };
    new ResizeObserver(toEnd).observe(field);
    let resized;
    window.addEventListener("resize", ({ target }) => {
      if (target == window) {
        clearTimeout(resized);
        resized = setTimeout(() => requestAnimationFrame(toEnd), 150); // Firefox moves the text 100 ms after the last one.
      }
    });
    // Neither "Search with Google or enter address" nor Firefox's shorter hint fits in a column or a narrow window.
    const hint = gURLBar._setPlaceholder;
    gURLBar._setPlaceholder = engine => {
      this.engine = engine;
      hint.call(gURLBar, engine);
      if (gSennit.now?.column || gSennit.now?.narrow) {
        field.removeAttribute("data-l10n-id");
        field.removeAttribute("data-l10n-args");
        field.setAttribute("placeholder", "Search or address");
      }
    };
    // Firefox set the name before this window had its layout.
    this.engine = Services.prefs.getStringPref(`browser.urlbar.placeholderName${gSennit.private.isOn ? ".private" : ""}`, "") || null;
    field.addEventListener("mouseenter", () => this.site && field.setAttribute("title", gURLBar.untrimmedValue));
  },

  /** Zen's button beside the star, for the column that shows only the site. */
  addCopy() {
    const copy = document.createXULElement("hbox");
    copy.id = "sennit-copy-address";
    copy.className = "urlbar-page-action";
    for (const [name, value] of Object.entries({ role: "button", tooltiptext: "Copy the address", "aria-label": "Copy the address" })) {
      copy.setAttribute(name, value);
    }
    copy.append(Object.assign(document.createXULElement("image"), { className: "urlbar-icon" }));
    copy.addEventListener("click", event => {
      if (event.button == 0) {
        const { displaySpec } = gURLBar.makeURIReadable(gBrowser.currentURI);
        Cc["@mozilla.org/widget/clipboardhelper;1"].getService(Ci.nsIClipboardHelper).copyString(displaySpec, null, gSennit.private.isOn); // From a private window it stays out of the clipboard history.
        gSennit.say("Copied the address");
      }
    });
    document.getElementById("star-button-box").before(copy);
  },

  /** "http://" stays, as Firefox shows it, because such a page is not protected. */
  siteOf(address, usual) {
    const uri = URL.parse(address)?.URI;
    if (!uri || !["http", "https"].includes(uri.scheme)) {
      return null;
    }
    const scheme = `${uri.scheme}://`;
    const name = (usual.startsWith(scheme) ? scheme : "") + uri.displayHostPort.replace(/^www\.(?=.+\.)/, "");
    return windowUtils.getDirectionFromText(name) == windowUtils.DIRECTION_RTL ? null : name;
  },

  /** Whoever edits the address gets all of it. */
  full() {
    if (this.site && gURLBar.value == this.site) {
      const { valueIsTyped } = gURLBar;
      gURLBar._setValue(gURLBar.untrimmedValue, { allowTrim: true, valueIsTyped });
    }
  },

  /** Shows the address again as this layout does. */
  renew() {
    if (!gURLBar.searchMode) {
      gURLBar._setPlaceholder(this.engine);
    }
    if (gBrowser.userTypedValue === null && !gURLBar.focused) {
      gURLBar.setURI();
    }
  },

  /** @param {string} by "mouse" fades. With the keyboard it is there at once. */
  open(by = "keyboard") {
    if (gSennit.now.floating && !this.isOpen) {
      this.show(by);
      gURLBar.focus();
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
    if (this.askedOn) {
      this.finish();
      return;
    }
    this.close();
    this.show(event?.detail ? "mouse" : "keyboard");
    if (!gSennit.spaces.isEmptyPage(selectedTab)) {
      gSennit.root.toggleAttribute("sennit-asks", true);
      this.askedOn = selectedTab; // Behind Home is an empty page that takes the address itself.
      gSennit.spaces.showLogin(gSennit.spaces.container);
    }
    gURLBar.searchMode = null;
    gURLBar.value = "";
    gURLBar.setPageProxyState("invalid"); // Then the sign of the search engine stands before the empty field.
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
    gSennit.root.removeAttribute("sennit-asks");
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
    this.finish();
  },

  finish() {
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
