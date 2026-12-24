/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/* Which layout a window uses. Rules: docs/layouts.md. No page is ever reloaded to change it. */

const PREF = "sennit.layout";

/** Every choice, with its possible values. The first value is what a new profile gets. */
const CHOICES = {
  edge: ["top", "bottom", "left", "right"],
  address: ["bar", "column"],
  bookmarks: [false, true],
  compact: [false, true],
  hide: ["both", "tabs", "bar", "titles"],
  spacing: ["comfortable", "dense", "touch"],
  floating: ["column", "always", "never"],
  corners: ["soft", "square", "round"],
  essentials: ["plain", "site", "none"],
  names: [false, true],
  close: ["pointer", "always"],
};

/** Width of the tab column in pixels. The limits are the owner's, see docs/layouts.md. */
const WIDTH = { min: 200, max: 360, start: 256 };

const listeners = new Set();
let undoStack = [];

export const Layout = {
  CHOICES,
  WIDTH,

  DEFAULTS: Object.freeze({
    ...Object.fromEntries(Object.entries(CHOICES).map(([k, v]) => [k, v[0]])),
    width: WIDTH.start,
  }),

  /** What people read for each choice, in menus, Customize and Settings. */
  MENU: [
    ["edge", "Tabs", { top: "On top", bottom: "At the bottom", left: "On the left", right: "On the right" }],
    ["address", "Address", { bar: "In a bar on top", column: "In the tab column" }],
    ["hide", "Compact mode hides", { both: "Tabs and top bar", tabs: "Tabs", bar: "Top bar", titles: "Tab titles" }],
    ["floating", "Floating address bar", { column: "In one column", always: "Always", never: "Never" }],
    ["corners", "Corners", { soft: "Soft", square: "Square", round: "Round" }],
    ["spacing", "Spacing", { comfortable: "Comfortable", dense: "Dense", touch: "Touch" }],
    ["essentials", "Essentials", { plain: "Gray", site: "Site color", none: "No fill" }],
    ["close", "Close button on tabs", { pointer: "When pointing", always: "Always" }],
  ],

  /** Keeps known choices with known values and fills the rest with the defaults. */
  clean(saved) {
    const layout = { ...this.DEFAULTS };
    for (const [name, values] of Object.entries(CHOICES)) {
      if (values.includes(saved?.[name])) {
        layout[name] = saved[name];
      }
    }
    if (Number.isFinite(saved?.width)) {
      layout.width = this.clampWidth(saved.width);
    }
    return layout;
  },

  clampWidth(width) {
    return Math.round(Math.min(WIDTH.max, Math.max(WIDTH.min, width)));
  },

  /** The profile's layout. A damaged setting gives the default layout, and so does Troubleshoot Mode, for that run. */
  get() {
    if (Services.appinfo?.inSafeMode) {
      return this.clean();
    }
    try {
      return this.clean(JSON.parse(Services.prefs.getStringPref(PREF, "{}")));
    } catch (e) {
      return this.clean();
    }
  },

  /** Saves a change for every window and remembers how to undo it. */
  set(change) {
    const before = this.get();
    const after = this.clean({ ...before, ...change });
    if (JSON.stringify(before) == JSON.stringify(after)) {
      return;
    }
    undoStack = [...undoStack.slice(-19), before];
    this.save(after);
  },

  get canUndo() {
    return !!undoStack.length;
  },

  undo() {
    const before = undoStack.pop();
    if (before) {
      this.save(before);
    }
  },

  reset() {
    this.set(this.DEFAULTS);
  },

  save(layout) {
    Services.prefs.setStringPref(PREF, JSON.stringify(layout));
  },

  /**
   * What a window of this width really shows. The saved choice never changes.
   *
   * @param {object} layout
   * @param {number} width of the window in pixels
   */
  resolve(layout, width) {
    const side = layout.edge == "left" || layout.edge == "right";
    const narrow = width < 720;
    const column = side && layout.address == "column" && !narrow;
    // The column needs its width for the address, so hiding only the titles is not possible there.
    const hide = layout.compact
      ? column && layout.hide == "titles"
        ? "both"
        : layout.hide
      : "";
    const hideTabs = hide == "both" || hide == "tabs";
    return {
      edge: layout.edge,
      side,
      column,
      rail: side && !hideTabs && (narrow || hide == "titles"),
      short: !side && !narrow && hide == "titles",
      hideTabs,
      hideBar: hide == "both" || hide == "bar",
      width: layout.width,
      bookmarks: layout.bookmarks && !(!side && !narrow && hide == "titles"),
      spacing: layout.spacing,
      corners: layout.corners,
      essentials: layout.essentials,
      names: layout.names,
      close: layout.close,
      floating:
        layout.floating == "always" || (layout.floating == "column" && column),
    };
  },

  listen(callback) {
    listeners.add(callback);
    return () => listeners.delete(callback);
  },
};

Services.prefs.addObserver(PREF, () => {
  for (const callback of [...listeners]) {
    callback();
  }
});
