/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/* The crashes recorded on this PC (DLY-11). Nothing sends them. Firefox deletes old ones, see CrashFileCleaner.
   Someone can tell about one on GitHub. The page for a new issue opens with a short text that they have seen and can
   change. An issue is public, so the text holds only what is named here, and never a file. */

"use strict";

{
  const { CrashReports } = ChromeUtils.importESModule("resource://gre/modules/CrashReports.sys.mjs");
  const { h, button, row, spaces } = gSennit;
  const when = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });
  const WHAT = { main: "The whole browser", content: "A page", extension: "An extension", gpu: "The drawing part", rdd: "The video part", utility: "A helper" };

  const ISSUES = "https://github.com/SAKTHIVEL280/sennit/issues/new";
  // Who is not signed in goes there by way of another page, with the address encoded once more. Measured on 1 January
  // 2027: 6,800 characters arrive, and with 10,000 the text is lost without a word.
  const MOST = 6600;

  /** A reason is a sentence of the program. It may name a page or a file, and a file of Windows names the person. */
  const plain = reason => String(reason).replace(/\b(?:[a-z][a-z0-9+.-]*:\/\/|[a-z]:[\\/]|\\\\).*/gis, "(left out)");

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
          h("div", { class: "sennit-row" }, back, button("Report on GitHub", () => this.tell({ id, date }, inside, what)), button("Show the files", () => file.reveal())),
          h("p", {}, "This is everything in the first file. The second one holds parts of the memory from that moment. It can contain words from the pages that were open, so give it only to somebody you trust."),
          inside
            ? h("dl", { class: "sennit-facts" }, ...Object.entries(inside).sort().map(([name, value]) => h("div", {}, h("dt", {}, name), h("dd", { dir: "auto" }, typeof value == "string" ? value : JSON.stringify(value)))))
            : h("p", { class: "note" }, "The first file cannot be read."),
        ],
        back
      );
    },

    tell(report, inside, what) {
      const { MozCrashReason: reason, BuildID = Services.appinfo.appBuildID, Version = Services.appinfo.version } = inside ?? {};
      const text = [
        `What stopped: ${what}`,
        `When: ${when.format(report.date)}`,
        reason && `Reason: ${plain(reason)}`,
        `Sennit: ${Services.prefs.getStringPref("sennit.version", "unknown")}, build ${BuildID}, Firefox ${Version}`,
        `Windows: ${Services.sysinfo.getProperty("version")}.${Services.sysinfo.getProperty("build", "0")}`,
        "",
        "What I did before it stopped: ",
      ].filter(line => typeof line == "string").join("\n");
      const field = h("textarea", { class: "sennit-field", id: "sennit-crash-text", rows: 9, maxlength: 4000, dir: "auto" });
      field.value = text;
      const wrong = h("p", { class: "sennit-wrong", role: "alert" });
      const send = () => {
        const url = `${ISSUES}?title=${encodeURIComponent(`Crash: ${what}`)}&body=${encodeURIComponent(field.value)}`;
        if (encodeURIComponent(url).length > MOST) {
          wrong.textContent = "This is too long for GitHub. Make it shorter, or copy a part and add it there.";
          field.focus();
          return;
        }
        spaces.closeForm();
        openTrustedLinkIn(url, "tab", { userContextId: spaces.now.container });
      };
      spaces.openSheet(
        [
          h("h1", {}, "Report on GitHub"),
          h("p", {}, "Everybody can read a report there, so leave out names and addresses. “Open GitHub” gives it this text. It is public when you press the button there, and you need an account."),
          h("label", { for: field.id }, "What the report says"),
          field,
          wrong,
          h("div", { class: "sennit-row" }, button("Open GitHub", gSennit.once(send), { class: "sennit-button main" }), button("Back", () => this.look(report, inside, what))),
        ],
        field
      );
      field.setSelectionRange(text.length, text.length);
    },
  };
}
