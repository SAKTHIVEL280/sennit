/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/**
 * "Pick up here" (docs/identity.md): saves pages together with what to do next. The pages become bookmarks like any
 * other. The words are a "step" in the Library that points to them, so nothing is stored twice.
 *
 *   const { record, undo } = await PickUp.save({ text, pages: [{ url, title, container }], space, operation });
 *
 * `mark` are words of the first page and `width` is its width in pixels, for coming back to them (note.js).
 *
 * It throws what the Library throws. Saving the same `operation` again gives one step, so a second try is safe.
 */

import { Bookmarks } from "./Bookmarks.sys.mjs";
import { addButton } from "./Buttons.sys.mjs";
import { LibraryRules } from "./LibraryRules.sys.mjs";
import { LibraryStore } from "./Library.sys.mjs";

const BUTTON = "sennit-pick-up";

export const PickUp = {
  BUTTON,

  async save({ text, pages, space, operation, mark, width }) {
    LibraryRules.check("step", { text, space, mark, width }); // Before any bookmark is made.
    const fresh = [];
    const takeBack = async () => {
      for (const url of fresh) {
        const bookmark = await Bookmarks.find(url);
        // What someone added since, or another step that needs it, is a reason to keep it.
        if (bookmark && !bookmark.reason && !bookmark.collections.length && !bookmark.unread && !(await Bookmarks.uses(bookmark)).length) {
          await Bookmarks.remove(bookmark);
        }
      }
    };
    try {
      const ids = [];
      for (const page of pages) {
        const { bookmark, existed } = await Bookmarks.save({ ...page, space });
        if (!existed) {
          fresh.push(bookmark.url);
        }
        // A bookmark that Firefox imported has nothing in the Library yet that a step could point to.
        ids.push(bookmark.id ?? (await Bookmarks.change(bookmark, { space })).bookmark.id);
      }
      const { record } = await LibraryStore.add("step", { text, bookmarks: ids, space, mark, width }, { operation });
      const undo = async () => {
        await LibraryStore.remove(record);
        await takeBack();
      };
      return { record, undo };
    } catch (error) {
      await takeBack().catch(() => {}); // The first error is the one to tell.
      throw error;
    }
  },

  addButton() {
    addButton({ id: BUTTON, label: "Pick up here", tooltiptext: "Save this page with a next step", after: "urlbar-container", act: win => win.gSennit.pickUp.toggle() });
  },
};
