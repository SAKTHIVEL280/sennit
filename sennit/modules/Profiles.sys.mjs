/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/**
 * Separate profiles (docs/product.md). They are Firefox's: each has a folder of its own, and its windows run in a
 * program of their own. All of them share one small list, SelectableProfileService.sys.mjs, with each one's name.
 * Sennit adds an icon and a color to it, as a shared setting. Nothing else about a profile is ever put there, so one
 * can only change or delete itself.
 */

import { SpaceRules } from "./SpaceRules.sys.mjs";
import { ICONS } from "./Icons.sys.mjs";

const lazy = {};
ChromeUtils.defineESModuleGetters(lazy, {
  BackupService: "resource:///modules/backup/BackupService.sys.mjs",
  LoginHelper: "resource://gre/modules/LoginHelper.sys.mjs",
  PlacesUtils: "resource://gre/modules/PlacesUtils.sys.mjs",
  SelectableProfileService: "resource:///modules/profiles/SelectableProfileService.sys.mjs",
});

const LOOK = "sennit.profile."; // and its number: "school rose"
const GONE = "gone"; // in place of its look, see deleteThis()
const listeners = new Set();
let all = [];
let loading = null;

const look = id => {
  const [icon, color] = Services.prefs.getStringPref(LOOK + id, "").split(" ");
  return { icon: Object.hasOwn(ICONS, icon) ? icon : "star", color: SpaceRules.COLORS.includes(color) ? color : "blue" };
};

const read = async () => {
  const service = lazy.SelectableProfileService;
  const found = service.initialized ? await service.getAllProfiles() : [];
  const left = found.filter(({ id }) => Services.prefs.getStringPref(LOOK + id, "") != GONE);
  all = left.map(({ id, name }) => ({ id, name, here: id == service.currentProfile?.id, ...look(id) }));
  listeners.forEach(listener => listener());
};

/** @param {File} badge the picture Windows shows on its taskbar button */
const write = async (profile, { name, icon, color, badge }) => {
  if (profile.name != name) {
    await profile.setNameAsync(name);
  }
  Services.prefs.setStringPref(LOOK + profile.id, `${icon} ${color}`);
  await lazy.SelectableProfileService.trackPref(LOOK + profile.id);
  const old = profile.hasCustomAvatar && profile.getAvatarPath();
  await profile.setAvatar(badge);
  if (old) {
    await IOUtils.remove(old, { ignoreAbsent: true });
  }
  await read();
};

export const Profiles = {
  /** Every profile: { id, name, icon, color, here }. Empty until a second one was made. */
  get all() {
    return all;
  },

  /** The one these windows belong to, or undefined. */
  get here() {
    return all.find(({ here }) => here);
  },

  /** Whether there will be a name to show, before the list was read. */
  get expected() {
    return lazy.SelectableProfileService.hasCreatedSelectableProfiles();
  },

  /** False where a policy of the company forbids it, or the browser was started with a folder of its own. */
  get canMake() {
    return lazy.SelectableProfileService.isEnabled;
  },

  load() {
    loading ??= (async () => {
      Services.obs.addObserver(() => read().catch(console.error), "sps-profiles-updated");
      if (this.expected) {
        await lazy.SelectableProfileService.init();
      }
      await read();
    })();
    return loading;
  },

  listen(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },

  /** Makes a new one and opens it in its own window. */
  async create(form) {
    const service = lazy.SelectableProfileService;
    const profile = await service.createNewProfile(false, null, "sennit");
    await service.setShowProfileSelectorWindow(false); // With a second profile, Firefox would ask at every start.
    await write(profile, form);
    service.launchInstance(profile);
  },

  /** Only this one. */
  change(form) {
    return write(lazy.SelectableProfileService.currentProfile, form);
  },

  async open(id) {
    const service = lazy.SelectableProfileService;
    service.launchInstance(await service.getProfile(id));
  },

  /** What Firefox keeps in this one. Spaces, tabs and notes are counted by the window. */
  async counts() {
    const { bookmarks, promiseDBConnection, tagsFolderId } = lazy.PlacesUtils;
    const db = await promiseDBConnection.call(lazy.PlacesUtils);
    const [row] = await db.executeCached(
      `SELECT count(*) FROM moz_bookmarks b JOIN moz_bookmarks p ON p.id = b.parent AND p.parent <> :tags WHERE b.type = :type`,
      { tags: tagsFolderId, type: bookmarks.TYPE_BOOKMARK }
    );
    return { bookmarks: row.getResultByIndex(0), passwords: (await lazy.LoginHelper.getAllUserFacingLogins()).length };
  },

  /**
   * Deletes this one, opens another and quits. The same steps as Firefox's own page (ProfilesParent.sys.mjs).
   *
   * @returns {boolean} false when something, such as a page with unsaved text, wants to stay
   */
  async deleteThis() {
    const service = lazy.SelectableProfileService;
    const next = all.find(({ here }) => !here);
    const cancel = Cc["@mozilla.org/supports-PRBool;1"].createInstance(Ci.nsISupportsPRBool);
    Services.obs.notifyObservers(cancel, "quit-application-requested");
    if (cancel.data || !next) {
      return false;
    }
    const { currentProfile } = service;
    await lazy.BackupService.maybeRemoveFromEnabledListPref();
    // Firefox takes it out of the list only when it closes, and tells nobody then. This tells the others now.
    const key = LOOK + currentProfile.id;
    const was = Services.prefs.getStringPref(key, "");
    const tell = async value => {
      Services.prefs.setStringPref(key, value);
      await service.trackPref(key);
    };
    await tell(GONE);
    try {
      await service.deleteCurrentProfile();
    } catch (error) {
      await tell(was);
      throw error;
    }
    if (currentProfile.hasCustomAvatar) {
      await IOUtils.remove(currentProfile.getAvatarPath(), { ignoreAbsent: true });
    }
    await this.open(next.id);
    Services.startup.quit(Ci.nsIAppStartup.eAttemptQuit);
    return true;
  },
};
