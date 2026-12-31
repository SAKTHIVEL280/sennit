/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/** The profile's Spaces, their pins, and the Essentials of each container. One file, shared by every window. */

import { SpaceRules } from "./SpaceRules.sys.mjs";

const lazy = {};
ChromeUtils.defineESModuleGetters(lazy, {
  JSONFile: "resource://gre/modules/JSONFile.sys.mjs",
});

const newId = () => Services.uuid.generateUUID().toString().slice(1, -1);
const listeners = new Set();
let file;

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
      let keep = false;
      file = new lazy.JSONFile({
        path,
        backupTo: `${path}.backup`,
        dataPostProcessor: saved => SpaceRules.clean(saved, newId, () => (keep = true)),
        beforeSave: async () => {
          await IOUtils.makeDirectory(folder);
          if (!(await IOUtils.exists(path))) {
            // The first save has none before it, so it makes its own copy.
            await IOUtils.writeJSON(`${path}.backup`, file.data);
          } else if (keep) {
            await IOUtils.copy(path, await IOUtils.createUniqueFile(folder, "spaces.json.kept", 0o600));
            keep = false;
          }
        },
      });
      file.ensureDataReady();
      if (!keep) {
        // The copy is one save behind, so the name of a deleted Space would stay in it for as long as nothing changes.
        ChromeUtils.idleDispatch(() => IOUtils.copy(path, `${path}.backup`).catch(() => {})); // a new profile has none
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
