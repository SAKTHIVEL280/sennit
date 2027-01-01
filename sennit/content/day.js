/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/* Your day: a board of hours with time blocks and reminders, for two days or a week (docs/home.md). A block moves with
   the pointer or the arrow keys. Shift and an arrow change its length. Each change is saved at once and can be undone.
   What is drawn is a piece of a block (DayRules.on), because one may end after midnight or come again. */

"use strict";

{
  const { DayRules } = ChromeUtils.importESModule("resource:///modules/sennit/DayRules.sys.mjs");
  const { HomeRules } = ChromeUtils.importESModule("resource:///modules/sennit/HomeRules.sys.mjs");
  const { Reminders } = ChromeUtils.importESModule("resource:///modules/sennit/Reminders.sys.mjs");
  const { ReminderRules } = ChromeUtils.importESModule("resource:///modules/sennit/ReminderRules.sys.mjs");
  const { Spaces } = ChromeUtils.importESModule("resource:///modules/sennit/Spaces.sys.mjs");
  const { h, icon, library, spaces } = gSennit;
  const { STEP } = DayRules;
  const LINE = 24; // The lowest a block gets, so that its name can be read and it can be caught.

  const today = () => HomeRules.isoDay(new Date());
  const minuteNow = () => new Date().getHours() * 60 + new Date().getMinutes();
  const asDate = day => new Date(`${day}T12:00`);
  const clock = at => gSennit.timeText(new Date(2027, 0, 1, 0, at));
  const span = ({ from, to }) => `${clock(from)} to ${clock(to)}`;
  const often = ({ repeat }) => (repeat ? `, ${gSennit.remind.repeats[repeat].toLowerCase()}` : "");
  const later = (day, days) => Temporal.PlainDate.from(day).add({ days }).toString();
  const between = (a, b) => Temporal.PlainDate.from(a).until(b).days;
  /** The day it came to. A month without that day has none, so it is then the first one. */
  const landed = (block, day) => (DayRules.starts(block, day) ? day : block.day);
  const keyOf = ({ id, start, late }) => `block-${id}-${start}${late ? "-late" : ""}`;
  const button = (text, act, more = {}) => h("button", { type: "button", class: "sennit-button", onclick: act, ...more }, text);
  const tool = (picture, label, act) => h("button", { type: "button", class: "tool", title: label, "aria-label": label, onclick: act }, icon(picture));

  gSennit.day = {
    week: false,
    first: "", // the day it begins with, or "" for today
    blocks: [],
    tasks: [], // the open ones with a date

    init() {
      if (!library.store) {
        return;
      }
      const item = document.createXULElement("toolbarbutton");
      item.id = "sennit-menu-day";
      item.className = "subviewbutton";
      item.setAttribute("label", "Your day");
      item.addEventListener("command", () => this.open());
      gSennit.remind.item.after(item);
    },

    async open() {
      this.first = "";
      this.board = h("div", { class: "board" });
      this.head = h("div", { class: "head" });
      this.said = h("p", { class: "aloud", role: "status" });
      const { board } = this;
      await Promise.all([Reminders.start(), this.read()]);
      if (board != this.board) {
        return; // It was asked for again meanwhile, and that one opens.
      }
      this.draw();
      spaces.openSheet([this.head, this.board, this.said], this.head.querySelector('[data-key="add"]'));
      const { sheet } = spaces;
      sheet.toggleAttribute("data-week", this.week);
      sheet.classList.add("sennit-day");
      const sizes = new ResizeObserver(() => {
        if (!board.isConnected) {
          sizes.disconnect();
          return;
        }
        const { height } = board.lastElementChild.getBoundingClientRect();
        if (height && height != this.high && !this.dragging) {
          this.high = height;
          this.draw();
        }
      });
      sizes.observe(board);
      const read = () => this.read().catch(console.error);
      const stops = [library.store.listen(({ kind }) => (!kind || kind == "block" || kind == "task") && read()), Reminders.listen(read)];
      const tick = setInterval(() => {
        if (sheet.isConnected) {
          this.tick();
        } else {
          clearInterval(tick);
          stops.forEach(stop => stop());
          this.closeForm();
        }
      }, 20000);
    },

    async read() {
      const mine = (this.asked = (this.asked ?? 0) + 1);
      const [blocks, tasks] = await Promise.all(["block", "task"].map(kind => library.store.list(kind, { state: "open" })));
      if (mine != this.asked) {
        return; // Something changed meanwhile, and the newer answer may be here already.
      }
      this.blocks = blocks;
      this.tasks = tasks.filter(({ due }) => due);
      if (this.board.isConnected && !this.dragging) {
        this.draw();
      }
    },

    /** One that was just moved is there at once. The board is often drawn before the reminders were read again. */
    get reminders() {
      const { held } = this;
      return Reminders.all.map(one => (one.id == held?.id && one.revision <= held.revision ? held : one));
    },

    get days() {
      return DayRules.days(this.first || today(), this.week, gSennit.cardParts.firstDay());
    },

    title() {
      const { days } = this;
      if (!this.week && days[0] == today()) {
        return "Today and tomorrow";
      }
      return new Services.intl.DateTimeFormat(undefined, { day: "numeric", month: "long", year: days[0].slice(0, 4) == today().slice(0, 4) ? undefined : "numeric" }).formatRange(asDate(days[0]), asDate(days.at(-1)));
    },

    go(by) {
      const from = Temporal.PlainDate.from(this.days[0]);
      this.first = by ? from.add({ days: by * this.days.length }).toString() : "";
      this.draw();
    },

    /** The line of the present moves. After midnight everything does. */
    tick() {
      if (this.shownOn == today() || this.dragging) {
        this.drawNow();
      } else {
        this.draw();
      }
    },

    // The board

    /** @param {string} [focused] what has the keyboard afterwards, when that is not what has it now */
    draw(focused = this.board.parentNode?.contains(document.activeElement) && document.activeElement.dataset.key) {
      this.shownOn = today();
      const { days, week } = this;
      const show = (value, text) =>
        h("button", { type: "button", "data-key": `show-${text}`, "aria-pressed": String(week == value), onclick: () => ((this.week = value), this.draw()) }, text);
      this.head.replaceChildren(
        h("h1", {}, this.title()),
        h(
          "div",
          { class: "tools" },
          h("div", { class: "way" }, tool("chevron-left", "Earlier", () => this.go(-1)), tool("chevron-right", "Later", () => this.go(1))),
          this.days.includes(today()) ? "" : button("Go to today", () => this.go(0)),
          h("div", { class: "switch", role: "group", "aria-label": "Show" }, show(false, "Day"), show(true, "Week")),
          button("Add to the day", event => this.edit(null, event.currentTarget), { class: "sennit-button main", "data-key": "add" })
        )
      );
      for (const [at, name] of ["earlier", "later"].entries()) {
        this.head.querySelectorAll(".way > button")[at].dataset.key = name;
      }
      const pieces = days.map(day => DayRules.on(this.blocks, day));
      const shown = pieces.flat();
      const tasks = days.map(day => this.tasks.filter(({ due }) => due == day));
      const hasTasks = tasks.some(({ length }) => length);
      const bells = days.map(day => DayRules.reminders(this.reminders, day));
      const [from, to] = DayRules.hours(shown, bells.flat().map(({ at }) => at));
      this.range = [from * 60, to * 60];
      this.least = Math.ceil((LINE / (this.high || 560)) * (to - from) * 60);
      const every = to - from > 16 ? 3 : 2;
      const format = (day, options) => new Services.intl.DateTimeFormat(undefined, options).format(asDate(day));
      const name = day => (week ? [h("span", {}, format(day, { weekday: "short" })), " ", h("span", {}, format(day, { day: "numeric" }))] : [format(day, { weekday: "long", day: "numeric", month: "long" })]);
      this.board.parentNode?.toggleAttribute("data-week", week);
      this.board.style.setProperty("--days", days.length);
      this.board.toggleAttribute("data-tasks", hasTasks);
      this.board.replaceChildren(
        h("span", {}),
        ...days.map(day => h("h2", { class: day == today() ? "cut now" : "cut", "aria-current": day == today() && "date" }, ...name(day))),
        ...(hasTasks ? [h("span", {}), ...days.map((day, at) => this.list(day, tasks[at]))] : []),
        h("div", { class: "hours", "aria-hidden": "true" }, ...Array.from({ length: Math.floor((to - from) / every) + 1 }, (_, i) => h("time", { style: `top: ${this.place((from + i * every) * 60)}` }, clock((from + i * every) * 60)))),
        ...days.map((day, at) => this.column(day, pieces[at], bells[at]))
      );
      this.drawNow();
      if (this.wanted && this.board.querySelector(`[data-key="${CSS.escape(this.wanted)}"]`)) {
        focused = this.wanted;
        this.wanted = null;
      }
      if (focused && !this.form) {
        this.find(focused)?.focus({ preventScroll: true });
      }
    },

    /** What has this key, or what stands nearest to it when it is gone. */
    find(key) {
      const { sheet } = spaces;
      const [, block] = key?.match(/^(block-.+)-\d{4}-\d\d-\d\d(-late)?$/) ?? [];
      const one = selector => sheet?.querySelector(selector);
      return (key && one(`[data-key="${CSS.escape(key)}"]`)) || (block && one(`[data-key^="${CSS.escape(block)}-"]`)) || (key?.startsWith("done-") && one(".tasks input")) || one('[data-key="add"]');
    },

    /** The tasks of a day. They have no hour, so they stand above it. */
    list(day, tasks) {
      const done = async task => {
        if (!(await library.did("Task done", library.store.change(task, { state: "done" })))) {
          this.draw();
        }
      };
      return h(
        "div",
        { class: "tasks", role: "group", "aria-label": `Tasks, ${gSennit.dayText(day)}` },
        ...tasks.map(task => h("label", { title: task.title }, h("input", { type: "checkbox", "data-key": `done-${task.id}`, onchange: () => done(task) }), h("span", { class: "cut", dir: "auto" }, task.title)))
      );
    },

    place(at) {
      const [from, to] = this.range;
      return `${((at - from) / (to - from)) * 100}%`;
    },

    column(day, blocks, bells) {
      const column = h(
        "div",
        { class: "day", role: "group", "aria-label": new Services.intl.DateTimeFormat(undefined, { dateStyle: "full" }).format(asDate(day)), "data-day": day },
        ...DayRules.lanes(blocks, this.least).map(lane => this.block(lane, blocks)),
        ...bells.map(bell => {
          const { record, at } = bell;
          const name = record.title || record.url;
          return h(
            "button",
            { type: "button", class: "bell", "data-key": `bell-${record.id}-${day}`, title: `${clock(at)} ${name}`, "aria-label": `Reminder, ${clock(at)}: ${name}`, style: `top: ${this.place(at)}`, "aria-keyshortcuts": "ArrowUp ArrowDown", onclick: event => !this.dragged && this.remind(record, event.currentTarget), onkeydown: event => this.pressBell(bell, day, event), onpointerdown: event => this.dragBell(bell, event) },
            icon("bell", 14),
            h("span", { class: "cut", dir: "auto" }, name)
          );
        })
      );
      column.addEventListener("dblclick", event => {
        if (event.target == column) {
          const box = column.getBoundingClientRect();
          const [from, to] = this.range;
          const at = Math.floor((from + ((event.clientY - box.top) / box.height) * (to - from)) / 30) * 30;
          this.edit(null, column, { day, from: at, to: Math.min(24 * 60, at + 60) });
        }
      });
      return column;
    },

    block({ block, at, of }, blocks) {
      const { from, to, title, late } = block;
      const whole = this.blocks.find(({ id }) => id == block.id);
      const clash = DayRules.clash(block, blocks);
      const color = (Spaces.all.find(space => space.id == block.space) ?? spaces.now).color;
      const label = `${title}, ${late ? `${gSennit.dayText(block.start)}, ` : ""}${span(whole)}${often(block)}${clash ? `. At the same time as ${clash.title}` : ""}`;
      return h(
        "button",
        {
          type: "button",
          class: block.day < today() || (block.day == today() && to <= minuteNow()) ? "block past" : "block",
          "data-key": keyOf(block),
          title: label,
          "aria-label": label,
          "aria-keyshortcuts": "ArrowUp ArrowDown Shift+ArrowUp Shift+ArrowDown",
          style: `--mark: var(--sennit-mark-${color}); top: min(${this.place(from)}, 100% - ${LINE}px); height: max(${LINE - 2}px, ${((to - from) / (this.range[1] - this.range[0])) * 100}% - 2px); inset-inline-start: calc(${(at / of) * 100}% + 2px); width: calc(${100 / of}% - 4px)`,
          onclick: event => !this.dragged && this.edit(block, event.currentTarget),
          onkeydown: event => this.press(block, event),
          onpointerdown: event => this.drag(block, event),
        },
        h("span", { class: "name", dir: "auto" }, title),
        h("span", { class: "note" }, this.week ? clock(whole.from) : span(whole), block.repeat && icon("repeat", 14)), // A column of the week has room for the start only.
        clash && h("span", { class: "note clash" }, icon("alert-triangle", 14), h("span", { class: "cut", dir: "auto" }, `Same time as ${clash.title}`))
      );
    },

    drawNow() {
      this.board.querySelector(".rule")?.remove();
      const now = minuteNow();
      if (now >= this.range[0] && now <= this.range[1]) {
        this.board.querySelector(`[data-day="${today()}"]`)?.append(h("span", { class: "rule", "aria-hidden": "true", style: `top: ${this.place(now)}` }));
      }
    },

    // Changing it

    /** One after another, because each change needs the record that the one before it left. */
    save(block, fields, text) {
      const { store } = library;
      const work = async () => {
        const now = await store.get(block.id);
        const before = { day: block.day, from: block.from, to: block.to, skip: block.skip ?? [], until: block.until ?? null };
        const undo = async () => store.change(await store.get(block.id), before);
        return { ...(await store.change(now ?? block, fields)), ...(text && { undo }) };
      };
      this.queue = (this.queue ?? Promise.resolve()).catch(() => {}).then(() => (text ? library.did(text, work()) : library.tried(work())));
      return this.queue;
    },

    tell(block, day) {
      const text = `${block.title}: ${gSennit.dayText(day)}, ${span(block)}${often(block)}`;
      this.said.textContent = text;
      return text;
    },

    /** Minutes and days for an arrow key */
    way({ key, altKey, ctrlKey }) {
      const rtl = gSennit.root.matches(":-moz-locale-dir(rtl)") ? -1 : 1;
      return altKey || ctrlKey ? null : { ArrowUp: [-STEP, 0], ArrowDown: [STEP, 0], ArrowLeft: [0, -rtl], ArrowRight: [0, rtl] }[key];
    },

    press(piece, event) {
      const [by, days] = this.way(event) ?? [];
      if (by === undefined || (event.shiftKey && !by)) {
        return;
      }
      event.preventDefault();
      const now = this.blocks.find(({ id }) => id == piece.id);
      const fields = event.shiftKey ? DayRules.stretch(now, by) : DayRules.move(now, by, days);
      const after = { ...now, ...fields };
      const shift = between(now.day, after.day);
      const [day, start] = [later(piece.day, shift), later(piece.start, shift)];
      if (!this.days.includes(day)) {
        this.first = day;
      }
      this.blocks = this.blocks.map(one => (one.id == piece.id ? after : one));
      this.draw(keyOf({ ...piece, start }));
      this.tell(after, landed(after, start));
      if (Object.keys(fields).some(name => String(fields[name]) != String(now[name]))) {
        this.save(now, fields);
      }
    },

    /** Follows the pointer from a press until it is let go. Less than 4 pixels are still a click. */
    carry(event, moved, dropped) {
      if (event.button || !event.isPrimary) {
        return;
      }
      const from = event.currentTarget;
      const columns = [...this.board.querySelectorAll(".day")];
      const start = columns.indexOf(from.parentNode);
      const scale = (this.range[1] - this.range[0]) / from.parentNode.getBoundingClientRect().height;
      let far = false;
      from.setPointerCapture(event.pointerId); // From the start, because a quick hand leaves a small block at once.
      const move = ({ clientX, clientY }) => {
        far ||= Math.hypot(clientX - event.clientX, clientY - event.clientY) >= 4;
        if (!far) {
          return;
        }
        this.dragging = true;
        const over = columns.findIndex(column => {
          const { left, right } = column.getBoundingClientRect();
          return clientX >= left && clientX < right;
        });
        from.classList.add("moving");
        const days = moved(Math.round(((clientY - event.clientY) * scale) / STEP) * STEP, over < 0 ? 0 : over - start);
        const column = columns[start + days] ?? from.parentNode;
        from.style.setProperty("--aside", `${column.getBoundingClientRect().left - columns[start].getBoundingClientRect().left}px`);
      };
      const stop = up => {
        for (const [type, act] of [["pointermove", move], ["pointerup", stop], ["pointercancel", stop]]) {
          from.removeEventListener(type, act);
        }
        this.dragging = false;
        if (far) {
          this.dragged = true; // The click that follows is the end of this.
          setTimeout(() => (this.dragged = false));
          up.type == "pointerup" && dropped();
          this.draw();
        }
      };
      from.addEventListener("pointermove", move);
      from.addEventListener("pointerup", stop);
      from.addEventListener("pointercancel", stop);
    },

    drag(piece, event) {
      const block = this.blocks.find(({ id }) => id == piece.id);
      const from = event.currentTarget;
      let after = block;
      const moved = (by, days) => {
        after = { ...block, ...DayRules.move(block, by, days) };
        from.style.top = this.place(piece.from + after.from - block.from);
        from.querySelector(".note").firstChild.data = this.week ? clock(after.from) : span(after);
        return between(block.day, after.day);
      };
      this.carry(event, moved, () => {
        if (after.day == block.day && after.from == block.from) {
          return;
        }
        this.blocks = this.blocks.map(one => (one.id == block.id ? after : one));
        const day = landed(after, later(piece.start, between(block.day, after.day)));
        this.save(block, { day: after.day, from: after.from, to: after.to, ...(after.skip && { skip: after.skip }), ...(after.until && { until: after.until }) }, `Moved to ${gSennit.dayText(day)}, ${span(after)}${often(after)}`);
      });
    },

    // A reminder moves like a block. One that repeats moves as a whole.

    dragBell({ record, at }, event) {
      const from = event.currentTarget;
      let way = [0, 0];
      const moved = (by, days) => {
        const rule = DayRules.moveReminder(record.remind, by, days);
        way = [by, days];
        from.style.top = this.place(Math.min(24 * 60 - STEP, Math.max(0, at + by)));
        return rule.at.slice(0, 10) == record.remind.at.slice(0, 10) ? 0 : days;
      };
      this.carry(event, moved, () => {
        this.held = { ...record, remind: DayRules.moveReminder(record.remind, ...way) };
        this.moveBell(record, ...way);
      });
    },

    pressBell({ record }, day, event) {
      const [by, days] = this.way(event) ?? [];
      if (by === undefined || event.shiftKey) {
        return;
      }
      event.preventDefault();
      this.moveBell(record, by, days, later(day, days));
    },

    /** Each press begins with what the one before it left. */
    moveBell({ id }, by, days, day) {
      const work = async () => {
        const record = await library.store.get(id);
        const rule = record?.remind && DayRules.moveReminder(record.remind, by, days);
        if (!rule || rule.at == record.remind.at) {
          return false;
        }
        if (!ReminderRules.next(rule, Date.now())) {
          gSennit.say("That time is over. A reminder needs a later one");
          return false;
        }
        this.held = { ...record, remind: rule };
        const done = await library.did(`Reminder moved: ${gSennit.remind.text(rule)}`, Reminders.set(record, rule));
        if (done && day) {
          if (!this.days.includes(day)) {
            this.first = day;
          }
          this.wanted = `bell-${id}-${day}`; // It stands there once the reminders were read again.
          this.draw();
        }
        return done;
      };
      const settled = async () => {
        if (!(await work())) {
          this.held = null; // Nothing changed, so it goes back.
          this.draw();
        }
      };
      this.queue = (this.queue ?? Promise.resolve()).catch(() => {}).then(settled);
      return this.queue;
    },

    async remind(record, opener) {
      const save = ({ remind }) => gSennit.remind.told(remind, Reminders.set(record, remind));
      gSennit.remind.open({ title: record.title || record.url, remind: record.remind, opener, save });
    },

    closeForm() {
      const { form } = this;
      gSennit.dismiss(form);
      this.form = null;
      gSennit.offerAgain(form, () => this.showForm(form));
    },

    showForm(form) {
      this.closeForm();
      spaces.leavePops(this);
      this.form = form;
      document.body.append(form);
      form.showPopover();
      gSennit.remind.place(form.from, form);
      gSennit.arrive(form);
      (form.typedIn ?? form.querySelector("input")).focus();
      gSennit.clickAway(form, "#sennit-block", () => this.closeForm());
    },

    /** The window for the block of this piece, or for a new one. */
    edit(piece, opener, start) {
      this.closeForm();
      const block = piece && this.blocks.find(({ id }) => id == piece.id);
      const key = opener.dataset.key;
      const next = Math.min(23 * 60, Math.ceil((minuteNow() + 1) / 30) * 30);
      const { day, from, to } = block ?? start ?? { day: this.days.includes(today()) ? today() : this.days[0], from: next, to: Math.min(24 * 60, next + 60) };
      const time = at => DayRules.clock(at % (24 * 60));
      const name = h("input", { class: "sennit-field", value: block?.title ?? "", maxlength: 500, dir: "auto", autocomplete: "off" });
      const date = h("input", { class: "sennit-field", type: "date", value: day, max: "2199-12-31" });
      const begins = h("input", { class: "sennit-field", type: "time", value: time(from) });
      const ends = h("input", { class: "sennit-field", type: "time", value: time(to) });
      const repeat = h("select", { class: "sennit-field" }, ...Object.entries(gSennit.remind.repeats).map(([value, text]) => h("option", { value, selected: value == (block?.repeat ?? "") }, text)));
      const last = h("input", { class: "sennit-field", type: "date", value: block?.until ?? "", max: "2199-12-31" });
      const wrong = h("p", { class: "sennit-wrong", role: "alert" });
      const tell = h("p", { class: "tell", role: "status", hidden: true });
      const labeled = (text, field, wide) => h("label", { class: wide && "wide" }, h("span", {}, text), field);
      const leave = () => {
        this.closeForm();
        this.find(key)?.focus();
      };
      const chosen = () => {
        const [a, b] = [begins, ends].map(field => (field.value ? DayRules.minutes(field.value) : NaN));
        const on = repeat.value == "workday" && date.value ? DayRules.workday(date.value) : date.value;
        const same = block && block.day == on && (block.repeat ?? "") == repeat.value;
        return { title: name.value.trim(), day: on, from: a, to: b > a ? b : b + 24 * 60, repeat: repeat.value, skip: same ? (block.skip ?? []) : [], until: (repeat.value && last.value) || null };
      };
      const problem = ({ title, day: on, from: a, to: b, until }) =>
        !title ? [name, "Write what it is about."] : !on ? [date, "Choose a day."] : isNaN(a) ? [begins, "Choose when it begins."] : isNaN(b) ? [ends, "Choose when it ends."] : until && until < on ? [last, "The last day is before the first."] : null;
      const look = () => {
        wrong.textContent = "";
        const now = chosen();
        const clash = now.day && now.to > now.from && DayRules.meets({ id: block?.id, ...now }, this.blocks);
        const whole = clash && this.blocks.find(({ id }) => id == clash.id);
        const says = [
          now.to > 24 * 60 && "It ends on the next day.",
          block?.repeat && repeat.value && "“Save changes” counts for every day it comes.",
          whole && `“${whole.title}” is from ${span(whole)}. Both can stay.`,
        ].filter(Boolean);
        onDay.firstChild.textContent = repeat.value ? "First day" : "Day";
        lastDay.hidden = !repeat.value;
        tell.hidden = !says.length;
        tell.textContent = says.join(" ");
      };
      let shift = to - from;
      begins.addEventListener("change", () => {
        // The end goes with the beginning, so a block keeps its length.
        const now = chosen();
        if (!isNaN(now.from)) {
          ends.value = time(now.from + shift);
          look();
        }
      });
      ends.addEventListener("change", () => {
        const now = chosen();
        shift = now.to - now.from || shift;
      });
      const submit = async event => {
        event.preventDefault();
        const now = chosen();
        const [field, text] = problem(now) ?? [];
        if (field) {
          wrong.textContent = text;
          field.focus();
          return;
        }
        if (form.inert) {
          return;
        }
        form.inert = true; // Two presses save once.
        const { store } = library;
        const change = block ? store.change(block, now) : store.add("block", { ...now, space: spaces.now.id });
        if (await library.did(block ? "Changed the time block" : `Added: ${gSennit.dayText(now.day)}, ${span(now)}${often(now)}`, change)) {
          leave();
        } else {
          form.inert = false;
        }
      };
      const gone = async (text, work) => {
        if (await library.did(text, work)) {
          form.typedIn = null;
          leave();
        }
      };
      const remove = () => gone("Deleted the time block", library.store.remove(block));
      const leaveOut = () => gone(`Left out: ${gSennit.dayText(piece.start)}`, library.store.change(block, { skip: [...(block.skip ?? []), piece.start] }));
      /** This one day gets a block of its own, and the others stay. */
      const onlyThis = async () => {
        const now = chosen();
        const own = { ...now, day: date.value == block.day ? piece.start : date.value, repeat: "", skip: [], until: null };
        const [field, text] = problem(own) ?? [];
        if (field) {
          wrong.textContent = text;
          field.focus();
          return;
        }
        const both = async () => {
          const left = await library.store.change(block, { skip: [...(block.skip ?? []), piece.start] });
          const one = await library.store.add("block", { ...own, space: block.space }).catch(async error => {
            await left.undo();
            throw error;
          });
          return {
            undo: async () => {
              await one.undo();
              return left.undo();
            },
          };
        };
        return gone(`Changed only: ${gSennit.dayText(own.day)}, ${span(own)}`, both());
      };
      const onDay = labeled("Day", date, true);
      const lastDay = labeled("Last day, if it ends", last, true);
      const label = block ? "Time block" : "Add to the day";
      const form = h(
        "form",
        { id: "sennit-block", tabindex: -1, class: "sennit-pop", popover: "manual", role: "dialog", "aria-label": label, onsubmit: submit, novalidate: true },
        h("div", { class: "head" }, h("h2", {}, label), h("button", { type: "button", class: "close", title: "Close", "aria-label": "Close", onclick: leave })),
        h("div", { class: "fields" }, labeled("Name", name, true), onDay, labeled("From", begins), labeled("To", ends), labeled("Repeat", repeat, true), lastDay),
        tell,
        wrong,
        h("div", { class: "sennit-row" }, h("button", { class: "sennit-button main" }, block ? "Save changes" : "Add"), block && (block.repeat ? button("Only this day", gSennit.once(onlyThis)) : button("Delete", gSennit.once(remove), { class: "sennit-button danger" }))),
        block?.repeat && h("div", { class: "sennit-row" }, button("Delete this day", gSennit.once(leaveOut), { class: "sennit-button danger" }), button("Delete all", gSennit.once(remove), { class: "sennit-button danger" }))
      );
      form.addEventListener("input", look);
      form.addEventListener("keydown", event => {
        if (event.key == "Escape") {
          event.preventDefault();
          event.stopPropagation(); // The board stays.
          leave();
        }
      });
      form.addEventListener("input", event => (form.typedIn = event.target));
      form.from = opener.getBoundingClientRect();
      look();
      this.showForm(form);
    },
  };
}
