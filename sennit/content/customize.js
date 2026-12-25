/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/* What a person can change about the look and the layout. Sennit Settings shows all of it in sections. Customize, a panel
   beside the page, has the four things people change most (owner decision, 25 December 2026). Every change shows at once and can be undone (docs/customization.md). */

"use strict";

{
  const { Layout } = ChromeUtils.importESModule("resource:///modules/sennit/Layout.sys.mjs");
  const { CustomizableUI } = ChromeUtils.importESModule("moz-src:///browser/components/customizableui/CustomizableUI.sys.mjs");
  const { Spaces } = ChromeUtils.importESModule("resource:///modules/sennit/Spaces.sys.mjs");
  const { h, tile, controls } = gSennit;
  const { button, choice, pairs, redraw, slider, spaceLook, tick } = controls;

  const PEEK = "sennit.peek.links";
  const PEEK_PLACE = "sennit.peek.place";
  const HOME = "home-button";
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
    Layout.set(change);
    act(() => Layout.undo());
  };

  const setHomeButton = on => {
    const before = CustomizableUI.getPlacementOfWidget(HOME);
    if (on) {
      CustomizableUI.addWidgetToArea(HOME, CustomizableUI.AREA_NAVBAR, CustomizableUI.getPlacementOfWidget("urlbar-container").position);
    } else {
      CustomizableUI.removeWidgetFromArea(HOME);
    }
    act(() => (before ? CustomizableUI.addWidgetToArea(HOME, before.area, before.position) : CustomizableUI.removeWidgetFromArea(HOME)));
  };

  /** @returns {Function} the way back */
  const setTheme = (ids, theme) =>
    Spaces.change(data => {
      const before = data.spaces.map(space => [space.id, space.theme]);
      for (const space of data.spaces) {
        if (ids.includes(space.id)) {
          space.theme = { ...theme };
        }
      }
      return now => {
        for (const space of now.spaces) {
          space.theme = before.find(([id]) => id == space.id)?.[1] ?? space.theme;
        }
      };
    });

  let preview = null; // the way back to before a slider moved

  /** The name of a Space and its look. `more` adds what stands only in Sennit Settings. */
  const lookOf = (win, more) => {
    const { spaces, token } = win.gSennit;
    const space = spaces.now;
    const { theme } = space;
    const color = token.call(win.gSennit, `mark-${space.color}`);
    const set = change => act(setTheme([space.id], { ...spaces.now.theme, ...change }));
    const acts = {
      set,
      preview: change => {
        const back = setTheme([space.id], { ...spaces.now.theme, ...change });
        preview ??= back;
      },
      keep: () => {
        act(preview);
        preview = null;
      },
    };
    return [
      h("h3", {}, tile(space, true), h("span", { dir: "auto" }, space.name)),
      more && button("edit-space", "Edit name, icon and logins", () => spaces.openForm(space)),
      ...spaceLook(theme, color, acts, win.gSennit.weaker, more),
      more && h(
        "div",
        { class: "sennit-row" },
        Spaces.all.length > 1 && button("everywhere", "Use in every Space", () => act(setTheme(Spaces.all.map(s => s.id), { ...theme, colors: theme.colors?.length ? theme.colors : [color] }))),
        button("reset-theme", "Reset colors", () => act(setTheme([space.id], theme.look ? { look: theme.look } : {})))
      ),
    ];
  };

  /** One choice of the layout. */
  const one = (name, note, leave = () => false) => {
    const [, legend, values] = Layout.MENU.find(entry => entry[0] == name);
    return choice(name, legend, pairs(values).filter(([value]) => !leave(value)), Layout.get()[name], value => setLayout({ [name]: value }), note);
  };
  const atSide = () => ["left", "right"].includes(Layout.get().edge);

  /** The parts. `win` is the browser window they belong to. */
  gSennit.choices = {
    /** Customize */
    most: win => [
      ...lookOf(win, false),
      one("edge"),
      atSide() && one("address"),
      h(
        "div",
        { class: "sennit-row" },
        button("settings", "Sennit Settings", () => win.openPreferences("sennitLook")),
        button("edit-home", "Edit Home", () => {
          win.gSennit.customize.close();
          win.gSennit.home.customize();
        })
      ),
    ],

    look: win => lookOf(win, true),

    window() {
      const layout = Layout.get();
      const side = atSide();
      const column = side && layout.address == "column";
      const { min, max } = Layout.WIDTH;
      const width = layout.width;
      return [
        one("edge"),
        side && one("address"),
        side &&
          slider("width", "Width of the tab column", { min, max, step: 8, unit: " px" }, width, value => win().gSennit.showWidth(value), value => setLayout({ width: value })),
        one("floating", "Click the address and it opens large in the middle of the window."),
        tick("bookmarks", "Bookmarks bar", layout.bookmarks, on => setLayout({ bookmarks: on })),
        tick("compact", "Compact mode", layout.compact, on => setLayout({ compact: on })),
        one("hide", "Move to the window edge to bring them back.", value => value == "titles" && column),
        one("spacing"),
        one("corners"),
        one("essentials"),
        side && tick("names", "Show names of one or two Essentials", layout.names, on => setLayout({ names: on })),
        one("close"),
        tick("home", "Home button", !!CustomizableUI.getPlacementOfWidget(HOME), setHomeButton),
        h(
          "div",
          { class: "sennit-row" },
          button("toolbar", "Other toolbar buttons", () => win().gCustomizeMode.enter()),
          button("reset-layout", "Reset the window", () => act(win().gSennit.resetLayout()))
        ),
      ];
    },

    links() {
      const on = Services.prefs.getBoolPref(PEEK, true);
      const place = Services.prefs.getStringPref(PEEK_PLACE, "middle");
      return [
        choice(
          "links",
          "A link that asks for a new tab opens",
          [[true, "In Peek"], [false, "In a new tab"]],
          on,
          value => setPref(PEEK, value),
          "Peek shows the page over the one you are reading. Esc closes it. Shift+click always peeks, Ctrl+click always opens a tab in the background."
        ),
        choice("place", "Peek appears", [["middle", "In the middle"], ["side", "At the side"]], place, value => setPref(PEEK_PLACE, value)),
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
    const again = () => preview || redraw(body, () => body.replaceChildren(...draw().filter(Boolean))) || showUndo();
    const prefs = [PEEK, PEEK_PLACE];
    const buttons = { onWidgetAdded: again, onWidgetRemoved: again, onAreaReset: again };
    CustomizableUI.addListener(buttons);
    prefs.forEach(name => Services.prefs.addObserver(name, again));
    const stops = [Spaces.listen(again), Layout.listen(again)];
    again();
    const stop = () => {
      prefs.forEach(name => Services.prefs.removeObserver(name, again));
      stops.forEach(end => end());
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
    });

  // The panel in the browser window

  gSennit.customize = {
    open() {
      this.close();
      const { root, spaces } = gSennit;
      spaces.closeForm();
      gSennit.home.edit(false);
      const body = h("div", { class: "body" });
      const close = h("button", { type: "button", class: "sennit-button close", title: "Close", "aria-label": "Close Customize", onclick: () => this.close() });
      this.panel = h(
        "aside",
        { id: "sennit-customize", "aria-label": "Customize", onkeydown: event => event.key == "Escape" && this.close() },
        h("header", {}, h("h2", {}, "Customize"), gSennit.undoButton(), close),
        body
      );
      document.getElementById("tabbrowser-tabbox").append(this.panel);
      root.toggleAttribute("sennit-customize", true);
      this.stop = gSennit.keepDrawn(body, () => gSennit.choices.most(window));
      gSennit.fade(this.panel);
      close.focus();
    },

    close() {
      if (!this.panel) {
        return;
      }
      this.stop();
      this.panel.remove();
      this.panel = null;
      gSennit.root.toggleAttribute("sennit-customize", false);
    },
  };
}
