/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/**
 * Saved layouts, and layouts as files (docs/layouts.md, "Saved and shared layouts"). layouts.js shows them.
 *
 *   const mine = Layouts.take(win, "Reading");
 *   Layouts.save([...Layouts.list(), mine]);
 *   await Layouts.write(mine, path);
 *   const { layout, left } = await Layouts.read(path);   // `left` names what the file holds and Sennit does not use
 *   Layouts.changes(win, layout);                        // [{ part, name, lines: [[what, from, to]] }], for colors also both lists
 *   const undo = Layouts.use(win, layout, ["tabs"]);
 *
 * A file only holds choices Sennit knows, each checked against its list. Nothing in it is run, opened or fetched.
 */

import { CustomizableUI } from "moz-src:///browser/components/customizableui/CustomizableUI.sys.mjs";
import { Layout } from "./Layout.sys.mjs";
import { PAINTS, PATTERNS } from "./Paint.sys.mjs";
import { SpaceRules } from "./SpaceRules.sys.mjs";
import { Spaces } from "./Spaces.sys.mjs";

const PREF = "sennit.layouts";
const FORMAT = "sennit-layout";
const VERSION = 1;
const MOST = 40;
const LARGEST = 65536; // bytes of a file. A real one has about 1000.
const LONGEST = 40; // letters of a name

/** The parts a person can take from a layout, and the choices in each. Less movement is a need, not a look, so it is in none. */
const PARTS = {
  tabs: ["Tabs", ["edge", "width", "essentials", "names", "close", "hide"]],
  address: ["Address", ["address", "buttons", "floating"]],
  look: ["Corners, spacing and letters", ["corners", "spacing", "font"]],
  bar: ["Buttons in the bar"],
  colors: ["Colors of this Space"],
};
const AREAS = { bar: CustomizableUI.AREA_NAVBAR, more: CustomizableUI.AREA_FIXED_OVERFLOW_PANEL };
const GAP = "spring";

const isObject = value => !!value && typeof value == "object" && !Array.isArray(value);
const isGap = id => CustomizableUI.isSpecialWidget(id);
/** Which extensions someone has is nobody else's business. */
const isExtension = id => /-browser-action$/.test(id);
const shorten = text => String(text).slice(0, LONGEST);

/** Keeps what is known and right. `left` hears about the rest. */
function clean(saved, left = () => {}) {
  const layout = {};
  for (const [part, [, names]] of Object.entries(PARTS)) {
    const given = saved[part];
    if (given === undefined) {
      continue;
    }
    if (!isObject(given)) {
      left(part);
    } else if (names) {
      const good = {};
      for (const [name, value] of Object.entries(given)) {
        const isRight = names.includes(name) && (name == "width" ? value >= Layout.WIDTH.min && value <= Layout.WIDTH.max : Layout.CHOICES[name].includes(value));
        isRight ? (good[name] = value) : left(name);
      }
      Object.keys(good).length && (layout[part] = good);
    } else if (part == "bar") {
      const lists = Object.keys(AREAS).map(area => [area, Array.isArray(given[area]) ? given[area].filter(id => typeof id == "string" && /^[\w-]{1,80}$/.test(id)).slice(0, 80) : []]);
      const all = lists.flatMap(([, ids]) => ids);
      all.length ? (layout.bar = Object.fromEntries(lists.map(([area, ids], n) => [area, ids.filter((id, i) => id == GAP || (ids.indexOf(id) == i && !(n && lists[0][1].includes(id))))]))) : left(part);
    } else {
      const { picture, low, high, wide, show, ...theme } = SpaceRules.cleanTheme(given);
      Object.keys(given).filter(name => !(name in theme)).forEach(left);
      Object.keys(theme).length && (layout.colors = theme);
    }
  }
  return layout;
}

const labelOf = (name, value) => {
  const [, label, values] = Layout.MENU.find(entry => entry[0] == name) ?? [];
  if (name == "width") {
    return ["Width of the tab column", `${value} px`];
  }
  return values ? [label, values[value]] : name == "names" ? ["Names of Essentials", value ? "Shown" : "Not shown"] : ["Letters", Layout.FONTS[value][0]];
};

/** The ones that exist here, without those that this window has no button for. */
const known = (win, ids) => {
  const there = new Set([...CustomizableUI.areas.flatMap(area => CustomizableUI.getWidgetIdsInArea(area)), ...CustomizableUI.getUnusedWidgets(win.gNavToolbox.palette).map(one => one.id)]);
  return ids.filter(id => id == GAP || there.has(id));
};

const colorsNow = win => {
  const { picture, low, high, wide, show, ...theme } = win.gSennit.spaces.now.theme;
  return theme;
};

const say = theme =>
  [
    { light: "Light", dark: "Dark" }[theme.look] ?? "Light or dark like Windows",
    theme.strength !== undefined && `${theme.strength}%`,
    theme.pattern && PATTERNS[theme.pattern],
  ]
    .filter(Boolean)
    .join(", ");

export const Layouts = {
  PREF,

  /** What the window looks like now. */
  take(win, name) {
    const now = Layout.get();
    const of = names => Object.fromEntries(names.map(one => [one, now[one]]));
    const { now: space } = win.gSennit.spaces;
    const colors = colorsNow(win);
    return {
      id: Services.uuid.generateUUID().toString().slice(1, -1),
      name: shorten(name.trim()) || this.describe(now),
      ...Object.fromEntries(Object.entries(PARTS).filter(([, [, names]]) => names).map(([part, [, names]]) => [part, of(names)])),
      bar: Object.fromEntries(Object.entries(AREAS).map(([area, id]) => [area, CustomizableUI.getWidgetIdsInArea(id).map(one => (isGap(one) ? GAP : one))])),
      colors: { ...colors, colors: colors.colors?.length ? colors.colors : [PAINTS[space.color]] },
      compact: now.compact,
    };
  },

  describe({ edge, address }) {
    const side = { left: "Tabs on the left", right: "Tabs on the right" }[edge];
    return side ? `${side}${address == "column" ? ", address with them" : ""}` : edge == "bottom" ? "Tabs at the bottom" : "Tabs on top";
  },

  /** One line about a saved one */
  about({ tabs, address, look = {}, colors = {}, compact }) {
    const more = [
      look.corners != "soft" && look.corners && `${look.corners} corners`,
      look.spacing != "comfortable" && look.spacing && `${look.spacing} spacing`,
      look.font && Layout.FONTS[look.font][0],
      colors.look && `always ${colors.look}`,
      compact && "compact mode",
    ].filter(Boolean);
    return [this.describe({ ...tabs, ...address }), ...more].join(", ");
  },

  list() {
    let saved = [];
    try {
      saved = JSON.parse(Services.prefs.getStringPref(PREF, "[]"));
    } catch (e) {
      // Nobody can read it, so it begins again.
    }
    return (Array.isArray(saved) ? saved : [])
      .filter(one => isObject(one) && /^[\w-]{1,64}$/.test(one.id) && typeof one.name == "string")
      .map(one => ({ id: one.id, name: shorten(one.name), ...clean(one), ...(typeof one.compact == "boolean" && { compact: one.compact }) }));
  },

  save(list) {
    Services.prefs.setStringPref(PREF, JSON.stringify(list.slice(0, MOST)));
  },

  get isFull() {
    return this.list().length >= MOST;
  },

  // Files

  async write({ id, compact, name, ...parts }, path) {
    const bar = parts.bar && Object.fromEntries(Object.entries(parts.bar).map(([area, ids]) => [area, ids.filter(one => !isExtension(one))]));
    await IOUtils.writeUTF8(path, JSON.stringify({ format: FORMAT, version: VERSION, name, ...parts, ...(bar && { bar }) }, null, 1), { tmpPath: `${path}.part` });
  },

  /**
   * @param {string} path
   * @throws {Error} with words for the person
   */
  async read(path) {
    let saved;
    try {
      const { size } = await IOUtils.stat(path);
      saved = size <= LARGEST ? await IOUtils.readUTF8(path) : null;
    } catch (e) {
      throw new Error("The file could not be read");
    }
    try {
      saved = JSON.parse(saved);
    } catch (e) {
      saved = null;
    }
    if (!isObject(saved) || saved.format != FORMAT) {
      throw new Error("This file is not a layout of Sennit");
    }
    if (saved.version !== VERSION) {
      throw new Error("This layout was made by a newer Sennit");
    }
    const left = [];
    const layout = { name: typeof saved.name == "string" && saved.name.trim() ? shorten(saved.name.trim()) : "Layout", ...clean(saved, name => left.push(shorten(name))) };
    if (!Object.keys(PARTS).some(part => layout[part])) {
      throw new Error("There is no layout in this file");
    }
    if (saved.compact === true) {
      left.push("Compact mode, which only you can turn on");
    }
    left.push(...Object.keys(saved).filter(name => !["format", "version", "name", "compact", "id"].includes(name) && !PARTS[name]).map(shorten));
    return { layout: { id: Services.uuid.generateUUID().toString().slice(1, -1), ...layout }, left };
  },

  // Using one

  /** Buttons it names and this browser does not have */
  missing: (win, layout) => (layout.bar ? Object.values(layout.bar).flat().filter(id => !known(win, [id]).length) : []),

  /** @returns {Array} for each part that would change, its lines of what, from and to */
  changes(win, layout) {
    const now = this.take(win, "x");
    return Object.entries(PARTS)
      .filter(([part]) => layout[part])
      .map(([part, [name, names]]) => {
        let lines = [];
        if (names) {
          lines = Object.entries(layout[part])
            .filter(([one, value]) => value !== now[part][one])
            .map(([one, value]) => [labelOf(one, value)[0], labelOf(one, now[part][one])[1], labelOf(one, value)[1]]);
        } else if (part == "colors") {
          const [from, to] = [say(now.colors), say(layout.colors)];
          lines = JSON.stringify(SpaceRules.cleanTheme({ ...now.colors })) == JSON.stringify(SpaceRules.cleanTheme(layout.colors)) ? [] : [["Colors", from, to, now.colors.colors, layout.colors.colors]];
        } else {
          const nameOf = id => win.gSennit.choices.bar.nameOf(win, id);
          const target = Object.fromEntries(Object.entries(layout.bar).map(([area, ids]) => [area, known(win, ids)]));
          const isTheirs = id => id != GAP && !isExtension(id) && !win.gSennit.choices.bar.HIDDEN.has(id);
          const [had, has] = [now.bar, target].map(bar => Object.fromEntries(Object.entries(bar).map(([area, ids]) => [area, ids.filter(isTheirs)])));
          const fresh = has.bar.filter(id => !had.bar.includes(id));
          const gone = had.bar.filter(id => !has.bar.includes(id) && CustomizableUI.isWidgetRemovable(id));
          const same = (a, b) => a.filter(id => b.includes(id)).join() == b.filter(id => a.includes(id)).join();
          const more = had.more.join() != has.more.join();
          fresh.length && lines.push(["Come into the bar", "", fresh.map(nameOf).join(", ")]);
          gone.length && lines.push(["Leave the bar", "", gone.map(nameOf).join(", ")]);
          !same(had.bar, has.bar) && lines.push(["Order", "", "Changes"]);
          more && lines.push(["Behind the »", had.more.map(nameOf).join(", ") || "Nothing", has.more.map(nameOf).join(", ") || "Nothing"]);
        }
        return { part, name, lines };
      })
      .filter(({ lines }) => lines.length);
  },

  /**
   * @param {Window} win
   * @param {object} layout
   * @param {string[]} [parts] all of them when left out
   * @returns {Function} the way back
   */
  use(win, layout, parts = Object.keys(PARTS)) {
    const chosen = Object.fromEntries(parts.filter(part => layout[part]).map(part => [part, layout[part]]));
    const before = Layout.get();
    const ways = [];
    if (chosen.bar) {
      ways.push(win.gSennit.choices.bar.arrange(Object.entries(chosen.bar).map(([area, ids]) => [AREAS[area], known(win, ids)]), isExtension));
    }
    if (chosen.colors) {
      const { id, theme } = win.gSennit.spaces.now;
      const { picture, low, high, wide, show } = theme;
      const own = Object.fromEntries(Object.entries({ picture, low, high, wide, show }).filter(([, value]) => value !== undefined)); // The person's picture stays.
      const paint = look => Spaces.change(data => data.spaces.filter(space => space.id == id).forEach(space => (space.theme = look)));
      paint({ ...chosen.colors, ...own });
      ways.push(() => paint(theme));
    }
    const compact = parts.length == Object.keys(PARTS).length && "compact" in layout ? { compact: layout.compact } : {}; // Only in one of the person's own
    Layout.save(Layout.clean({ ...before, ...chosen.tabs, ...chosen.address, ...chosen.look, ...compact }));
    ways.push(() => Layout.save(before));
    return () => ways.forEach(back => back());
  },
};
