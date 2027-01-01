/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/* "Remind me": ready times that take one click, or a day, a time and a repeat (docs/home.md). When something is due
   says Reminders.sys.mjs. A page becomes a task with its address. Nothing here runs in a private window. */

"use strict";

{
  const { Reminders } = ChromeUtils.importESModule("resource:///modules/sennit/Reminders.sys.mjs");
  const { ReminderRules } = ChromeUtils.importESModule("resource:///modules/sennit/ReminderRules.sys.mjs");
  const { h, library, spaces } = gSennit;
  const { button } = gSennit.controls;

  const READY = { hour: "In 1 hour", evening: "This evening", morning: "Tomorrow morning", monday: "Next Monday" };
  const REPEATS = { "": "Once", day: "Every day", workday: "Every workday", week: "Every week", month: "Every month", year: "Every year" };
  const CLOCKS = {
    skipped: (time, found) => `Clocks go forward then, so there is no ${time}. It comes at ${found}.`,
    twice: time => `Clocks go back then, so ${time} comes twice. It comes the first time.`,
  };

  const clock = local => gSennit.timeText(new Date(`2027-01-01T${local.slice(11)}`));

  gSennit.remind = {
    repeats: REPEATS,

    init() {
      if (!library.store) {
        return;
      }
      const entry = document.createXULElement("menuitem");
      entry.id = "sennit-tab-remind";
      entry.setAttribute("label", "Remind me");
      entry.addEventListener("command", () => this.page(TabContextMenu.contextTab));
      const pickUp = document.getElementById("sennit-tab-pick-up");
      pickUp.after(entry);
      pickUp.parentNode.addEventListener("popupshowing", event => {
        if (event.target == pickUp.parentNode) {
          entry.hidden = !gSennit.pickUp.pageOf(TabContextMenu.contextTab);
        }
      });
      const item = document.createXULElement("toolbarbutton");
      item.id = "sennit-menu-remind";
      item.className = "subviewbutton";
      item.setAttribute("label", "Remind me");
      item.addEventListener("command", () => this.page(gBrowser.selectedTab));
      gSennit.pickUp.entry.after(item);
      this.item = item; // The menu is not in the document until it opens.
      window.addEventListener("resize", () => this.size != `${innerWidth}x${innerHeight}` && this.close()); // Windows also tells the old size again, up to two seconds late.
      ChromeUtils.idleDispatch(() => !window.closed && Reminders.start().catch(console.error));
    },

    /** "Tomorrow, 09:00, every week" */
    text(remind) {
      const found = ReminderRules.next(remind, Math.max(remind.told ?? 0, Date.now())) ?? ReminderRules.first(remind);
      const often = remind.repeat && REPEATS[remind.repeat].toLowerCase();
      return [gSennit.dayText(found.local.slice(0, 10)), clock(found.local), often].filter(Boolean).join(", ");
    },

    // What it can be about

    /** Someone who wants to come back to a page gets a task that knows it. */
    page(tab) {
      const page = gSennit.pickUp.pageOf(tab);
      if (!page) {
        gSennit.say("Only web pages can be saved");
        return;
      }
      this.open({
        title: page.title || page.url,
        named: true,
        save: ({ title, remind }) => this.told(remind, library.store.add("task", { title, source: page.url, container: page.container, space: spaces.now.id, remind })),
      });
    },

    task(task, opener) {
      const save = ({ remind }) => this.told(remind, library.store.change(task, { remind }));
      this.open({ title: task.title, remind: task.remind, opener, save });
    },

    told(remind, change) {
      const late = remind && !Reminders.outside ? ". It shows while Sennit is open" : "";
      return library.did(remind ? `Reminder set: ${this.text(remind)}${late}` : "The reminder is gone, and the task stays", change);
    },

    // The window

    close() {
      const { form } = this;
      gSennit.dismiss(form);
      this.form = null;
      gSennit.offerAgain(form, () => this.show(form));
    },

    show(form) {
      this.close();
      spaces.leavePops(this);
      this.form = form;
      this.size = `${innerWidth}x${innerHeight}`;
      document.body.append(form);
      form.showPopover();
      this.place(form.from);
      gSennit.arrive(form);
      (form.typedIn ?? form.querySelector(".ready button")).focus();
      gSennit.clickAway(form, "#sennit-remind", () => this.close());
    },

    /**
     * @param {object} what
     * @param {string} what.title what it is about
     * @param {boolean} [what.named] whether the person can give it another name
     * @param {object} [what.remind] the reminder that is there already
     * @param {Element} [what.opener] where it opens and the keyboard goes back to. Without one it belongs to the page.
     * @param {Function} what.save gets { title, remind }, and gives null when nothing was saved
     */
    open({ title, named, remind, opener, save }) {
      this.close();
      const from = opener?.getBoundingClientRect();
      const { key } = opener?.dataset ?? {};
      const name = named && h("input", { class: "sennit-field", "aria-label": "What about", value: title, maxlength: 500, dir: "auto", autocomplete: "off" });
      const wrong = h("p", { class: "sennit-wrong", role: "alert" });
      const body = h("div", {});
      const leave = () => {
        this.close();
        const back = opener?.isConnected ? opener : key && document.querySelector(`#sennit-home [data-key="${CSS.escape(key)}"]`);
        (back || gBrowser.selectedBrowser).focus();
      };
      const say = (text, field) => {
        wrong.textContent = text;
        field?.focus();
      };
      const keep = async rule => {
        const words = named ? name.value.trim() : title;
        if (!words) {
          say("Write what it is about.", name);
          return;
        }
        if (form.inert) {
          return;
        }
        form.inert = true; // Two presses save once.
        if (await save({ title: words, remind: rule && { ...rule, told: Date.now() } })) {
          leave();
        } else {
          form.inert = false;
        }
      };

      const ready = () => {
        const times = ReminderRules.ready(Date.now());
        const line = (text, note, act) => h("button", { type: "button", onclick: act }, h("span", {}, text), h("span", { class: "note" }, note));
        body.replaceChildren(
          h(
            "div",
            { class: "ready" },
            ...times.map(({ key: when, rule }) => line(READY[when], clock(ReminderRules.first(rule).local), () => keep(rule))),
            line("Another time", "Day, time and repeat", () => other(times)),
            remind && line("No reminder", this.text(remind), () => keep(null))
          ),
          wrong
        );
      };

      const other = times => {
        const [date, hour] = (remind ? (ReminderRules.next(remind, Date.now()) ?? ReminderRules.first(remind)).local : times.find(t => t.key == "morning").rule.at).split("T");
        const day = h("input", { class: "sennit-field", type: "date", value: date, max: "2199-12-31" });
        const time = h("input", { class: "sennit-field", type: "time", value: hour });
        const often = h("select", { class: "sennit-field" }, ...Object.entries(REPEATS).map(([value, text]) => h("option", { value, selected: value == (remind?.repeat ?? "") }, text)));
        const tell = h("p", { class: "tell", role: "status", hidden: true });
        const chosen = () => ReminderRules.check({ at: `${day.value}T${time.value.slice(0, 5)}`, repeat: often.value });
        const look = () => {
          say("");
          const rule = chosen();
          const found = rule && ReminderRules.first(rule);
          tell.hidden = !found?.clock;
          tell.textContent = found?.clock ? CLOCKS[found.clock](clock(rule.at), clock(found.local)) : "";
        };
        form.onsubmit = event => {
          event.preventDefault();
          const rule = chosen();
          if (!rule) {
            say("Choose a day and a time.", day.value ? time : day);
          } else if (!ReminderRules.next(rule, Date.now())) {
            say("That time is over. Choose a later one.", day);
          } else {
            keep(rule);
          }
        };
        body.replaceChildren(
          h("div", { class: "fields" }, h("label", {}, h("span", {}, "Day"), day), h("label", {}, h("span", {}, "Time"), time), h("label", { class: "wide" }, h("span", {}, "Repeat"), often)),
          tell,
          wrong,
          h("div", { class: "sennit-row" }, h("button", { class: "sennit-button main" }, "Remind me"), button("ready", "Ready times", () => (say(""), ready(), body.querySelector("button").focus())))
        );
        body.oninput = look;
        look();
        this.place(from);
        day.focus();
      };

      const shut = h("button", { type: "button", class: "close", title: "Close", "aria-label": "Close", onclick: leave });
      const form = h(
        "form",
        { id: "sennit-remind", tabindex: -1, class: "sennit-pop", popover: "manual", role: "dialog", "aria-label": "Remind me" },
        h("div", { class: "head" }, h("h2", {}, "Remind me"), shut),
        name || h("p", { class: "about", dir: "auto" }, title),
        body
      );
      form.onsubmit = event => event.preventDefault();
      form.addEventListener("keydown", event => {
        if (event.key == "Escape") {
          event.preventDefault();
          event.stopPropagation(); // What it was opened from stays.
          leave();
        }
      });
      form.addEventListener("input", event => (form.typedIn = event.target));
      form.from = from;
      ready();
      this.show(form);
    },

    /** Under what opened it, or where everything about the page opens. */
    place(from, form = this.form) {
      if (!from) {
        gSennit.pickUp.place(form);
        return;
      }
      const { offsetWidth: width, offsetHeight: height } = form;
      const within = (value, most) => Math.max(8, Math.min(value, most - 8));
      form.style.left = `${within(gSennit.root.matches(":-moz-locale-dir(rtl)") ? from.right - width : from.left, window.innerWidth - width)}px`;
      const below = from.bottom + 4;
      const over = from.top - 4 - height; // Without room below, so that it does not cover what it belongs to
      form.style.top = `${within(below + height > window.innerHeight - 8 && over >= 8 ? over : below, window.innerHeight - height)}px`;
    },
  };
}
