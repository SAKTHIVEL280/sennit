/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/** What a window needs of the Library. `store` is null in a private window. */

"use strict";

{
  const { Library } = ChromeUtils.importESModule("resource:///modules/sennit/Library.sys.mjs");

  const AGAIN = 1000; // ms in which the same change is a second press of the same button
  let last = {};

  gSennit.library = {
    store: Library.for(window),

    /**
     * Waits for a change and tells the person how it went, with Undo.
     *
     * @param {string} text what happened, such as "Deleted the task"
     * @param {Promise} change what add, change, move or remove returned
     * @returns {Promise} the same result, or null when nothing was changed. This already told the person.
     */
    async did(text, change) {
      try {
        const result = await change;
        // An undo that gives no way back is the end of it.
        gSennit.say(text, result?.undo && (() => this.did("Undone", result.undo())));
        last = { text, at: Date.now() };
        return result ?? true;
      } catch (error) {
        if (error instanceof Library.Conflict && last.text == text && Date.now() - last.at < AGAIN) {
          return null; // The first press did it, and its message keeps its Undo.
        }
        gSennit.say(this.explain(error));
        return null;
      }
    },

    /** The same without a message when it went well. */
    async tried(change) {
      try {
        return await change;
      } catch (error) {
        gSennit.say(this.explain(error));
        return null;
      }
    },

    /** Waits until files are deleted. One that another program holds stays, and the person hears of it. @returns {Promise<boolean>} */
    async erased(work) {
      try {
        await work;
        return true;
      } catch (error) {
        console.error("Sennit: a file was not deleted", error.name);
        gSennit.say("Not everything could be deleted. Another program may be using it");
        return false;
      }
    },

    /** Firefox's file window, to save when there is a name. Gives null when it was closed. */
    pickFile(title, kind, pattern, name = "") {
      const picker = Cc["@mozilla.org/filepicker;1"].createInstance(Ci.nsIFilePicker);
      picker.init(window.browsingContext, title, name ? picker.modeSave : picker.modeOpen);
      if (name) {
        picker.defaultString = name;
        picker.defaultExtension = name.split(".").at(-1);
      }
      picker.appendFilter(kind, pattern);
      return new Promise(done => picker.open(result => done(result == picker.returnCancel ? null : picker.file.path)));
    },

    /** Asks for a place unless there is a path. A half-written file never replaces a whole one. */
    async saveFile({ title, kind, name, text, done }, path = null) {
      path ??= await this.pickFile(title, kind, `*.${name.split(".").at(-1)}`, name);
      if (!path) {
        return;
      }
      try {
        await IOUtils.writeUTF8(path, await text(), { tmpPath: `${path}.part` });
        gSennit.say(done);
      } catch (error) {
        console.error(error);
        gSennit.say("Not exported. The file could not be written");
      }
    },

    explain(error) {
      if (error.name == "Invalid") {
        return "Not saved. Sennit can only keep web addresses and short texts here";
      }
      if (error instanceof Library.Conflict) {
        return error.current ? "This was changed in another window, so it stays as it is there" : "This was deleted in another window";
      }
      if (error instanceof Library.NotSaved) {
        return this.store.problem == "newer"
          ? "Not saved. A newer version of Sennit wrote your library, so this one leaves it alone"
          : "Not saved. The library could not be written";
      }
      throw error;
    },
  };
}
