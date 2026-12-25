/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/* Sennit's part of the settings. There are two pages with a link between them: Sennit Settings with Sennit's sections and
   Engine Settings with Firefox's. What Firefox offers for the same things is taken out, so two switches never change one
   thing (docs/engineering/architecture.md, "One of each"). Loaded after Firefox's preferences.js and before it builds the page. */

"use strict";

{
  const { h, button, choices, keepDrawn, undoButton } = gSennit;
  const { Spaces } = ChromeUtils.importESModule("resource:///modules/sennit/Spaces.sys.mjs");
  const { Layout } = ChromeUtils.importESModule("resource:///modules/sennit/Layout.sys.mjs");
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
    about: ["updates"], // The other group leads to Mozilla's help.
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

  // shortcut: Sennit has no updater before M9, and Firefox would say that Windows takes care of it.
  const updates = item =>
    item.l10nId == "update-application-updates-managed-by-os"
      ? { ...item, l10nId: undefined, controlAttrs: { ...item.controlAttrs, message: "Sennit does not update itself yet. Each new version comes as an installer." } }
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
  const go = (text, open) => button(text, () => open(win().gSennit));

  const row = (name, about, ...actions) => h("div", { class: "line" }, h("span", {}, name, h("span", { class: "small muted" }, about)), h("span", { class: "sennit-row" }, ...actions));

  /** Drawing, name, and what is in it. With `true`, its changes can be undone. */
  const SECTIONS = {
    look: ["palette", "Look", () => choices.look(win()), true],
    tabs: ["layout-sidebar", "Tabs", () => choices.tabs(), true],
    address: ["layout-navbar", "Address", () => choices.address(), true],
    home: ["home", "Home", () => choices.home(win()), true],
    links: ["link", "Links", () => choices.links(), true],
    spaces: [
      "folder",
      "Spaces",
      () => [
        h(
          "div",
          { class: "group" },
          row("This Space", "Its name, icon, colors and logins", go("Edit", s => s.spaces.openForm(s.spaces.now))),
          row("Another Space", "Each keeps the tabs of one task together", go("New Space", s => s.spaces.openForm())),
          row("Containers", "Separate logins for the same website", go("Open", s => s.spaces.openContainers()))
        ),
      ],
    ],
    data: [
      "notebook",
      "Your data",
      () => [
        h(
          "div",
          { class: "group" },
          row("Bookmarks", "Find, change and sort them", go("Open", s => s.bookmarks.open())),
          row("Everything you write down", "Look at it, take it with you or delete it", go("Open", s => s.data.open())),
          row("Another browser", "Bring its bookmarks, passwords and history", button("Import", () => window.gMainPane.showMigrationWizardDialog()))
        ),
        h("p", { class: "small muted" }, "All of it stays on this computer."),
      ],
    ],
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
   * The browser as a small picture. Its parts stand where they stand in the window, and a click on one opens its settings
   * (owner decision, 25 December 2026).
   */
  const picture = () => {
    const { edge, address } = Layout.get();
    const { root, spaces } = win().gSennit;
    const part = (id, name, ...inside) =>
      h("button", { type: "button", class: id, "data-key": `part-${id}`, title: name, "aria-label": name, "aria-pressed": String(paneOf(id) == shown), onclick: () => window.gotoPref(paneOf(id)) }, ...inside);
    const ground = what => root.style.getPropertyValue(`--sennit-ground-${what}`);
    const lines = many => Array.from({ length: many }, () => h("i"));
    const side = ["left", "right"].includes(edge);
    return h(
      "div",
      {
        class: "picture",
        "data-edge": edge,
        "data-address": side ? address : "bar",
        "data-design": spaces.now.home?.look.design ?? win().gSennit.home.saved.look.design,
        style: `--ground: ${ground("image") || "none"}; --ground-size: ${ground("size").replace("100vw 100vh", "100% 100%")}`,
      },
      part("tabs", "Tabs", ...lines(side ? 5 : 3)),
      part("address", "Address", h("i", {}, "Address")),
      part("home", "Home", ...lines(3)),
      part("spaces", "Spaces", ...Spaces.all.slice(0, 5).map(space => gSennit.tile(space, space.id == spaces.now.id)))
    );
  };
  const chips = () =>
    h(
      "nav",
      { class: "chips", "aria-label": "Sennit Settings" },
      ...Object.entries(SECTIONS).map(([id, [drawing, name]]) =>
        h("button", { type: "button", "data-key": `section-${id}`, "aria-current": paneOf(id) == shown && "page", onclick: () => window.gotoPref(paneOf(id)) }, gSennit.icon(drawing), name)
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
    document.getElementById("category-about-firefox").setAttribute("iconsrc", INFO);
    for (const [id, [drawing, name, draw, undoes]] of Object.entries(SECTIONS)) {
      // Firefox opens only sections that its list knows. On Sennit's page the picture stands in place of the list.
      nav.insertBefore(h("moz-page-nav-button", { view: paneOf(id) }, name), first);
      const body = h("div", { class: "sennit-settings" });
      const head = h("header", {}, h("h1", {}, gSennit.icon(drawing, 20), name), undoes && undoButton());
      panes.append(h("div", { class: "sennit-pane", "data-category": paneOf(id), hidden: true }, head, body));
      window.register_module(paneOf(id), { init: () => keepDrawn(body, draw) });
    }
    const engine = () => [...nav.querySelectorAll("moz-page-nav-button")].find(b => !b.hidden && !isOurs(b.view)).view;
    nav.append(leads("sennit", () => paneOf("look")));
    nav.removeAttribute("data-l10n-id");
    document.querySelector("title").removeAttribute("data-l10n-id");
    const map = h("div", { class: "body" });
    panes.before(h("div", { class: "sennit-map" }, h("p", { class: "muted" }, "Click the part you want to change."), map, leads("engine", engine)));
    let draw = null;
    // Both pages are one document, so a search finds everything. The section that opens decides which one shows.
    const show = page => {
      document.documentElement.setAttribute("sennit-page", page);
      nav.heading = document.title = PAGES[page][0];
      if (page == "sennit") {
        draw?.();
        draw = keepDrawn(map, () => [picture(), chips()]);
      }
    };
    show("sennit");
    let searching = false;
    document.addEventListener("paneshown", ({ detail: { category } }) => {
      searching = category == "paneSearchResults";
      if (!searching) {
        shown = category;
        show(isOurs(category) ? "sennit" : "engine");
      }
    });
    // A search that is cleared leads back to the section it began in. Firefox opens its first one.
    const { gotoPref } = window;
    const field = document.getElementById("searchInput");
    window.gotoPref = (category, reason) => {
      const cleared = searching && category == "paneSync" && !field.value;
      return gotoPref(cleared ? shown : category, reason ?? (category ? "Click" : "Initial"));
    };
  };
  // Firefox's commands for an import come here, see LegacyPaneMappings.mjs. Its own section did this before.
  document.addEventListener("paneshown", ({ detail }) => {
    if (detail.category == paneOf("data") && detail.subcategory?.startsWith("migrate")) {
      window.gMainPane.showMigrationWizardDialog({ closeTabWhenDone: detail.subcategory == "migrate-autoclose" });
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
