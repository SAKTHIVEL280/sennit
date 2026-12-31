/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/**
 * Where is this button? The search of the settings asks here (docs/layouts.md, "Find a missing control").
 * Each control has its name, the words people use for it, and either the ID of a button that Firefox can move, or the
 * place of a part that always stays.
 */

const { CustomizableUI } = ChromeUtils.importESModule("moz-src:///browser/components/customizableui/CustomizableUI.sys.mjs");

const BUTTONS = {
  "back-button": ["Back", "previous page"],
  "forward-button": ["Forward", "next page"],
  "stop-reload-button": ["Reload", "refresh again stop"],
  "home-button": ["Home", "start page"],
  "sennit-pick-up": ["Pick up here", "next step save later resume reminder"],
  "downloads-button": ["Downloads", "files saved"],
  "sennit-side-panel": ["Side panel", "sidebar bookmarks history notes reading list downloads"],
  "unified-extensions-button": ["Extensions", "add-ons addons plugins puzzle ad blocker"],
  "history-panelmenu": ["History", "visited recent closed pages"],
  "logins-button": ["Passwords", "logins accounts"],
  "find-button": ["Find in page", "search text words"],
  "zoom-controls": ["Zoom", "larger smaller text size"],
  "print-button": ["Print", "printer paper pdf"],
  "save-page-button": ["Save page", "keep file"],
  "open-file-button": ["Open file", "pdf picture computer"],
  "edit-controls": ["Cut, copy and paste", "edit clipboard"],
  "email-link-button": ["Email link", "mail send share"],
  "screenshot-button": ["Screenshot", "picture photo capture"],
  "fullscreen-button": ["Full screen", "fullscreen whole f11"],
  "new-window-button": ["New window", ""],
  "privatebrowsing-button": ["New private window", "incognito secret"],
  "panic-button": ["Forget", "clear delete recent history"],
  "developer-button": ["Developer tools", "inspect console code"],
};

const PARTS = {
  "#urlbar-input": ["Address", "url search field website"],
  "#PanelUI-menu-button": ["Menu", "hamburger three lines"],
  "#tabs-newtab-button, #vertical-tabs-newtab-button": ["New tab", "add plus open"],
  ".sennit-find, #alltabs-button": ["Search all tabs", "find open tab"],
  ".sennit-ribbon": ["Bookmarks", "favorites favourites saved pages shelf"],
  "#sennit-space-name, .sennit-space-button": ["Spaces", "workspace project switch"],
  ".sennit-add, .sennit-space-button": ["New Space", "add workspace"],
};

/** What a question has besides its subject. */
const EMPTY = new Set("a an and are button can do does find for get how i icon in is it my of on show the to what where why".split(" "));

/** How long the ring stays around a gray button, which cannot take the focus. */
const RING = 3000;

const words = text => text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
const all = [
  ...Object.entries(BUTTONS).map(([id, [name, more]]) => ({ id, name, more })),
  ...Object.entries(PARTS).map(([place, [name, more]]) => ({ place, name, more })),
];

export const FindControl = {
  all,

  /** The controls that a question is about. Every word that says something has to begin a word of the control. */
  matching(question) {
    const asked = words(question).filter(word => !EMPTY.has(word));
    const fits = known => asked.every(word => known.some(one => one.startsWith(word)));
    const rank = control => (fits(words(control.name)) ? 0 : 1);
    return asked.length ? all.filter(control => fits(words(`${control.name} ${control.more}`))).sort((a, b) => rank(a) - rank(b)) : [];
  },

  /** Its element in this window, or null when the button was taken out. */
  element(window, { id, place }) {
    if (id) {
      return CustomizableUI.getPlacementOfWidget(id) ? CustomizableUI.getWidget(id).forWindow(window).node : null;
    }
    const found = [...window.document.querySelectorAll(place)];
    return found.find(one => one.checkVisibility()) ?? found[0] ?? null;
  },

  /** Where it is, in words. */
  where(window, control) {
    const element = this.element(window, control);
    if (!element) {
      return "Not in the window now";
    }
    const { now } = window.gSennit;
    const side = ["left", "right"].includes(now.edge);
    const inBar = !!element.closest("#nav-bar, #widget-overflow");
    const above = side && now.column;
    let text = above ? "Above the tabs" : "In the bar with the address";
    if (element.closest("#widget-overflow")) {
      text = above ? "Behind the » above the tabs" : "Behind the » in the bar";
    } else if (control.name == "New Space" && element.matches(".sennit-space-button")) {
      text = "In the menu of the Spaces, beside the tabs"; // With the tabs on top or below there is no row of Spaces.
    } else if (!inBar) {
      text = control.place.startsWith(".sennit-ribbon") ? "Beside the Spaces" : side ? "In the tab column" : "Beside the tabs";
    }
    if (control.id == "downloads-button" && !element.checkVisibility()) {
      return `${text}, from the first download on`;
    }
    const hidden = inBar && !above ? now.hideBar : now.hideTabs;
    return hidden ? `${text}, which is hidden until you point at its edge` : text;
  },

  /** Gives it the focus, with a ring. That also brings a hidden bar (window.js). A gray button only gets the ring. */
  async show(window, control) {
    const { document } = window;
    window.focus();
    document.querySelector("[sennit-found]")?.removeAttribute("sennit-found");
    if (control.id == "downloads-button") {
      window.DownloadsPanel.showPanel(); // Its button may wait for the first download.
      return;
    }
    const element = this.element(window, control);
    const more = element.closest("#widget-overflow");
    if (more && more.state != "open") {
      const open = new Promise(done => more.addEventListener("popupshown", done, { once: true }));
      document.getElementById("nav-bar-overflow-button").click();
      await open;
    }
    const target = [element, ...element.querySelectorAll("toolbarbutton, button")].find(one => one.matches("toolbarbutton, button, input") && !one.disabled && one.checkVisibility());
    if (!target) {
      const { gSennit } = window;
      const side = gSennit.parts("tabs").some(part => part?.contains(element)) ? "tabs" : "bar";
      gSennit.show(side, true);
      gSennit.leave(side, RING);
      element.setAttribute("sennit-found", "true");
      window.setTimeout(() => element.removeAttribute("sennit-found"), RING);
      return;
    }
    // As Firefox does it (browser-toolbarKeyNav.js): a button of a toolbar takes the focus only for as long as it has it.
    if (!target.hasAttribute("tabindex") && target.localName == "toolbarbutton") {
      target.setAttribute("tabindex", "-1");
      target.addEventListener("blur", () => target.removeAttribute("tabindex"), { once: true });
    }
    target.focus({ focusVisible: true });
  },

  /** Puts a button that was taken out into the bar. */
  add(window, { id, name }) {
    CustomizableUI.addWidgetToArea(id, CustomizableUI.AREA_NAVBAR);
    window.gSennit.say(`${name} is in the bar`, () => CustomizableUI.removeWidgetFromArea(id));
  },
};
