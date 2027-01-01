/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/* Peek: a linked page opened over the page that links to it. See "Peek" in docs/product.md.
   It is a real tab without a place in the strip, and it is the selected one while it shows. So the address, the lock,
   the prompts, Ctrl+W and full screen are always those of the page in Peek, and the page under it can ask nothing. */

"use strict";

{
  const { ContextualIdentityService } = ChromeUtils.importESModule(
    "resource://gre/modules/ContextualIdentityService.sys.mjs"
  );
  const { TabStateFlusher } = ChromeUtils.importESModule("resource:///modules/sessionstore/TabStateFlusher.sys.mjs");
  const PEEK = "sennit.peek";
  const mark = (tab, on) =>
    on ? SessionStore.setCustomTabValue(tab, PEEK, "1") : SessionStore.deleteCustomTabValue(tab, PEEK);
  let panels; // the area that holds every page
  const { h } = gSennit;

  gSennit.peek = {
    tabUnder: new WeakMap(), // from a page in Peek to its tab
    pageOver: new WeakMap(), // and back
    clicked: null, // the last link that was clicked
    next: null, // the next tab that opens is for Peek, over this tab
    shown: null,
    awake: new Set(), // the pages under it that are drawn without being selected

    async init() {
      panels = document.getElementById("tabbrowser-tabpanels");
      const on = (type, act) => gBrowser.tabContainer.addEventListener(type, act);
      on("TabOpen", e => this.opened(e.target));
      on("TabSelect", e => this.selected(e.target));
      on("TabClose", e => this.closed(e.target));
      on("TabClose", e => this.rest(e.target.linkedBrowser));
      on("TabBrowserDiscarded", () => this.awake.forEach(browser => browser.isConnected || this.rest(browser)));
      on("SSTabRestoring", e => this.restored(e.target));
      gBrowser.addProgressListener({
        QueryInterface: ChromeUtils.generateQI(["nsIWebProgressListener", "nsISupportsWeakReference"]),
        onLocationChange: () => this.draw(),
        onSecurityChange: () => this.draw(),
      });
      panels.addEventListener("click", e => e.target == panels && this.shown && this.close(e));
      window.addEventListener("keydown", e => this.key(e), { mozSystemGroup: true });
      this.addMenu();
      // After a restart the tab is back, and its page in Peek is among the recently closed ones.
      await SessionStore.promiseAllWindowsRestored;
      for (const tab of window.closed ? [] : [...gBrowser.tabs]) {
        if (SessionStore.getCustomTabValue(tab, PEEK) && !this.under(tab)) {
          gBrowser.removeTab(tab, { skipPermitUnload: true });
        }
      }
    },

    under(tab) {
      return this.tabUnder.get(tab);
    },

    over(tab) {
      return this.pageOver.get(tab);
    },

    // Which links open in Peek. Firefox tells us of a click before the tab for it opens, see patches/0009.

    /** @returns {boolean} whether this click, which would open a window, opens in Peek instead */
    click(browser, { href, button, shiftKey, ctrlKey, metaKey, altKey }) {
      this.clicked = null;
      if (button || ctrlKey || metaKey || altKey || !/^https?:/i.test(href)) {
        return false;
      }
      const tab = gBrowser.getTabForBrowser(browser);
      if (shiftKey) {
        this.next = tab;
        return true;
      }
      if (tab && Services.prefs.getBoolPref("sennit.peek.links", true)) {
        this.clicked = { tab, href, at: Date.now() };
      }
      return false;
    },

    /** A tab is about to open for this address. A window that a script opens has no click on its own address. */
    expect(url) {
      const { clicked } = this;
      this.clicked = null;
      if (clicked?.href == url && Date.now() - clicked.at < 2000 && !clicked.tab.closing) {
        this.next = clicked.tab;
      }
    },

    opened(tab) {
      const from = this.next;
      this.next = null;
      if (from) {
        // A link in Peek stays in Peek. shortcut: its Back button starts anew, until such a link can load in place.
        const under = this.under(from) ?? from;
        this.put(tab, under);
        Promise.resolve().then(() => {
          if (!tab.closing) {
            if (!tab.selected) {
              gBrowser.selectedTab = under; // It may be in another Space, which comes with it.
            }
            gBrowser.selectedTab = tab;
            gSennit.arrive(tab.linkedPanel && gBrowser.getPanel(tab.linkedBrowser), "moderate");
          }
        });
      }
    },

    put(tab, under) {
      const old = this.over(under);
      this.pageOver.set(under, tab);
      this.tabUnder.set(tab, under);
      mark(tab, true);
      gSennit.spaces.setHidden(tab, true);
      if (old) {
        this.tabUnder.delete(old);
        gBrowser.selectedTab = tab;
        gBrowser.removeTab(old, { skipPermitUnload: true });
      }
    },

    /** A page that comes back from the recently closed ones is a tab, because nothing is under it. */
    restored(tab) {
      if (SessionStore.getCustomTabValue(tab, PEEK) && !this.under(tab)) {
        mark(tab, false);
        gSennit.spaces.setHidden(tab, false);
      }
    },

    // Showing

    selected(tab) {
      const over = this.over(tab);
      if (over && !over.closing) {
        // Firefox also comes here just before it marks a page in Peek as closing.
        Promise.resolve().then(() => {
          if (!over.closing && tab.selected && this.over(tab) == over) {
            gBrowser.selectedTab = over;
          }
        });
        return;
      }
      if (this.shown != tab) {
        this.uncover();
      }
      if (this.under(tab)) {
        this.cover(tab);
      }
    },

    cover(tab) {
      const under = this.under(tab);
      this.shown = tab;
      gSennit.spaces.setHidden(tab, true); // Firefox shows every tab that gets selected.
      gBrowser.setSuccessor(tab, under); // Hiding a tab makes Firefox forget which one comes next.
      under.toggleAttribute("sennit-peeked", true);
      under.setAttribute("visuallyselected", "true");
      under.setAttribute("aria-selected", "true");
      for (const { linkedBrowser } of under.splitview?.tabs ?? [under]) {
        const below = gBrowser.getPanel(linkedBrowser);
        below.toggleAttribute("sennit-under", true);
        below.setAttribute("aria-hidden", "true"); // `inert` does nothing in XUL.
        linkedBrowser.setAttribute("tabindex", "-1");
        gBrowser.activateBrowserForPrintPreview(linkedBrowser); // Firefox's way to draw a page that is not selected
        this.awake.add(linkedBrowser);
      }
      panels.setAttribute("sennit-peek", Services.prefs.getStringPref("sennit.peek.place", "middle"));
      const panel = gBrowser.getPanel(tab.linkedBrowser);
      panel.toggleAttribute("sennit-over", true);
      panel.setAttribute("role", "dialog");
      this.bar ??= this.build();
      gBrowser.getBrowserContainer(tab.linkedBrowser).prepend(this.bar);
      this.draw();
    },

    /** Every one leaves Firefox's list, also when it closes or falls asleep: with a page there that is gone, no tab opens any more. */
    rest(browser) {
      this.awake.delete(browser) && gBrowser._printPreviewBrowsers.delete(browser);
    },

    uncover() {
      const tab = this.shown;
      if (!tab) {
        return;
      }
      this.shown = null;
      this.bar.remove();
      panels.removeAttribute("sennit-peek");
      const panel = document.getElementById(tab.linkedPanel);
      panel?.removeAttribute("sennit-over");
      panel?.removeAttribute("role");
      panel?.removeAttribute("aria-label");
      for (const below of panels.querySelectorAll("[sennit-under]")) {
        below.removeAttribute("sennit-under");
        below.removeAttribute("aria-hidden");
        below.querySelector("browser")?.removeAttribute("tabindex");
      }
      for (const browser of [...this.awake]) {
        this.rest(browser);
        browser.docShellIsActive = gBrowser.shouldActivateDocShell(browser);
      }
      for (const under of gBrowser.tabs.filter(t => t.hasAttribute("sennit-peeked"))) {
        under.removeAttribute("sennit-peeked");
        if (!under.selected) {
          under.removeAttribute("visuallyselected");
          under.setAttribute("aria-selected", "false");
        }
      }
    },

    build() {
      const button = (label, name, act) =>
        h("button", { "aria-label": label, title: label, class: `sennit-peek-${name}`, onclick: act });
      this.lock = h("span", { class: "sennit-peek-lock", role: "img" });
      this.address = h("span", { class: "sennit-peek-address", dir: "ltr" });
      this.login = h("span", { class: "sennit-peek-login", dir: "auto" });
      return h(
        "div",
        { id: "sennit-peek-bar" },
        this.lock,
        this.address,
        this.login,
        button("Open as a tab", "tab", () => this.toTab()),
        button("Open beside this page", "beside", () => this.toBeside()),
        button("Close (Esc)", "close", e => this.close(e))
      );
    },

    /** Only what Firefox says about the page that is there now. */
    draw() {
      const tab = this.shown;
      if (!tab?.selected) {
        return;
      }
      this.bar.querySelector(".sennit-peek-beside").hidden = !!gSennit.split.refuses([tab], this.under(tab));
      const uri = gBrowser.currentURI;
      const state = gBrowser.securityUI?.state ?? 0;
      const isSafe = !!(state & Ci.nsIWebProgressListener.STATE_IS_SECURE) || gSennit.isLocal(gBrowser.selectedBrowser);
      this.lock.toggleAttribute("safe", isSafe);
      this.lock.setAttribute("aria-label", isSafe ? "Secure connection" : "Connection is not secure");
      this.lock.hidden = uri.spec == "about:blank";
      const { displaySpec } = Services.io.createExposableURI(uri);
      const host = uri.schemeIs("http") || uri.schemeIs("https") ? uri.displayHostPort : "";
      const at = displaySpec.indexOf(host);
      this.address.replaceChildren(
        ...(uri.spec == "about:blank" ? ["Loading"] : [h("b", {}, host || displaySpec), host && displaySpec.slice(at + host.length)])
      );
      this.address.title = displaySpec;
      this.login.textContent = ContextualIdentityService.getUserContextLabel(tab.userContextId);
      this.login.hidden = !this.login.textContent;
      gBrowser.getPanel(tab.linkedBrowser).setAttribute("aria-label", `Peek: ${host || displaySpec}`);
    },

    // Leaving

    async close(event) {
      const tab = this.shown;
      if (!tab || this.leaving) {
        return;
      }
      this.leaving = true;
      try {
        if (await gBrowser.runBeforeUnloadForTabs([tab])) {
          return;
        }
        // Undo needs the address, which Firefox hears a little late. A page that hangs must not hold this up.
        await Promise.race([TabStateFlusher.flush(tab.linkedBrowser), new Promise(done => setTimeout(done, 2000))]);
        if (event?.detail) {
          await gSennit.animate(gBrowser.getPanel(tab.linkedBrowser), [{ opacity: 1 }, { opacity: 0 }], "fast", "out")?.finished;
        }
      } finally {
        this.leaving = false;
      }
      const under = this.under(tab);
      if (tab.closing || !under) {
        return;
      }
      const { label, userContextId } = tab;
      const state = SessionStore.getTabState(tab);
      gBrowser.removeTab(tab, { skipPermitUnload: true });
      gSennit.say(`Closed ${label}`, () => {
        this.next = under.closing || !under.isConnected ? null : under;
        const back = gBrowser.addTrustedTab("about:blank", { createLazyBrowser: true, skipAnimation: true, userContextId });
        SessionStore.setTabState(back, state);
        if (!this.under(back)) {
          this.restored(back);
          gBrowser.selectedTab = back;
        }
      });
    },

    /** Ctrl+W on the page in Peek, or something closed the tab under it. */
    closed(tab) {
      const over = this.over(tab);
      const under = this.under(tab);
      if (over && !over.closing) {
        this.tabUnder.delete(over);
        gBrowser.removeTab(over, { skipPermitUnload: true });
      }
      if (under) {
        this.tabUnder.delete(tab);
        if (this.over(under) == tab) {
          this.pageOver.delete(under);
        }
      }
      if (this.shown == tab) {
        this.uncover();
      }
    },

    /** The page stays as it is and gets a place beside its tab. */
    toTab() {
      const tab = this.shown;
      const under = this.under(tab);
      this.tabUnder.delete(tab);
      this.pageOver.delete(under);
      mark(tab, false);
      this.uncover();
      if (under.splitview) {
        under.splitview.hasActiveTab = false; // The tab in front stays the same, so Firefox does not notice.
        gBrowser.tabpanels.suspendSplitViewPanels(under.splitview.tabs);
        gSennit.split.draw();
      }
      gSennit.spaces.release(tab, under);
      tab.linkedBrowser.focus();
    },

    toBeside() {
      const tab = this.shown;
      const under = this.under(tab);
      this.toTab();
      gSennit.split.join([tab], under, { at: under.splitview ? gSennit.split.pages(under.splitview).indexOf(under) + 1 : 1 });
      gBrowser.selectedTab = tab;
    },

    /** Escape closes Peek, but the page comes first: it may want the key for a menu of its own. */
    key(event) {
      if (event.key != "Escape" || !this.shown || event.defaultPrevented || document.fullscreenElement) {
        return;
      }
      if (event.target == this.shown.linkedBrowser && event.target.isRemoteBrowser && !event.isReplyEventFromRemoteContent) {
        event.requestReplyFromRemoteContent(); // It comes back here unless the page used it.
        return;
      }
      const popup = [...document.querySelectorAll("panel, menupopup")].some(p => p.state == "open");
      if (!popup && !gURLBar.focused) {
        event.preventDefault();
        this.close();
      }
    },

    addMenu() {
      const entry = document.createXULElement("menuitem");
      entry.id = "sennit-open-peek";
      entry.setAttribute("label", "Open Link in Peek");
      const inTab = document.getElementById("context-openlinkintab");
      inTab.before(entry);
      document.getElementById("contentAreaContextMenu").addEventListener("popupshowing", e => {
        if (e.target.id == "contentAreaContextMenu") {
          entry.hidden = inTab.hidden || !/^https?:/i.test(gContextMenu.linkURL);
        }
      });
      entry.addEventListener("command", event => {
        this.next = gBrowser.selectedTab;
        gContextMenu.openLinkInTab(event);
      });
    },
  };
}
