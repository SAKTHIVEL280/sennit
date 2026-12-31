/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/* The crashes recorded on this PC (DLY-11). Nothing sends them. Firefox deletes old ones, see CrashFileCleaner. */

"use strict";

{
  const { CrashReports } = ChromeUtils.importESModule("resource://gre/modules/CrashReports.sys.mjs");
  const { h, button, row, spaces } = gSennit;
  const when = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });
  const WHAT = { main: "The whole browser", content: "A page", extension: "An extension", gpu: "The drawing part", rdd: "The video part", utility: "A helper" };

  /** What stands in it, or null when it cannot be read. */
  const read = id => IOUtils.readJSON(PathUtils.join(CrashReports.pendingDir.path, `${id}.extra`)).catch(() => null);

  gSennit.crashReports = {
    async open() {
      const all = CrashReports.getReports().filter(one => one.pending);
      const inside = await Promise.all(all.map(one => read(one.id)));
      const done = button("Done", () => spaces.closeForm(), { class: "sennit-button main" });
      const forget = async list => {
        await gSennit.library.erased(Promise.all(list.map(one => CrashReports.deletePendingReport(one.id))));
        await this.open();
      };
      spaces.openSheet(
        [
          h("h1", {}, "Crashes"),
          h("p", {}, "When something in Sennit crashes, a report is saved on this computer. Nothing sends it."),
          h(
            "ul",
            { class: "sennit-list" },
            !all.length && row("check", "No crash was recorded", ""),
            ...all.map((one, i) => {
              const what = WHAT[inside[i]?.ProcessType] ?? "A part of the browser";
              const about = `the report about ${what[0].toLowerCase()}${what.slice(1)}, ${when.format(one.date)}`;
              return row(
                "alert-triangle",
                what,
                when.format(one.date),
                button("Look", () => this.look(one, inside[i], what), { "aria-label": `Look into ${about}` }),
                button("Delete", gSennit.once(() => forget([one])), { "aria-label": `Delete ${about}` })
              );
            })
          ),
          h("div", { class: "sennit-row" }, done, all.length > 1 && button("Delete all", () => forget(all))),
        ],
        done
      );
    },

    look({ id, date }, inside, what) {
      const back = button("Back", () => this.open(), { class: "sennit-button main" });
      const file = new FileUtils.File(PathUtils.join(CrashReports.pendingDir.path, `${id}.dmp`));
      spaces.openSheet(
        [
          h("h1", {}, what),
          h("p", {}, when.format(date)),
          h("div", { class: "sennit-row" }, back, button("Show the files", () => file.reveal())),
          h("p", {}, "This is everything in the first file. The second one holds parts of the memory from that moment. It can contain words from the pages that were open, so give it only to somebody you trust."),
          inside
            ? h("dl", { class: "sennit-facts" }, ...Object.entries(inside).sort().map(([name, value]) => h("div", {}, h("dt", {}, name), h("dd", { dir: "auto" }, typeof value == "string" ? value : JSON.stringify(value)))))
            : h("p", { class: "note" }, "The first file cannot be read."),
        ],
        back
      );
    },
  };
}
