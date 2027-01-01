/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/* The parts Sennit's screens are made of. The browser window and the settings page both load this file, so a control
   looks and works the same in both. */

"use strict";

var gSennit = window.gSennit ?? {};

{
  const { ICONS } = ChromeUtils.importESModule("resource:///modules/sennit/Icons.sys.mjs");
  const { HomePictures } = ChromeUtils.importESModule("resource:///modules/sennit/HomePictures.sys.mjs");
  const { PAINTS, BLENDS, PATTERNS, blend, pattern } = ChromeUtils.importESModule("resource:///modules/sennit/Paint.sys.mjs");
  const { DESIGNS } = ChromeUtils.importESModule("resource:///modules/sennit/HomeRules.sys.mjs").HomeRules;
  const { rgb, ratio } = ChromeUtils.importESModule("resource:///modules/sennit/Color.sys.mjs");

  /** Makes an HTML element. Texts are always set as text, so a name can never become markup. */
  const h = (tag, attributes = {}, ...children) => {
    const element = document.createElementNS("http://www.w3.org/1999/xhtml", tag);
    for (const [name, value] of Object.entries(attributes)) {
      if (name.startsWith("on")) {
        element.addEventListener(name.slice(2), value);
      } else if (value !== false && value != null) {
        element.setAttribute(name, value === true ? "" : value);
      }
    }
    element.append(...children.filter(child => child != null && child !== false));
    return element;
  };

  const SVG = "http://www.w3.org/2000/svg";
  const icon = (name, size = 16) => {
    const svg = document.createElementNS(SVG, "svg");
    for (const [key, value] of Object.entries({ viewBox: "0 0 24 24", width: size, height: size, "aria-hidden": "true" })) {
      svg.setAttribute(key, value);
    }
    svg.classList.add("sennit-icon");
    svg.dataset.icon = name;
    // The drawings ship with Sennit (Icons.sys.mjs). Nothing a person types comes near this parser.
    const parsed = new DOMParser().parseFromString(`<svg xmlns="${SVG}">${(ICONS[name] ?? ICONS.user)[0]}</svg>`, "image/svg+xml");
    svg.append(...parsed.documentElement.children);
    return svg;
  };
  /** A click anywhere else closes it. A click on its own button does so by itself, and a menu belongs to it. */
  const clickAway = (element, own, close) => {
    const away = event => {
      if (!element.isConnected) {
        window.removeEventListener("mousedown", away, true);
      } else if (!element.contains(event.target) && !event.target.closest?.(`${own}, menupopup`)) {
        close();
      }
    };
    window.addEventListener("mousedown", away, true);
  };

  /** Offers words that were typed into a small window and not saved. `form` heard of them by `typedIn`, and is inert once it is saved. */
  const offerAgain = (form, again) => {
    if (form?.typedIn && !form.inert) {
      gSennit.say("Your changes were not saved", null, [["Open them again", again]]);
    }
  };

  const tile = (of, full = false) =>
    h("span", { class: `sennit-tile${full ? " full" : ""}`, style: `--mark: var(--sennit-mark-${of.color})` }, icon(of.icon, 14));

  /** The same as a picture file, where Windows or Firefox draws it. */
  const tilePicture = (of, size = 32) => {
    const mark = tile(of, true);
    document.documentElement.append(mark); // For its colors
    const { backgroundColor, color } = getComputedStyle(mark);
    mark.remove();
    const drawing = icon(of.icon, size);
    const edge = size / 6;
    for (const [name, value] of Object.entries({ x: edge, y: edge, width: size - 2 * edge, height: size - 2 * edge, fill: "none", stroke: color, "stroke-width": 2.25, "stroke-linecap": "round", "stroke-linejoin": "round" })) {
      drawing.setAttribute(name, value);
    }
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><rect width="${size}" height="${size}" rx="${size / 4}" fill="${backgroundColor}"/>${new XMLSerializer().serializeToString(drawing)}</svg>`;
    return `data:image/svg+xml,${encodeURIComponent(svg)}`;
  };

  // Enter that is held presses a button many times a second, and the next entry of a list may have come to its place.
  window.addEventListener("keydown", event => event.repeat && event.key == "Enter" && event.target.localName == "button" && event.preventDefault(), true);

  let radios = 0;

  /** One of a few. `options` are pairs of a value and its name. With a third part, a drawing, the name is only said. */
  const choice = (key, legend, options, now, act, note) => {
    const name = `sennit-choice-${++radios}`;
    return h(
      "fieldset",
      { class: options.reduce((sum, [, text, drawing]) => sum + (drawing ? 0 : text.length), 0) > 26 ? "choice wide" : "choice" }, // Long ones take a line of their own.
      h("legend", {}, legend),
      h(
        "div",
        {},
        ...options.map(([value, text, drawing]) =>
          h(
            "label",
            { title: drawing && text },
            h("input", { type: "radio", name, "aria-label": drawing && text, "data-key": `${key}-${value}`, checked: value === now, onchange: () => act(value) }),
            h("span", { "data-name": !drawing && text }, drawing ? icon(drawing, 18) : text)
          )
        )
      ),
      note && h("p", { class: "small muted" }, note)
    );
  };

  /**
   * One of a few that look different. controls.css draws each as a small picture, by its key and value.
   *
   * @param {string} key
   * @param {string} legend
   * @param {Array} options value, name, what it does, what stands in the parts of its picture, and a style for it
   * @param {string} now
   * @param {Function} act
   * @param {string} [note]
   */
  const pictures = (key, legend, options, now, act, note) => {
    const name = `sennit-choice-${++radios}`;
    return h(
      "fieldset",
      { class: "pictures" },
      h("legend", {}, legend),
      h(
        "div",
        { style: `--columns: ${options.length < 5 ? options.length : options.length == 6 ? 3 : 4}` },
        ...options.map(([value, text, about, inside, style]) =>
          h(
            "label",
            { title: about },
            h("input", { type: "radio", name, "data-key": `${key}-${value}`, checked: value === now, onchange: () => act(value) }),
            h("span", { class: "drawing", "data-picture": `${key}-${value}`, "aria-hidden": "true", style }, ...(inside ?? ["", "", ""]).map(part => h("i", {}, part))),
            h("span", {}, text)
          )
        )
      ),
      note && h("p", { class: "small muted" }, note)
    );
  };
  const signs = (...names) => names.map(name => icon(name, 18));
  /** The three designs of Home as small drawings. Edit Home and Sennit Settings show the same choice. */
  const homeDesign = (now, act) => pictures("design", "Design", Object.entries(DESIGNS).map(([id, { name, about }]) => [id, name, about]), now, act);
  const pairs = object => Object.entries(object);

  /** `show` runs while the thumb moves, `act` once at the end. */
  const slider = (key, name, { min, max, step = 1, unit = "" }, now, show, act) => {
    const output = h("output", { class: "num muted" }, `${now}${unit}`);
    const input = h("input", {
      type: "range",
      "aria-label": name,
      "data-key": key,
      min,
      max,
      step,
      value: now,
      oninput: () => {
        output.textContent = `${input.value}${unit}`;
        show(Number(input.value));
      },
      onchange: () => act(Number(input.value)),
    });
    return h("label", { class: "slider" }, h("span", {}, name), output, input);
  };

  const tick = (key, name, now, act, note) =>
    h(
      "label",
      { class: "tick" },
      h("input", { type: "checkbox", "data-key": key, checked: now, onchange: e => act(e.target.checked) }),
      h("span", {}, name, note && h("span", { class: "small muted" }, note))
    );

  /** The 24 colors. `first` is an extra one before them, as value and name. */
  const swatches = (key, legend, now, act, first) => {
    const name = `sennit-choice-${++radios}`;
    return h(
      "div",
      { class: "swatches", role: "radiogroup", "aria-label": legend },
      ...[...(first ? [first] : []), ...Object.entries(PAINTS).map(([text, color]) => [color, text])].map(([value, text]) =>
        h("input", {
          type: "radio",
          name,
          title: text,
          "aria-label": text,
          "data-key": `${key}-${text}`,
          checked: value == now,
          style: `--mark: ${value || "var(--tint)"}`,
          onchange: () => act(value),
        })
      )
    );
  };

  /** The 12 ready-made mixtures. */
  const blends = (colors, act) =>
    h(
      "div",
      { class: "blends" },
      ...Object.entries(BLENDS).map(([name, list]) =>
        h(
          "button",
          { type: "button", "data-key": `blend-${name}`, "aria-pressed": String(list.join() == colors.join()), onclick: () => act([...list]) },
          h("i", { style: `background: ${blend(list.map(rgb))}` }),
          name
        )
      )
    );

  const button = (key, text, act, more = {}) => h("button", { type: "button", class: "sennit-button", "data-key": key, onclick: act, ...more }, text);

  /** A list of names that can each be taken away. `items` are a key, a name and what to do. */
  const drops = (legend, items, ...more) =>
    h(
      "fieldset",
      {},
      h("legend", {}, legend),
      ...items.map(([key, name, act]) =>
        h(
          "div",
          { class: "drop" },
          h("span", { class: "cut", dir: "auto" }, name),
          h("button", { class: "plain tool close", title: "Remove", "aria-label": `Remove ${name}`, "data-key": `drop-${key}`, onclick: gSennit.once(act) })
        )
      ),
      ...more
    );

  /**
   * Up to three colors, how they mix and how strong they are. Edit Home and the theme of a Space share it.
   *
   * @param {object} look with colors, shape, angle and strength
   * @param {object} acts set(change) saves, preview(change) shows while a slider moves, keep() saves what it showed
   */
  let slot = 0;
  const colorControls = (look, { set, preview, keep }) => {
    const { colors } = look;
    const at = Math.min(slot, colors.length - 1);
    const more = () => {
      const fresh = Object.values(PAINTS).find(c => !colors.includes(c) && ratio(rgb(c), rgb(colors[0])) > 1.6);
      slot = colors.length;
      set({ colors: [...colors, fresh] });
    };
    const paints = h("div");
    const drawPaints = n => {
      slot = n;
      paints.replaceChildren(swatches("paint", `Color ${n + 1}`, look.own ?? colors[n], color => set({ colors: colors.with(n, color) })));
    };
    const slots = colors.map((color, n) =>
      h("button", {
        type: "button",
        class: "slot",
        "data-key": `slot-${n}`,
        "aria-pressed": String(n == at),
        "aria-label": `Color ${n + 1} of ${colors.length}`,
        style: `--mark: ${color}`,
        onclick: () => {
          drawPaints(n);
          slots.forEach((one, i) => one.setAttribute("aria-pressed", String(i == n)));
          own.value = colors[n];
        },
      })
    );
    // Any other color by its code, because the color window of Windows is from another time.
    const own = h("input", {
      class: "sennit-field",
      "data-key": "own",
      value: colors[at],
      maxlength: 7,
      spellcheck: "false",
      autocomplete: "off",
      onchange: event => {
        const [, code] = /^#?([0-9a-f]{6})$/i.exec(event.target.value.trim()) ?? [];
        code ? set({ colors: colors.with(slot, `#${code.toLowerCase()}`) }) : (event.target.value = colors[slot] ?? colors[at]);
      },
      onkeydown: event => event.key == "Enter" && (event.preventDefault(), event.target.blur()), // It would send the form of a new Space.
    });
    drawPaints(at);
    return [
      h(
        "fieldset",
        {},
        h("legend", {}, colors.length > 1 ? "Colors, mixed into each other" : "Color"),
        h(
          "div",
          { class: "slots" },
          ...slots,
          colors.length < 3 && button("more", colors.length > 1 ? "Third color" : "Mix in a second color", more),
          colors.length > 1 && button("less", "Remove", () => set({ colors: colors.toSpliced(slot, 1) }))
        ),
        paints,
        h("label", { class: "own" }, h("span", {}, "Any other color, by its code"), own)
      ),
      h(
        "fieldset",
        {},
        h("legend", {}, "Ready-made blends"),
        blends(colors, list => set({ colors: list, strength: 60 }))
      ),
      ...(colors.length > 1 ? [choice("shape", "Blend", [["line", "Straight"], ["round", "From the corner"]], look.shape, shape => set({ shape }))] : []),
      ...(colors.length > 1 && look.shape == "line"
        ? [slider("angle", "Direction", { min: 0, max: 345, step: 15, unit: "°" }, look.angle, angle => preview({ angle }), keep)]
        : []),
      slider("strength", "Strength", { min: 0, max: 100, step: 4, unit: "%" }, look.strength, strength => preview({ strength }), keep),
      h("p", { class: "small muted weaker" }),
    ];
  };

  const patterns = (now, act) =>
    pictures("pattern", "Pattern", pairs(PATTERNS).map(([id, name]) => [id, name, null, [""], id && `--pattern: ${pattern(id, [0, 0, 0], 1)}`]), now, act);

  const PICTURES = ["png", "jpeg", "webp", "avif", "gif"];
  const LARGEST = 3840; // As wide as a 4K screen. More would only fill the memory.

  /**
   * Copies a picture into Sennit's own folder.
   *
   * @param {File} file
   * @returns {?object} its new name in `picture`, the least and the most of each color in it, which decide how much of it
   *   can show behind words, and how much wider than high it is. Null for a file that is no picture.
   */
  const keepPicture = async file => {
    const [, type] = /^image\/(\w+)$/.exec(file.type) ?? [];
    const all = PICTURES.includes(type) && (await createImageBitmap(file).catch(() => null));
    if (!all) {
      return null;
    }
    const { width, height } = all;
    const part = Math.min(1, LARGEST / Math.max(width, height));
    const canvas = new OffscreenCanvas(Math.max(1, Math.round(width * part)), Math.max(1, Math.round(height * part)));
    const draw = canvas.getContext("2d", { willReadFrequently: true });
    draw.drawImage(all, 0, 0, canvas.width, canvas.height);
    all.close();
    const { data } = draw.getImageData(0, 0, canvas.width, canvas.height);
    const [low, high] = [[255, 255, 255], [0, 0, 0]];
    for (let i = 0; i < data.length; i++) {
      const color = i % 4;
      if (color < 3) {
        data[i] < low[color] && (low[color] = data[i]);
        data[i] > high[color] && (high[color] = data[i]);
      }
    }
    const kept = part < 1 ? await canvas.convertToBlob({ type: "image/webp", quality: 0.92 }) : file;
    const code = color => `#${color.map(v => v.toString(16).padStart(2, "0")).join("")}`;
    const picture = await HomePictures.save(new Uint8Array(await kept.arrayBuffer()), part < 1 ? "webp" : type);
    return { picture, low: code(low), high: code(high), wide: width / height };
  };

  /** Opens the file window of Windows. Firefox would name its own “File Upload”. */
  const pictureButton = (key, name, act) => {
    const { gSennit: ours } = window.gBrowser ? window : window.browsingContext.topChromeWindow;
    const keep = async file => {
      let kept;
      try {
        kept = file && (await keepPicture(file));
      } catch (error) {
        console.error("Sennit: a picture was not saved", error.name);
        ours.say("The picture could not be saved. The disk may be full");
        return;
      }
      if (kept) {
        act(kept);
      } else if (file) {
        ours.say("This file is not a picture Sennit can show");
      }
    };
    const ask = async event => {
      event.preventDefault();
      const { target } = event;
      const path = await ours.library.pickFile("Choose a picture", "Pictures", "*.png; *.jpg; *.jpeg; *.webp; *.avif; *.gif");
      path && (await keep(await File.createFromFileName(path)));
      target.focus();
    };
    const input = h("input", { type: "file", accept: PICTURES.map(type => `image/${type}`).join(), "data-key": key, onchange: event => keep(event.target.files[0]), onclick: ask });
    return h("label", { class: "sennit-button file" }, name, input);
  };

  /** A picture behind the window */
  const wall = (look, set) =>
    h(
      "fieldset",
      {},
      h("legend", {}, "Picture behind the window"),
      h(
        "div",
        { class: "sennit-row" },
        pictureButton("wall", look.picture ? "Choose another" : "Choose a picture", kept => set({ show: 30, ...(look.show && { show: look.show }), ...kept })),
        look.picture && button("wall-out", "Take it out", () => set(Object.fromEntries(["picture", "low", "high", "wide", "show"].map(name => [name, undefined]))))
      ),
      h("p", { class: "small muted" }, "It stays on this computer, and the color of the Space lies over it.")
    );

  /**
   * The look of a Space: light or dark, colors and pattern. Customize changes a Space with it, and New Space starts one.
   *
   * @param {object} theme what the person chose so far
   * @param {string} first the color in place of a chosen one
   * @param {object} acts as for colorControls
   */
  const spaceLook = (theme, first, acts, weaker) => {
    const { set } = acts;
    const own = theme.colors?.length ? null : PAINTS[acts.own]; // In the dark the Space's own color is drawn lighter.
    const look = { own, shape: "line", angle: 160, strength: 16, pattern: "", ink: 9, ...theme, colors: theme.colors?.length ? theme.colors : [first] };
    return [
      pictures(
        "light",
        "Light or dark",
        [["", "Like Windows", null, signs("sun", "moon")], ["light", "Light", null, signs("sun")], ["dark", "Dark", null, signs("moon")]],
        theme.look ?? "",
        value => set({ look: value }),
        "Only in this Space, also for websites that offer both."
      ),
      ...colorControls(look, acts),
      weaker && h("p", { class: "small muted" }, "Drawn weaker than chosen, so that text stays easy to read."),
      patterns(look.pattern, name => set({ pattern: name })),
      look.pattern && choice("ink", "Pattern shows", [[5, "Faint"], [9, "Clear"], [16, "Strong"]], look.ink, ink => set({ ink })),
      wall(theme, set),
      theme.picture && choice("show", "Picture shows", [[15, "Faint"], [30, "Clear"], [60, "Strong"]], theme.show, show => set({ show })),
    ].filter(Boolean);
  };

  /** Draws a part again and keeps the keyboard, the place in it and what is being typed. */
  const redraw = (part, draw) => {
    const { scrollTop } = part;
    const old = part.contains(document.activeElement) && document.activeElement;
    const { key } = old ? old.dataset : {};
    // Words count as typed when they differ from the saved ones, which `value` in the markup holds.
    const typed = old?.matches?.('input:not([type="radio"], [type="checkbox"], [type="range"])') && old.value != old.defaultValue;
    const { value, defaultValue: saved, selectionStart: from, selectionEnd: to } = old || {};
    draw();
    part.scrollTop = scrollTop;
    if (key) {
      const now = part.querySelector(`[data-key="${CSS.escape(key)}"]`) ?? part.querySelector("input, button");
      now?.focus({ preventScroll: true });
      if (typed && now?.dataset.key == key && now.defaultValue == saved) {
        now.setUserInput(value); // As if it was typed again, so leaving the field still saves it.
        from != null && now.setSelectionRange(from, to);
      }
    }
  };

  /** One line of a list: a sign, a name in bold, what it is, and its buttons. An empty list is one line too, with what fills it. */
  const row = (drawing, name, about, ...buttons) =>
    h(
      "li",
      {},
      drawing && h("span", { class: "sennit-sign" }, typeof drawing == "string" ? icon(drawing, 18) : drawing),
      h("span", { class: "text" }, h("span", { class: "cut", dir: "auto" }, name), about && h("span", { class: "note", dir: "auto" }, about)),
      ...buttons
    );

  Object.assign(gSennit, {
    h,
    clickAway,
    offerAgain,
    icon,
    tile,
    tilePicture,
    row,
    button: (text, onclick, more = {}) => h("button", { type: "button", class: "sennit-button", onclick, ...more }, text),

    /** For a button that brings the next entry to its own place, where the second click of a double click would meet it. */
    once: act => event => event.detail < 2 && act(event),
    controls: { blends, button, choice, colorControls, drops, homeDesign, keepPicture, pairs, patterns, pictureButton, pictures, redraw, slider, spaceLook, swatches, tick },
  });
}
