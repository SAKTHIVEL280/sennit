/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/* The data manager: what Sennit itself keeps on this computer, with export and deletion (HOM-08). */

"use strict";

{
  const { Stored } = ChromeUtils.importESModule("resource:///modules/sennit/Stored.sys.mjs");
  const { Layout } = ChromeUtils.importESModule("resource:///modules/sennit/Layout.sys.mjs");
  const { Spaces } = ChromeUtils.importESModule("resource:///modules/sennit/Spaces.sys.mjs");
  const { h, button, library, row, spaces } = gSennit;

  const AT_ONCE = 100;
  const WORDS = {
    note: ["note", "notes"],
    task: ["task", "tasks"],
    habit: ["habit", "habits"],
    countdown: ["countdown", "countdowns"],
    step: ["next step", "next steps"],
    block: ["time block", "time blocks"],
    collection: ["collection of bookmarks", "collections of bookmarks"],
    bookmark: ["record of a bookmark", "records of bookmarks"],
  };
  const counted = (kind, n) => `${n} ${WORDS[kind][n == 1 ? 0 : 1]}`;
  const size = bytes => DownloadUtils.convertByteUnits(bytes).join(" ");
  const SIGNS = { note: "notes", task: "receipt", habit: "leaf", countdown: "calendar", step: "pick-up", block: "calendar-time", collection: "books", bookmark: "bookmark" };

  gSennit.data = {
    async open() {
      const { records, files, folder } = await Stored.list();
      const old = files.filter(file => file.old);
      const done = button("Done", () => spaces.closeForm(), { class: "sennit-button main" });
      const kinds = Object.entries(records).filter(([, n]) => n);
      spaces.openSheet(
        [
          h("h1", {}, "Your data"),
          h("p", {}, "This is what Sennit itself keeps, only on this computer. Tabs, logins, history and bookmarks are in the other files of your browser profile."),
          h(
            "ul",
            { class: "sennit-list" },
            !kinds.length && row("notes", "You have written nothing down yet", "Notes, tasks and habits from your Home will stand here."),
            ...kinds.map(([kind, n]) =>
              row(
                SIGNS[kind],
                counted(kind, n),
                kind == "bookmark" ? "When you saved it, your reason and whether you read it. The bookmark itself is separate." : "",
                button("Show", () => (kind == "bookmark" ? gSennit.bookmarks.open() : this.show(kind)), { "aria-label": `Show ${WORDS[kind][1]}` }),
                button("Delete all", () => this.askToClear(kind, n), { "aria-label": `Delete all ${WORDS[kind][1]}` })
              )
            ),
            Spaces.all.length == 1
              ? row("folder", "1 Space", "With its pins and its Home.")
              : row("folder", `${Spaces.all.length} Spaces`, "With their pins and Homes. Delete one in its own menu."),
            row("layout-sidebar", "Layout", "Where tabs and address stand, corners and spacing", button("Reset", () => gSennit.say("The layout is reset", gSennit.resetLayout()), { "aria-label": "Reset the layout" }))
          ),
          h(
            "section",
            {},
            h("h2", {}, "Files"),
            h("ul", { class: "sennit-list" }, ...files.map(file => row(null, file.what, file.name, h("span", { class: "note" }, size(file.size))))),
            h("p", { class: "note", dir: "ltr" }, folder)
          ),
          h(
            "div",
            { class: "sennit-row" },
            done,
            button("Export", () => this.export()),
            old.length > 0 && button("Delete old copies", () => this.removeOld()),
            kinds.length > 0 && button("Delete everything you wrote", () => this.askToClear(), { class: "sennit-button danger" })
          ),
        ],
        done
      );
    },

    /** Also what no card on Home shows, such as finished tasks. */
    async show(kind, most = AT_ONCE) {
      const all = await library.store.list(kind);
      const back = button("Back", () => this.open(), { class: "sennit-button main" });
      spaces.openSheet(
        [
          h("h1", {}, counted(kind, all.length)),
          h(
            "ul",
            { class: "sennit-list" },
            ...all.slice(0, most).map(record => {
              const name = record.title || record.text.trim().split("\n")[0].slice(0, 200) || "Empty note";
              const remove = async () => {
                await library.did(`Deleted the ${WORDS[kind][0]}`, library.store.remove(record));
                this.show(kind, most);
              };
              return row(null, name, { done: "Done", archived: "Archived" }[record.state], button("Delete", remove, { "aria-label": `Delete ${name}` }));
            })
          ),
          h("div", { class: "sennit-row" }, back, all.length > most && button(`Show more of ${all.length}`, () => this.show(kind, most + AT_ONCE))),
        ],
        back
      );
    },

    /** @param {string} [kind] everything when left out */
    askToClear(kind = null, n = 0) {
      const cancel = button("Cancel", () => this.open());
      const clear = async () => {
        if ((await library.tried(library.store.clear(kind))) !== null) {
          gSennit.say(kind ? `Deleted all ${WORDS[kind][1]}` : "Deleted everything you wrote");
        }
        this.open();
      };
      spaces.openSheet(
        [
          h("h1", {}, kind ? `Delete ${counted(kind, n)}?` : "Delete everything you wrote?"),
          h("p", {}, "Sennit’s own copy goes too. This cannot be undone."),
          (!kind || kind == "bookmark" || kind == "collection") && h("p", {}, "The bookmarks themselves stay."),
          h("div", { class: "sennit-row" }, button("Delete for good", clear, { class: "sennit-button danger" }), cancel),
        ],
        cancel
      );
    },

    async removeOld() {
      await Stored.removeOld();
      gSennit.say("Deleted the old copies");
      this.open();
    },

    async export(path = null) {
      const all = async () =>
        JSON.stringify({ format: "sennit-data", version: 1, library: JSON.parse(await library.store.export()), layout: Layout.get(), spaces: Spaces.data }, null, 1);
      await library.saveFile({ title: "Export your data", kind: "Sennit data", name: "Sennit data.json", text: all, done: "Exported your data, without the pictures behind Home" }, path);
    },
  };
}
