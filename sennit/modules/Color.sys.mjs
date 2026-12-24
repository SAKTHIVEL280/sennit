/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/** Mixes a Space's colors into the strip so that text stays readable. From the approved clickable design. */

const DARK = [25, 33, 31];
const WHITE = [255, 255, 255];

export const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
export const css = color => `rgb(${color.map(Math.round).join(" ")})`;
const mix = (a, b, part) => a.map((v, i) => v + (b[i] - v) * part);

const light = color => {
  const [r, g, b] = color.map(v => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

/** Contrast of two colors, from 1 to 21. */
export const ratio = (a, b) => {
  const [high, low] = [light(a), light(b)].sort((m, n) => n - m);
  return (high + 0.05) / (low + 0.05);
};

/**
 * Text has to stay readable at every point of a blend, with a pattern and a pointed-at row on top.
 * If it would not, the strength goes down until it is.
 */
export function tint(base, colors, strength, ink = 0) {
  for (let s = strength; ; s = Math.max(0, s - 0.02)) {
    const ends = colors.map(c => mix(base, c, s));
    const all = ends
      .slice(1)
      .flatMap((c, i) => Array.from({ length: 12 }, (_, n) => mix(ends[i], c, n / 12)))
      .concat([ends.at(-1)]);
    const worst = (color, behind) => Math.min(...behind.map(f => ratio(color, f)));
    const text = worst(DARK, all) >= worst(WHITE, all) ? DARK : WHITE;
    const over = all.map(f => mix(f, text, 0.09 + ink));
    if (worst(text, over) < 5 && s) {
      continue;
    }
    const frame = all[Math.floor(all.length / 2)];
    const fade = least => {
      let part = 0.45;
      while (part > 0 && worst(mix(text, frame, part), over) < least) {
        part -= 0.03;
      }
      return mix(text, frame, Math.max(0, part));
    };
    return {
      ends,
      all,
      frame,
      text,
      hover: mix(frame, text, 0.09),
      muted: fade(4.6),
      divider: mix(frame, text, 0.18),
      "control-border": fade(3.1),
      weaker: s < strength - 0.01,
    };
  }
}
