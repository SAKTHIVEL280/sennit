/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/** Mixes a Space's colors into the window so that text stays readable. */

const DARK = [25, 33, 31];
const WHITE = [255, 255, 255];

export const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
export const css = (color, part = 1) => `rgb(${color.map(Math.round).join(" ")}${part < 1 ? ` / ${part.toFixed(2)}` : ""})`;
export const mix = (a, b, part) => a.map((v, i) => v + (b[i] - v) * part);

const light = color => {
  const [r, g, b] = color.map(v => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

/** Contrast of two colors, from 1 to 21. */
export const ratio = (a, b) => {
  const [high, low] = [light(a), light(b)].sort((m, n) => n - m);
  return (high + 0.05) / (low + 0.05);
};

const SOFT = 0.16; // The strength a color starts with

/**
 * Text has to stay readable at every point of a blend, with a pattern and a pointed-at row on top.
 * If it would not, the strength goes down until it is.
 *
 * A picture lies under a veil of the ground. Its `low` and `high` hold the least and the most of each color in it, so
 * what is true for both is true for every point of it. A strong color gives way first, and then the picture shows less.
 */
export function tint(base, colors, strength, ink = 0, wall = null) {
  for (let s = strength, show = wall?.show ?? 0; ; ) {
    const ends = colors.map(c => mix(base, c, s));
    const plain = ends
      .slice(1)
      .flatMap((c, i) => Array.from({ length: 12 }, (_, n) => mix(ends[i], c, n / 12)))
      .concat([ends.at(-1)]);
    const all = show ? plain.flatMap(f => [f, mix(f, wall.low, show), mix(f, wall.high, show)]) : plain;
    const worst = (color, behind) => Math.min(...behind.map(f => ratio(color, f)));
    const text = worst(DARK, all) >= worst(WHITE, all) ? DARK : WHITE;
    const over = all.map(f => mix(f, text, 0.09 + ink));
    if (worst(text, over) < 5 && (s || show)) {
      if (show && s <= SOFT) {
        show = show > 0.02 ? show - 0.02 : 0;
      } else {
        s = Math.max(0, s - 0.02);
      }
      continue;
    }
    const frame = plain[Math.floor(plain.length / 2)];
    const fade = least => {
      let part = 0.45;
      while (part > 0 && worst(mix(text, frame, part), over) < least) {
        part -= 0.03;
      }
      return mix(text, frame, Math.max(0, part));
    };
    return {
      strength: s,
      show,
      ends,
      all,
      frame,
      text,
      hover: mix(frame, text, 0.09),
      muted: fade(4.6),
      divider: mix(frame, text, 0.18),
      "control-border": fade(3.1),
    };
  }
}

/** Lifted from the ground, for the open tab, cards, fields and menus: towards white, as light falls from above. */
function raise(frame, text) {
  if (text == DARK) {
    const up = mix(frame, WHITE, 0.7);
    return ratio(up, frame) >= 1.1 ? up : mix(frame, DARK, 0.07); // Nothing is lighter than white.
  }
  for (let part = 0.05; part < 0.4; part += 0.01) {
    const up = mix(frame, WHITE, part);
    if (ratio(up, frame) >= 1.25) {
      if (ratio(WHITE, mix(up, WHITE, 0.09)) >= 5) {
        return up;
      }
      break;
    }
  }
  return mix(frame, [0, 0, 0], 0.25); // A strong color has no lighter step on which white can be read.
}

/**
 * A thin veil over the ground, so that one part of the window differs a little from the next. It goes away from the
 * color of the text, which only gets easier to read. A ground that is almost white takes a trace of the text instead.
 */
function veil(frame, text, least) {
  const away = text == DARK ? WHITE : [0, 0, 0];
  for (const [color, most] of [[away, 0.6], [text, 0.09]]) {
    for (let part = 0.02; part <= most; part += 0.01) {
      if (ratio(mix(frame, color, part), frame) >= least) {
        return `rgb(${color.join(" ")} / ${part.toFixed(2)})`;
      }
    }
  }
  return "transparent";
}

/**
 * The color of buttons, switches and what is chosen: the Space's own, in the hue a person sees most. It gets darker on
 * a light ground and lighter on a dark one, until words on it and words in it can be read.
 */
function call(colors, text, surface, all) {
  const [on, away] = text == DARK ? [WHITE, [0, 0, 0]] : [DARK, WHITE];
  const bright = colors.filter(c => Math.max(...c) - Math.min(...c) > 40);
  const first = (bright.length ? bright : colors).toSorted((a, b) => ratio(b, surface) - ratio(a, surface))[0];
  const clear = c => ratio(c, on) >= 4.6 && ratio(c, surface) >= 4.6 && all.every(f => ratio(c, f) >= 3.1);
  let action = first;
  for (let part = 0.03; !clear(action) && part < 1.03; part += 0.03) {
    action = mix(first, away, Math.min(1, part));
  }
  return { action, "on-action": on };
}

/** As much of `color` over `ground` as `text` can still be read on. */
function trace(ground, color, most, text) {
  let part = most;
  while (part > 0 && ratio(mix(ground, color, part), text) < 4.6) {
    part -= 0.02;
  }
  return mix(ground, color, Math.max(0, part));
}

/**
 * All colors of a window from the ones a person chose. One ground, and one step up from it.
 *
 * @param {number[]} base white, or near-black in the dark
 * @param {number[][]} colors
 * @param {number} strength 0 to 1
 * @param {number} ink how much a pattern shows, 0 to 1
 * @param {object} signs Sennit's colors for danger and warning
 * @param {?object} wall what is known of a picture behind the window, and how much of it should show, 0 to 1
 * @returns {object} with the values of the color tokens in `tokens`
 */
export function palette(base, colors, strength, ink, signs, wall) {
  const mixed = tint(base, colors, strength, ink, wall);
  const { frame, text, all } = mixed;
  const surface = raise(frame, text);
  const hover = mix(surface, text, 0.09);
  const behind = [...all, ...all.map(f => mix(f, text, 0.09 + ink)), surface, hover];
  const clear = (color, least) => {
    let part = 0;
    while (part < 1 && Math.min(...behind.map(f => ratio(mix(color, text, part), f))) < least) {
      part += 0.03;
    }
    return mix(color, text, Math.min(1, part));
  };
  const called = call(colors, text, surface, all);
  const tokens = {
    frame,
    surface,
    selected: surface,
    hover,
    "frame-hover": mixed.hover,
    text,
    "text-muted": clear(mix(text, frame, 0.45), 4.6),
    divider: mixed.divider,
    "control-border": clear(mix(text, frame, 0.6), 3.1),
    accent: text,
    ...called,
    "action-soft": trace(surface, called.action, 0.16, text),
    raised: trace(surface, WHITE, text == DARK ? 0.75 : 0.18, text), // The chosen one in a row of choices
    "focus-ring": called.action,
    danger: clear(signs.danger, 4.6),
    warning: clear(signs.warning, 4.6),
  };
  const tone = part => `rgb(${text.join(" ")} / ${part})`; // Tones of the text, for what is set into the ground
  const home = { sink: tone(0.07), "sink-hover": tone(0.13), "veil-home": veil(frame, text, 1.08) }; // Tab column and top bar are the same (owner decision).
  const card = text == DARK && light(surface) < light(frame) ? WHITE : surface; // Home is a little darker than an almost white ground.
  return { ...mixed, tokens: { ...Object.fromEntries(Object.entries(tokens).map(([name, color]) => [name, css(color)])), ...home, "surface-home": css(card) }, surface, weaker: mixed.strength < strength - 0.005 || mixed.show < (wall?.show ?? 0) - 0.005 };
}
