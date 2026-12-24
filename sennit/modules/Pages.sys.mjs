/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/** Gives the browser's own pages, such as settings and downloads, Sennit's colors. Websites never see this style. */

const FILES = ["tokens.css", "pages.css"].map(name => `chrome://browser/content/sennit/${name}`);
const PAGES = ["preferences", "addons", "downloads", "logins", "protections", "sessionrestore", "neterror", "certerror", "support", "privatebrowsing"].map(name => `about:${name}`);
const PANELS = "chrome://browser/content/sidebar/"; // history beside the page

let started = false;

export const Pages = {
  async start() {
    if (started) {
      return;
    }
    started = true;
    const texts = await Promise.all(FILES.map(async file => (await fetch(file)).text()));
    // The tokens stand on :root, so the whole sheet is held to these pages.
    const sheet = `@-moz-document ${[...PAGES, PANELS].map(start => `url-prefix("${start}")`).join()} {${texts.join("\n")}}`;
    const service = Cc["@mozilla.org/content/style-sheet-service;1"].getService(Ci.nsIStyleSheetService);
    service.loadAndRegisterSheet(Services.io.newURI(`data:text/css;charset=utf-8,${encodeURIComponent(sheet)}`), service.USER_SHEET);
  },
};
