/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/** Firefox keeps the containers and their names. Sennit adds an icon and a color of its own beside each. */

import { ContextualIdentityService } from "resource://gre/modules/ContextualIdentityService.sys.mjs";
import { Spaces } from "./Spaces.sys.mjs";

/** Extensions see Firefox's nearest color. Its icons are too few to choose from. */
const NEAREST = { violet: "violet", blue: "blue", teal: "cyan", leaf: "green", ochre: "yellow", orange: "orange", rose: "pink" };

export const Containers = {
  get all() {
    return ContextualIdentityService.getPublicIdentities().map(({ userContextId: id }) => ({
      ...(Spaces.data.containers[id] ?? { icon: "user", color: "blue" }),
      id,
      name: ContextualIdentityService.getUserContextLabel(id),
    }));
  },

  /**
   * @param {?number} id null for a new one
   * @returns {number} its id
   */
  save(id, { name, icon, color }) {
    if (id) {
      ContextualIdentityService.update(id, name, "fingerprint", NEAREST[color]);
    } else {
      id = ContextualIdentityService.create(name, "fingerprint", NEAREST[color]).userContextId;
    }
    Spaces.change(data => {
      data.containers[id] = { icon, color };
    });
    return id;
  },

  /** What goes or changes with it, in every window. */
  dependents(id) {
    const windows = [...Services.wm.getEnumerator("navigator:browser")].filter(w => !w.closed && w.gSennit?.spaces.on);
    return {
      essentials: Spaces.essentials(id).map(e => e.title || e.url),
      tabs: windows.flatMap(w => w.gSennit.spaces.tabs.filter(t => t.userContextId == id && !t.pinned).map(t => t.label)),
      spaces: Spaces.all.filter(s => s.container == id).map(s => s.name),
    };
  },

  /** For good: its tabs close and Firefox deletes its cookies and site data. The person has confirmed that. */
  async delete(id) {
    // Its Spaces leave it first, so no window opens another page with it.
    Spaces.dropContainer(id);
    for (const { gBrowser, gSennit } of Services.wm.getEnumerator("navigator:browser")) {
      // Essentials and the page behind Home stay when they are closed, unless they are let go.
      gBrowser?.tabs.filter(t => t.userContextId == id).forEach(t => gSennit.spaces.leaving.add(t));
    }
    await ContextualIdentityService.closeContainerTabs(id, {
      skipPermitUnload: true,
      skipSessionStore: true,
      closeWindowWithLastTab: false,
    });
    ContextualIdentityService.remove(id);
  },
};
