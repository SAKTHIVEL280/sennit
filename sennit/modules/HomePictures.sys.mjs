/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/**
 * The pictures behind Home and behind the window, copied to <profile>/sennit/home-<id>.<type>. The look of a Home and the
 * theme of a Space name their file.
 *
 *   const name = await HomePictures.save(bytes, "png");
 *   HomePictures.path(name);
 *   HomePictures.dropOld();    // deletes those that nothing shows
 *
 * While Sennit runs, an Undo in any window can bring a picture back, also with a deleted Space. Undo ends with
 * Sennit, so old pictures are deleted once, after the start.
 */

import { Spaces } from "./Spaces.sys.mjs";

const folder = PathUtils.join(PathUtils.profileDir, "sennit");
let dropping = null;

async function drop() {
  const paths = (await IOUtils.exists(folder)) ? await IOUtils.getChildren(folder) : [];
  if (paths.some(path => /\.(corrupt|kept)/.test(PathUtils.filename(path)))) {
    return; // A damaged file of Spaces was set aside, and its Homes may still be wanted.
  }
  const used = [...[Spaces.data.home, ...Spaces.all.map(space => space.home)].map(home => home?.look.picture), ...Spaces.all.map(space => space.theme.picture)];
  for (const path of paths) {
    const name = PathUtils.filename(path);
    if (/^home-[\w-]+\.\w+(\.part)?$/.test(name) && !used.includes(name)) {
      await IOUtils.remove(path);
    }
  }
}

export const HomePictures = {
  path: name => PathUtils.join(folder, name),

  async save(bytes, type) {
    await dropping; // It would not know the new one yet.
    const name = `home-${Services.uuid.generateUUID().toString().slice(1, -1)}.${type}`;
    await IOUtils.makeDirectory(folder);
    await IOUtils.write(this.path(name), bytes, { tmpPath: `${this.path(name)}.part` });
    return name;
  },

  dropOld() {
    dropping ??= drop().catch(console.error);
  },
};
