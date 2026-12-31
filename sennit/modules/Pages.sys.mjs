/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/** Gives the browser's own pages, such as settings and downloads, Sennit's colors. Websites never see this style. */

import { clearTimeout, setTimeout } from "resource://gre/modules/Timer.sys.mjs";

const FILES = ["tokens.css", "pages.css"].map(name => `chrome://browser/content/sennit/${name}`);
const PAGES = ["preferences", "addons", "downloads", "logins", "protections", "sessionrestore", "neterror", "certerror", "tabcrashed", "support", "privatebrowsing", "opentabs"].map(name => `about:${name}`);
const DIALOGS = ["global/content/commonDialog.xhtml", "global/content/selectDialog.xhtml", "browser/content/sanitize_v2.xhtml", "browser/content/preferences/dialogs/", "browser/content/places/clearDataForSite.xhtml", "mozapps/content/handling/", "mozapps/content/downloads/unknownContentType.xhtml"];
const PARTS = ["browser/content/sidebar/", "global/content/print.html", "global/content/datetimepicker.xhtml", ...DIALOGS].map(name => `chrome://${name}`); // history beside the page, printing, the calendar of a date field, and questions

let started = false;
let painted = null;
let wanted = "";
let colors = "";
let font = "";
let timer = 0;

const service = Cc["@mozilla.org/content/style-sheet-service;1"].getService(Ci.nsIStyleSheetService);
const only = text => `@-moz-document ${[...PAGES, ...PARTS].map(start => `url-prefix("${start}")`).join()} {${text}}`;
const load = text => {
  const uri = Services.io.newURI(`data:text/css;charset=utf-8,${encodeURIComponent(only(text))}`);
  service.loadAndRegisterSheet(uri, service.USER_SHEET);
  return uri;
};

export const Pages = {
  async start() {
    if (started) {
      return;
    }
    started = true;
    const texts = await Promise.all(FILES.map(async file => (await fetch(file)).text()));
    // The tokens stand on :root, so the whole sheet is held to these pages.
    load(texts.join("\n"));
  },

  /**
   * Gives those pages the colors of a window. Many calls in a row, as while a slider moves, count once.
   *
   * @param {?object} tokens the color tokens and their values, or null for Sennit's own
   * @param {boolean} [dark] pages that are light while the window is dark keep Sennit's own colors
   * @param {object} [ground] the image of a blend or pattern, and its size
   */
  paint(tokens, dark, ground) {
    const values = Object.entries(tokens ?? {}).map(([name, value]) => `--sennit-color-${name}: ${value} !important;`);
    if (ground) {
      values.push(`--sennit-ground-image: ${ground.image} !important;`, `--sennit-ground-size: ${ground.size} !important;`);
    }
    colors = values.length ? `@media (prefers-color-scheme: ${dark ? "dark" : "light"}) and (not (forced-colors)) { :root { ${values.join(" ")} } }` : "";
    this.renew();
  },

  /** @param {string} family CSS for the letters a person chose, or an empty text for Sennit's own */
  setFont(family) {
    font = family && `:root { --sennit-font-ui: ${family} !important; --sennit-font-display: ${family} !important; }`;
    this.renew();
  },

  renew() {
    if (font + colors == wanted) {
      return;
    }
    wanted = font + colors;
    clearTimeout(timer);
    timer = setTimeout(() => {
      const before = painted;
      painted = wanted ? load(wanted) : null;
      if (before) {
        service.unregisterSheet(before, service.USER_SHEET);
      }
    }, 60);
  },
};
