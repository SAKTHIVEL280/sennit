/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/** The colors, blends and patterns people choose from, for Home and for a Space. From the approved clickable design. */

import { css, mix, rgb } from "./Color.sys.mjs";

export const PAINTS = {
  violet: "#7a3e9d",
  blue: "#2560b0",
  teal: "#0b6e80",
  leaf: "#3f7a1f",
  ochre: "#80630f",
  orange: "#a84d08",
  rose: "#a8305c",
  red: "#b3261e",
  coral: "#e2725b",
  peach: "#f2a97e",
  amber: "#e0a100",
  lemon: "#d9c52e",
  lime: "#8fb52b",
  mint: "#58b794",
  pine: "#1f6b4f",
  sky: "#5aa9e6",
  navy: "#1d3a6b",
  indigo: "#4a4fb5",
  lavender: "#a99be0",
  plum: "#6d2f5c",
  pink: "#e58ab4",
  brown: "#7a4a2b",
  sand: "#c9ab82",
  slate: "#5d6b78",
};

export const BLENDS = {
  Dawn: ["#f2a97e", "#e58ab4", "#a99be0"],
  Harbor: ["#5aa9e6", "#0b6e80"],
  Moss: ["#8fb52b", "#1f6b4f"],
  Ember: ["#e0a100", "#b3261e"],
  Orchard: ["#d9c52e", "#58b794"],
  Tide: ["#58b794", "#5aa9e6", "#4a4fb5"],
  Plum: ["#6d2f5c", "#a8305c"],
  Dusk: ["#1d3a6b", "#7a3e9d", "#e2725b"],
  Clay: ["#c9ab82", "#7a4a2b"],
  Slate: ["#5d6b78", "#1d3a6b"],
  Heather: ["#a99be0", "#5d6b78"],
  Meadow: ["#5aa9e6", "#8fb52b"],
};

/** The field in Customize: colors from left to right, all easy to tell apart. Higher up means stronger. */
const FIELD = ["#c9423a", "#d98a1e", "#b5a81c", "#4f9a3a", "#1d9a88", "#2f78cf", "#5a55c8", "#9a45b0", "#c9426f", "#c9423a"].map(rgb);

/** The color of the field at a place from 0 to 1. */
export const colorAt = x => {
  const at = Math.min(0.9999, Math.max(0, x)) * (FIELD.length - 1);
  const mixed = mix(FIELD[Math.floor(at)], FIELD[Math.floor(at) + 1], at % 1);
  return `#${mixed.map(v => Math.round(v).toString(16).padStart(2, "0")).join("")}`;
};

/** Where in the field a color stands, by its hue. A color picked elsewhere may be darker or paler than the field. */
export const placeOf = color => {
  const hue = ([r, g, b]) => Math.atan2(Math.sqrt(3) * (g - b), 2 * r - g - b);
  const wanted = hue(rgb(color));
  const far = x => Math.abs(Math.atan2(Math.sin(hue(rgb(colorAt(x))) - wanted), Math.cos(hue(rgb(colorAt(x))) - wanted)));
  return Array.from({ length: 201 }, (_, i) => i / 200).reduce((best, x) => (far(x) < far(best) - 1e-9 ? x : best), 0);
};

/** The field itself as a CSS image, fading to the ground of the window. */
export const field = base => {
  const [r, g, b] = base.map(Math.round);
  return `linear-gradient(to top, rgb(${r} ${g} ${b}), rgb(${r} ${g} ${b} / 0)), linear-gradient(to right, ${FIELD.map(color => css(color)).join()})`;
};

export const PATTERNS = {
  "": "None",
  braid: "Braid",
  lines: "Lines",
  dots: "Dots",
  grid: "Grid",
  waves: "Waves",
  checks: "Checks",
  plus: "Crosses",
};

/** Width, height and lines of one tile of each pattern. */
const DRAWN = {
  braid: [24, 24, '<path d="M0 6l12 6v6L0 12zM24 0L12 6v6l12-6zM0 18l12 6M24 12l-12 6v6"/>'],
  lines: [12, 12, '<path d="M-3 3l6-6M0 12L12 0M9 15l6-6"/>'],
  dots: [14, 14, '<circle cx="4" cy="4" r="1.2"/><circle cx="11" cy="11" r="1.2"/>'],
  grid: [18, 18, '<path d="M0 .5h18M.5 0v18"/>'],
  waves: [32, 16, '<path d="M0 8q8-8 16 0t16 0"/>'],
  checks: [24, 24, '<path d="M0 6h12M12 18h12" stroke-width="12"/>'],
  plus: [20, 20, '<path d="M10 6v8M6 10h8"/>'],
};

/** The colors one after the other, as a CSS image. One color needs none. */
export const blend = (colors, { shape = "line", angle = 160 } = {}, part = 1) => {
  if (colors.length < 2) {
    return "";
  }
  const list = colors.map(color => css(color, part)).join();
  return shape == "round" ? `radial-gradient(circle at 0 0,${list})` : `linear-gradient(${angle}deg,${list})`;
};

/** A repeated drawing in the color of the text, as a CSS image. `much` is its strength from 0 to 1. */
export const pattern = (name, ink, much) => {
  const [width, height, lines] = DRAWN[name];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" fill="none" stroke="${css(ink)}" stroke-opacity="${much}">${lines}</svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
};
