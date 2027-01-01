/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/* What a person can change about the look and the layout. Sennit Settings shows all of it in sections. Customize, a small
   window above the Spaces, has the four things people change most (owner decision, 25 December 2026). Every change shows at once and can be undone (docs/customization.md). */

"use strict";

{
  const Layout = ChromeUtils.importESModule("resource:///modules/sennit/Layout.sys.mjs").Layout.forWindow(() => win()); // The window this belongs to can have its own.
  const { CustomizableUI } = ChromeUtils.importESModule("moz-src:///browser/components/customizableui/CustomizableUI.sys.mjs");
  const { Spaces } = ChromeUtils.importESModule("resource:///modules/sennit/Spaces.sys.mjs");
  const { Shortcuts } = ChromeUtils.importESModule("resource:///modules/sennit/Shortcuts.sys.mjs");
  const { Priority } = ChromeUtils.importESModule("resource:///modules/sennit/Priority.sys.mjs");
  const { colorAt, field, placeOf } = ChromeUtils.importESModule("resource:///modules/sennit/Paint.sys.mjs");
  const { h, icon, tile, controls } = gSennit;
  const { button, choice, homeDesign, pairs, pictures, redraw, slider, spaceLook, tick } = controls;

  const PEEK = "sennit.peek.links";
  const PEEK_PLACE = "sennit.peek.place";
  const READY = "sennit.ready.tabs";
  const LIGHT = [["", "Like Windows", "contrast"], ["light", "Light", "sun"], ["dark", "Dark", "moon"]];
  const clamp = value => Math.max(0, Math.min(1, value));
  const undos = [];

  const showUndo = () => document.querySelectorAll('[data-key="undo"]').forEach(one => (one.disabled = !undos.length));
  const act = undo => {
    undos.push(undo);
    showUndo();
  };

  const setPref = (name, value) => {
    const kind = typeof value == "string" ? "String" : typeof value == "number" ? "Int" : "Bool";
    const before = Services.prefs.prefHasUserValue(name) ? Services.prefs[`get${kind}Pref`](name) : null;
    const put = to => (to === null ? Services.prefs.clearUserPref(name) : Services.prefs[`set${kind}Pref`](name, to));
    put(value);
    act(() => put(before));
  };

  const setLayout = change => {
    act(Layout.set(change));
  };

  /** @returns {Function} the way back */
  const setTheme = (ids, theme) =>
    Spaces.change(data => {
      const before = data.spaces.map(space => [space.id, space.theme]);
      for (const space of data.spaces) {
        if (ids.includes(space.id)) {
          space.theme = Object.fromEntries(Object.entries(theme).filter(([, value]) => value !== undefined));
        }
      }
      return now => {
        for (const space of now.spaces) {
          space.theme = before.find(([id]) => id == space.id)?.[1] ?? space.theme;
        }
      };
    });

  let preview = null; // the way back to before a slider moved
  let moving = false; // Nothing is drawn again under the hand that moves it.
  const drawn = new Set();

  /** The hand let go: one step back for the whole move, and everything is drawn again. */
  const keep = () => {
    if (moving) {
      act(preview);
      [preview, moving] = [null, false];
      drawn.forEach(draw => draw());
    }
  };

  /** The Space of a window, its look, and what changes it. */
  const themeOf = win => {
    const { spaces, token } = win.gSennit;
    const space = spaces.now;
    const acts = {
      set: change => act(setTheme([space.id], { ...spaces.now.theme, ...change })),
      preview: change => {
        moving = true; // Before the change, because it tells its listeners at once.
        const back = setTheme([space.id], { ...spaces.now.theme, ...change });
        preview ??= back;
      },
      keep,
      own: space.color,
    };
    return { space, theme: space.theme, color: token.call(win.gSennit, `mark-${space.color}`), acts };
  };

  /**
   * The field of colors. Each point is one color of the Space: sideways is its color, upwards is stronger, for all of
   * them together. Two or three points make a blend.
   */
  const colorField = win => {
    const { theme, color, acts } = themeOf(win);
    let strength = theme.strength ?? 16;
    const points = (theme.colors?.length ? theme.colors : [color]).map(own => ({ own, x: placeOf(own) }));
    const colors = () => points.map(p => p.own);
    const show = () => acts.preview({ colors: colors(), strength });
    const move = (n, x, y) => {
      strength = Math.round(100 * (1 - clamp(y)));
      points[n].x = clamp(x);
      points[n].own = colorAt(points[n].x);
      put();
      show();
    };
    const handles = points.map((point, n) =>
      h("button", {
        type: "button",
        "data-key": `point-${n}`,
        onkeydown: event => {
          const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
          if (step) {
            event.preventDefault();
            move(n, point.x + step[0] / 50, 1 - strength / 100 + step[1] / 50);
          }
        },
        onkeyup: event => event.key.startsWith("Arrow") && acts.keep(),
      })
    );
    const put = () => {
      for (const [n, handle] of handles.entries()) {
        handle.style.cssText = `left: ${100 * points[n].x}%; top: ${100 - strength}%; --mark: ${points[n].own}`;
        handle.setAttribute("aria-label", `Color ${n + 1} of ${points.length}, strength ${strength}%. Use the arrow keys.`);
      }
    };
    const pad = h("div", { class: "pad", role: "group", "aria-label": "Colors of this Space", style: `background: ${field(win.gSennit.ground?.base ?? [255, 255, 255])}` }, ...handles);
    pad.addEventListener("mousedown", event => event.preventDefault()); // The point keeps the focus it gets below.
    pad.addEventListener("pointerdown", event => {
      if (event.button) {
        return;
      }
      const box = pad.getBoundingClientRect();
      const at = ({ clientX, clientY }) => [(clientX - box.x) / box.width, (clientY - box.y) / box.height];
      const [x, y] = at(event);
      const own = handles.indexOf(event.target);
      const n = own >= 0 ? own : points.reduce((best, p, i) => (Math.abs(p.x - x) < Math.abs(points[best].x - x) ? i : best), 0);
      handles[n].focus({ preventScroll: true });
      pad.setPointerCapture(event.pointerId);
      const follow = moved => move(n, ...at(moved));
      if (own < 0) {
        move(n, x, y);
      }
      pad.addEventListener("pointermove", follow);
      pad.addEventListener("lostpointercapture", () => pad.removeEventListener("pointermove", follow), { once: true }); // Without a move nothing is drawn again.
    });
    put();
    const many = points.length;
    const tool = (key, name, drawing, off, change) =>
      h("button", { type: "button", class: "sennit-button icon", "data-key": key, title: name, "aria-label": name, disabled: off, onclick: () => acts.set(change()) }, icon(drawing, 18));
    return h(
      "div",
      { class: "colors" },
      pad,
      h(
        "div",
        { class: "line" },
        h("span", { class: "muted" }, many > 1 ? `${many} colors, blended` : "One color"),
        h(
          "span",
          {},
          tool("less", "Take a color away", "minus", many < 2, () => ({ colors: colors().slice(0, -1) })),
          tool("more", "Add a color", "plus", many > 2, () => ({ colors: [...colors(), colorAt((points.at(-1).x + 0.22) % 1)], strength: Math.max(strength, 40) }))
        )
      ),
      win.gSennit.weaker && h("p", { class: "small muted" }, "Drawn weaker than chosen, so that text stays easy to read.")
    );
  };
  /** One choice of the layout. */
  const one = (name, note, leave = () => false, drawings = {}, now = Layout.get()[name]) => {
    const [, legend, values] = Layout.MENU.find(entry => entry[0] == name);
    const options = pairs(values).filter(([value]) => !leave(value));
    return choice(name, legend, options.map(([value, text]) => [value, text, drawings[value]]), now, value => setLayout({ [name]: value }), note);
  };
  /** The same with a small picture of each, for what a person sees rather than reads. */
  const drawnOne = (name, inside, isOff, note) => {
    const [, legend, values] = Layout.MENU.find(entry => entry[0] == name);
    const all = pictures(name, legend, pairs(values).map(([value, text]) => [value, text, null, inside[value] ?? inside]), Layout.get()[name], value => setLayout({ [name]: value }), note);
    isOff && Object.keys(values).forEach((value, n) => (all.querySelectorAll("input")[n].disabled = isOff(value)));
    return all;
  };
  /** Only letters that this computer has */
  const lettering = () => {
    const has = new Set(Cc["@mozilla.org/gfx/fontenumerator;1"].createInstance(Ci.nsIFontEnumerator).EnumerateAllFonts());
    const now = Layout.get().font;
    const options = pairs(Layout.FONTS).filter(([id, [name]]) => !id || has.has(name) || id == now);
    return options.length > 1 && pictures("font", "Letters", options.map(([id, [name]]) => [id, name, null, ["Ag"], `font-family: ${Layout.familyOf(id) || '"Hanken Grotesk", sans-serif'}`]), now, font => setLayout({ font }), "For everything Sennit draws. Websites keep their own.");
  };
  const group = (...rows) => h("div", { class: "group" }, ...rows);
  const atSide = () => ["left", "right"].includes(Layout.get().edge);

  /** The parts. `win` is the browser window they belong to. */
  gSennit.choices = {
    // For the sections in files of their own
    act,
    setPref,
    prefs: [PEEK, PEEK_PLACE, ...Priority.prefs],

    /** Customize */
    most: win => [
      ...(win.gSennit.spaces.now // A private window has none.
        ? [colorField(win), choice("light", "Light or dark", LIGHT, win.gSennit.spaces.now.theme.look ?? "", look => themeOf(win).acts.set({ look }))]
        : []),
      one("edge", "", undefined, { top: "layout-navbar", bottom: "layout-bottombar", left: "layout-sidebar", right: "layout-sidebar-right" }),
      atSide() && one("address", "", undefined, { bar: "layout-navbar", column: "layout-sidebar" }),
      h(
        "div",
        { class: "sennit-row" },
        button("settings", "Sennit Settings", () => {
          win.gSennit.customize.close();
          win.openPreferences("sennitLook");
        }),
        win.gSennit.spaces.now &&
          button("edit-home", "Edit Home", () => {
            win.gSennit.customize.close();
            win.gSennit.home.customize();
          })
      ),
    ],

    // The sections of Sennit Settings. A group is a card of rows, and a name on its own starts the next one.

    look(win) {
      return [...(win.gSennit.spaces.now ? this.lookOfSpace(win) : []), ...this.lookOfWindow()];
    },

    lookOfSpace(win) {
      const { space, theme, color, acts } = themeOf(win);
      const [light, ...colors] = spaceLook(theme, color, acts, win.gSennit.weaker);
      return [
        h("h3", {}, tile(space, true), h("span", { dir: "auto" }, space.name)),
        group(light, ...colors),
        h(
          "div",
          { class: "sennit-row" },
          Spaces.all.length > 1 && button("everywhere", "Use in every Space", () => act(setTheme(Spaces.all.map(s => s.id), { ...theme, colors: theme.colors?.length ? theme.colors : [color] }))),
          button("reset-theme", "Reset colors", () => act(setTheme([space.id], theme.look ? { look: theme.look } : {})))
        ),
      ];
    },

    lookOfWindow() {
      return [
        h("h3", {}, "The whole window"),
        group(drawnOne("corners", [""]), drawnOne("spacing", { comfortable: ["", "", ""], dense: ["", "", "", ""], touch: ["", ""] }), lettering(), one("motion", "Full moves even when Windows shows no animations. Less leaves only short fades, also on websites that offer it.")),
      ];
    },

    tabs() {
      const layout = Layout.get();
      const side = atSide();
      const column = side && layout.address == "column";
      const { min, max } = Layout.WIDTH;
      const width = layout.width;
      return [
        group(
          tick("own-layout", "Only this window", Layout.isOwn, on => act(Layout.setOwn(on)), "What you change about the layout then stays in this window. The rest follows your other windows, and so do movement and letters."),
          drawnOne("edge", ["", ""], Layout.isOwn && (value => ["left", "right"].includes(value) != side), Layout.isOwn && "On top or at the side is the same in all windows."),
          side && slider("width", "Width of the tab column", { min, max, step: 8, unit: " px" }, width, value => win().gSennit.showWidth(value), value => setLayout({ width: value }))
        ),
        group(
          one("close"),
          one("essentials"),
          side && tick("names", "Names of Essentials", layout.names, on => setLayout({ names: on }), "While there are only one or two")
        ),
        group(
          tick("compact", "Compact mode", layout.compact, on => setLayout({ compact: on }), layout.hide == "titles" && !column ? `${side ? "Tabs show only their icons" : "Only the tab in front keeps its title"}, and nothing else is hidden` : "Move to the window edge to bring back what is hidden"),
          one("hide", undefined, value => value == "titles" && column, {}, column && layout.hide == "titles" ? "both" : layout.hide) // as Layout.resolve does
        ),
        group(
          choice("priority", "What matters most", Priority.CHOICES.map(([id, name]) => [id, name]), Priority.now, id => act(Priority.set(id)), Priority.CHOICES.find(([id]) => id == Priority.now)?.[2] ?? "You changed something by yourself. Choose one to start from there."),
          tick("ready", "Load recent tabs ahead", Services.prefs.getIntPref(READY, 0) != 0, on => setPref(READY, on ? -1 : 0), "After a start the tabs you used last get their pages by themselves, all at once, so a click shows them without waiting. How many depends on the memory of your PC. On battery there are fewer.")
        ),
        h("div", { class: "sennit-row" }, button("reset-layout", "Reset the window", () => act(win().gSennit.resetLayout()))),
      ];
    },

    address() {
      const side = atSide();
      return [
        group(
          side && drawnOne("address", ["", "", ""]),
          side && Layout.get().address == "column" && one("buttons", Layout.get().spacing == "touch" ? "With the spacing for touch they are always visible." : "In the corner, a curved line stands for them and the page gets the room."),
          one("floating", "Click the address and it opens large in the middle of the window.")
        ),
      ];
    },

    home(win) {
      const { home, spaces } = win.gSennit;
      return [
        group(homeDesign(home.saved.look.design, design => act(home.change(saved => (saved.look.design = design))))),
        h("p", { class: "small muted" }, spaces.now.home ? `Changes stay in ${spaces.now.name}.` : "Spaces that share this Home change together."),
        h("div", { class: "sennit-row" }, button("edit-home", "Edit Home", () => home.customize())),
      ];
    },

    links() {
      const on = Services.prefs.getBoolPref(PEEK, true);
      const place = Services.prefs.getStringPref(PEEK_PLACE, "middle");
      return [
        group(
          choice(
            "links",
            "A link that asks for a new tab opens",
            [[true, "In Peek"], [false, "In a new tab"]],
            on,
            value => setPref(PEEK, value),
            "Peek shows the page over the one you are reading. Esc closes it. Shift+click always peeks, Ctrl+click always opens a tab in the background."
          ),
          choice("place", "Peek appears", [["middle", "In the middle"], ["side", "At the side"]], place, value => setPref(PEEK_PLACE, value))
        ),
      ];
    },
  };

  const win = () => (window.gBrowser ? window : window.browsingContext.topChromeWindow);

  /**
   * Keeps `body` up to date with the parts named in `draw`, until the returned function is called.
   *
   * @param {Element} body
   * @param {Function} draw returns the elements
   */
  gSennit.keepDrawn = (body, draw) => {
    let top = null;
    // The settings may have moved to another window. A page that is closing hears that it is hidden, and has none any more.
    const follow = () => {
      top?.removeEventListener("SennitSpace", again);
      top = win();
      top?.addEventListener("SennitSpace", again);
      return top && (top.gSennit.spaces.now || top.gSennit.private.isOn); // A window that is still starting tells its Space later.
    };
    const again = () => !follow() || moving || redraw(body, () => body.replaceChildren(...draw().filter(Boolean))) || showUndo();
    const { prefs } = gSennit.choices;
    const buttons = { onWidgetAdded: again, onWidgetMoved: again, onWidgetRemoved: again, onAreaReset: again };
    CustomizableUI.addListener(buttons);
    prefs.forEach(name => Services.prefs.addObserver(name, again));
    const stops = [Spaces.listen(again), Layout.listen(again), Shortcuts.listen(again)];
    document.addEventListener("visibilitychange", again);
    again();
    drawn.add(again);
    // A slider that ends where it began reports no change, so the end of every move is heard here.
    const ends = ["pointerup", "pointercancel", "focusout"];
    ends.forEach(name => body.addEventListener(name, keep));
    const stop = () => {
      drawn.delete(again);
      ends.forEach(name => body.removeEventListener(name, keep));
      keep(); // It may be closed in the middle of a move.
      prefs.forEach(name => Services.prefs.removeObserver(name, again));
      stops.forEach(end => end());
      top?.removeEventListener("SennitSpace", again);
      document.removeEventListener("visibilitychange", again);
      CustomizableUI.removeListener(buttons);
      window.removeEventListener("unload", stop);
    };
    window.addEventListener("unload", stop);
    return stop;
  };

  gSennit.undoButton = () =>
    button("undo", "Undo", () => {
      undos.pop()?.();
      showUndo();
      document.getElementById("sennit-message")?.remove(); // Its own Undo would take back something else now.
    });

  // The panel in the browser window

  gSennit.customize = {
    open() {
      this.close();
      const { root, spaces } = gSennit;
      spaces.leaveForms();
      gSennit.home.edit(false);
      const body = h("div", { class: "body" });
      const close = h("button", { type: "button", class: "sennit-button close", title: "Close", "aria-label": "Close Customize", onclick: () => this.close() });
      this.panel = h(
        "aside",
        { id: "sennit-customize", tabindex: -1, popover: "manual", "aria-label": "Customize", onkeydown: event => event.key == "Escape" && this.close() },
        h("header", {}, h("h2", {}, "Customize"), gSennit.undoButton(), close),
        body
      );
      // It lies over the window near the Spaces, so everything it changes stays in sight.
      document.body.append(this.panel);
      this.panel.showPopover();
      root.toggleAttribute("sennit-customize", true);
      this.stop = gSennit.keepDrawn(body, () => gSennit.choices.most(window));
      gSennit.arrive(this.panel);
      close.focus();
    },

    close() {
      if (!this.panel) {
        return;
      }
      this.stop();
      gSennit.dismiss(this.panel);
      this.panel = null;
      gSennit.root.toggleAttribute("sennit-customize", false);
    },
  };
}
