/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/** The rules of Spaces, pins and Essentials (docs/product.md). No browser objects, so Node can test them. */

import { HomeRules } from "./HomeRules.sys.mjs";

const COLORS = ["violet", "blue", "teal", "leaf", "ochre", "orange", "rose"];
const VERSION = 1;
const MOST_ESSENTIALS = 12;
const MOST_IN_A_ROW = 4;

const isObject = value => !!value && typeof value == "object" && !Array.isArray(value);
const text = (value, most) => (typeof value == "string" ? value.trim().slice(0, most) : "");

/** Only pages that can be opened again later can be kept. */
const canKeep = url => typeof url == "string" && /^https?:\/\/[^/]/i.test(url);

const nothing = () => {};

/** The pins of a Space, or the Essentials of a container. Undefined when that Space is gone. */
const anchorsOf = (data, { space, container }) =>
  space ? data.spaces.find(s => s.id == space)?.pins : (data.essentials[container] ??= []);

/** A picture without its darkest and lightest values is not drawn, because nobody knows whether words on it can be read. */
const cleanWall = (saved, picture) => {
  const isCode = value => typeof value == "string" && /^#[0-9a-f]{6}$/.test(value);
  const { low, high, wide, show } = saved ?? {};
  const isKnown = picture && isCode(low) && isCode(high) && wide >= 0.05 && wide <= 20;
  return isKnown ? { picture, low, high, wide, show: [15, 30, 60].includes(show) ? show : 30 } : {};
};

/** Only what the person chose. An empty theme is the soft color of the icon. */
const cleanTheme = saved => {
  const { colors, strength, shape, angle, pattern, ink, picture } = HomeRules.cleanLook(saved);
  const look = ["light", "dark"].includes(saved?.look) ? saved.look : "";
  const clean = { colors, strength, shape, angle, pattern, ink, look, ...cleanWall(saved, picture) };
  const given = name => isObject(saved) && (name == "colors" ? Array.isArray(saved.colors) && saved.colors.join() == colors.join() : saved[name] === clean[name]);
  return Object.fromEntries(Object.entries(clean).filter(([name]) => given(name)));
};

export const SpaceRules = {
  COLORS,
  canKeep,
  cleanTheme,

  /**
   * Turns whatever the file held into something the window can always draw.
   *
   * @param {*} saved
   * @param {Function} newId
   * @param {Function} [lost] called for each part that cannot be kept
   */
  clean(saved, newId, lost = nothing) {
    const data = { version: VERSION, spaces: [], essentials: {}, containers: {}, home: HomeRules.clean(saved?.home, lost) };
    const objects = value => {
      const all = Array.isArray(value) ? value : [];
      const good = all.filter(isObject);
      if (value !== undefined && (!Array.isArray(value) || good.length < all.length)) {
        lost();
      }
      return good;
    };
    const taken = new Set();
    /** Its own number, or a new one where it has none or another has the same. */
    const ownId = value => {
      let id = text(value, 64);
      if (!id || taken.has(id)) {
        id = newId();
      }
      taken.add(id);
      return id;
    };
    const anchors = value =>
      objects(value)
        .filter(a => {
          const good = canKeep(a.url);
          if (!good) {
            lost();
          }
          return good;
        })
        .map(a => ({ id: ownId(a.id), url: a.url, title: text(a.title, 500), ...lookOf(a.look) }));
    /** The drawing of a site that was chosen in setup, in place of an icon nobody has seen yet. */
    const lookOf = look => (typeof look?.icon == "string" && /^[a-z0-9-]+$/.test(look.icon) && COLORS.includes(look.color) ? { look: { icon: look.icon, color: look.color } } : {});
    if (Number.isFinite(saved?.version) && saved.version > VERSION) {
      lost();
    }
    for (const space of objects(saved?.spaces)) {
      const name = text(space.name, 80);
      if (!name) {
        lost();
        continue;
      }
      data.spaces.push({
        id: ownId(space.id),
        name,
        icon: text(space.icon, 64) || "user",
        color: COLORS.includes(space.color) ? space.color : COLORS[0],
        container: Number.isInteger(space.container) && space.container > 0 ? space.container : 0,
        theme: cleanTheme(space.theme),
        home: isObject(space.home) ? HomeRules.clean(space.home, lost) : null,
        pins: anchors(space.pins),
      });
    }
    if (!data.spaces.length) {
      data.spaces.push({
        id: newId(), name: "Personal", icon: "user", color: "blue", container: 0, theme: {}, home: null, pins: [],
      });
    }
    for (const [container, saves] of Object.entries(isObject(saved?.essentials) ? saved.essentials : {})) {
      if (/^\d+$/.test(container)) {
        const all = anchors(saves);
        data.essentials[container] = all.slice(0, MOST_ESSENTIALS);
        if (all.length > MOST_ESSENTIALS) {
          lost();
        }
      } else {
        lost();
      }
    }
    for (const [container, look] of Object.entries(isObject(saved?.containers) ? saved.containers : {})) {
      if (/^\d+$/.test(container) && isObject(look)) {
        data.containers[container] = { icon: text(look.icon, 64) || "user", color: COLORS.includes(look.color) ? look.color : COLORS[0] };
      } else {
        lost();
      }
    }
    return data;
  },

  /** Width of each Essential in twelfths of a row. Rows are as even as possible and always full. */
  rows(count) {
    const rows = Math.ceil(count / MOST_IN_A_ROW);
    const widths = [];
    // The fuller rows come first, so five are three and two.
    for (let row = 0; row < rows; row++) {
      const inRow = Math.floor(count / rows) + (row < count % rows ? 1 : 0);
      widths.push(...Array(inRow).fill(12 / inRow));
    }
    return widths;
  },

  /** An empty text means yes, anything else is the reason why not. */
  canAddEssential(data, tabContainer, url, container) {
    const now = data.essentials[container] ?? [];
    if (!canKeep(url)) {
      return "no address";
    }
    if (tabContainer != container) {
      return "other container";
    }
    if (now.some(e => e.url == url)) {
      return "there already";
    }
    return now.length >= MOST_ESSENTIALS ? "full" : "";
  },

  /** Essentials follow the container, every other tab follows its Space. */
  isShown(tab, space) {
    return tab.essential ? tab.container == space.container : tab.space == space.id;
  },

  /** Nothing open here, so Home shows. A pin without a page and an Essential do not count. */
  isEmpty(tabs, space) {
    return !tabs.some(tab => !tab.essential && tab.space == space.id && (!tab.pin || tab.live));
  },

  // Changes. Each returns its own way back, which undoes this one change and nothing that came after it.

  /** @param {object} where { space: id } for a pin, { container: number } for an Essential */
  addAnchor(data, where, anchor, index = Infinity) {
    anchorsOf(data, where)?.splice(index, 0, anchor);
    return later => SpaceRules.removeAnchor(later, where, anchor.id);
  },

  removeAnchor(data, where, id) {
    const anchors = anchorsOf(data, where) ?? [];
    const index = anchors.findIndex(a => a.id == id);
    if (index < 0) {
      return nothing;
    }
    const [anchor] = anchors.splice(index, 1);
    return later => SpaceRules.addAnchor(later, where, anchor, index);
  },

  editSpace(data, id, change) {
    const space = data.spaces.find(s => s.id == id);
    if (!space) {
      return nothing;
    }
    const before = Object.fromEntries(Object.keys(change).map(key => [key, space[key]]));
    Object.assign(space, change);
    return later => SpaceRules.editSpace(later, id, before);
  },

  moveSpace(data, id, by) {
    const from = data.spaces.findIndex(s => s.id == id);
    const to = from + by;
    if (from < 0 || to < 0 || to >= data.spaces.length) {
      return nothing;
    }
    data.spaces.splice(to, 0, data.spaces.splice(from, 1)[0]);
    return later => SpaceRules.moveSpace(later, id, -by);
  },

  /** Returns null for the last Space, which stays. */
  removeSpace(data, id) {
    const index = data.spaces.findIndex(s => s.id == id);
    if (index < 0 || data.spaces.length < 2) {
      return null;
    }
    const [space] = data.spaces.splice(index, 1);
    return later => later.spaces.splice(index, 0, space);
  },

  /** Its logins are gone for good, so there is no way back. Spaces that used it go on without a container. */
  dropContainer(data, container) {
    delete data.essentials[container];
    delete data.containers[container];
    for (const space of data.spaces) {
      if (space.container == container) {
        space.container = 0;
      }
    }
    return nothing;
  },
};
