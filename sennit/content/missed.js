/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/* What came due (docs/home.md): one quiet list, however many there are. With tabs in a column it stands in the column.
   Otherwise it is a small list beside a bell. It opens by itself once for each reminder and never takes the keyboard.
   Closed, a count stays until everything is answered. */

"use strict";

{
  const { Reminders } = ChromeUtils.importESModule("resource:///modules/sennit/Reminders.sys.mjs");
  const { ReminderRules } = ChromeUtils.importESModule("resource:///modules/sennit/ReminderRules.sys.mjs");
  const { HomeRules } = ChromeUtils.importESModule("resource:///modules/sennit/HomeRules.sys.mjs");
  const { Bookmarks } = ChromeUtils.importESModule("resource:///modules/sennit/Bookmarks.sys.mjs");
  const { h, icon, library, spaces } = gSennit;

  const JUST_NOW = 10 * 60000;
  const byId = id => document.getElementById(id);

  /** "Now", "Yesterday, 09:00" or "4 times, last today, 09:00" */
  const when = ({ count, last }) => {
    const day = new Date(last.time);
    const days = HomeRules.daysUntil(last.local.slice(0, 10), new Date());
    const near = { 0: "Today", "-1": "Yesterday" }[days];
    const date = near ?? new Services.intl.DateTimeFormat(undefined, { day: "numeric", month: "short" }).format(day);
    if (count > 1) {
      return `${count == 100 ? "Over 100" : count} times, last ${near?.toLowerCase() ?? date}, ${gSennit.timeText(day)}`;
    }
    return Date.now() - last.time < 60000 ? "Now" : `${date}, ${gSennit.timeText(day)}`;
  };

  const title = () => {
    const { due } = Reminders;
    const missed = due.every(({ last }) => Date.now() - last.time > JUST_NOW) ? "missed " : "";
    return due.length == 1 ? (missed ? "1 missed reminder" : "Reminder") : `${due.length} ${missed}reminders`;
  };

  gSennit.missed = {
    shown: false,

    init() {
      if (!library.store) {
        return;
      }
      this.plate = h("section", { id: "sennit-missed", "aria-label": "Reminders", hidden: true });
      spaces.row.before(this.plate);
      this.bells = [byId("sennit-spaces").querySelector(".sennit-ribbon"), gBrowser.tabContainer.querySelector(".sennit-ribbon")].map(ribbon => {
        const bell = h("button", { class: "sennit-bell", hidden: true, "aria-expanded": "false", onclick: () => this.toggle() });
        ribbon.before(bell);
        return bell;
      });
      const draw = () => this.draw();
      const stop = Reminders.listen(draw);
      window.addEventListener("unload", stop, { once: true });
      window.addEventListener("activate", draw);
      window.addEventListener("fullscreen", draw);
      new MutationObserver(draw).observe(gSennit.root, { attributes: true, attributeFilter: ["sennit-focus", "sennit-edge", "sennit-rail", "sennit-hide-tabs"] });
      draw();
    },

    get inColumn() {
      return gSennit.now.side && !gSennit.now.rail && !gSennit.now.hideTabs;
    },

    toggle(shown = !this.shown) {
      const had = [this.plate, this.float, ...this.bells].some(one => one?.contains(document.activeElement));
      this.shown = shown;
      this.redraw();
      if (had) {
        const place = this.shown ? (this.float ?? this.plate) : (this.bells.find(bell => bell.checkVisibility()) ?? this.plate);
        (place.matches("button") ? place : place.querySelector("button"))?.focus();
      }
    },

    /** After an answer the keyboard goes on with what took its place. */
    draw() {
      const at = [...(this.float ?? this.plate).querySelectorAll("button")].indexOf(document.activeElement);
      this.redraw();
      if (at >= 0) {
        const buttons = [...(this.float ?? this.plate).querySelectorAll("button")];
        (buttons[at] ?? buttons.at(-1) ?? gBrowser.selectedBrowser).focus();
      }
    },

    redraw() {
      const { due } = Reminders;
      const fresh = due.map(({ record, last }) => `${record.id} ${last.time}`).filter(one => !Reminders.announced.has(one));
      if (fresh.length && !gSennit.focus.now && Services.focus.activeWindow == window && !document.fullscreenElement) {
        fresh.forEach(one => Reminders.announced.add(one));
        this.shown = true;
      }
      this.shown &&= due.length > 0;
      const text = title();
      for (const bell of this.bells) {
        bell.hidden = !due.length;
        bell.title = text;
        bell.setAttribute("aria-label", text);
        bell.setAttribute("aria-expanded", String(this.shown));
        bell.replaceChildren(icon("bell", 18), h("span", {}, due.length > 99 ? "99" : String(due.length)));
      }
      this.shown ? this.float?.remove() : gSennit.dismiss(this.float);
      this.float = null;
      this.plate.hidden = !due.length || !this.inColumn;
      this.plate.replaceChildren();
      if (!due.length) {
        return;
      }
      if (this.inColumn) {
        this.plate.append(...(this.shown ? this.list(text) : [h("button", { class: "plate", "aria-expanded": "false", onclick: () => this.toggle() }, icon("bell"), h("span", { class: "cut" }, text))]));
      } else if (this.shown) {
        this.float = h("section", { id: "sennit-missed-list", tabindex: -1, class: "sennit-pop", popover: "manual", role: "dialog", "aria-label": text }, ...this.list(text));
        this.float.addEventListener("keydown", event => {
          if (event.key == "Escape") {
            event.preventDefault();
            this.toggle(false);
          }
        });
        document.body.append(this.float);
        this.float.showPopover();
        gSennit.remind.place(this.bells.find(bell => bell.checkVisibility())?.getBoundingClientRect(), this.float);
        gSennit.arrive(this.float);
      }
    },

    list(text) {
      const { due } = Reminders;
      return [
        h("div", { class: "head" }, h("h2", { class: "cut", role: "status" }, text), h("button", { class: "close", title: "Close. They stay here", "aria-label": "Close. They stay here", onclick: () => this.toggle(false) })),
        h("ul", {}, ...due.map(one => this.row(one))),
        due.length > 1 && h("div", { class: "sennit-row" }, h("button", { class: "sennit-button", onclick: () => this.dismissAll() }, "Dismiss all")),
      ].filter(Boolean);
    },

    row(one) {
      const { record } = one;
      const name = record.title || record.url;
      const url = record.url ?? record.source;
      const words = [h("span", { class: "cut", dir: "auto", title: name }, name), h("span", { class: "cut note", title: when(one) }, when(one))];
      const tool = (picture, label, act) => h("button", { class: "tool", title: label, "aria-label": `${name}: ${label}`, onclick: act }, icon(picture));
      return h(
        "li",
        {},
        url ? h("button", { class: "two", title: "Open the page", onclick: event => this.visit(record, url, event) }, ...words) : h("div", { class: "two" }, ...words),
        !record.remind.repeat && tool("clock", "Remind me tomorrow", gSennit.once(() => this.again(record))),
        tool("check", record.remind.repeat ? "Done for this time" : "Done", gSennit.once(() => this.done(record)))
      );
    },

    async visit(record, url, event) {
      const saved = record.kind == "bookmark" && (await Bookmarks.find(url));
      if (saved) {
        gSennit.bookmarks.visit(saved, event);
      } else {
        gSennit.bookmarks.openAt({ url, title: record.title, record, container: record.container ?? spaces.now.container }, "tab");
      }
    },

    again(record) {
      const { rule } = ReminderRules.ready(Date.now()).find(({ key }) => key == "morning");
      return library.did(`It comes again: ${gSennit.remind.text(rule)}`, Reminders.set(record, rule));
    },

    done(record) {
      if (record.remind.repeat) {
        return library.did(`Done. It comes again: ${gSennit.remind.text({ ...record.remind, told: Date.now() })}`, Reminders.dismiss([record]));
      }
      return record.kind == "task" ? library.did("Task done", library.store.change(record, { state: "done" })) : library.did("Done. The bookmark stays", Reminders.dismiss([record]));
    },

    dismissAll() {
      return library.did("All dismissed. The tasks stay open", Reminders.dismiss(Reminders.due.map(({ record }) => record)));
    },
  };
}
