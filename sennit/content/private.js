/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/* A private window shows nothing that a normal window keeps, and keeps nothing itself. Firefox would offer the
   bookmarks and the history there. The address bar is told in patches/0010, Spaces, Home and the Library look for
   themselves. */

"use strict";

gSennit.private = {
  isOn: PrivateBrowsingUtils.isWindowPrivate(window),

  init() {
    if (!this.isOn) {
      return;
    }
    gSennit.root.toggleAttribute("sennit-private", true); // hides the buttons and menus, see theme.css
    const refuse = text => async () => gSennit.say(text);
    const { bookmarkPage, bookmarkLink, bookmarkTabs, showPlacesOrganizer } = PlacesCommandHook;
    if (![bookmarkPage, bookmarkLink, bookmarkTabs, showPlacesOrganizer].every(Boolean)) {
      throw new Error("Firefox saves bookmarks in another way now"); // an update must not open this door unseen
    }
    Object.assign(PlacesCommandHook, {
      bookmarkPage: refuse("Nothing is saved from a private window"),
      bookmarkLink: refuse("Nothing is saved from a private window"),
      bookmarkTabs: refuse("Nothing is saved from a private window"),
      showPlacesOrganizer: refuse("Bookmarks and history are in your normal windows"),
    });
    for (const id of ["viewBookmarksSidebarKb", "viewBookmarksToolbarKb", "key_gotoHistory"]) {
      document.getElementById(id)?.setAttribute("disabled", "true");
    }
  },
};
