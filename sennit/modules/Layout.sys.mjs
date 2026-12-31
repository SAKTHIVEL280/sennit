/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/* Which layout a window uses. Rules: docs/layouts.md. No page is ever reloaded to change it. */

const PREF = "sennit.layout";

/** The letters of everything Sennit draws. Each comes with Windows, and design/tokens.css corrects how high it stands. */
const FONTS = {
  "": ["Sennit"],
  verdana: ["Verdana"],
  calibri: ["Calibri"],
  trebuchet: ["Trebuchet MS"],
  comic: ["Comic Sans MS"],
  bahnschrift: ["Bahnschrift"],
  georgia: ["Georgia", "serif"],
  cascadia: ["Cascadia Mono", "monospace"],
};

/** Every choice, with its possible values. The first value is what a new profile gets. */
const CHOICES = {
  edge: ["top", "bottom", "left", "right"],
  address: ["bar", "column"],
  buttons: ["corner", "strip"],
  compact: [false, true],
  hide: ["both", "tabs", "bar", "titles"],
  spacing: ["comfortable", "dense", "touch"],
  floating: ["column", "always", "never"],
  corners: ["soft", "square", "round"],
  essentials: ["plain", "site", "none"],
  names: [false, true],
  close: ["pointer", "always"],
  motion: ["windows", "full", "less"],
  font: Object.keys(FONTS),
};

/** Width of the tab column in pixels. The limits are the owner's, see docs/layouts.md. */
const WIDTH = { min: 200, max: 360, start: 256 };

const listeners = new Set();
let undoStack = [];

export const Layout = {
  CHOICES,
  FONTS,
  WIDTH,

  DEFAULTS: Object.freeze({
    ...Object.fromEntries(Object.entries(CHOICES).map(([k, v]) => [k, v[0]])),
    width: WIDTH.start,
  }),

  /** What people read for each choice, in menus, Customize and Settings. */
  MENU: [
    ["edge", "Tabs", { top: "On top", bottom: "At the bottom", left: "On the left", right: "On the right" }],
    ["address", "Address", { bar: "In a bar on top", column: "In the tab column" }],
    ["buttons", "Window buttons", { corner: "In the corner", strip: "Always visible" }],
    ["hide", "Compact mode hides", { both: "Tabs and top bar", tabs: "Tabs", bar: "Top bar", titles: "Tab titles" }],
    ["floating", "Floating address bar", { column: "When room is short", always: "Always", never: "Never" }],
    ["corners", "Corners", { soft: "Soft", square: "Square", round: "Round" }],
    ["spacing", "Spacing", { comfortable: "Comfortable", dense: "Dense", touch: "Touch" }],
    ["essentials", "Essentials", { plain: "Gray", site: "Site color", none: "No fill" }],
    ["close", "Close button on tabs", { pointer: "When pointing", always: "Always" }],
    ["motion", "Movement", { windows: "Like Windows", full: "Full", less: "Less" }],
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

  /** The families of a choice as CSS, or an empty text for Sennit's own. */
  familyOf(font) {
    const [name, kind = "sans-serif"] = FONTS[font];
    return font && `"Sennit ${name}", "${name}", ${kind}`;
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
    // With everything in the column only the window buttons are left on top. A finger has no pointer that finds a hidden corner.
    const corner = column && layout.buttons == "corner" && layout.spacing != "touch";
    return {
      edge: layout.edge,
      side,
      column,
      narrow,
      rail: side && !hideTabs && (narrow || hide == "titles"),
      short: !side && !narrow && hide == "titles",
      hideTabs,
      hideBar: (hide == "both" || hide == "bar") && !corner && !(column && layout.spacing == "touch"),
      // On the right the column has room for the buttons above it, so nothing hides while it is there.
      corner: corner ? (layout.edge == "right" && !hideTabs ? "column" : "line") : "",
      width: layout.width,
      spacing: layout.spacing,
      corners: layout.corners,
      font: layout.font,
      essentials: layout.essentials,
      names: layout.names,
      close: layout.close,
      floating:
        layout.floating == "always" || (layout.floating == "column" && (column || narrow)), // A narrow bar has no room for its list.
    };
  },

  listen(callback) {
    listeners.add(callback);
    return () => listeners.delete(callback);
  },
};

/** Firefox reads this before it asks Windows (widget/nsXPLookAndFeel.cpp). It holds for Sennit, Firefox's parts and pages. */
const LESS_MOTION = "ui.prefersReducedMotion";
const SAYS = { full: 0, less: 1 }; // Otherwise Windows does.
let { motion } = Layout.get();

Services.prefs.addObserver(PREF, () => {
  const before = motion;
  ({ motion } = Layout.get());
  if (motion != before) {
    if (motion in SAYS) {
      Services.prefs.setIntPref(LESS_MOTION, SAYS[motion]);
    } else {
      Services.prefs.clearUserPref(LESS_MOTION);
    }
  }
  for (const callback of [...listeners]) {
    callback();
  }
});
