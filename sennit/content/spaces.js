/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/* Spaces in one window: which tabs belong where, which ones show, and what closing them does.
   Essentials are Firefox's pinned tabs. A pin is an ordinary tab with a remembered address. */

"use strict";

{
  const { Accounts } = ChromeUtils.importESModule("resource:///modules/sennit/Accounts.sys.mjs");
  const { Spaces } = ChromeUtils.importESModule("resource:///modules/sennit/Spaces.sys.mjs");
  const { SpaceRules } = ChromeUtils.importESModule("resource:///modules/sennit/SpaceRules.sys.mjs");
  const { TabStateFlusher } = ChromeUtils.importESModule("resource:///modules/sessionstore/TabStateFlusher.sys.mjs");
  const { TabGroupState } = ChromeUtils.importESModule("resource:///modules/sessionstore/TabGroupState.sys.mjs");

  // Notes on a tab. Firefox keeps them with the session.
  const SPACE = "sennit.space"; // the Space it belongs to
  const ANCHOR = "sennit.anchor"; // the Essential or pin it shows
  const IDLE = "sennit.idle"; // that Essential or pin has no open page
  const PEEK = "sennit.peek"; // a page over the tab that links to it, see peek.js
  const EMPTY = "sennit.empty"; // the hidden page behind Home
  const GROUP = "sennit.group"; // the tab group it is in, because Firefox forgets a group that closes with its last tab

  /** Pages of the browser itself. Firefox keeps one of each in a window and selects it again, wherever it is. */
  const OWN = /^about:(preferences|settings|addons|downloads|logins|support|processes|config)\b/;

  /** Why a tab cannot be an Essential, see canAddEssential. */
  const REFUSED = {
    "no address": "Only web pages can be Essentials",
    "other container": "This tab uses the logins of another container",
    "there already": "This page is already an Essential",
    full: "There is room for 12 Essentials",
  };

  const read = (tab, key) => SessionStore.getCustomTabValue(tab, key);
  const write = (tab, key, value) =>
    value ? SessionStore.setCustomTabValue(tab, key, value) : SessionStore.deleteCustomTabValue(tab, key);

  /** What Firefox opens a window with when nobody asked for a page. */
  const isStartPage = url => url == "about:privatebrowsing" || isBlankPageURL(url);

  gSennit.spaces = {
    /** Private windows have no Spaces, Essentials or pins, so nothing personal shows in them. */
    on: false,
    /** A hidden page stands behind Home, so closing the last tab never closes the window by itself. */
    hasHome: false,
    now: null,
    last: new Map(),
    leaving: new WeakSet(),

    async init() {
      // Firefox replaces the tabs of every window it brings back. Icons added before that would be lost or come twice.
      await SessionStore.promiseAllWindowsRestored;
      const start = await gBrowserInit.uriToLoadPromise;
      if (window.closed) {
        return;
      }
      this.hasHome = true;
      if (gBrowser.tabs.length == 1 && isStartPage(start)) {
        // Firefox opens a window with a blank tab. It becomes the hidden page, so Home shows and no tab does.
        write(gBrowser.selectedTab, EMPTY, "1");
        this.setHidden(gBrowser.selectedTab, true);
      }
      const tabs = gBrowser.tabContainer;
      const on = (type, act) => tabs.addEventListener(type, act);
      on("TabSelect", e => this.selected(e.target));
      // The tab in front leads back to its page from a screen that stands over it. Firefox sees no change there.
      on("click", e => {
        const tab = e.target.closest?.(".tabbrowser-tab");
        if (e.button == 0 && !e.ctrlKey && !e.shiftKey && tab?.selected && !e.target.closest(".tab-close-button, .tab-audio-button")) {
          this.leaveForms();
        }
      });
      gBrowser.addProgressListener({
        QueryInterface: ChromeUtils.generateQI(["nsIWebProgressListener", "nsISupportsWeakReference"]),
        onLocationChange: () => this.arrived(),
      });
      if (PrivateBrowsingUtils.isWindowPrivate(window)) {
        this.draw();
        return;
      }
      this.on = true;
      // A tab dragged out of a window opens a new one in its own Space.
      this.now = Spaces.get(SessionStore.getCustomWindowValue(window, SPACE) || read(gBrowser.selectedTab, SPACE));
      on("TabOpen", e => this.opened(e.target));
      on("TabClose", e => this.closed(e.detail.adoptedBy));
      // Firefox takes a tab out of its group and split view first, and only then says that it is pinned.
      const pin = gBrowser.pinTab;
      gBrowser.pinTab = (tab, ...more) => {
        this.stood = this.placeOf(tab);
        pin.call(gBrowser, tab, ...more);
        this.stood = null;
      };
      on("TabPinned", e => this.pinned(e.target));
      on("TabUnpinned", e => this.unpinned(e.target));
      on("TabMove", e => {
        if (e.target == this.refused || this.landingAt) {
          return; // A drop puts it in its place at the end (space-bar.js, watchDrags).
        }
        if (!e.target.pinned && read(e.target, ANCHOR) && !read(e.target, SPACE)) {
          return; // An Essential on its way out. TabUnpinned follows, and saving the order now would bring it back.
        }
        const isDrop = e.detail.telemetrySource == gBrowser.TabMetrics.METRIC_SOURCE.DRAG_AND_DROP;
        const change = isDrop && !this.sorting && !this.adding && this.dropped(e.target);
        change ? setTimeout(change) : this.saveOrder(); // Firefox is still moving it now.
      });
      on("SSTabRestoring", e => this.restored(e.target));
      on("TabBrowserDiscarded", e => this.showSleep(e.target));
      on("TabBrowserInserted", e => this.showSleep(e.target));
      on("TabGroupCollapse", e => this.groupCollapsed(e.target));
      // Firefox is still putting the tab into the group when it says so.
      on("TabGrouped", e => read(e.detail, ANCHOR) && setTimeout(() => this.refresh()));
      on("TabGrouped", e => this.keepGroup(e.detail));
      on("TabUngrouped", e => !e.detail.closing && write(e.detail, GROUP, ""));
      on("TabGroupUpdate", e => e.target.tabs.forEach(tab => this.keepGroup(tab)));
      window.addEventListener("SSWindowRestored", () => this.refresh());
      const stop = Spaces.listen(() => this.refresh());
      window.addEventListener("unload", stop, { once: true });
      this.refresh();
    },

    // What a tab is

    isEmptyPage(tab) {
      return !!read(tab, EMPTY);
    },

    describe(tab) {
      return {
        essential: tab.pinned,
        container: tab.userContextId,
        space: read(tab, SPACE) || (this.now?.id ?? ""), // A private window has no Spaces.
        pin: !tab.pinned && !!read(tab, ANCHOR),
        live: !read(tab, IDLE),
      };
    },

    /** Every tab of the window except the hidden page behind Home and pages in Peek. */
    get tabs() {
      return gBrowser.tabs.filter(tab => !tab.closing && !this.isEmptyPage(tab) && !read(tab, PEEK));
    },

    /** The tab that people see as selected. A page in Peek belongs to the tab under it. */
    get front() {
      return gSennit.peek.under(gBrowser.selectedTab) ?? gBrowser.selectedTab;
    },

    tabsOf(space) {
      return this.tabs.filter(tab => {
        const what = this.describe(tab);
        return !what.essential && what.space == space.id;
      });
    },

    openCount(space) {
      return this.tabsOf(space).filter(tab => this.describe(tab).live).length;
    },

    /** Private windows have no Spaces, so there every tab counts. */
    get isEmpty() {
      return !this.on ? !this.tabs.length : SpaceRules.isEmpty(this.tabs.map(tab => this.describe(tab)), this.now);
    },

    // Showing

    /** Firefox refuses to hide a selected or pinned tab, and one that shares the screen, which is right to stay. */
    setHidden(tab, hide) {
      if (tab.hidden == hide || (hide && tab.linkedBrowser._sharingState?.webRTC?.sharing)) {
        return;
      }
      tab.toggleAttribute("hidden", hide);
      gBrowser.tabContainer._invalidateCachedVisibleTabs();
      gBrowser.tabContainer._updateCloseButtons();
      tab.dispatchEvent(new CustomEvent(hide ? "TabHide" : "TabShow", { bubbles: true }));
    },

    showTabs() {
      for (const tab of gBrowser.tabs) {
        const show = !this.isEmptyPage(tab) && !read(tab, PEEK) && SpaceRules.isShown(this.describe(tab), this.now);
        this.setHidden(tab, !show);
      }
      for (const frame of [...gBrowser.tabGroups, ...gBrowser.splitViews]) {
        frame.hidden = frame.tabs.every(tab => tab.hidden);
      }
      gSennit.layEssentials();
    },

    /** @param {boolean} [same] whether something was only saved, and the person is still where they were */
    switchTo(space, wanted = null, same = false) {
      if (!same) {
        this.leaveForms();
      }
      const old = this.now;
      const tab = this.front;
      if (!tab.pinned && !this.isEmptyPage(tab) && read(tab, SPACE) == old.id) {
        this.last.set(old.id, tab);
      }
      this.now = Spaces.get(space.id);
      SessionStore.setCustomWindowValue(window, SPACE, this.now.id);
      const open = this.tabsOf(this.now).filter(t => this.describe(t).live);
      const last = this.last.get(this.now.id);
      const next =
        wanted ??
        (open.includes(last) ? last : open.sort((a, b) => b.lastAccessed - a.lastAccessed)[0]) ??
        this.emptyPage();
      this.setHidden(next, this.isEmptyPage(next));
      if (next != this.front) {
        gBrowser.selectedTab = next;
      }
      this.showTabs();
      this.draw();
      window.dispatchEvent(new CustomEvent("SennitSpace")); // Settings and Customize show the Space in front.
      if (this.now.id != old.id) {
        gSennit.slideSpace(Spaces.all.indexOf(this.now) > Spaces.all.findIndex(one => one.id == old.id));
      }
    },

    /** Another page or Space comes to the front. What was open belonged to the one before. */
    leaveForms() {
      this.closeForm();
      this.leavePops();
    },

    /** One small window at a time. `own` is the part that opens one now. */
    leavePops(own) {
      const { pickUp, remind, profiles, focus, bookmarks, day } = gSennit;
      [pickUp, remind, profiles, focus].forEach(part => part != own && part.close());
      own != bookmarks && bookmarks.closeShelf();
      own != day && day.closeForm();
    },

    /** Firefox always needs a selected tab, so behind Home is a hidden blank one with the Space's logins. */
    emptyPage() {
      const old = gBrowser.tabs.filter(tab => !tab.closing && this.isEmptyPage(tab));
      let page = old.find(tab => tab.userContextId == this.container);
      if (!page) {
        this.adding = true;
        page = gBrowser.addTrustedTab("about:blank", {
          skipAnimation: true,
          userContextId: this.container,
        });
        this.adding = false;
        write(page, EMPTY, "1");
        this.setHidden(page, true);
      }
      for (const tab of old) {
        if (tab != page && !tab.selected) {
          this.remove(tab);
        }
      }
      return page;
    },

    /** Another page is in front. One that opened from Home did so in the hidden page, which is a tab from now on. */
    arrived() {
      const tab = gBrowser.selectedTab;
      if (!this.isEmptyPage(tab) || isStartPage(gBrowser.currentURI.spec)) {
        gSennit.home.draw();
        return;
      }
      write(tab, EMPTY, "");
      this.setHidden(tab, false);
      if (this.on) {
        write(tab, SPACE, this.now.id);
        gBrowser.moveTabToEnd(tab); // Tabs may have opened behind Home, and a new tab comes last.
        this.showTabs();
      }
      this.draw();
    },

    // Firefox tells us what happened to a tab

    opened(tab) {
      if (this.adding) {
        return;
      }
      const from = tab.openerTab;
      const space = (from && !from.pinned && read(from, SPACE)) || this.now.id;
      write(tab, SPACE, space);
      this.update();
    },

    /** @param {?MozTabbrowserTab} moved the tab in another window that this one became */
    closed(moved) {
      this.update();
      if (moved) {
        const { gSennit: there, setTimeout: soon } = moved.documentGlobal;
        soon(() => there.spaces.adopted(moved)); // Firefox is still handing over the tab.
        setTimeout(() => this.refresh());
      }
    },

    adopted(tab) {
      if (!this.on) {
        return;
      }
      if (!read(tab, ANCHOR)) {
        write(tab, SPACE, this.now.id);
      }
      this.refresh();
    },

    /** A restart brings back only the icon of a page that was loaded. */
    keepIcon(tab) {
      if (read(tab, IDLE) && !tab.hasAttribute("image")) {
        this.drawIcon(tab, this.addressOf(tab), this.anchorOf(tab)?.look);
      }
    },

    /** The icon of the site. One that was chosen in setup and never opened shows its drawing. */
    async drawIcon(tab, url, look) {
      tab.setAttribute("image", look ? gSennit.tilePicture(look) : `page-icon:${url}`);
      if (look && (await PlacesUtils.favicons.getFaviconForPage(Services.io.newURI(url), 16)) && read(tab, IDLE)) {
        tab.setAttribute("image", `page-icon:${url}`);
      }
    },

    restored(tab) {
      this.keepIcon(tab);
      const anchor = read(tab, ANCHOR);
      if (anchor && this.tabs.some(other => other != tab && read(other, ANCHOR) == anchor)) {
        write(tab, ANCHOR, ""); // a copy of an Essential or pin
        write(tab, SPACE, this.now.id);
      }
      if (tab.pinned || this.isEmptyPage(tab)) {
        this.update();
        return;
      }
      const space = read(tab, SPACE);
      if (!Spaces.all.some(s => s.id == space)) {
        write(tab, SPACE, this.now.id);
        if (space) {
          gSennit.say(`Its Space was deleted, so it opened in ${this.now.name}`);
        }
      }
      // Firefox may still be putting the tab into its group.
      setTimeout(() => this.regroup(tab));
      // A closed tab that comes back takes the window to its own Space.
      if (tab.selected) {
        this.selected(tab);
      }
      this.update();
    },

    keepGroup(tab) {
      if (tab.group) {
        const { id, name: label, color } = TabGroupState.collect(tab.group);
        write(tab, GROUP, JSON.stringify({ id, label, color }));
      }
    },

    /** Makes the group of a reopened tab again when it closed with that tab. */
    regroup(tab) {
      const group = !tab.closing && !tab.group && !tab.pinned && read(tab, GROUP);
      if (!group) {
        return;
      }
      let kept;
      try {
        kept = JSON.parse(group);
      } catch {} // Someone changed the file. The tab comes back without a group.
      const { id, label, color } = kept ?? {};
      if (typeof id == "string" && !gBrowser.tabGroups.some(other => other.id == id)) {
        gBrowser.addTabGroup([tab], { id, label, color, insertBefore: tab });
      }
    },

    /** Once for all the tabs that open or come back together, and still before anything is painted. */
    update() {
      this.updating ??= Promise.resolve().then(() => {
        this.updating = null;
        this.showTabs();
        this.draw();
      });
    },

    /** A tab that something else selected, such as Undo or a notification, brings its Space along. */
    selected(tab) {
      this.leaveForms();
      if (read(tab, PEEK)) {
        this.setHidden(tab, true);
        this.draw();
        return;
      }
      if (tab.group?.collapsed) {
        tab.group.collapsed = false;
      }
      if (read(tab, IDLE)) {
        write(tab, IDLE, "");
      }
      if (this.isEmptyPage(tab)) {
        this.setHidden(tab, true); // Firefox shows every tab that gets selected.
      }
      if (!this.on || this.isEmptyPage(tab)) {
        this.draw();
        return;
      }
      const what = this.describe(tab);
      if (!SpaceRules.isShown(what, this.now) && !what.essential && !what.pin && OWN.test(tab.linkedBrowser.currentURI.spec)) {
        // Settings comes to the person. It never takes anyone to another Space.
        if (tab.group) {
          gBrowser.ungroupTab(tab);
        }
        write(tab, SPACE, this.now.id);
        gBrowser.moveTabToEnd(tab);
        this.switchTo(this.now, tab);
        return;
      }
      if (!SpaceRules.isShown(what, this.now)) {
        const space = what.essential
          ? Spaces.all.find(s => s.container == what.container)
          : Spaces.all.find(s => s.id == what.space);
        if (space) {
          this.switchTo(space, tab);
          return;
        }
      }
      this.draw();
    },

    // Hooks in Firefox's own tab code, see patches/0006

    /** New tabs use the Space's logins, unless the caller or the page that opened them says otherwise. */
    get container() {
      return this.on ? this.now.container : 0;
    },

    /** Tabs that closing another one must not land on: Essentials, and pins without a page. Peek always goes back to its page. */
    skipped(closing) {
      const under = gSennit.peek.under(closing);
      return gBrowser.tabs.filter(tab => {
        if (tab == closing || tab == under) {
          return false;
        }
        if (this.isEmptyPage(tab)) {
          return true;
        }
        const what = this.on && this.describe(tab);
        return what && (what.essential || !what.live);
      });
    },

    /** Where closing the last tab of a Space lands. */
    get fallback() {
      return this.hasHome ? this.emptyPage() : null;
    },

    /** Closing an Essential or a pin puts its page away and keeps the icon. Closing Home only leaves it. */
    keeps(tab) {
      if (!this.hasHome || this.leaving.has(tab)) {
        return false;
      }
      if (this.isEmptyPage(tab)) {
        if (tab.selected) {
          gSennit.home.close();
        }
        return true;
      }
      if (!this.on || !read(tab, ANCHOR)) {
        return false;
      }
      this.reset(tab);
      return true;
    },

    // Essentials and pins

    anchorOf(tab) {
      const id = read(tab, ANCHOR);
      const space = Spaces.all.find(s => s.id == read(tab, SPACE));
      const anchors = tab.pinned ? Spaces.essentials(tab.userContextId) : (space?.pins ?? []);
      return anchors.find(a => a.id == id);
    },

    addAnchorTab(anchor, { container, space = "", index }) {
      this.adding = true;
      const tab = gBrowser.addTrustedTab(anchor.url, {
        createLazyBrowser: true,
        lazyTabTitle: anchor.title || anchor.url,
        skipAnimation: true,
        userContextId: container,
      });
      // Not with addTab's own option: making a tab without a page restores one, and that unpins it.
      if (!space) {
        gBrowser.pinTab(tab);
      }
      if (index != undefined) {
        gBrowser.moveTabTo(tab, { tabIndex: index });
      }
      this.adding = false;
      write(tab, ANCHOR, anchor.id);
      write(tab, IDLE, "1");
      write(tab, SPACE, space);
      this.drawIcon(tab, anchor.url, anchor.look);
      return tab;
    },

    /** Gives a page that was in Peek a place in the strip, beside the tab it was over. */
    release(tab, beside) {
      if (this.on) {
        write(tab, SPACE, beside.pinned ? this.now.id : read(beside, SPACE));
      }
      this.adding = true;
      this.setHidden(tab, false);
      if (!beside.pinned) {
        gBrowser.moveTabAfter(tab, beside);
      }
      this.adding = false;
      if (this.on) {
        this.sort();
      }
      this.draw();
    },

    remove(tab) {
      this.leaving.add(tab);
      gBrowser.removeTab(tab, { skipPermitUnload: true, skipSessionStore: true, closeWindowWithLastTab: false });
    },

    /** Page warnings come first. Then the tab is replaced by one that loads the saved address on the next click. */
    async reset(tab) {
      if (read(tab, IDLE) && !tab.selected) {
        return;
      }
      if (tab.linkedPanel && (await gBrowser.runBeforeUnloadForTabs([tab]))) {
        return;
      }
      const anchor = this.anchorOf(tab);
      if (tab.closing || !anchor) {
        return;
      }
      if (tab.selected) {
        gBrowser._blurTab(tab);
      }
      this.addAnchorTab(anchor, {
        container: tab.userContextId,
        space: tab.pinned ? "" : read(tab, SPACE),
        index: tab._tPos,
      });
      this.remove(tab);
      this.showTabs();
      this.draw();
    },

    /** The address without a name and password, which must never be saved. */
    addressOf(tab) {
      return Services.io.createExposableURI(tab.linkedBrowser.currentURI).spec;
    },

    /** Makes an open page the Essential or pin again that it was. */
    putBack(tab, anchor, space = "") {
      if (tab.closing || !tab.isConnected) {
        return;
      }
      write(tab, ANCHOR, anchor);
      write(tab, SPACE, space);
      if (!space) {
        this.adding = true;
        gBrowser.pinTab(tab);
        this.adding = false;
      }
    },

    /** Firefox's pinning is the one way to add an Essential, so its menu, dragging and extensions all work. */
    pinned(tab) {
      if (this.adding || read(tab, ANCHOR)) {
        gSennit.layEssentials();
        return;
      }
      const url = this.addressOf(tab);
      const why = SpaceRules.canAddEssential(Spaces.data, tab.userContextId, url, this.now.container);
      if (why) {
        const { stood } = this;
        this.refused = tab;
        gBrowser.unpinTab(tab);
        // After a drop Firefox still moves the tab to where the pointer was.
        setTimeout(() => {
          stood?.();
          this.refused = null;
        });
        const { container } = this.now;
        // A login never moves. The page can open once more, with the logins that belong here.
        const offer = why == "other container" && [[`Add it ${Accounts.how(container)}`, () => this.addFresh(url, tab.label, container)]];
        gSennit.say(REFUSED[why], null, offer);
        return;
      }
      const anchor = { id: Spaces.newId(), url, title: tab.label };
      const container = tab.userContextId;
      write(tab, ANCHOR, anchor.id);
      write(tab, SPACE, "");
      const undo = Spaces.change(data => SpaceRules.addAnchor(data, { container }, anchor, this.landingAt ? this.landingAt.index++ : undefined));
      this.saveOrder();
      const { stood } = this;
      this.sayTogether("Added to Essentials", () => {
        undo();
        stood?.();
      });
    },

    /** Firefox adds or removes several chosen tabs one after the other. They share one message and one Undo. */
    sayTogether(text, undo) {
      if (this.together?.text != text) {
        this.together = { text, undos: [] };
        setTimeout(() => (this.together = null));
      }
      const { undos } = this.together;
      undos.push(undo);
      gSennit.say(undos.length > 1 ? `${undos.length} tabs ${text[0].toLowerCase()}${text.slice(1)}` : text, () => undos.toReversed().forEach(one => one()));
    },

    /** Adds an address as an Essential of a container, and opens it there. */
    addFresh(url, title, container) {
      const why = SpaceRules.canAddEssential(Spaces.data, container, url, container);
      if (why) {
        gSennit.say(REFUSED[why]);
        return;
      }
      const anchor = { id: Spaces.newId(), url, title };
      const undo = Spaces.change(data => SpaceRules.addAnchor(data, { container }, anchor));
      gBrowser.selectedTab = this.tabs.find(tab => read(tab, ANCHOR) == anchor.id);
      gSennit.say("Added to Essentials", undo);
    },

    unpinned(tab) {
      const anchor = read(tab, ANCHOR);
      if (!anchor) {
        return;
      }
      write(tab, ANCHOR, "");
      write(tab, IDLE, ""); // One that was not open stays in the list as a sleeping tab.
      write(tab, SPACE, this.now.id);
      const undo = Spaces.change(data => SpaceRules.removeAnchor(data, { container: tab.userContextId }, anchor));
      this.sayTogether("Removed from Essentials", () => {
        this.putBack(tab, anchor);
        undo();
      });
    },

    /** A tab that lands above a pin becomes one, and a pin that lands below a tab is one no longer. @returns {string} "pin", "unpin" or "" */
    landing(tab, isAbove) {
      const others = this.tabsShown.filter(other => other != tab && !other.pinned && !this.isEmptyPage(other));
      const isPin = other => this.describe(other).pin;
      if (isPin(tab)) {
        return others.some(other => isAbove(other) && !isPin(other)) ? "unpin" : "";
      }
      return others.some(other => isPin(other) && !isAbove(other)) ? "pin" : "";
    },

    /** @returns {?Function} makes the change that dropping this tab asks for */
    dropped(tab) {
      if (tab.pinned || this.isEmptyPage(tab)) {
        return null;
      }
      const isAbove = other => other._tPos < tab._tPos;
      const act = this.landing(tab, isAbove);
      const index = this.tabsShown.filter(other => isAbove(other) && this.describe(other).pin).length;
      return act ? () => (act == "pin" ? this.pin(tab, index) : this.unpin(tab)) : null;
    },

    /**
     * What letting go would do now, in the words of the menu. Firefox leaves the landing place in the data of the drag.
     *
     * @param {Element} over the element under the pointer
     */
    willDo(tab, { dropElement, dropBefore, shouldCreateGroupOnDrop, shouldDropIntoCollapsedTabGroup }, over) {
      const { pinnedTabsContainer, arrowScrollbox } = gBrowser.tabContainer;
      if (tab.pinned) {
        return arrowScrollbox.contains(over) ? "Remove from Essentials" : "";
      }
      if (pinnedTabsContainer.contains(over) || document.getElementById("pinned-drop-indicator").hasAttribute("interactive")) {
        return "Add to Essentials";
      }
      const mark = dropElement?.tabs?.at(dropBefore ? 0 : -1) ?? dropElement;
      if (shouldCreateGroupOnDrop && dropElement) {
        return gSennit.split.willJoin(tab, dropElement);
      }
      if (!gBrowser.isTab(mark) || mark == tab || this.isEmptyPage(tab) || shouldDropIntoCollapsedTabGroup) {
        return "";
      }
      const act = this.landing(tab, other => other._tPos < mark._tPos || (other == mark && !dropBefore));
      return { pin: `Pin to ${this.now.name}`, unpin: "Unpin", "": "" }[act];
    },

    pin(tab, index) {
      const url = this.addressOf(tab);
      if (!SpaceRules.canKeep(url)) {
        gSennit.say("Only web pages can be pinned");
        return;
      }
      const anchor = { id: Spaces.newId(), url, title: tab.label };
      const space = read(tab, SPACE);
      write(tab, ANCHOR, anchor.id);
      const beside = tab.group && tab.splitview && gSennit.split.remember(tab.splitview);
      if (beside) {
        gSennit.split.leave(tab);
      }
      const rejoin = this.leaveGroup(tab);
      const undo = Spaces.change(data => SpaceRules.addAnchor(data, { space }, anchor, index));
      this.sayTogether(`Pinned to ${Spaces.get(space).name}`, () => {
        undo();
        rejoin();
        beside?.();
      });
    },

    /** All chosen tabs, in their order. */
    pinChosen(tab, index = Infinity) {
      const tabs = this.chosen(tab).filter(one => !one.pinned && !read(one, ANCHOR));
      const fit = tabs.filter(one => SpaceRules.canKeep(this.addressOf(one)));
      (fit.length ? fit : tabs.slice(0, 1)).forEach((one, n) => this.pin(one, index + n));
    },

    unpin(tab) {
      const anchor = read(tab, ANCHOR);
      const space = read(tab, SPACE);
      const undo = Spaces.change(data => SpaceRules.removeAnchor(data, { space }, anchor));
      this.sayTogether("Unpinned", () => {
        this.putBack(tab, anchor, space);
        undo();
      });
    },

    /** What the menu of a tab, or dragging it, is about: every chosen tab, if it is one of them. */
    chosen: tab => (tab.multiselected && tab.ownerDocument == document ? gBrowser.selectedTabs : [tab]),

    /** Tabs leave their group when they go to another Space. Pages that stand side by side go together. */
    moveTo(tab, space) {
      const all = this.chosen(tab).flatMap(one => one.splitview?.tabs ?? [one]);
      const tabs = [...new Set(all)].filter(one => one.ownerDocument == document && !one.pinned && !read(one, ANCHOR) && !this.isEmptyPage(one));
      if (!tabs.length) {
        return;
      }
      const views = [];
      for (const one of all) {
        if (one.splitview && !tabs.includes(one)) {
          views.push(gSennit.split.remember(one.splitview));
          gSennit.split.leave(one); // A pin stays in its Space.
        }
      }
      const back = [...new Set(tabs.map(one => one.splitview ?? one))].map(part => this.leaveGroup(part));
      gBrowser.clearMultiSelectedTabs();
      this.moveTabs(tabs, space, () => back.toReversed().forEach(rejoin => rejoin()), () => views.forEach(again => again()));
    },

    /** @returns {Function} puts an ordinary tab back to where it stands now: Space, group, split view and place */
    placeOf(tab) {
      const { _tPos: tabIndex, group, splitview } = tab;
      const space = read(tab, SPACE);
      const beside = splitview && gSennit.split.remember(splitview);
      const rejoin = this.groupOf(tab);
      return () => {
        if (!tab.isConnected || tab.closing || tab.pinned) {
          return;
        }
        if (Spaces.all.some(one => one.id == space)) {
          write(tab, SPACE, space);
          this.showTabs();
        }
        group ? rejoin() : gBrowser.moveTabTo(tab, { tabIndex });
        beside?.();
      };
    },

    leaveGroup(part) {
      const rejoin = this.groupOf(part);
      if (part.group) {
        part.tabs ? gBrowser.ungroupSplitView(part) : gBrowser.ungroupTab(part);
      }
      return rejoin;
    },

    /**
     * @param {Element} part a tab, or a split view as a whole
     * @returns {Function} puts it back in its place in its group, also when the group is gone
     */
    groupOf(part) {
      const { group } = part;
      if (!group) {
        return () => {};
      }
      const tabs = part.tabs ?? [part];
      const { id, name: label, color } = TabGroupState.collect(group);
      const next = group.tabs[group.tabs.indexOf(tabs.at(-1)) + 1];
      return () => {
        const there = part.isConnected ? [part] : tabs.filter(tab => tab.isConnected); // The split view may be gone.
        const now = gBrowser.tabGroups.find(one => one.id == id);
        if (!now) {
          there.length && gBrowser.addTabGroup(there, { id, label, color, insertBefore: there[0] });
          return;
        }
        for (const one of there) {
          next?.group == now ? gBrowser.moveTabBefore(one, next) : gBrowser.moveTabToExistingGroup(one.tabs?.[0] ?? one, now);
        }
      };
    },

    moveGroupTo(group, space) {
      this.moveTabs(group.tabs, space);
    },

    /** For Undo, `before` runs first and `after` when the tabs are in their Space again. */
    moveTabs(tabs, space, before = () => {}, after = () => {}) {
      const from = read(tabs[0], SPACE);
      const put = id => {
        tabs.forEach(tab => write(tab, SPACE, id));
        const tab = this.front;
        this.switchTo(this.now, tabs.includes(tab) || this.isEmptyPage(tab) ? null : tab);
      };
      put(space.id);
      gSennit.say(tabs.length > 1 ? `Moved ${tabs.length} tabs to ${space.name}` : `Moved to ${space.name}`, () => {
        before();
        put(from);
        after();
      });
    },

    /** The active tab is never inside a closed group. The next tab becomes active, and without one the group stays open. */
    groupCollapsed(group) {
      // Firefox also closes a group while it is dragged, and opens it again after.
      if (this.front.group != group || group.labelElement._dragData) {
        return;
      }
      const all = gBrowser.visibleTabs;
      const at = all.indexOf(group.tabs.at(-1));
      const next = [...all.slice(at + 1), ...all.slice(0, at).reverse()].find(tab => {
        const what = this.describe(tab);
        return !tab.group?.collapsed && tab.group != group && !what.essential && what.live;
      });
      if (next) {
        gBrowser.selectedTab = next;
      } else {
        group.collapsed = false;
      }
    },

    /** Makes this window's tabs agree with the saved Spaces, pins and Essentials. */
    refresh() {
      const { id: before } = this.now;
      this.now = Spaces.get(before);
      const wanted = new Map();
      for (const [container, anchors] of Object.entries(Spaces.data.essentials)) {
        for (const anchor of anchors) {
          wanted.set(anchor.id, { anchor, container: Number(container), space: "" });
        }
      }
      for (const space of Spaces.all) {
        for (const anchor of space.pins) {
          wanted.set(anchor.id, { anchor, container: space.container, space: space.id });
        }
      }
      const have = new Set();
      // An open page goes first, so a second, empty icon for it is the one that goes.
      for (const tab of this.tabs.sort((a, b) => !!read(a, IDLE) - !!read(b, IDLE))) {
        const id = read(tab, ANCHOR);
        if (!id) {
          // The first tab of a window, or one whose Space another window deleted. No tab may be lost from view.
          if (!tab.pinned && !this.leaving.has(tab) && !Spaces.all.some(s => s.id == read(tab, SPACE))) {
            write(tab, SPACE, this.now.id);
          }
          continue;
        }
        const want = wanted.get(id);
        if (want && !want.space && !tab.pinned && !have.has(id)) {
          this.putBack(tab, id); // Firefox drops the pin when it moves a tab to another window.
        }
        if (want && !have.has(id) && !!want.space != tab.pinned) {
          have.add(id);
          this.keepIcon(tab);
          if (tab.group) {
            tab.splitview && gSennit.split.leave(tab);
            this.sorting = true; // Nobody dragged it. Saving this as a new order would come back here without end.
            gBrowser.ungroupTab(tab);
            this.sorting = false;
          }
        } else if (read(tab, IDLE) && !tab.selected) {
          this.remove(tab);
        } else {
          // It is no Essential or pin any more, and its page is open, so it stays as an ordinary tab.
          write(tab, ANCHOR, "");
          write(tab, SPACE, Spaces.all.some(s => s.id == read(tab, SPACE)) ? read(tab, SPACE) : this.now.id);
          if (tab.pinned) {
            gBrowser.unpinTab(tab);
          }
        }
      }
      for (const [id, want] of wanted) {
        if (!have.has(id)) {
          this.addAnchorTab(want.anchor, want);
        }
      }
      this.sort();
      const tab = this.front;
      // Home stays when something is saved, also after a tab opened behind it.
      const home = gSennit.home.isOver || (this.now.id == before && tab.userContextId == this.container);
      const stay = this.isEmptyPage(tab) ? home : this.tabsShown.includes(tab);
      this.switchTo(this.now, stay ? tab : null, stay && this.now.id == before);
    },

    get tabsShown() {
      return this.tabs.filter(tab => SpaceRules.isShown(this.describe(tab), this.now));
    },

    /** Essentials and pins stand in the saved order, and pins come before the other tabs. */
    sort() {
      const lists = [...Object.values(Spaces.data.essentials), ...Spaces.all.map(space => space.pins)];
      const ids = lists.flat().map(anchor => anchor.id);
      this.sorting = true;
      const byId = new Map(this.tabs.map(tab => [read(tab, ANCHOR), tab]));
      let pinned = 0;
      let index = gBrowser.pinnedTabCount;
      for (const id of ids) {
        const tab = byId.get(id);
        if (tab?.splitview) {
          continue; // It stands beside another page, below the pins, and comes back to its place.
        }
        const to = tab?.pinned ? pinned++ : index++;
        if (tab && tab._tPos != to) {
          gBrowser.moveTabTo(tab, { tabIndex: to, forceUngrouped: true }); // or it joins the group that stands there
        }
      }
      this.sorting = false;
    },

    /** The person dragged a tab. Essentials and pins remember the new order. */
    saveOrder() {
      if (this.sorting || this.adding) {
        return;
      }
      const order = this.tabs.map(tab => read(tab, ANCHOR));
      const beside = new Set(this.tabs.filter(tab => tab.splitview || tab.group).map(tab => read(tab, ANCHOR))); // These keep their place.
      const sort = anchors => {
        const others = anchors.filter(a => !beside.has(a.id)).sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
        anchors.splice(0, anchors.length, ...anchors.map(a => (beside.has(a.id) ? a : others.shift())));
        return anchors;
      };
      const lists = data => [...Object.values(data.essentials), ...data.spaces.map(s => s.pins)];
      const before = JSON.stringify(lists(Spaces.data));
      if (before != JSON.stringify(lists(structuredClone(Spaces.data)).map(sort))) {
        Spaces.change(data => lists(data).forEach(sort));
      }
      // An ordinary tab stays below the pins. Firefox is still moving it now.
      const pins = this.tabs.filter(tab => this.describe(tab).pin && !tab.splitview);
      if (pins.at(-1)?._tPos >= gBrowser.pinnedTabCount + pins.length) {
        setTimeout(() => this.sort());
      }
    },

    // Whole Spaces

    create({ name, icon, color, container, theme = {}, home = null }) {
      const space = { id: Spaces.newId(), name, icon, color, container, theme, home, pins: [] };
      Spaces.change(data => data.spaces.push(space));
      this.switchTo(space);
      return space;
    },

    edit(space, change) {
      return Spaces.change(data => SpaceRules.editSpace(data, space.id, change));
    },

    move(space, by) {
      const undo = Spaces.change(data => SpaceRules.moveSpace(data, space.id, by));
      gSennit.say(`Moved ${space.name}`, undo);
    },

    /**
     * Firefox hears of a page's address and scroll position a little late, and without them Undo brings back blank tabs.
     * A page that hangs must not hold this up.
     */
    flush(tabs) {
      const asked = tabs.filter(tab => tab.linkedPanel).map(tab => TabStateFlusher.flush(tab.linkedBrowser));
      return Promise.race([Promise.all(asked), new Promise(done => setTimeout(done, 2000))]);
    },

    /** Asked before `tabs` close. The answer brings them back to their place, group and split view, asleep until the next click. `all` may hold pins too. */
    bringBack(tabs, all = tabs) {
      const views = [...new Set(all.map(tab => tab.splitview).filter(Boolean))].map(view => ({ again: gSennit.split.remember(view), pins: new Map(view.tabs.map(tab => [tab, read(tab, ANCHOR)])) }));
      const closed = tabs.map(tab => ({ old: tab, state: SessionStore.getTabState(tab), tabIndex: tab._tPos, group: tab.group && TabGroupState.collect(tab.group) }));
      return () => {
        const gone = new Map();
        const now = new Map();
        for (const { old, state, tabIndex, group } of closed.sort((a, b) => a.tabIndex - b.tabIndex)) {
          const tabGroup = group && gBrowser.tabGroups.find(one => one.id == group.id);
          const tab = gBrowser.addTrustedTab("about:blank", {
            createLazyBrowser: true,
            skipAnimation: true,
            userContextId: JSON.parse(state).userContextId ?? 0,
            tabIndex,
            tabGroup,
          });
          SessionStore.setTabState(tab, state);
          delete tab.linkedBrowser._cachedCurrentURI; // Firefox keeps "about:blank" if something asked before the state was there.
          now.set(old, tab);
          if (group && !tabGroup) {
            gone.getOrInsertComputed(group.id, () => ({ ...group, tabs: [] })).tabs.push(tab);
          }
        }
        for (const { id, name, color, collapsed, tabs: members } of gone.values()) {
          gBrowser.addTabGroup(members, { id, label: name, color, insertBefore: members[0] }).collapsed = collapsed;
        }
        for (const { again, pins } of views) {
          // A pin is back already, in a new tab.
          again(tab => now.get(tab) ?? (pins.get(tab) ? this.tabs.find(one => read(one, ANCHOR) == pins.get(tab)) : null) ?? tab);
        }
      };
    },

    /** Page warnings come first. One Undo brings the Space, its pins and its tabs back. */
    async delete(space) {
      if (Spaces.all.length < 2) {
        return;
      }
      const tabs = this.tabsOf(space);
      if (await gBrowser.runBeforeUnloadForTabs(tabs.filter(tab => tab.linkedPanel))) {
        return;
      }
      await this.flush(tabs);
      // Someone may have deleted it, or every other Space, while the pages answered.
      if (!Spaces.all.some(s => s.id == space.id) || Spaces.all.length < 2) {
        return;
      }
      const back = this.bringBack(tabs.filter(tab => !tab.closing && !read(tab, ANCHOR)), tabs); // Pins come back with their Space.
      const at = Spaces.all.findIndex(s => s.id == space.id);
      if (this.now.id == space.id) {
        this.switchTo(Spaces.all[at + 1] ?? Spaces.all[at - 1]);
      }
      tabs.forEach(tab => this.remove(tab));
      const undo = Spaces.change(data => SpaceRules.removeSpace(data, space.id));
      gSennit.say(`Deleted ${space.name}`, () => {
        undo();
        back();
        this.switchTo(Spaces.get(space.id));
      });
    },

    /** space-bar.js draws the Spaces and Home. */
    draw() {},
  };
}
