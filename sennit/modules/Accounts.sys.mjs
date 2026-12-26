/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/* Which logins a site opens with, once someone has decided that (docs/product.md, "Resolve competing rules").
   Another tab that is about to open the site stops before anything is sent, names both accounts and waits. Nothing
   here changes the account of a tab, and nothing opens another one unasked. */

import { ContextualIdentityService } from "resource://gre/modules/ContextualIdentityService.sys.mjs";

const RULE = "sennit-account"; // a permission of the site. Its value is the container + 1, because 0 means none.
const BAR = "sennit-account";

/** Tabs in which someone chose to stay, each with those sites. It ends with the tab. */
const staying = new WeakMap();

/** One rule for a site, whether the address says http or https. */
const principal = uri =>
  Services.scriptSecurityManager.createContentPrincipal(Services.io.newURI(`https://${uri.hostPort}`), {});

const isSite = uri => !!uri && (uri.schemeIs("http") || uri.schemeIs("https"));

export const Accounts = {
  start() {
    if (!this.started) {
      this.started = true;
      // Unlike http-on-opening-request this also comes for each redirect. Nothing has been sent yet.
      Services.obs.addObserver(channel => this.check(channel), "http-on-modify-request");
    }
  },

  /** For a sentence: "with Work" or "without a container". */
  how(container) {
    const name = ContextualIdentityService.getUserContextLabel(container);
    return name ? `with ${name}` : "without a container";
  },

  /** @returns {?number} the container someone chose for this site, unless it was deleted since */
  ruleFor(uri) {
    const value = isSite(uri) ? Services.perms.testPermissionFromPrincipal(principal(uri), RULE) : 0;
    const container = value - 1;
    const exists = container == 0 || !!ContextualIdentityService.getPublicIdentityFromId(container);
    return value && exists ? container : null;
  },

  /** @param {?number} container null ends the rule */
  choose(uri, container) {
    if (container === null) {
      Services.perms.removeFromPrincipal(principal(uri), RULE);
    } else {
      Services.perms.addFromPrincipal(principal(uri), RULE, container + 1);
    }
  },

  check(channel) {
    const { loadInfo } = channel.QueryInterface(Ci.nsIHttpChannel);
    if (loadInfo.externalContentPolicyType != Ci.nsIContentPolicy.TYPE_DOCUMENT) {
      return;
    }
    const { userContextId, privateBrowsingId } = loadInfo.originAttributes;
    const wanted = privateBrowsingId ? null : this.ruleFor(channel.URI);
    const browser = loadInfo.targetBrowsingContext?.top.embedderElement;
    if (wanted === null || wanted == userContextId || !browser || staying.get(browser)?.has(channel.URI.hostPort)) {
      return;
    }
    channel.cancel(Cr.NS_BINDING_ABORTED);
    this.ask(browser, channel.URI, { from: userContextId, to: wanted, isForm: channel.requestMethod != "GET" });
  },

  async ask(browser, uri, { from, to, isForm }) {
    const { gBrowser, isBlankPageURL } = browser.documentGlobal;
    const tab = gBrowser.getTabForBrowser(browser);
    if (!tab) {
      return;
    }
    const box = gBrowser.getNotificationBox(browser);
    box.getNotificationWithValue(BAR)?.close();
    const open = where => {
      const triggeringPrincipal = Services.scriptSecurityManager.createNullPrincipal({ userContextId: where });
      return { triggeringPrincipal, userContextId: where };
    };
    const [there, here] = [this.how(to), this.how(from)];
    const lost = isForm ? " What you were sending was not sent." : "";
    const bar = await box.appendNotification(
      BAR,
      {
        label: `You chose to open ${uri.displayHostPort} ${there}. This tab is ${here}.${lost}`,
        priority: box.PRIORITY_WARNING_MEDIUM,
      },
      [
        {
          label: `Open ${there}`,
          primary: true,
          callback: () => {
            const isFresh = isBlankPageURL(browser.currentURI.spec) && !browser.canGoBack;
            gBrowser.selectedTab = gBrowser.addTab(uri.spec, { ...open(to), tabIndex: tab._tPos + 1 });
            if (isFresh) {
              gBrowser.removeTab(tab);
            }
          },
        },
        {
          label: `Stay ${here}`,
          callback: () => {
            staying.set(browser, (staying.get(browser) ?? new Set()).add(uri.hostPort));
            if (!isForm) {
              browser.loadURI(uri, open(from));
            }
          },
        },
      ]
    );
    bar.persistence = -1;
  },
};
