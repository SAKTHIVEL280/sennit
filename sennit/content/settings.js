/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/* Sennit's part of the settings. There are two pages with a link between them: Sennit Settings with Sennit's sections and
   Engine Settings with Firefox's. What Firefox offers for the same things is taken out, so two switches never change one
   thing (docs/engineering/architecture.md, "One of each"). Loaded after Firefox's preferences.js and before it builds the page. */

"use strict";

{
  const { h, button, choices, keepDrawn, undoButton } = gSennit;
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

  const without = items => items.filter(item => !DROP.has(item.id)).map(item => (item.items ? { ...item, items: without(item.items) } : item));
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

  /** Opens one of Sennit's screens, which stand over the page. */
  const go = (text, open) => button(text, () => open(win().gSennit));

  /** Name, explanation, what is in it, and for a section whose changes can be undone also its class. */
  const SECTIONS = {
    look: ["Look", "Colors of the Space you are in, and light or dark", () => choices.look(win()), "wide"],
    window: ["Window", "Where tabs and the address are, and what stays on screen", () => choices.window(), "wide"],
    links: ["Links", "What happens when a link asks for a new tab", () => choices.links(), ""],
    spaces: [
      "Spaces and Home",
      "Spaces keep the tabs of one task together. Home is what you see when nothing is open.",
      () => [
        h("div", { class: "sennit-row" }, go("New Space", s => s.spaces.openForm()), go("Edit this Space", s => s.spaces.openForm(s.spaces.now)), go("Containers", s => s.spaces.openContainers()), go("Edit Home", s => s.home.customize())),
      ],
    ],
    data: [
      "Your data",
      "Bookmarks, and everything you write down in Sennit. It stays on this computer.",
      () => [
        h("div", { class: "sennit-row" }, go("Bookmarks", s => s.bookmarks.open()), go("What Sennit keeps", s => s.data.open())),
        h(
          "div",
          { class: "sennit-row" },
          button("Import from another browser", () => window.gMainPane.showMigrationWizardDialog())
        ),
      ],
    ],
  };
  /** Its name, the other page, and what is there. */
  const PAGES = {
    sennit: ["Sennit Settings", "engine", "Privacy, passwords, downloads and search"],
    engine: ["Engine Settings", "sennit", "Look, tabs, links, Spaces and Home"],
  };
  const isOurs = view => view.startsWith("paneSennit");
  const paneOf = id => `paneSennit${id[0].toUpperCase()}${id.slice(1)}`;

  const icon = id => `chrome://browser/content/sennit/settings-${id}.svg`;

  const build = () => {
    document.documentElement.setAttribute("sennit", "");
    const nav = document.getElementById("categories");
    const panes = document.getElementById("mainPrefPane");
    const first = nav.firstElementChild;
    document.getElementById("category-about-firefox").setAttribute("iconsrc", INFO);
    for (const [id, [name, about, draw, kind]] of Object.entries(SECTIONS)) {
      const link = h("moz-page-nav-button", { view: paneOf(id), iconsrc: icon(id) });
      link.textContent = name;
      nav.insertBefore(link, first);
      const body = h("div", { class: `sennit-settings ${kind ?? ""}` });
      const head = h("header", {}, h("h1", {}, h("img", { src: icon(id), alt: "" }), name), kind !== undefined && undoButton());
      const pane = h("div", { class: "sennit-pane", "data-category": paneOf(id), hidden: true }, head, h("p", { class: "about" }, about), body);
      panes.append(pane);
      window.register_module(paneOf(id), { init: () => keepDrawn(body, draw) });
    }
    const text = h("b");
    const note = h("span");
    const other = h("button", { type: "button", class: "sennit-other" }, h("span", {}, text, note));
    nav.append(other);
    nav.removeAttribute("data-l10n-id");
    document.querySelector("title").removeAttribute("data-l10n-id");
    // Both pages are one document, so a search finds everything. The section that opens decides which one shows.
    const show = page => {
      const [name, there, about] = PAGES[page];
      document.documentElement.setAttribute("sennit-page", page);
      nav.heading = document.title = name;
      text.textContent = PAGES[there][0];
      note.textContent = about;
      other.onclick = () => window.gotoPref([...nav.querySelectorAll("moz-page-nav-button")].find(b => !b.hidden && isOurs(b.view) == (there == "sennit")).view);
    };
    show("sennit");
    document.addEventListener("paneshown", ({ detail: { category } }) => category != "paneSearchResults" && show(isOurs(category) ? "sennit" : "engine"));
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
