/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/** The rules of Spaces, pins and Essentials (docs/product.md). No browser objects, so Node can test them. */

const COLORS = ["violet", "blue", "teal", "leaf", "ochre", "orange", "rose"];
const MOST_ESSENTIALS = 12;
const MOST_IN_A_ROW = 4;

const isObject = value => !!value && typeof value == "object" && !Array.isArray(value);
const list = value => (Array.isArray(value) ? value.filter(isObject) : []);
const text = (value, most) => (typeof value == "string" ? value.trim().slice(0, most) : "");

/** Only pages that can be opened again later can be kept. */
const canKeep = url => typeof url == "string" && /^https?:\/\/[^/]/i.test(url);

const cleanAnchors = (saved, newId) =>
  list(saved)
    .filter(a => canKeep(a.url))
    .map(a => ({ id: text(a.id, 64) || newId(), url: a.url, title: text(a.title, 500) }));

export const SpaceRules = {
  COLORS,
  canKeep,

  /** Turns whatever the file held into something the window can always draw. */
  clean(saved, newId) {
    const data = { spaces: [], essentials: {} };
    const ids = new Set();
    for (const space of list(saved?.spaces)) {
      const name = text(space.name, 80);
      if (!name) {
        continue;
      }
      let id = text(space.id, 64);
      if (!id || ids.has(id)) {
        id = newId();
      }
      ids.add(id);
      data.spaces.push({
        id,
        name,
        icon: text(space.icon, 64) || "user",
        color: COLORS.includes(space.color) ? space.color : COLORS[0],
        container: Number.isInteger(space.container) && space.container > 0 ? space.container : 0,
        theme: isObject(space.theme) ? space.theme : {},
        home: isObject(space.home) ? space.home : null,
        pins: cleanAnchors(space.pins, newId),
      });
    }
    if (!data.spaces.length) {
      data.spaces.push({
        id: newId(), name: "Personal", icon: "user", color: "blue", container: 0, theme: {}, home: null, pins: [],
      });
    }
    if (isObject(saved?.essentials)) {
      for (const [container, anchors] of Object.entries(saved.essentials)) {
        if (/^\d+$/.test(container)) {
          data.essentials[container] = cleanAnchors(anchors, newId).slice(0, MOST_ESSENTIALS);
        }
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

  /** Returns what putBack needs, or null for the last Space, which stays. */
  remove(data, id) {
    const index = data.spaces.findIndex(s => s.id == id);
    if (index < 0 || data.spaces.length < 2) {
      return null;
    }
    return { index, space: data.spaces.splice(index, 1)[0] };
  },

  putBack(data, { index, space }) {
    data.spaces.splice(index, 0, space);
  },
};
