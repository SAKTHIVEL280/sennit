/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/* The cards of Home that show what a person wrote down: tasks, notes, countdown, habits, shortcuts and the
   reading list. The records stay in the Library and in the bookmarks. A card only says which of them it shows.
   What an adapter is stands in home-cards.js. Nothing here runs in a private window, which has no Library. */

"use strict";

if (gSennit.library.store) {
  const { Bookmarks } = ChromeUtils.importESModule("resource:///modules/sennit/Bookmarks.sys.mjs");
  const { DayRules } = ChromeUtils.importESModule("resource:///modules/sennit/DayRules.sys.mjs");
  const { HomeRules } = ChromeUtils.importESModule("resource:///modules/sennit/HomeRules.sys.mjs");
  const { Spaces } = ChromeUtils.importESModule("resource:///modules/sennit/Spaces.sys.mjs");
  const { LibraryRules } = ChromeUtils.importESModule("resource:///modules/sennit/LibraryRules.sys.mjs");
  const { OpenInTabsUtils } = ChromeUtils.importESModule("moz-src:///browser/components/tabbrowser/OpenInTabsUtils.sys.mjs");
  const { h, home, icon, library, once, spaces } = gSennit;
  const { button, choice, drops, tick } = gSennit.controls;
  const { count, cut, empty, format, list, row, siteIcon, firstDay } = gSennit.cardParts;
  const { store } = library;

  // What the cards read. Each list is read when a card first needs it, and again after every change.

  const lists = new Map();
  let stops = null;

  const load = async kind => {
    const entry = { rows: lists.get(kind)?.rows };
    lists.set(kind, entry);
    const rows = await (kind == "bookmark" ? Bookmarks.list() : store.list(kind)).catch(error => {
      gSennit.say("Your library could not be read, so some cards stay empty");
      entry.failed = true;
      home.refresh();
      throw error;
    });
    if (lists.get(kind) == entry && !window.closed) {
      entry.rows = rows;
      home.refresh();
    }
  };

  const start = () => {
    const heard = ({ kind } = {}) => [...lists.keys()].filter(k => !kind || k == kind).forEach(load);
    stops = [store.listen(heard), Bookmarks.listen(() => heard({ kind: "bookmark" }))];
    window.addEventListener(
      "unload",
      () => {
        stops.forEach(stop => stop());
        home.boxes.forEach(box => box.pad?.close());
      },
      { once: true }
    );
  };

  /** The records of a kind in the person's order. Undefined until they are read, which draws the cards again. */
  const read = kind => {
    if (!stops) {
      start();
    }
    if (!lists.has(kind)) {
      if (kind == "bookmark") {
        Bookmarks.start();
      }
      load(kind);
    }
    return lists.get(kind).rows;
  };

  const tried = change => library.tried(change);

  const shownDay = day => new Date(`${day}T12:00`);
  const dueText = (day, now) => {
    const days = HomeRules.daysUntil(day, now);
    const near = { "-1": "Yesterday", 0: "Today", 1: "Tomorrow" }[days];
    const sameYear = shownDay(day).getFullYear() == now.getFullYear();
    const date = format(shownDay(day), { day: "numeric", month: "long", year: sameYear ? undefined : "numeric" });
    return near ?? (days < 0 ? `Overdue since ${date}` : days < 7 ? format(shownDay(day), { weekday: "long" }) : date);
  };

  gSennit.dayText = day => dueText(day, new Date());

  const tool = (key, picture, label, act) =>
    h("button", { type: "button", class: "plain tool", "data-key": key, title: label, "aria-label": label, onclick: act }, icon(picture));

  /** The line at the end of a card that adds something. It stays the same element, so typing is never lost. */
  const adder = (box, label, add) => {
    box.adder ??= (() => {
      const field = h("input", { class: "sennit-field", "data-key": "add", "aria-label": label, placeholder: label, autocomplete: "off", maxlength: 500 });
      const submit = async event => {
        event.preventDefault();
        const title = field.value.trim();
        if (title) {
          field.value = "";
          if (!(await tried(add(title)))) {
            field.value ||= title;
          }
        }
      };
      return h("form", { class: "adder", onsubmit: submit }, field);
    })();
    return box.adder;
  };

  /**
   * A small window to change a record, or to make one.
   *
   * @param {Element} opener
   * @param {object} what
   * @param {string} what.label its name
   * @param {object} [what.record] what the fields start with
   * @param {string} [what.date] the name of the field for a day, for records that have one
   * @param {boolean} [what.needsDate]
   * @param {Function} what.save gets { title, date }, saves it and tells the person
   * @param {Function} [what.remove] deletes the record and tells the person
   * @param {Function} [what.more] gives more buttons. It gets a function that closes the window and then acts.
   */
  const ask = (opener, { label, record, date, needsDate, save, remove, more = () => [] }) =>
    home.popup(label, opener, menu => {
      const leave = act => () => (menu.hidePopover(), act());
      const title = h("input", { class: "sennit-field", "data-key": "title", value: record?.title ?? "", maxlength: 500, autocomplete: "off", dir: "auto" });
      const day = date && h("input", { class: "sennit-field", type: "date", "data-key": "date", value: record?.due ?? record?.date ?? "", max: "9999-12-31" });
      const problem = h("p", { role: "status", class: "small" });
      const submit = event => {
        event.preventDefault();
        const missing = !title.value.trim() ? title : needsDate && !day.value ? day : null;
        if (missing) {
          problem.textContent = missing == title ? "Write a name first." : "Choose a day first.";
          missing.focus();
          return;
        }
        leave(() => save({ title: title.value.trim(), date: day?.value || undefined }))();
      };
      menu.replaceChildren(
        h("h2", {}, label),
        h(
          "form",
          { onsubmit: submit },
          h("label", {}, h("span", {}, "Name"), title),
          ...(day ? [h("label", {}, h("span", {}, date), day)] : []),
          problem,
          h("div", { class: "pairs" }, ...more(leave)),
          h(
            "div",
            { class: "sennit-row" },
            h("button", { class: "sennit-button main", "data-key": "save" }, record ? "Save changes" : "Add"),
            remove && button("delete", "Delete", leave(remove), { class: "sennit-button danger" })
          )
        )
      );
    });

  const remove = (record, what) => library.did(`Deleted ${what}`, store.remove(record));

  /** Lets this card show another record. */
  const choose = (id, record) => home.change(({ cards }) => cards.filter(card => card.id == id).forEach(card => (card.record = record)));

  // Tasks

  /** The open tasks, and those finished today. */
  const tasksOf = card => {
    const today = HomeRules.isoDay(new Date());
    return read("task")?.filter(
      task =>
        (!card.here || task.space == spaces.now.id) &&
        (task.state == "open" || (task.state == "done" && HomeRules.isoDay(new Date(task.changed)) == today))
    );
  };

  const finish = (task, done) => {
    const change = store.change(task, { state: done ? "done" : "open" });
    return done ? library.did("Task done", change) : tried(change);
  };

  const changeTask = (task, shown, opener) => {
    const at = shown.indexOf(task);
    const move = before => tried(store.move(task, before));
    ask(opener, {
      label: "Change task",
      record: task,
      date: "Due",
      save: ({ title, date }) => library.did("Changed the task", store.change(task, { title, due: date })),
      remove: () => remove(task, "the task"),
      more: leave => [
        task.state == "open" && button("remind", "Remind me", leave(() => gSennit.remind.task(task, opener))),
        task.state == "open" && button("focus", "Focus on this", leave(() => gSennit.focus.open(task))),
        button("up", "Move up", leave(() => move(shown[at - 1].id)), { disabled: !at }),
        button("down", "Move down", leave(() => move(shown[at + 2]?.id ?? null)), { disabled: at == shown.length - 1 }),
      ],
    });
  };

  const taskRow = (task, due, shown) =>
    h(
      "div",
      { class: "task" },
      h(
        "label",
        {},
        h("input", { type: "checkbox", "data-key": `done-${task.id}`, checked: task.state == "done", onchange: event => finish(task, event.target.checked) }),
        h("span", {}, h("span", { class: "title", dir: "auto" }, task.title), due && h("span", { class: "due small muted" }, due), task.remind && h("span", { class: "due at small muted" }, icon("bell", 14), gSennit.remind.text(task.remind)))
      ),
      tool(`task-${task.id}`, "dots", `Change ${task.title}`, event => changeTask(task, shown, event.currentTarget))
    );

  // Notes

  const noteName = note => note.title || note.text.split("\n").find(line => line.trim())?.trim() || "Empty note";

  const SAYS = {
    failed: "Not saved yet. Your text stays here, and Sennit tries again.",
    apart: "Also changed in another window. Both versions are kept.",
  };

  /** The place to write in one Notes card. It holds one draft of the Library and is never drawn again. */
  class Pad {
    #box;
    #all;
    #draft = null;
    #fresh = false; // An empty page, or words that are not in the Library yet.
    #adding = false;
    #closed = false;
    #wanted = null; // The note that is on its way.

    /** @param {Function} [all] shows the other notes, where the box is no card of Home */
    constructor(box, all) {
      this.#box = box;
      this.#all = all;
      this.field = h("textarea", { "data-key": "note", "aria-label": "Note", placeholder: "Write a note", dir: "auto", maxlength: LibraryRules.longestNote, oninput: () => this.#type(), onblur: () => this.#leave(), onkeydown: event => this.#key(event) });
      this.status = h("span", { class: "small muted", role: "status" });
      this.parts = [
        this.field,
        h(
          "div",
          { class: "under" },
          this.status,
          tool("new", "pencil", "New note", () => this.begin()),
          tool("all", "notes", "All notes", event => (this.#all ? this.#all() : allNotes(this, event.currentTarget)))
        ),
      ];
    }

    /** Shows this note, unless that would take away what a person is writing. */
    async show(id) {
      const now = this.#draft?.note.id ?? "";
      // A note that was just made is not in the list yet, so the draft knows better than the list.
      // A window that splits off its own copy points the shared card to it. That never changes the note under a cursor.
      const holds = now && (now == this.#box.card.record || document.activeElement == this.field) && this.#draft.state != "gone";
      if (this.#fresh || this.#adding || id == now || id == this.#wanted || holds) {
        return;
      }
      this.#letGo();
      this.#wanted = id || null;
      if (!id) {
        return;
      }
      this.field.readOnly = true;
      const draft = await tried(store.edit(id, () => this.#changed()));
      if (this.#wanted != id || this.#closed) {
        draft?.close();
        return;
      }
      this.#wanted = null;
      this.field.readOnly = false;
      this.#draft = draft;
      this.#changed();
    }

    /** An empty page. */
    begin(text = "") {
      this.#letGo();
      this.#fresh = true;
      this.status.textContent = text;
      this.field.focus();
    }

    /** The note this place shows. A card without one of its own takes the pinned or the newest. */
    get #own() {
      const { card } = this.#box;
      return this.#all ? card.record : gSennit.cards.notes.read(card).id;
    }

    get #isUnused() {
      return this.#fresh && !this.#adding && !this.field.value;
    }

    /** Escape gives an unused page back first. The next one goes on as everywhere on Home. */
    #key(event) {
      if (event.key == "Escape" && this.#isUnused && this.#own) {
        event.preventDefault();
        event.stopPropagation();
        this.#leave();
      }
    }

    /** After writing, the card shows its own note again, also if the page stayed empty or another window chose one. */
    #leave() {
      if (this.#isUnused) {
        this.#fresh = false;
        this.status.textContent = "";
      }
      if (!this.#closed) {
        this.show(this.#own);
      }
    }

    choose(id) {
      this.#fresh = false;
      this.#letGo();
      choose(this.#box.card.id, id);
      this.show(id);
    }

    close() {
      this.#closed = true;
      this.#draft?.close();
    }

    #letGo() {
      this.#draft?.close();
      this.#draft = null;
      this.#wanted = null;
      this.field.readOnly = false;
      this.field.value = this.status.textContent = "";
    }

    #type() {
      if (this.#draft) {
        this.#draft.set(this.field.value);
      } else if (!this.#adding) {
        this.#add();
      }
    }

    async #add() {
      this.#adding = this.#fresh = true;
      try {
        const { record } = await store.add("note", { text: this.field.value, space: spaces.now.id });
        this.#draft = await store.edit(record.id, () => this.#changed());
        this.#draft.set(this.field.value); // What was typed meanwhile.
      } catch (error) {
        this.status.textContent = library.explain(error);
      }
      this.#adding = false;
      if (this.#draft) {
        this.#fresh = false;
        this.#closed ? this.#draft.close() : this.#follow();
      }
    }

    /** The card goes on with the note that is being written. */
    #follow() {
      const { id } = this.#draft.note;
      if (this.#box.card.record != id) {
        this.#all ? (this.#box.card.record = id) : choose(this.#box.card.id, id);
      }
    }

    #changed() {
      if (!this.#draft) {
        return;
      }
      const { text, state } = this.#draft;
      if (state == "gone") {
        // Someone who is writing goes on with an empty page, and never in another note by surprise.
        if (this.#all) {
          this.#box.card.record = "";
        }
        document.activeElement == this.field ? this.begin("This note was deleted.") : this.show(this.#own);
        return;
      }
      if (this.field.value != text) {
        this.field.value = text;
      }
      this.status.textContent = SAYS[state] ?? (text.length >= LibraryRules.longestNote ? "This note is full. What comes after is not in it." : "");
      if (state == "apart") {
        this.#follow();
      }
    }
  }

  gSennit.notePad = (box, all) => new Pad(box, all);

  const allNotes = (pad, opener) =>
    home.popup("All notes", opener, menu => {
      const found = h("div", { class: "scroll" });
      const search = h("input", { class: "sennit-field", "aria-label": "Search your notes", placeholder: "Search your notes", oninput: () => draw() });
      const leave = act => () => (menu.hidePopover(), act());
      const pin = async note => {
        await tried(store.change(note, { pinned: !note.pinned }));
        await draw();
        found.querySelector(`[data-key="pin-${note.id}"]`)?.focus();
      };
      let turn = 0;
      const draw = async () => {
        const mine = ++turn;
        const words = search.value;
        const notes = await store.list("note", { search: words });
        if (mine != turn) {
          return;
        }
        notes.sort((a, b) => !!b.pinned - !!a.pinned);
        found.replaceChildren(
          ...notes.map(note =>
            h(
              "div",
              { class: "line" },
              row(`note-${note.id}`, icon("notes"), leave(() => pad.choose(note.id)), cut(noteName(note))),
              button(`pin-${note.id}`, note.pinned ? "Unpin" : "Pin", () => pin(note), { "aria-label": `${note.pinned ? "Unpin" : "Pin"} ${noteName(note)}` }),
              button(`delete-${note.id}`, "Delete", leave(() => remove(note, "the note")), { "aria-label": `Delete ${noteName(note)}` })
            )
          ),
          ...(notes.length ? [] : [empty(words.trim() ? "No note has these words." : "No notes yet.")])
        );
      };
      menu.replaceChildren(h("h2", {}, "All notes"), search, found);
      return draw();
    });

  // Countdown

  const chosenDate = card => {
    const dates = read("countdown");
    return dates?.find(date => date.id == card.record) ?? dates?.[0];
  };

  const newDate = (id, opener) =>
    ask(opener, {
      label: "New countdown",
      date: "Day",
      needsDate: true,
      save: async fields => {
        const made = await tried(store.add("countdown", fields));
        if (made) {
          choose(id, made.record.id);
        }
      },
    });

  const changeDate = (date, opener) =>
    ask(opener, {
      label: "Change countdown",
      record: date,
      date: "Day",
      needsDate: true,
      save: fields => library.did("Changed the countdown", store.change(date, fields)),
      remove: () => remove(date, "the countdown"),
    });

  // Habits

  let marked = Promise.resolve();

  /** One after the other, so that a second day marked before the card is drawn again joins the first. */
  const mark = (shown, day) => {
    const isOff = shown.days.includes(day);
    const change = async () => {
      const habit = (await store.get(shown.id)) ?? shown;
      const others = habit.days.filter(d => d != day);
      return store.change(habit, { days: isOff ? others : [...others, day] });
    };
    return (marked = marked.catch(() => {}).then(() => tried(change())));
  };

  const changeHabit = (habit, opener) =>
    ask(opener, {
      label: "Change habit",
      record: habit,
      save: ({ title }) => library.did("Changed the habit", store.change(habit, { title })),
      remove: () => remove(habit, "the habit"),
    });

  // Shortcuts are bookmarks in a collection, so they are listed, exported and cleared with the others.

  const shortcutsOf = card => card.record || home.saved.cards.find(c => c.kind == "sites" && c.record)?.record;

  /** Goes to the page if it is open in this Space with its own login, or opens it. */
  const visit = guid => {
    const page = read("bookmark").find(b => b.guid == guid);
    const container = gSennit.bookmarks.loginsOf(page);
    const open = gBrowser.visibleTabs.find(tab => tab.linkedBrowser.currentURI.spec == page.url && tab.userContextId == container);
    if (open) {
      gBrowser.selectedTab = open;
    } else {
      gSennit.bookmarks.openAt(page, "tab");
    }
  };

  const site = ({ guid, url, title }) => row(guid, siteIcon(url), () => visit(guid), cut(title || url));

  const without = async (url, collection) => {
    const bookmark = await Bookmarks.find(url);
    return Bookmarks.change(bookmark, { collections: bookmark.collections.filter(id => id != collection) });
  };

  home.addShortcut = async tab => {
    const page = gSennit.pickUp.pageOf(tab);
    const add = async () => {
      const there = home.saved.cards.filter(card => card.kind == "sites").map(shortcutsOf).find(Boolean);
      const made = there && (await store.get(there)) ? null : (await store.add("collection", { title: "Shortcuts" })).record;
      const collection = made?.id ?? there;
      const { bookmark, existed } = await Bookmarks.save({ ...page, space: spaces.now.id });
      const changed = await Bookmarks.change(bookmark, { collections: [...new Set([...bookmark.collections, collection])] });
      let back = null;
      if (made) {
        back = home.change(({ cards }) => {
          let card = cards.find(c => c.kind == "sites");
          if (!card) {
            cards.push((card = HomeRules.makeCard("sites")));
          }
          card.record = collection;
        });
      }
      const undo = async () => {
        back?.();
        const result = existed ? await changed.undo() : await Bookmarks.remove(await Bookmarks.find(page.url));
        if (made) {
          await store.remove(made);
        }
        return result;
      };
      return { undo };
    };
    return library.did("Added to Shortcuts on Home", add());
  };

  // Pick up here

  /** The open next steps of a Space, the latest first. Those of a deleted Space are in every one, so none is lost. */
  const stepsOf = space => {
    const known = id => id == space || !Spaces.all.some(s => s.id == id);
    return read("step")?.filter(step => step.state == "open" && known(step.space)).sort((a, b) => b.created - a.created);
  };
  const turned = new Map(); // Which one of them a Space shows. Not saved, so the latest is first again next time.

  gSennit.nextStep = space => stepsOf(space)?.[0]?.text ?? "";

  const savedText = (created, now) => {
    const day = new Date(created);
    const days = HomeRules.daysUntil(HomeRules.isoDay(day), now);
    const year = day.getFullYear() == now.getFullYear() ? undefined : "numeric";
    return days == 0 ? "Saved today" : days == -1 ? "Saved yesterday" : `Saved on ${format(day, { day: "numeric", month: "long", year })}`;
  };

  /** Shows the pages that are open in this Space already with the same login, opens the others beside them, and brings the note of the step. */
  const pickUp = (step, pages) => {
    const lost = pages.filter(gSennit.bookmarks.isLost);
    if (lost.length) {
      spaces.askWhere(lost, found => pickUp(step, pages.map(page => found.find(({ guid }) => guid == page.guid) ?? page)));
      return;
    }
    const all = pages.map(({ url, ...page }) => ({ url, userContextId: gSennit.bookmarks.loginsOf(page) }));
    const find = ({ url, userContextId }) => gBrowser.visibleTabs.find(tab => tab.linkedBrowser.currentURI.spec == url && tab.userContextId == userContextId);
    if (OpenInTabsUtils.confirmOpenInTabs(all.filter(page => !find(page)).length, window)) {
      const tabs = all.map(page => find(page) ?? gBrowser.addTrustedTab(page.url, { userContextId: page.userContextId }));
      gBrowser.selectedTab = tabs[0];
      gSennit.note.start(step, pages, tabs);
    }
  };

  Object.assign(gSennit.cards, {
    next: {
      icon: "pick-up",
      every: () => "minute",
      isEmpty() {
        const steps = stepsOf(spaces.now.id);
        const known = steps && (!steps.length || read("bookmark"));
        return known ? !steps.length : ["step", "bookmark"].some(kind => lists.get(kind)?.failed) || null;
      },
      read() {
        const steps = stepsOf(spaces.now.id);
        const marks = read("bookmark");
        if (!steps?.length || !marks) {
          return null;
        }
        const step = steps[(turned.get(spaces.now.id) ?? 0) % steps.length];
        const pages = step.bookmarks.map(id => marks.find(mark => mark.id == id)).filter(Boolean);
        return { step, pages, others: steps.length - 1, when: savedText(step.created, new Date()) };
      },
      draw(card, shown, box) {
        box.when ??= h("span", { class: "muted small" });
        box.element.querySelector("header h3").after(box.when);
        box.when.textContent = shown?.when ?? "";
        if (!shown) {
          return [empty("The next step you save in this Space stands here.")];
        }
        const { step, pages, others } = shown;
        const drawn = card.style == "page" && pages.length > 0;
        const words = h("p", { class: `statement${step.text.length > 160 ? " long" : ""}`, dir: "auto", tabindex: step.text.length > 160 ? 0 : null }, step.text);
        const open = { 1: "Open the page", 2: "Open both pages" }[pages.length] ?? `Open all ${pages.length} pages`;
        const done = () => library.did("Marked done. The pages stay in your bookmarks.", store.change(step, { state: "done" }));
        const turn = () => {
          turned.set(spaces.now.id, (turned.get(spaces.now.id) ?? 0) + 1);
          home.refresh();
        };
        return [
          h("div", { class: drawn ? "sennit-path" : "" }, drawn && gSennit.pickUp.line(pages.length), ...(drawn ? pages.map(gSennit.pickUp.source) : []), words),
          h(
            "div",
            { class: `sennit-row${drawn ? " beside" : ""}` },
            pages.length > 0 && button("open", open, () => pickUp(step, pages), { class: "sennit-button main" }),
            button("done", "Mark done", once(done)),
            others > 0 && button("turn", `Show another (${others})`, turn)
          ),
        ];
      },
    },

    tasks: {
      icon: "list-check",
      every: () => "minute",
      read(card) {
        const now = new Date();
        const tasks = tasksOf(card);
        return tasks && { tasks, due: Object.fromEntries(tasks.filter(t => t.due).map(t => [t.due, dueText(t.due, now)])) };
      },
      draw(card, shown, box) {
        if (!shown) {
          return [];
        }
        const { tasks, due } = shown;
        const add = adder(box, "Add a task", title => store.add("task", { title, space: spaces.now.id }));
        const open = tasks.filter(task => task.state == "open");
        if (!tasks.length || (card.style == "one" && !open.length)) {
          return [empty(tasks.length ? "Every task is done." : "No tasks yet."), add];
        }
        if (card.style == "one") {
          const rest = open.length - 1;
          return [
            h("p", { class: "big", dir: "auto" }, open[0].title),
            h(
              "div",
              { class: "sennit-row" },
              button("did", "Done", once(() => finish(open[0], true))),
              h("span", { class: "muted" }, rest ? count(rest, "more task", "more tasks") : "The last one")
            ),
          ];
        }
        if (card.style == "list") {
          return [list(...tasks.map(task => taskRow(task, due[task.due], tasks))), add];
        }
        const days = Map.groupBy(tasks, task => task.due ?? "");
        const order = [...days.keys()].sort((a, b) => !a - !b || (a < b ? -1 : 1));
        return [
          list(...order.flatMap(day => [h("h4", { class: "small muted" }, due[day] ?? "Any time"), ...days.get(day).map(task => taskRow(task, "", tasks))])),
          add,
        ];
      },
    },

    notes: {
      icon: "pencil",
      read(card) {
        const notes = read("note");
        const shown = notes?.find(note => note.id == card.record) ?? notes?.find(note => note.pinned) ?? notes?.[0];
        return notes && { id: shown?.id ?? "" };
      },
      draw(card, note, box) {
        if (!note) {
          return [];
        }
        box.pad ??= new Pad(box);
        box.pad.field.className = `sennit-field ${card.style}`;
        box.pad.show(note.id);
        return box.pad.parts;
      },
    },

    today: {
      icon: "calendar-time",
      every: () => "minute",
      read() {
        const [blocks, tasks] = [read("block"), read("task")];
        if (!blocks || !tasks) {
          return null;
        }
        const now = new Date();
        const today = HomeRules.isoDay(now);
        const minute = now.getHours() * 60 + now.getMinutes();
        const clock = at => gSennit.timeText(new Date(2027, 0, 1, 0, at));
        const isOpen = ({ state }) => state == "open";
        const plan = DayRules.on(blocks.filter(isOpen), today)
          .sort((a, b) => a.from - b.from || a.to - b.to)
          .map(({ id, title, from, to, late, space }) => ({
            id,
            title,
            time: late ? `Until ${clock(to)}` : clock(from),
            span: late ? `Until ${clock(to)}` : `${clock(from)} to ${clock(to)}`,
            until: clock(to),
            color: Spaces.all.find(one => one.id == space)?.color ?? spaces.now.color,
            when: to <= minute ? "past" : from <= minute ? "now" : "",
          }));
        return { plan, due: tasks.filter(task => isOpen(task) && task.due && task.due <= today) };
      },
      draw(card, shown) {
        if (!shown) {
          return [];
        }
        const { plan, due } = shown;
        const open = () => gSennit.day.open();
        const left = plan.filter(({ when }) => when != "past");
        const tasks = due.length > 0 && h("p", { class: "small muted" }, count(due.length, "task is due", "tasks are due"));
        if (card.style == "next" ? !left.length : !plan.length) {
          return [empty(plan.length ? "Nothing more today." : "Nothing planned today."), tasks, h("div", { class: "sennit-row" }, button("plan", "Your day", open))];
        }
        if (card.style == "next") {
          const [one] = left;
          return [
            h("p", { class: "big num" }, one.when ? "Now" : one.time),
            row("next", "", open, cut(one.title), h("span", { class: "small muted" }, one.when ? `until ${one.until}` : left.length > 1 ? count(left.length - 1, "more", "more") : "")),
            tasks,
          ];
        }
        const isBlocks = card.style == "blocks";
        return [
          list(
            ...plan.map(one =>
              h(
                "button",
                { class: `plain row ${one.when}`, "data-key": `plan-${one.id}`, "aria-current": one.when == "now" && "time", style: isBlocks && `--mark: var(--sennit-mark-${one.color})`, onclick: open },
                ...(isBlocks ? [cut(one.title), h("span", { class: "small muted num" }, one.span)] : [h("span", { class: "muted num" }, one.time), cut(one.title)])
              )
            )
          ),
          tasks,
        ];
      },
    },

    until: {
      icon: "flag",
      every: () => "minute",
      read(card) {
        const date = chosenDate(card);
        const now = new Date();
        const start = date && HomeRules.isoDay(new Date(date.created));
        return (
          read("countdown") && {
            date,
            days: date && HomeRules.daysUntil(date.date, now),
            all: date && HomeRules.daysUntil(date.date, new Date(`${start}T12:00`)),
          }
        );
      },
      draw(card, shown) {
        if (!shown) {
          return [];
        }
        const { date, days, all } = shown;
        if (!date) {
          return [empty("No date chosen."), h("div", { class: "sennit-row" }, button("new", "Choose a date", event => newDate(card.id, event.currentTarget)))];
        }
        const passed = all > 0 ? Math.max(0, Math.min(100, Math.round((1 - days / all) * 100))) : 100;
        return [
          h("p", { class: "big num" }, days > 0 ? count(days, "day", "days") : days ? count(-days, "day ago", "days ago") : "Today"),
          card.style == "bar" &&
            h("div", { class: "gauge", role: "progressbar", "aria-label": "Time passed", "aria-valuenow": passed }, h("span", { style: `width: ${passed}%` })),
          h(
            "button",
            { class: "plain row", "data-key": "change", "aria-label": `Change ${date.title}`, onclick: event => changeDate(date, event.currentTarget) },
            cut(date.title, "muted")
          ),
        ];
      },
    },

    habits: {
      icon: "checks",
      every: () => "minute",
      read(card) {
        const now = new Date();
        const today = HomeRules.isoDay(now);
        const week = HomeRules.month(now, firstDay(), true).slice(0, 7);
        return read("habit")?.map(habit => ({
          habit,
          today,
          streak: HomeRules.streak(habit.days, now),
          week: card.style == "week" && week.map(day => [HomeRules.isoDay(day), format(day, { weekday: "long" })]),
        }));
      },
      draw(card, habits, box) {
        if (!habits) {
          return [];
        }
        const line = ({ habit, week, today, streak }) => {
          const done = day => habit.days.includes(day);
          return h(
            "div",
            { class: "habit" },
            h("button", { class: "plain name", "data-key": `habit-${habit.id}`, "aria-label": `Change ${habit.title}`, onclick: event => changeHabit(habit, event.currentTarget) }, cut(habit.title)),
            ...(week
              ? [
                  h(
                    "span",
                    { class: "week" },
                    ...week.map(([day, name]) =>
                      h("button", {
                        class: "plain",
                        "data-key": `${day}-${habit.id}`,
                        title: name,
                        "aria-label": `${habit.title}, ${name}`,
                        "aria-pressed": String(done(day)),
                        ...(day == today && { "aria-current": "date" }),
                        disabled: day > today,
                        onclick: () => mark(habit, day),
                      })
                    )
                  ),
                ]
              : [
                  h("b", { class: "num" }, count(streak, "day", "days")),
                  button(`today-${habit.id}`, done(today) ? "Done today" : "Mark today", () => mark(habit, today), { "aria-pressed": String(done(today)) }),
                ])
          );
        };
        const add = adder(box, "Add a habit", title => store.add("habit", { title, days: [] }));
        return [habits.length ? h("div", { class: `scroll habits ${card.style == "row" ? "streaks" : ""}` }, ...habits.map(line)) : empty("No habit yet."), add];
      },
    },

    sites: {
      icon: "layout-grid",
      read(card) {
        const id = shortcutsOf(card);
        return read("bookmark")
          ?.filter(b => id && b.collections.includes(id))
          .sort((a, b) => a.added - b.added) // A new one comes last, so the others keep their places.
          .map(({ guid, url, title }) => ({ guid, url, title }));
      },
      draw(card, sites) {
        if (!sites) {
          return [];
        }
        if (!sites.length) {
          return [empty("Right-click a tab to add it here.")];
        }
        const small = ({ guid, url, title }) =>
          h("button", { class: "plain", "data-key": guid, title: title || url, "aria-label": title || url, onclick: () => visit(guid) }, siteIcon(url));
        return card.style == "names" ? [list(...sites.map(site))] : [h("div", { class: "scroll sites" }, ...sites.map(small))];
      },
    },

    reading: {
      icon: "book-2",
      read: () => read("bookmark")?.filter(b => b.unread).map(({ guid, url, title }) => ({ guid, url, title })),
      draw(card, pages) {
        if (!pages) {
          return [];
        }
        const [first] = pages;
        if (!first) {
          return [empty("Nothing to read.")];
        }
        const done = page =>
          library.did("Marked as read", Bookmarks.find(page.url).then(bookmark => Bookmarks.change(bookmark, { unread: false })));
        if (card.style == "one") {
          return [
            h("p", { class: "big", dir: "auto" }, first.title || first.url),
            h(
              "div",
              { class: "sennit-row" },
              button("read", "Read now", () => visit(first.guid)),
              button("done", "Mark as read", once(() => done(first))),
              pages.length > 1 && h("span", { class: "muted" }, `${pages.length - 1} more`)
            ),
          ];
        }
        return [
          list(...pages.map(page => h("div", { class: "line" }, site(page), tool(`done-${page.guid}`, "checks", `Mark ${page.title || page.url} as read`, once(() => done(page)))))),
        ];
      },
    },
  });

  Object.assign(home.extras, {
    tasks: (card, set) => [tick("here", "Only tasks of this Space", card.here, on => set("here", on))],

    until(card, set) {
      const dates = read("countdown") ?? [];
      const now = chosenDate(card)?.id;
      return [
        dates.length > 1 && choice("record", "Counts down to", dates.map(date => [date.id, date.title]), now, id => set("record", id)),
        button("new-date", "New countdown", () => {
          home.menu.hidePopover();
          newDate(card.id, home.boxes.get(card.id).sizer);
        }),
      ];
    },

    sites(card) {
      const sites = gSennit.cards.sites.read(card) ?? [];
      if (!sites.length) {
        return [];
      }
      return [
        drops("Shortcuts", sites.map(({ guid, url, title }) => [guid, title || url, () => {
          home.menu.hidePopover();
          library.did("Removed the shortcut. Its bookmark stays", without(url, shortcutsOf(card)));
        }])),
      ];
    },
  });

  /** One more entry in Firefox's menu of a tab. */
  home.addShortcutItem = () => {
    const menu = document.getElementById("tabContextMenu");
    const entry = document.createXULElement("menuitem");
    entry.id = "sennit-add-shortcut";
    entry.setAttribute("label", "Add to shortcuts on Home");
    entry.addEventListener("command", () => home.addShortcut(TabContextMenu.contextTab));
    document.getElementById("context_unpinTab").after(entry);
    menu.addEventListener("popupshowing", event => {
      if (event.target == menu) {
        entry.hidden = !gSennit.pickUp.pageOf(TabContextMenu.contextTab);
      }
    });
  };
}
