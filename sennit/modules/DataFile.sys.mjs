/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/**
 * The file of "Your data": everything a person made in Sennit, to take along or to bring back (HOM-08).
 *
 *   const text = await DataFile.write(store, layout);
 *   const plan = await DataFile.read(text, store);   // only looks and counts
 *   const { undo } = await plan.apply({ written: true, spaces: true, look: false });
 *
 * Nothing that is here already is changed or taken away, except by `look`, which puts another layout and another Home in
 * place. A file may come from anywhere, so each part goes through the same rules as Sennit's own files.
 */

import { Containers } from "./Containers.sys.mjs";
import { HomePictures } from "./HomePictures.sys.mjs";
import { HomeRules } from "./HomeRules.sys.mjs";
import { SpaceRules } from "./SpaceRules.sys.mjs";
import { Spaces } from "./Spaces.sys.mjs";

const FORMAT = "sennit-data";

/** The pictures themselves are not in the file. One that is missing here would leave a hole. */
const withoutMissing = async (home, clean) => (home?.look.picture && !(await IOUtils.exists(HomePictures.path(home.look.picture))) ? clean({ ...home, look: { ...home.look, picture: "" } }) : home);

export const DataFile = {
  async write(store, layout) {
    const containers = Containers.all.map(({ id, name }) => ({ id, name })); // Their numbers mean nothing in another profile.
    return JSON.stringify({ format: FORMAT, version: 1, library: JSON.parse(await store.export()), layout, spaces: Spaces.data, containers }, null, 1);
  },

  /** Throws when the file is not one of these, and { name: "Newer" } when a later Sennit wrote it. */
  async read(text, store) {
    const saved = JSON.parse(text);
    if (saved?.format !== FORMAT || !Number.isInteger(saved.version) || saved.version < 1) {
      throw new Error("not a file with data of Sennit");
    }
    if (saved.version > 1) {
      throw Object.assign(new Error("from a newer Sennit"), { name: "Newer" });
    }
    const written = await store.import(JSON.stringify(saved.library));
    const listed = Array.isArray(saved.spaces?.spaces) ? saved.spaces.spaces : [];
    const ids = new Set(listed.map(space => space?.id));
    const data = SpaceRules.clean(saved.spaces, Spaces.newId);
    const mine = data.spaces.filter(space => ids.has(space.id)); // An empty list would be given a Space of its own.
    const fresh = mine.filter(space => !Spaces.all.some(one => one.id == space.id));
    const known = new Set([...Spaces.all.flatMap(space => space.pins), ...Object.values(Spaces.data.essentials).flat()].map(anchor => anchor.id));
    const own = anchor => (known.has(anchor.id) ? { ...anchor, id: Spaces.newId() } : anchor);
    for (const space of fresh) {
      space.pins = space.pins.map(own);
      space.home = await withoutMissing(space.home, HomeRules.clean);
      if (space.theme.picture && !(await IOUtils.exists(HomePictures.path(space.theme.picture)))) {
        space.theme = SpaceRules.cleanTheme({ ...space.theme, picture: "" });
      }
    }

    const names = new Map(
      (Array.isArray(saved.containers) ? saved.containers : [])
        .filter(one => Number.isInteger(one?.id) && one.id > 0 && typeof one.name == "string" && one.name.trim())
        .map(one => [one.id, one.name.trim().slice(0, 80)])
    );
    /** The container here with the same name. Undefined when it has to be made, 0 when the file gives no name. */
    const there = id => (names.has(id) ? Containers.all.find(one => one.name == names.get(id))?.id : 0);
    // An Essential that stands there already is not counted, and one too many stays out.
    const essentials = [];
    let full = 0;
    for (const [id, anchors] of Object.entries(data.essentials)) {
      const to = there(Number(id));
      const now = [...(to === undefined ? [] : (Spaces.data.essentials[to] ?? []))];
      for (const anchor of anchors.map(own)) {
        const why = SpaceRules.canAddEssential({ essentials: { 0: now } }, 0, anchor.url, 0);
        if (!why) {
          now.push(anchor);
          essentials.push({ from: Number(id), anchor });
        } else if (why == "full") {
          full++;
        }
      }
    }
    const home = await withoutMissing(data.home, HomeRules.clean);

    const addSpaces = () => {
      const made = [];
      const ours = new Map([[0, 0]]);
      for (const id of new Set([...fresh.map(space => space.container), ...essentials.map(one => one.from)])) {
        let to = ours.get(id) ?? there(id);
        if (to === undefined) {
          const { icon, color } = data.containers[id] ?? { icon: "user", color: "blue" };
          to = Containers.save(null, { name: names.get(id), icon, color });
          made.push(to);
        }
        ours.set(id, to);
      }
      const undo = Spaces.change(all => {
        all.spaces.push(...fresh.map(space => ({ ...space, container: ours.get(space.container) })));
        const backs = essentials.map(({ from, anchor }) => SpaceRules.addAnchor(all, { container: ours.get(from) }, anchor));
        return later => {
          backs.forEach(back => back(later));
          fresh.forEach(({ id }) => SpaceRules.removeSpace(later, id));
        };
      });
      return async () => {
        undo();
        for (const id of made) {
          await Containers.delete(id);
        }
      };
    };

    return {
      written,
      spaces: { names: fresh.map(space => space.name), there: mine.length - fresh.length, left: listed.length - mine.length, full, pins: fresh.reduce((sum, space) => sum + space.pins.length, 0), essentials: essentials.length },
      hasLook: !!saved.layout && typeof saved.layout == "object",

      /** @param {Function} setLayout changes the layout and returns the way back */
      async apply({ written: doWritten, spaces: doSpaces, look }, setLayout) {
        const backs = [];
        if (doWritten) {
          backs.push((await written.apply()).undo); // First, because a full disk stops it before anything else has changed.
        }
        if (doSpaces) {
          backs.push(addSpaces());
        }
        if (look) {
          backs.push(setLayout(saved.layout));
          const before = Spaces.data.home;
          backs.push(Spaces.change(all => {
            all.home = home;
            return later => (later.home = before);
          }));
        }
        return {
          undo: async () => {
            for (const back of backs.reverse()) {
              await back();
            }
          },
        };
      },
    };
  },
};
