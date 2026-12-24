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

  /** Read once, at the first use. JSONFile sets a damaged file aside and starts with an empty one. */
  get data() {
    if (!file) {
      const folder = PathUtils.join(PathUtils.profileDir, "sennit");
      file = new lazy.JSONFile({
        path: PathUtils.join(folder, "spaces.json"),
        dataPostProcessor: saved => SpaceRules.clean(saved, newId),
        beforeSave: () => IOUtils.makeDirectory(folder),
      });
      file.ensureDataReady();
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
   * Every change goes through here, so every window hears of it and it can be undone.
   *
   * @param {Function} change gets the data and changes it
   * @returns {Function} puts everything back as it was before
   */
  change(change) {
    const before = structuredClone(this.data);
    change(this.data);
    this.tell();
    return () => {
      Object.assign(this.data, structuredClone(before));
      this.tell();
    };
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
