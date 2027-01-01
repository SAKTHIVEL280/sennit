/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/* Puts unused tabs to sleep and keeps busy ones awake. See "Sleeping tabs" in docs/product.md.
   Firefox's own unloader, which works when Windows is short of memory, asks isBusy too. */

import { setInterval, setTimeout } from "resource://gre/modules/Timer.sys.mjs";

const lazy = {};
ChromeUtils.defineESModuleGetters(lazy, {
  Downloads: "resource://gre/modules/Downloads.sys.mjs",
  PrivateBrowsingUtils: "resource://gre/modules/PrivateBrowsingUtils.sys.mjs",
  webrtcUI: "resource:///modules/webrtcUI.sys.mjs",
});

const MINUTE = 60 * 1000;
const READY = "sennit.ready.tabs";
const ON_BATTERY = [2, 5]; // tabs that load ahead at most without a plug, usually and when speed comes first
const KEEP = "sennit-keep-awake"; // the permission of a site that someone keeps awake

/** The site of a tab. A sleeping tab has no page that could say it, only its address. */
const principal = tab =>
  // Since a restart nobody opened it: its page is still a blank one.
  (!tab.hasAttribute("pending") && tab.linkedBrowser.contentPrincipal) ||
  Services.scriptSecurityManager.createContentPrincipal(tab.linkedBrowser.currentURI, {
    userContextId: tab.userContextId,
    privateBrowsingId: lazy.PrivateBrowsingUtils.isBrowserPrivate(tab.linkedBrowser) ? 1 : 0,
  });

export const Sleep = {
  start() {
    if (this.started) {
      return;
    }
    this.started = true;
    ChromeUtils.registerWindowActor("SennitSleep", {
      child: { esModuleURI: "resource:///modules/sennit/SleepChild.sys.mjs" },
      allFrames: true,
      messageManagerGroups: ["browsers"],
    });
    setInterval(() => this.check(Date.now()), 5 * MINUTE);
  },

  /** How many tabs get their page ahead on a PC with this much memory, each takes 230 to 290 MB, measured with large sites. */
  readyTabs: (isFast = false, bytes = Services.sysinfo.getProperty("memsize")) => (bytes > 15e9 ? [5, 10] : bytes > 7.5e9 ? [2, 4] : [0, 1])[Number(isFast)],

  /**
   * After a start only the tab in front has its page. Once it is there, those that were used last before get theirs too,
   * all at the same time, so that a click shows them at once. Windows gives pages in the background the lowest priority
   * (WindowsProcessPriority.cpp), so they take only what the page in front leaves over. An Essential or pin without an open
   * page stays as it is, and during Focus nothing loads that nobody opened. All windows share one count, because they share
   * the memory.
   *
   * @returns {number} how many were woken
   */
  async wakeRecent(window) {
    const pref = Services.prefs.getIntPref(READY, 0); // -1 goes by the memory, -2 too and takes twice as many (Priority.sys.mjs).
    const isFast = pref == -2;
    let most = pref < 0 ? this.readyTabs(isFast) : pref;
    const { gBrowser, gSennit } = window;
    const late = Date.now() + MINUTE;
    while (most && !window.closed && gBrowser.selectedTab.hasAttribute("busy") && Date.now() < late) {
      await new Promise(done => setTimeout(done, 100));
    }
    if (!most || window.closed || Date.now() >= late) {
      return 0;
    }
    if (!(await window.navigator.getBattery()).charging) {
      most = Math.min(most, ON_BATTERY[Number(isFast)]);
    }
    if (window.closed || Services.io.offline || gSennit.focus?.now) {
      return 0;
    }
    const waiting = gBrowser.tabs
      .filter(tab => tab.hasAttribute("pending") && !tab.closing && !this.woken.has(tab) && this.canKeep(tab) && gSennit.spaces.describe(tab).live)
      .sort((a, b) => b.lastAccessed - a.lastAccessed)
      .slice(0, Math.max(0, most - this.ready));
    for (const tab of waiting) {
      this.ready++;
      this.woken.set(tab, Date.now());
      tab.linkedBrowser.reload(); // Firefox's way for a tab that waits: it loads once, and sound and video wait for the person.
    }
    return waiting.length;
  },
  ready: 0,
  woken: new WeakMap(),

  /** Puts every tab to sleep that was unused for long enough and is not busy. */
  async check(now) {
    const minutes = Services.prefs.getIntPref("sennit.sleep.minutes", 120);
    if (minutes <= 0 || this.checking) {
      return;
    }
    this.checking = true;
    try {
      for (const { gBrowser } of Services.wm.getEnumerator("navigator:browser")) {
        for (const tab of gBrowser?.tabs ?? []) {
          const due = () => tab.linkedPanel && !tab.selected && now - Math.max(tab.lastAccessed, this.woken.get(tab) ?? 0) >= minutes * MINUTE;
          if (!due() || (await this.isBusy(tab))) {
            continue;
          }
          await gBrowser.prepareDiscardBrowser(tab); // saves its address and scroll position
          // Someone may have opened the tab in the meantime.
          if (tab.isConnected && due()) {
            gBrowser.discardBrowser(tab);
          }
        }
      }
    } finally {
      this.checking = false;
    }
  },

  async isBusy(tab) {
    const browser = tab.linkedBrowser;
    return (
      tab.selected ||
      !tab.linkedPanel ||
      !!tab.splitview ||
      tab.undiscardable ||
      !browser.isRemoteBrowser ||
      browser.currentURI.schemeIs("about") || // the blank page behind Home, for one
      lazy.PrivateBrowsingUtils.isBrowserPrivate(browser) ||
      this.isKept(tab) ||
      !!(await this.busyWith(tab))
    );
  },

  /**
   * What would be lost with the page of this tab. It is busy unless every part of it says that it is not, and no answer
   * counts as work.
   *
   * @returns {Promise<"" | "sound" | "media" | "text" | "asks" | "work">} "asks" is a page that wants to warn first
   */
  async busyWith(tab) {
    const browser = tab.linkedBrowser;
    if (!tab.linkedPanel || tab.hasAttribute("pending")) {
      return ""; // It sleeps.
    }
    if (tab.soundPlaying) {
      return "sound";
    }
    if (tab.pictureinpicture) {
      return "media";
    }
    const top = browser.browsingContext;
    if (
      !top ||
      tab.documentGlobal.gSennit?.peek.over(tab) ||
      tab.hasAttribute("busy") ||
      lazy.webrtcUI.browserHasStreams(browser) ||
      ["geo", "xr", "serial"].some(use => browser._sharingState?.[use]) // follows the location, for one
    ) {
      return "work";
    }
    const frames = top.getAllBrowsingContextsInSubtree();
    try {
      const downloads = await (await lazy.Downloads.getList(lazy.Downloads.ALL)).getAll();
      if (downloads.some(d => !d.stopped && frames.some(frame => frame.id == d.source.browsingContextId))) {
        return "work";
      }
      const answers = frames.map(async ({ currentWindowGlobal: page }) => {
        if (!page || page.hasActivePeerConnections()) {
          return "work";
        }
        return (await page.getActor("SennitSleep").sendQuery("isBusy")) || (page.hasBeforeUnload ? "asks" : "");
      });
      const late = new Promise(done => setTimeout(() => done(["work"]), 2000));
      const said = await Promise.race([Promise.all(answers), late]);
      return ["text", "media", "asks", "work"].find(what => said.includes(what)) ?? "";
    } catch (e) {
      return "work"; // The page closed or crashed while it was asked.
    }
  },

  canKeep: tab => /^https?$/.test(principal(tab).scheme),

  isKept: tab => Services.perms.testPermissionFromPrincipal(principal(tab), KEEP) == Services.perms.ALLOW_ACTION,

  keep(tab, on) {
    if (on) {
      Services.perms.addFromPrincipal(principal(tab), KEEP, Services.perms.ALLOW_ACTION);
    } else {
      Services.perms.removeFromPrincipal(principal(tab), KEEP);
    }
  },
};
