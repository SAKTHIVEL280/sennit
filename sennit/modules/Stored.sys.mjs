/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/** What Sennit itself keeps on this computer, for the data manager. Everything of its own is in one folder. */

import { LibraryRules } from "./LibraryRules.sys.mjs";
import { LibraryStore } from "./Library.sys.mjs";

const folder = () => PathUtils.join(PathUtils.profileDir, "sennit");

// The first match counts. `old` marks what Sennit no longer needs, and only the person may want.
const FILES = [
  [/^library\.sqlite$/, "Your notes, tasks, bookmark notes and reminders"],
  [/^library-copy\.sqlite$/, "A copy of them, used if the first file is damaged"],
  [/^library\.sqlite-journal$/, "A change that is being saved"],
  [/^library-fresh\.sqlite/, "A copy that is being made"],
  [/^library-.*damaged-\d+\.sqlite$/, "A damaged library that was replaced", true],
  [/^home-[\w-]+\.\w+\.part$/, "A picture that is being saved"],
  [/^home-[\w-]+\.\w+$/, "A picture behind Home or the window"],
  [/^spaces\.json$/, "Your Spaces, pins and Essentials"],
  [/^spaces\.json\.backup$/, "A copy of your Spaces, used if the first file is damaged"],
  [/^spaces\.json(-\d+)?\.corrupt$/, "A damaged file of Spaces that was replaced", true],
  [/^spaces\.json(-\d+)?\.kept(-\d+)?$/, "An earlier file of Spaces with parts this version cannot read", true],
];

export const Stored = {
  /** { records: { note: 3, ... }, files: [{ name, what, old, size, place }], folder } */
  async list() {
    const records = Object.fromEntries(LibraryRules.kinds.map(kind => [kind, 0]));
    for (const { kind } of await LibraryStore.list(null)) {
      records[kind]++;
    }
    const files = [];
    for (const path of await IOUtils.getChildren(folder())) {
      const name = PathUtils.filename(path);
      const at = FILES.findIndex(([test]) => test.test(name));
      const [, what = "Unknown to this version of Sennit", old = false] = FILES[at] ?? [];
      // A file can go away while this looks, such as the one of a change being saved.
      const { size } = await IOUtils.stat(path).catch(() => ({}));
      if (size !== undefined) {
        files.push({ name, what, old, size, place: at < 0 ? FILES.length : at });
      }
    }
    files.sort((a, b) => a.place - b.place || a.name.localeCompare(b.name));
    return { records, files, folder: folder() };
  },

  async removeOld() {
    const old = (await this.list()).files.filter(file => file.old);
    await Promise.all(old.map(({ name }) => IOUtils.remove(PathUtils.join(folder(), name)))); // One that stays does not keep the others.
  },
};
