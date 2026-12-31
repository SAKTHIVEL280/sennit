/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/* Bringing things from another browser, in place of Firefox's window for it (DLY-01). It says what will come and what stays
   behind before anything is copied, and what did come afterwards. The copying itself is in OtherBrowsers.sys.mjs. */

"use strict";

{
  const { OtherBrowsers } = ChromeUtils.importESModule("resource:///modules/sennit/OtherBrowsers.sys.mjs");
  const { h, button, row, spaces } = gSennit;
  const FEW = 3; // names shown before "Show all"

  const DAYS = Services.prefs.getIntPref("browser.migrate.history.maxAgeInDays", 180);
  const SIGNS = { bookmarks: "bookmark", history: "history", passwords: "key", extensions: "puzzle", cards: "receipt" };
  const NAMES = { bookmarks: "Bookmarks", history: "History", passwords: "Passwords" };
  const WORDS = { bookmarks: ["bookmark", "bookmarks"], history: ["page of your history", "pages of your history"], passwords: ["password", "passwords"], extensions: ["extension", "extensions"], cards: ["payment card", "payment cards"] };
  const counted = (kind, n) => `${n.toLocaleString()} ${WORDS[kind][n == 1 ? 0 : 1]}`;
  const listed = names => (names.length < 3 ? names.join(" and ") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`);

  const WHY = {
    bookmarks: { scheme: "They lead to parts of that browser or run a script, and are no web pages." },
    history: { old: `Pages of the last ${DAYS} days come along, the newest first.` },
    passwords: {
      locked: "That browser lets no other program read them. Export them there as a file, and open it here with “Passwords from a file”.",
      account: "They belong to an account in that browser. Export them there as a file, and open it here with “Passwords from a file”.",
      scheme: "They are for apps, not for websites.",
      never: "Sites where you never wanted to save a password.",
      unread: "They could not be read. Export them there as a file, and open it here with “Passwords from a file”.",
    },
    extensions: { "": "Many are made for Firefox too, and those work here. Add them under Engine Settings, Extensions." },
    cards: { "": "Type them again where you need them." },
  };
  const NEVER = "Open tabs, sign-ins, what you typed into forms and settings stay there too.";

  /** One line for what stays, with every name behind a button. */
  const stays = ({ kind, why, count, names }) => {
    const text = count => (why == "never" ? `${count.toLocaleString()} ${count == 1 ? "site" : "sites"} without a password` : why == "old" ? `${counted(kind, count)}, older` : counted(kind, count));
    const line = row(SIGNS[kind], text(count), WHY[kind][why]);
    line.dataset.left = `${kind}-${why}`;
    if (names.length) {
      const all = h("span", { class: "note names", dir: "auto" });
      const draw = isOpen => all.replaceChildren(...(isOpen ? names.map(name => h("span", { dir: "auto" }, name)) : [names.slice(0, FEW).join(", ") + (names.length > FEW ? " and more" : "")]));
      draw(false);
      line.querySelector(".text").append(all);
      if (names.length > FEW) {
        const more = button("Show all", () => {
          const isOpen = more.getAttribute("aria-expanded") != "true";
          more.setAttribute("aria-expanded", String(isOpen));
          more.textContent = isOpen ? "Show fewer" : "Show all";
          draw(isOpen);
        }, { "aria-expanded": "false" });
        line.append(more);
      }
    }
    return line;
  };
  const left = list => [
    h("section", { class: "stays" }, h("h2", {}, "What stays there"), list.length > 0 && h("ul", { class: "sennit-list" }, ...list.map(stays)), h("p", { class: "note" }, list.length ? NEVER : NEVER.replace(" too", ""))),
  ];

  gSennit.otherBrowsers = {
    /** Which one? */
    async open() {
      const all = await OtherBrowsers.list();
      const has = await Promise.all(all.map(one => one.offers()));
      const found = all.map((one, i) => [one, has[i]]).filter(([, kinds]) => kinds.length);
      const close = button("Close", () => spaces.closeForm());
      const looks = found.map(([one], i) => button("Look", () => this.look(one), { "data-key": `browser-${i}`, "aria-label": `Look into ${one.name}`, class: i ? "sennit-button" : "sennit-button main" }));
      spaces.openSheet(
        [
          h("h1", {}, "From another browser"),
          h("p", {}, "Sennit copies what you choose. The other browser stays as it is."),
          h(
            "ul",
            { class: "sennit-list" },
            ...(found.length
              ? found.map(([{ name }, kinds], i) => row("world", name, `It has ${listed(kinds)}`, looks[i]))
              : [row("world", "No other browser found", "Nothing on this computer has something that Sennit can copy.")])
          ),
          h(
            "ul",
            { class: "sennit-list" },
            row("bookmark", "Bookmarks from a file", "Every browser can write one.", button("Choose", () => gSennit.bookmarks.importFile(), { "aria-label": "Choose a file with bookmarks" })),
            row("key", "Passwords from a file", "The CSV file of a browser or a password manager.", button("Choose", () => this.passwordFile(), { "data-key": "password-file", "aria-label": "Choose a file with passwords" }))
          ),
          h("div", { class: "sennit-row" }, close),
        ],
        looks[0] ?? close
      );
    },

    /** What would come, and what would not? */
    async look(browser) {
      const { name } = browser;
      let found;
      try {
        found = await browser.look();
      } catch (error) {
        console.error(error);
        gSennit.say(`${name} could not be read. Close it and try again`);
        return;
      }
      const { kinds, there } = found;
      const chosen = new Set(Object.keys(kinds).filter(kind => kind != "passwords")); // Asked for, never taken along by the way
      const about = {
        bookmarks: [kinds.bookmarks != null && `${kinds.bookmarks.toLocaleString()} new`, there > 0 && `${there.toLocaleString()} ${there == 1 ? "is" : "are"} here already`].filter(Boolean).join(", "),
        history: kinds.history != null && `${counted("history", kinds.history)}, from the last ${DAYS} days`,
        passwords: kinds.passwords != null && `${counted("passwords", kinds.passwords)}, kept in Sennit afterwards`,
      };
      const go = button("Copy", () => this.copy(browser, found, [...chosen], go), { class: "sennit-button main", "data-key": "copy", disabled: !chosen.size });
      const back = button("Back", () => this.open());
      const tell = kind => ({ target }) => {
        target.checked ? chosen.add(kind) : chosen.delete(kind);
        go.disabled = !chosen.size;
      };
      const some = Object.keys(kinds).length > 0;
      spaces.openSheet(
        [
          h("h1", { dir: "auto" }, name),
          h("p", {}, some ? "Choose what comes along. Close that browser first, so the newest things are there too." : "There is nothing new to copy."),
          some &&
            h(
              "div",
              { class: "sennit-changes" },
              ...Object.keys(kinds).map(kind =>
                h(
                  "label",
                  { class: "sennit-choice" },
                  h("input", { type: "checkbox", "data-key": `bring-${kind}`, checked: chosen.has(kind), onchange: tell(kind) }),
                  h("span", {}, h("span", {}, NAMES[kind]), about[kind] && h("span", { class: "note" }, about[kind]))
                )
              )
            ),
          ...left(found.left),
          h("div", { class: "sennit-row" }, some && go, back),
        ].filter(Boolean),
        some ? go : back
      );
    },

    async copy({ name }, found, kinds, go) {
      go.disabled = true;
      go.textContent = "Copying…";
      try {
        this.report(name, await found.copy(kinds));
      } catch (error) {
        console.error(error);
        go.disabled = false;
        go.textContent = "Copy";
        gSennit.say(`Could not copy from ${name}. Close it and try again`);
      }
    },

    /** What came, and what did not. Also after the first start (setup.js). */
    report(name, { came, failed, left: rest, undo }) {
      const done = button("Done", () => spaces.closeForm(), { class: "sennit-button main" });
      const lines = Object.entries(came).map(([kind, n]) => {
        const back = kind == "bookmarks" && undo && n > 0 && button("Take back", async () => {
          back.disabled = true;
          try {
            await undo();
          } catch (error) {
            console.error(error);
            back.disabled = false;
            gSennit.say("The bookmarks could not be taken back");
            return;
          }
          back.replaceWith(h("span", { class: "note" }, "Taken back"));
        }, { "data-key": "take-back", "aria-label": "Take the bookmarks back" });
        const line = row(SIGNS[kind], n ? counted(kind, n) : `No new ${WORDS[kind][1]}`, "", back || null);
        line.dataset.came = kind;
        return line;
      });
      spaces.openSheet(
        [
          h("h1", { dir: "auto" }, `From ${name}`),
          h("p", {}, `${name} is as it was.`),
          h(
            "section",
            { class: "came" },
            h("h2", {}, "What came along"),
            h("ul", { class: "sennit-list" }, ...lines, ...failed.map(kind => row("alert-triangle", `${NAMES[kind]} could not be copied`, `Close ${name} and try again.`)))
          ),
          ...left(rest),
          h("div", { class: "sennit-row" }, done, button("Another browser or a file", () => this.open())),
        ],
        done
      );
    },

    async passwordFile(path = null) {
      path ??= await gSennit.library.pickFile("Open a file with passwords", "Passwords", "*.csv; *.tsv");
      if (!path) {
        return;
      }
      let found;
      try {
        found = await OtherBrowsers.passwordFile(path);
      } catch (error) {
        console.error(error.errorType ?? "The file with passwords could not be read"); // Never what stands in it
        gSennit.say("This file holds no passwords that Sennit can read");
        return;
      }
      const { added, changed, same, left: wrong } = found;
      const done = button("Done", () => spaces.closeForm(), { class: "sennit-button main" });
      spaces.openSheet(
        [
          h("h1", {}, "Passwords from a file"),
          h(
            "ul",
            { class: "sennit-list" },
            row("key", `${added.toLocaleString()} new`, ""),
            changed > 0 && row("key", `${changed.toLocaleString()} changed`, "The file had a newer password."),
            same > 0 && row("key", `${same.toLocaleString()} here already`, ""),
            wrong > 0 && row("alert-triangle", `${wrong.toLocaleString()} left out`, "Their line has no address or no password.")
          ),
          h("p", { class: "note" }, "Anyone who opens that file can read your passwords. Delete it now."),
          h("div", { class: "sennit-row" }, done),
        ],
        done
      );
    },
  };
}
