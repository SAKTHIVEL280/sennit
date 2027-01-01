/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/* Sennit's part of the settings. There are two pages with a link between them: Sennit Settings with Sennit's sections and
   Engine Settings with Firefox's. What Firefox offers for the same things is taken out, so two switches never change one
   thing (docs/engineering/architecture.md, "One of each"). Loaded after Firefox's preferences.js and before it builds the page. */

"use strict";

{
  const { h, button, choices, icon, keepDrawn, undoButton } = gSennit;
  const { blend, PAINTS } = ChromeUtils.importESModule("resource:///modules/sennit/Paint.sys.mjs");
  const { rgb } = ChromeUtils.importESModule("resource:///modules/sennit/Color.sys.mjs");
  const { CARDS } = ChromeUtils.importESModule("resource:///modules/sennit/HomeRules.sys.mjs").HomeRules;
  const { HomePictures } = ChromeUtils.importESModule("resource:///modules/sennit/HomePictures.sys.mjs");
  const { Spaces } = ChromeUtils.importESModule("resource:///modules/sennit/Spaces.sys.mjs");
  const Layout = ChromeUtils.importESModule("resource:///modules/sennit/Layout.sys.mjs").Layout.forWindow(() => win());
  const { FindControl } = ChromeUtils.importESModule("resource:///modules/sennit/FindControl.sys.mjs");
  const win = () => window.browsingContext.topChromeWindow;

  /** What stays of each of Firefox's sections. An empty list takes the section away. */
  const KEEP = {
    sync: [], // An account at Mozilla, which Sennit does not use. Importing moved to "Your data".
    home: ["defaultBrowserHome", "startupHome"],
    appearance: [],
    ai: [],
    tabsBrowsing: ["tabs", "pageNavigation", "media", "performance"],
    // Without a card that reports trouble with Firefox's updater and offers Firefox, and without Mozilla's VPN.
    privacy: ["securityPrivacyWarnings", "etpStatus", "cookiesAndSiteData2", "history2", "nonTechnicalPrivacy2", "dnsOverHttps", "connectionLink"],
    connectionSecurity: ["httpsOnly", "networkProxy", "privacyPanel", "certificates"],
    about: ["updates", "support"],
  };
  /** Single settings that would change what Sennit's own sections change. */
  const DROP = new Set(["enableSafeBrowsing", "safeBrowsingWarningMessageBox", "browserContainersbox", "tabGroupSuggestions", "linkPreviewEnabled"]);

  for (const [id, groups] of Object.entries(KEEP)) {
    const pane = CONFIG_PANES[id];
    if (!pane || !groups.every(group => pane.groupIds.includes(group))) {
      throw new Error(`Firefox's settings changed: ${id}`); // An update must not bring its own switches back unseen.
    }
    pane.groupIds.splice(0, Infinity, ...groups);
  }
  CONFIG_PANES.privacy.groupIds.unshift("browsingProtection"); // It says what is missing, see below.
  const INFO = "chrome://global/skin/icons/info.svg";
  CONFIG_PANES.about.iconSrc = INFO; // Instead of a drawing of the fox.

  // Without an address for updates, Firefox would say that Windows takes care of them.
  const updates = item =>
    item.l10nId == "update-application-updates-managed-by-os"
      ? { ...item, l10nId: undefined, controlAttrs: { ...item.controlAttrs, message: "This Sennit does not update itself. A new version comes as an installer." } }
      : item;
  const without = items =>
    items
      .filter(item => !DROP.has(item.id))
      .map(updates)
      .map(item => (item.items ? { ...item, items: without(item.items) } : item));
  const { registerGroups } = SettingGroupManager;
  SettingGroupManager.registerGroups = function (groups) {
    if (groups.browsingProtection) {
      // shortcut: SafeBrowsing.sys.mjs does nothing without a key from Google, take this out when M9 brings one.
      const message = "Sennit does not warn about dangerous websites and downloads yet. Check the address before you enter a password.";
      Preferences.addSetting({ id: "sennitNoWarnings" });
      // A name of its own: Firefox's says that dangerous sites are blocked.
      Object.assign(groups.browsingProtection, { l10nId: undefined, controlAttrs: { label: "Dangerous websites and downloads" } });
      groups.browsingProtection.items.push({ id: "sennitNoWarnings", control: "moz-message-bar", controlAttrs: { type: "warning", message } });
    }
    if (groups.support) { // Firefox's leads to Mozilla's help.
      const links = [
        ["sennitNews", "What’s new", "/releases"],
        ["sennitReport", "Report a problem", "/issues"],
        ["sennitCode", "Source code", ""],
        ["sennitSponsor", "Support Sennit", null],
      ];
      links.forEach(([id]) => Preferences.addSetting({ id }));
      Object.assign(groups.support, { inProgress: false, l10nId: undefined, controlAttrs: { label: "Sennit on GitHub" } });
      const [list] = groups.support.items;
      list.items = links.map(([id, label, path]) => ({ id, control: "moz-box-link", controlAttrs: { label, href: path === null ? "https://github.com/sponsors/SAKTHIVEL280" : `https://github.com/SAKTHIVEL280/sennit${path}` } }));
    }
    const ours = Object.entries(groups).map(([id, group]) => [id, group.items ? { ...group, items: without(group.items) } : group]);
    return registerGroups.call(this, Object.fromEntries(ours));
  };

  // Found words in the colors of their bubble. Firefox marks them yellow.
  addEventListener("load", () => {
    const { getFindSelection } = gSearchResultsPane;
    gSearchResultsPane.getFindSelection = function (win) {
      const found = getFindSelection.call(this, win);
      const probe = Object.assign(document.createElement("i"), { style: "color: var(--sennit-color-surface); background-color: var(--sennit-color-text)" });
      document.body.append(probe);
      const { color, backgroundColor } = getComputedStyle(probe);
      // setColors reads nothing but #rrggbb.
      const [ink, ground] = [color, backgroundColor].map(one => {
        const { r, g, b } = InspectorUtils.colorToRGBA(one);
        return `#${[r, g, b].map(part => Math.round(part).toString(16).padStart(2, "0")).join("")}`;
      });
      probe.remove();
      found.setColors(ink, ground, ink, ground);
      return found;
    };
  }, { once: true });

  /** Opens one of Sennit's screens, which stand over the page. */
  const go = (text, open, more) => button(text, () => open(win().gSennit), more);

  const row = (drawing, name, about, ...actions) => h("div", { class: "line" }, h("span", { class: "sennit-sign" }, icon(drawing, 18)), h("span", {}, name, h("span", { class: "small muted" }, about)), h("span", { class: "sennit-row" }, ...actions));

  /** A private window shows nothing of a Space (SPC-10). Its Settings say where to find it. */
  const personal = draw => () => (win().gSennit.private.isOn ? [h("p", { class: "muted" }, "This belongs to your Spaces. Open the settings in a normal window to see it.")] : draw());

  /** Drawing, name, and what is in it. With `true`, its changes can be undone. Last a longer heading. */
  const SECTIONS = {
    look: [
      "palette",
      "Look",
      () => [
        ...choices.look(win()),
        ...choices.layouts(win()),
        !win().gSennit.private.isOn && h("div", { class: "group" }, row("adjustments", "Set up Sennit again", "The questions of the first start, with your answers", go("Open", s => s.setUp(), { "data-key": "setup" }))),
      ],
      true,
    ],
    tabs: ["layout-sidebar", "Tabs", () => choices.tabs(), true],
    address: ["layout-navbar", "Address", () => [...choices.address(), ...choices.buttons(win())], true],
    home: ["home", "Home", personal(() => [...choices.home(win()), h("div", { class: "group" }, row("tools", "Find tools for me", "Say what you do, and see what fits", go("Open", s => s.tools.open(), { "data-key": "find-tools" })))]), true],
    links: ["link", "Links", () => choices.links(), true],
    keys: ["keyboard", "Keys", () => choices.keys(win()), true, "Keys and mouse"],
    spaces: [
      "folder",
      "Spaces",
      personal(() => [
        h(
          "div",
          { class: "group" },
          row("pencil", "This Space", "Its name, icon, colors and logins", go("Edit", s => s.spaces.openForm(s.spaces.now))),
          row("folder", "Another Space", "Each keeps the tabs of one task together", go("New Space", s => s.spaces.openForm())),
          row("key", "Containers", "Separate logins for the same website", go("Open", s => s.spaces.openContainers()))
        ),
      ]),
    ],
    data: [
      "notebook",
      "Your data",
      personal(() => [
        h(
          "div",
          { class: "group" },
          row("bookmark", "Bookmarks", "Find, change and sort them", go("Open", s => s.bookmarks.open())),
          row("notes", "Everything you write down", "Look at it, take it with you or delete it", go("Open", s => s.data.open(), { "data-key": "written" })),
          row("world", "Another browser", "Bring its bookmarks, passwords and history", go("Import", s => s.otherBrowsers.open(), { "data-key": "import" })),
          row("alert-triangle", "Crashes", "What was recorded when something stopped", go("Look", s => s.crashReports.open(), { "data-key": "crashes" }))
        ),
        h("p", { class: "small muted" }, "All of it stays on this computer."),
      ]),
    ],
  };
  /** Other words people search for, by the setting they mean. Firefox's search reads them and points at the line. */
  const WORDS = {
    edge: "sidebar, side bar, vertical tabs, horizontal tabs, position",
    "own-layout": "one window, per window",
    compact: "hide tabs, hide sidebar, auto-hide, full screen",
    light: "dark mode, night mode, theme",
    pattern: "wallpaper, background",
    wall: "wallpaper, background picture, photo, image",
    font: "typeface, lettering, text style",
    corners: "rounded, round corners",
    "find-tools": "suggestions, recommended, features, tips",
    "layout-save": "preset, share, export layout, theme file",
    spacing: "density, size",
    motion: "animation, transition, smooth, effects",
    ready: "speed, fast, faster, preload",
    priority: "performance, efficiency, battery, power, memory, RAM, slow, fast, optimize",
    links: "preview, pop-up",
    gestures: "mouse gesture, swipe, right click",
    key_newNavigatorTab: "shortcut, hotkey, key binding, keyboard",
    import: "chrome, edge, firefox, switch",
    written: "backup, export, import, restore, copy",
    crashes: "error, report, problem, freeze",
  };
  const withWords = parts => {
    for (const [key, words] of Object.entries(WORDS)) {
      const control = parts.filter(Boolean).flatMap(part => [...part.querySelectorAll(`[data-key="${key}"], [data-key^="${key}-"]`)])[0];
      const line = control?.closest("fieldset") ?? control?.closest("label, .sennit-keys > .line");
      const name = line ? [...line.querySelectorAll("legend, span")].find(part => part.textContent && !part.childElementCount) : control;
      name?.setAttribute("searchkeywords", words);
    }
    return parts;
  };
  /** Its name, and what is there. */
  const PAGES = {
    sennit: ["Sennit Settings", "Look, tabs, links, Spaces and Home"],
    engine: ["Engine Settings", "Privacy, passwords, extensions and search"],
  };
  const isOurs = view => view.startsWith("paneSennit");
  const paneOf = id => `paneSennit${id[0].toUpperCase()}${id.slice(1)}`;
  let shown = paneOf("look");

  /**
   * The person's own window, small: its tabs, its Home and its Spaces, on the color of the Space. The parts stand where
   * they stand in the window, and a click on one opens its settings (owner decision, 25 December 2026).
   */
  const wall = {}; // The page may not read files, so the picture behind the window comes to it as a blob.
  const showWall = async (part, name) => {
    if (wall.name != name) {
      URL.revokeObjectURL(wall.url);
      Object.assign(wall, { name, url: URL.createObjectURL(await File.createFromFileName(HomePictures.path(name))) });
    }
    part.style.setProperty("--ground", part.style.getPropertyValue("--ground").replace(/url\("file:[^"]*"\)/, `url("${wall.url}")`));
  };
  const picture = () => {
    const { edge, address } = Layout.get();
    const { root, spaces } = win().gSennit;
    if (!spaces.now) {
      return chips(); // a private window
    }
    const part = (id, name, ...inside) =>
      h("button", { type: "button", class: id, "data-key": `part-${id}`, title: name, "aria-label": name, "aria-pressed": String(paneOf(id) == shown), onclick: () => window.gotoPref(paneOf(id)) }, ...inside);
    const ground = what => root.style.getPropertyValue(`--sennit-ground-${what}`);
    const side = ["left", "right"].includes(edge);
    const now = win().gBrowser;
    const names = now.visibleTabs.filter(tab => !tab.pinned && tab != now.selectedTab).map(tab => tab.label);
    const front = now.selectedBrowser.contentDocument == document ? "Sennit Settings" : now.selectedTab.label; // Its title comes late.
    const rows = [front, ...names].slice(0, side ? 6 : 3);
    const { home: saved } = win().gSennit;
    const cards = (spaces.now.home ?? saved.saved).cards.slice(0, 3).map(card => CARDS[card.kind]?.name);
    const colors = spaces.now.theme.colors?.length ? spaces.now.theme.colors : [PAINTS[spaces.now.color]];
    const small = h(
      "div",
      { class: "stage", style: `background: ${blend(colors.map(rgb), spaces.now.theme) || colors[0]}` },
      h(
        "div",
        {
          class: "picture",
          "data-edge": edge,
          "data-address": side ? address : "bar",
          "data-design": spaces.now.home?.look.design ?? win().gSennit.home.saved.look.design,
          style: `--ground: ${ground("image") || "none"}; --ground-size: ${ground("size").replace("100vw 100vh", "100% 100%").replace(/max\(.*$/, "cover")}`,
        },
        part("tabs", "Tabs", ...rows.map(name => h("i", { dir: "auto" }, name))),
        part("address", "Address", h("i", {}, "Search or enter address")),
        part("home", "Home", ...[0, 1, 2].map(n => h("i", {}, h("b", {}, cards[n] ?? "")))),
        part("spaces", "Spaces", ...Spaces.all.slice(0, 5).map(space => gSennit.tile(space, space.id == spaces.now.id)))
      ),
      chips()
    );
    const { picture: name } = spaces.now.theme;
    name && showWall(small.firstElementChild, name).catch(console.error);
    return small;
  };
  const chips = () =>
    h(
      "nav",
      { class: "chips", "aria-label": "Sennit Settings" },
      ...Object.entries(SECTIONS).map(([id, [drawing, name]]) =>
        h("button", { type: "button", "data-key": `section-${id}`, "aria-current": paneOf(id) == shown && "page", onclick: () => window.gotoPref(paneOf(id)) }, icon(drawing, 22), h("span", {}, name))
      )
    );
  /** The way to the other page. */
  const leads = (to, first) => {
    const [name, about] = PAGES[to];
    return h("button", { type: "button", class: "sennit-other", "data-key": `to-${to}`, onclick: () => window.gotoPref(first()) }, h("span", {}, h("b", {}, name), h("span", {}, about)));
  };

  const build = () => {
    document.documentElement.setAttribute("sennit", "");
    const nav = document.getElementById("categories");
    const panes = document.getElementById("mainPrefPane");
    const first = nav.firstElementChild;
    const field = document.getElementById("searchInput");
    document.getElementById("category-about-firefox").setAttribute("iconsrc", INFO);
    for (const [id, [drawing, name, draw, undoes, title = name]] of Object.entries(SECTIONS)) {
      // Firefox opens only sections that its list knows. On Sennit's page the picture stands in place of the list.
      nav.insertBefore(h("moz-page-nav-button", { view: paneOf(id) }, name), first);
      const body = h("div", { class: "sennit-settings" });
      const head = h("header", {}, h("h1", {}, title), undoes && undoButton());
      panes.append(h("div", { class: "sennit-pane", "data-category": paneOf(id), hidden: true }, head, body));
      window.register_module(paneOf(id), { init: () => keepDrawn(body, () => withWords(draw())) });
    }
    const engine = () => [...nav.querySelectorAll("moz-page-nav-button")].find(b => !b.hidden && !isOurs(b.view)).view;
    nav.append(leads("sennit", () => paneOf("look")));
    nav.removeAttribute("data-l10n-id");
    document.querySelector("title").removeAttribute("data-l10n-id");
    let searching = false;
    // A question such as "where are downloads?" also finds the buttons of the window, above the settings.
    const found = h("div", { class: "sennit-settings sennit-found", "data-hidden-from-search": "true", hidden: true });
    document.getElementById("header-searchResults").after(found);
    const drawFound = () => {
      const window_ = win();
      const controls = FindControl.matching(field.value);
      const act = (control, there) => async () => {
        await FindControl[there ? "show" : "add"](window_, control);
        drawFound();
      };
      found.hidden = !controls.length;
      found.replaceChildren(
        h(
          "div",
          { class: "group" },
          ...controls.map(control => {
            const there = !!FindControl.element(window_, control);
            return h("div", { class: "line" }, h("span", {}, h("b", {}, control.name), h("span", { class: "small muted" }, FindControl.where(window_, control))), button(there ? "Show" : "Add", act(control, there), { "aria-label": `${there ? "Show" : "Add"} ${control.name}` }));
          })
        )
      );
    };
    field.addEventListener("input", () => searching && drawFound()); // The section opens only for the first letter.
    const map = h("div", { class: "body" });
    panes.before(h("div", { class: "sennit-map" }, map, leads("engine", engine)));
    let draw = null;
    // Both pages are one document, so a search finds everything. The section that opens decides which one shows.
    const show = page => {
      document.documentElement.setAttribute("sennit-page", page);
      nav.heading = document.title = PAGES[page][0];
      if (page == "sennit") {
        draw?.();
        draw = keepDrawn(map, () => [picture()]);
      }
    };
    show("sennit");
    document.addEventListener("paneshown", ({ detail: { category } }) => {
      searching = category == "paneSearchResults";
      if (searching) {
        drawFound();
      } else {
        found.hidden = true;
        shown = category;
        show(isOurs(category) ? "sennit" : "engine");
        win().gSennit.rise(panes);
      }
    });
    // A section shows whole, so what was found in it may be far below.
    window.addEventListener("PreferencesSearchCompleted", () => {
      if (!searching) {
        return;
      }
      document.querySelector(".main-content").scrollTop = 0;
      const { gSearchResultsPane: pane } = window;
      const marked = pane.getFindSelection(window);
      const words = Array.from({ length: marked.rangeCount }, (_, n) => marked.getRangeAt(n));
      const [first] = [...words, ...pane.listSearchTooltips].filter(one => one.getBoundingClientRect().height).sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top);
      if (first?.getBoundingClientRect().bottom > innerHeight) {
        (first.startContainer?.parentElement ?? first).scrollIntoView({ block: "center" });
      }
    });
    // A search that is cleared leads back to the section it began in. Firefox opens its first one.
    const { gotoPref } = window;
    window.gotoPref = (category, reason) => {
      const cleared = searching && category == "paneSync" && !field.value;
      return gotoPref(cleared ? shown : category, reason ?? (category ? "Click" : "Initial"));
    };
  };
  // Firefox's commands for an import come here, see LegacyPaneMappings.mjs. Sennit has its own screen for it.
  document.addEventListener("paneshown", ({ detail }) => {
    if (detail.category == paneOf("data") && detail.subcategory?.startsWith("migrate")) {
      win().gSennit.otherBrowsers.open();
    }
  });

  // Firefox builds the page when this event reaches the document. Sennit's sections have to be there before, and the
  // links of the sections it took out can only go after.
  window.addEventListener("DOMContentLoaded", build, { once: true, capture: true });
  window.addEventListener(
    "DOMContentLoaded",
    () => {
      for (const id of Object.keys(KEEP).filter(name => !KEEP[name].length)) {
        document.querySelector(`#categories > [view="${friendlyPrefCategoryNameToInternalName(id)}"]`)?.remove();
      }
    },
    { once: true }
  );
}
