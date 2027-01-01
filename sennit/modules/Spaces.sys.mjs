/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/** The profile's Spaces, their pins, and the Essentials of each container. One file, shared by every window. */

import { SpaceRules } from "./SpaceRules.sys.mjs";

const lazy = {};
ChromeUtils.defineESModuleGetters(lazy, {
  JSONFile: "resource://gre/modules/JSONFile.sys.mjs",
  setTimeout: "resource://gre/modules/Timer.sys.mjs",
});

const newId = () => Services.uuid.generateUUID().toString().slice(1, -1);
const listeners = new Set();
let file;
let failedAt = -Infinity;

/** A full disk, or another program that holds the file. What was saved before is whole, and the change is still here. */
const failed = error => {
  console.error("Sennit: the Spaces were not saved", error.name);
  const now = ChromeUtils.now();
  const again = now - failedAt < 20000; // The tries follow each other within seconds, and the first has told it.
  failedAt = now;
  if (!again) {
    Services.wm.getMostRecentWindow("navigator:browser")?.gSennit?.say("Your Spaces and pins are not saved. The disk may be full. Sennit tries again");
  }
  lazy.setTimeout(() => file.saveSoon(), 5000);
};

export const Spaces = {
  newId,

  /**
   * Read once, at the first use. For a damaged or missing file JSONFile uses the copy from the save before. A
   * file with parts we cannot read, or from a newer Sennit, is copied before anything is saved over it.
   */
  get data() {
    if (!file) {
      const folder = PathUtils.join(PathUtils.profileDir, "sennit");
      const path = PathUtils.join(folder, "spaces.json");
      const backup = `${path}.backup`;
      let keep = false;
      file = new lazy.JSONFile({
        path,
        backupTo: backup,
        dataPostProcessor: saved => SpaceRules.clean(saved, newId, () => (keep = true)),
        saveFailureHandler: failed,
        beforeSave: async () => {
          try {
            await IOUtils.makeDirectory(folder);
            const isThere = await IOUtils.exists(path);
            if (!isThere && !(await IOUtils.exists(backup))) {
              // The first save has none before it, so it makes its own copy. After a save that failed the copy is the
              // only good one: Firefox puts the old file there before it writes.
              await IOUtils.writeJSON(backup, file.data, { tmpPath: `${backup}.tmp` });
            } else if (isThere && keep) {
              await IOUtils.copy(path, await IOUtils.createUniqueFile(folder, "spaces.json.kept", 0o600));
              keep = false;
            }
          } catch (error) {
            failed(error); // The handler above hears only of the file itself.
            throw error;
          }
        },
      });
      file.ensureDataReady();
      if (!keep) {
        // The copy is one save behind, so the name of a deleted Space would stay in it for as long as nothing changes.
        ChromeUtils.idleDispatch(() => IOUtils.copy(path, backup).catch(() => {})); // a new profile has none
      }
      Services.obs.addObserver(({ wrappedJSObject: gone }) => {
        this.dropContainer(Number(gone.userContextId));
      }, "contextual-identity-deleted");
    }
    return file.data;
  },

  get all() {
    return this.data.spaces;
  },

  /** A Space by id, or the first one when that id is gone. */
  get(id) {
    return this.all.find(s => s.id == id) ?? this.all[0];
  },

  essentials(container) {
    return this.data.essentials[container] ?? [];
  },

  /**
   * Every change goes through here, so every window hears of it.
   *
   * @param {Function} change gets the data, changes it and returns its way back, see SpaceRules
   * @returns {Function} takes that way back, once
   */
  change(change) {
    const back = change(this.data);
    this.tell();
    return () => this.change(back);
  },

  dropContainer(id) {
    this.change(data => SpaceRules.dropContainer(data, id));
  },

  tell() {
    file.saveSoon();
    for (const listener of [...listeners]) {
      listener();
    }
  },

  listen(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
};
