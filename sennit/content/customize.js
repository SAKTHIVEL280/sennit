/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/* What a person can change about the look and the layout. The browser window shows it in a panel beside the page, the
   settings page as sections. Every change shows at once and can be undone (docs/customization.md). */

"use strict";

{
  const { Layout } = ChromeUtils.importESModule("resource:///modules/sennit/Layout.sys.mjs");
  const { CustomizableUI } = ChromeUtils.importESModule("moz-src:///browser/components/customizableui/CustomizableUI.sys.mjs");
  const { Spaces } = ChromeUtils.importESModule("resource:///modules/sennit/Spaces.sys.mjs");
  const { PATTERNS } = ChromeUtils.importESModule("resource:///modules/sennit/Paint.sys.mjs");
  const { h, tile, controls } = gSennit;
  const { button, choice, colorControls, pairs, redraw, slider, tick } = controls;

  const PEEK = "sennit.peek.links";
  const PEEK_PLACE = "sennit.peek.place";
  const HOME = "home-button";
  const SOFT = 16;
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

  /** The four parts. `win` is the browser window they belong to. */
  gSennit.choices = {
    look(win) {
      const { spaces, token } = win.gSennit;
      const space = spaces.now;
      const { theme } = space;
      const look = { shape: "line", angle: 160, strength: SOFT, pattern: "", ink: 9, ...theme };
      look.colors = theme.colors?.length ? theme.colors : [token.call(win.gSennit, `mark-${space.color}`)];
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
        button("edit-space", "Edit name, icon and logins", () => {
          win.gSennit.customize.close();
          spaces.openForm(space);
        }),
        choice(
          "light",
          "Light or dark",
          [["", "Like Windows"], ["light", "Light"], ["dark", "Dark"]],
          theme.look ?? "",
          value => set({ look: value }),
          "Only in this Space, also for websites that offer both."
        ),
        ...colorControls(look, acts),
        win.gSennit.weaker && h("p", { class: "small muted" }, "Drawn weaker than chosen, so that text stays easy to read."),
        choice("pattern", "Pattern", pairs(PATTERNS), look.pattern, pattern => set({ pattern })),
        look.pattern && choice("ink", "Pattern shows", [[5, "Faint"], [9, "Clear"], [16, "Strong"]], look.ink, ink => set({ ink })),
        h(
          "div",
          { class: "sennit-row" },
          Spaces.all.length > 1 && button("everywhere", "Use in every Space", () => act(setTheme(Spaces.all.map(s => s.id), { ...look }))),
          button("reset-theme", "Reset colors", () => act(setTheme([space.id], theme.look ? { look: theme.look } : {})))
        ),
      ];
    },

    window() {
      const layout = Layout.get();
      const side = ["left", "right"].includes(layout.edge);
      const column = side && layout.address == "column";
      const words = Object.fromEntries(Layout.MENU.map(([name, legend, values]) => [name, [legend, values]]));
      const one = (name, note, leave = () => false) => {
        const [legend, values] = words[name];
        return choice(name, legend, pairs(values).filter(([value]) => !leave(value)), layout[name], value => setLayout({ [name]: value }), note);
      };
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
          button("toolbar", "Other toolbar buttons", () => {
            win().gSennit.customize.close();
            win().gCustomizeMode.enter();
          }),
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

  const TABS = { look: "Look", window: "Window", home: "Home", links: "Links" };

  /** The row of sections. Home draws its own panel beside its cards and shows the same row. */
  gSennit.customizeTabs = part => {
    const show = to => {
      if (to == "home") {
        gSennit.customize.close();
        gSennit.home.customize();
      } else {
        gSennit.customize.open(to);
      }
      document.querySelector(":is(#sennit-customize, #sennit-home > aside) [role=tab][aria-selected=true]").focus();
    };
    const step = event => {
      const by = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
      if (by) {
        event.preventDefault();
        const all = [...event.currentTarget.children];
        all.at((all.indexOf(document.activeElement) + by) % all.length).focus();
      }
    };
    return h(
      "div",
      { role: "tablist", onkeydown: step },
      ...Object.entries(TABS).map(([name, text]) =>
        h(
          "button",
          { type: "button", role: "tab", class: "sennit-button", "aria-selected": String(name == part), tabindex: name == part ? 0 : -1, onclick: () => name != part && show(name) },
          text
        )
      )
    );
  };

  gSennit.customize = {
    /** @param {string} part "look", "window" or "links" */
    open(part = "look") {
      this.close();
      const { root, spaces } = gSennit;
      spaces.closeForm();
      gSennit.home.edit(false);
      const body = h("div", { class: "body", role: "tabpanel", "aria-label": TABS[part] });
      const close = h("button", { type: "button", class: "sennit-button close", title: "Close", "aria-label": "Close Customize", onclick: () => this.close() });
      this.panel = h(
        "aside",
        { id: "sennit-customize", "aria-label": "Customize", onkeydown: event => event.key == "Escape" && this.close() },
        h("header", {}, h("h2", {}, "Customize"), gSennit.undoButton(), close),
        gSennit.customizeTabs(part),
        body
      );
      document.getElementById("tabbrowser-tabbox").append(this.panel);
      root.toggleAttribute("sennit-customize", true);
      this.stop = gSennit.keepDrawn(body, () => gSennit.choices[part](window));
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
