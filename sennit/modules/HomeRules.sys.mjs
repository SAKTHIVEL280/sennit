/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/** The rules of Home (docs/home.md): when it appears, which cards exist and where they stand. No browser
    objects, so Node can test them. Cards show records of the Library and never hold them. */

import { PAINTS, PATTERNS } from "./Paint.sys.mjs";

/** Home has eight columns in every window that is wide enough for them. */
const WIDE = 8;

/** Every card. The first style is the usual one, `min` is the smallest width and height that works. */
const CARDS = {
  next: {
    name: "Pick up here",
    about: "The next step you saved in this Space",
    styles: { page: "With its pages", words: "Only the words" },
    w: 6,
    h: 3,
    min: [3, 2],
  },
  clock: { name: "Clock", about: "Time and date", styles: { digits: "Digits", dial: "Dial", words: "Words" }, h: 1, min: [2, 1] },
  tasks: { name: "Tasks", about: "What you want to get done", styles: { list: "List", one: "One at a time", days: "By day" }, w: 4, h: 3 },
  notes: { name: "Notes", about: "A place to write things down", styles: { plain: "Plain", lined: "Lined", paper: "Colored paper" }, h: 3 },
  timer: { name: "Timer", about: "Counts down and tells you when time is up", styles: { digits: "Digits", ring: "Ring", bar: "Bar" }, h: 3 },
  today: { name: "Today", about: "Your plan for the day", styles: { list: "List", blocks: "Blocks", next: "Only what is next" }, h: 3 },
  month: { name: "Calendar", about: "This month or this week", styles: { month: "Month", week: "Week" }, h: 3 },
  until: { name: "Countdown", about: "Days until something that matters", styles: { number: "Number", bar: "Bar" } },
  zones: { name: "World clock", about: "The time where other people are", styles: { digits: "Digits", day: "Day and night" }, h: 3 },
  sites: { name: "Shortcuts", about: "Sites you choose", styles: { icons: "Icons", names: "Names" } },
  reading: { name: "Reading list", about: "Pages you saved to read", styles: { list: "List", one: "One at a time" } },
  calc: { name: "Calculator", about: "Works while you type", styles: { line: "One line", keys: "With keys" }, h: 3 },
  spaces: { name: "Other Spaces", about: "What is waiting in your other Spaces", styles: { steps: "With next steps", names: "Names" }, w: 4 },
  closed: { name: "Recently closed", about: "Tabs you closed", styles: { list: "List" } },
  habits: { name: "Habits", about: "Mark the days you did it", styles: { week: "This week", row: "Days in a row" }, w: 4, h: 3, min: [3, 2] },
};

const FRAMES = { auto: "Like the design", plain: "None", line: "Outline", fill: "Gray", color: "Color", solid: "Solid" };

/** Three designs of Home. Each says what a card stands on unless the person chose something else for it. */
const DESIGNS = {
  tiles: { name: "Tiles", about: "Every card is a tile of its own.", frame: "solid", gap: { little: 8, "": 16, much: 32 } },
  open: { name: "Open", about: "No boxes. Size and room show what matters.", frame: "plain", gap: { little: 16, "": 28, much: 48 } },
  joined: { name: "Joined", about: "Cards that touch grow together into one sheet.", frame: "solid", gap: { little: 3, "": 3, much: 3 } },
};

/** The look of Home. The first value of each choice is the plain one. */
const LOOKS = {
  design: Object.keys(DESIGNS),
  mode: ["plain", "own", "picture"], // "space" until 25 December 2026. It is the plain one now.
  shape: ["line", "round"],
  pattern: Object.keys(PATTERNS),
  ink: [9, 5, 16],
  face: ["", "ui", "serif", "mono"],
  scale: [1, 1.25, 1.5],
  gap: ["", "little", "much"],
  width: ["", "narrow"],
  fill: ["", "grow"],
  names: [true, false],
};

const isObject = value => !!value && typeof value == "object" && !Array.isArray(value);
const isColor = value => typeof value == "string" && /^#[0-9a-f]{6}$/i.test(value);
const has = (all, name) => typeof name == "string" && Object.hasOwn(all, name); // ["clock"] would read as "clock".
const between = (value, least, most, usual) =>
  Number.isFinite(value) ? Math.round(Math.min(most, Math.max(least, value))) : usual;

const meets = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const inOrder = (a, b) => a.y - b.y || a.x - b.x;

const makeCard = (kind, saved = {}) => {
  const { styles, w = 2, h = 2, min = [2, 2] } = CARDS[kind];
  const card = {
    id: typeof saved.id == "string" ? saved.id.slice(0, 64) : "",
    kind,
    style: has(styles, saved.style) ? saved.style : Object.keys(styles)[0],
    w: between(saved.w, min[0], WIDE, w),
    h: between(saved.h, min[1], WIDE, h),
    frame: has(FRAMES, saved.frame) ? saved.frame : "auto",
    tint: isColor(saved.tint) ? saved.tint : "",
  };
  if (Number.isFinite(saved.x) && Number.isFinite(saved.y)) {
    card.x = between(saved.x, 0, WIDE - card.w); // Else settle() finds it a place.
    card.y = between(saved.y, 0, 999);
  }
  if (kind == "clock") {
    card.hours = [12, 24].includes(saved.hours) ? saved.hours : 0; // 0 follows Windows.
    card.seconds = saved.seconds === true;
  }
  if (["notes", "until", "sites"].includes(kind)) {
    // Which note, countdown or collection it shows. Without one it shows the first there is.
    card.record = typeof saved.record == "string" && /^[\w-]{1,64}$/.test(saved.record) ? saved.record : "";
  }
  if (kind == "tasks") {
    card.here = saved.here === true; // Only the tasks of this Space.
  }
  if (kind == "timer") {
    // Lengths with a name of their own. A day is the most the timer takes.
    const lengths = Array.isArray(saved.lengths) ? saved.lengths : [];
    card.lengths = lengths
      .filter(one => typeof one?.name == "string" && one.name.trim() && Number.isInteger(one.minutes) && one.minutes > 0 && one.minutes <= 1440)
      .map(({ name, minutes }) => ({ name: name.trim().slice(0, 40), minutes }))
      .slice(0, 6);
  }
  if (kind == "zones") {
    const zones = Array.isArray(saved.zones) ? saved.zones : ["Europe/London", "America/New_York", "Asia/Tokyo"];
    card.zones = zones.filter(zone => typeof zone == "string" && zone.length < 64).slice(0, 6);
  }
  return card;
};

const cleanLook = saved => {
  const look = {};
  for (const [name, values] of Object.entries(LOOKS)) {
    look[name] = values.includes(saved?.[name]) ? saved[name] : values[0];
  }
  const colors = Array.isArray(saved?.colors) ? saved.colors.filter(isColor).slice(0, 3) : [];
  look.colors = colors.length ? colors : [PAINTS.sky];
  look.strength = between(saved?.strength, 0, 100, 40);
  look.angle = between(saved?.angle, 0, 345, 160);
  // Only the name of a file in Sennit's own folder, never a path.
  look.picture = typeof saved?.picture == "string" && /^[\w-]+\.\w+$/.test(saved.picture) ? saved.picture : "";
  return look;
};

export const HomeRules = {
  WIDE,
  CARDS,
  FRAMES,
  DESIGNS,
  makeCard,
  cleanLook,

  least(kind) {
    return CARDS[kind].min ?? [2, 2];
  },

  /** Which surface follows an event. The table stands in docs/home.md. */
  outcome(event, { here, elsewhere, private: secret, lastExit, target }) {
    const kind = secret ? "blank" : "local";
    if (event == "new") {
      return `tab-${secret ? "blank" : target}`;
    }
    if (event == "home") {
      if (target == "site" && !secret) {
        return "tab-site";
      }
      return `${here == "empty" ? "empty" : "overlay"}-${kind}`;
    }
    if (here != "empty") {
      return "tabs";
    }
    return event == "closed" && lastExit && !elsewhere ? "exit" : `empty-${kind}`;
  },

  /** What Ctrl+W does to a surface. `stable` is false when something else took its place meanwhile. */
  close(surface, stable) {
    if (!stable) {
      return "cancel";
    }
    const [kind] = surface.split("-");
    return { empty: "stay", overlay: "dismiss" }[kind] ?? "request-close";
  },

  /**
   * Turns whatever was saved into a Home that can be drawn. An empty list of cards is a blank Home and stays one.
   *
   * @param {*} saved
   * @param {Function} [lost] called for each part that cannot be kept
   */
  clean(saved, lost = () => {}) {
    const known = card => {
      const good = isObject(card) && has(CARDS, card.kind);
      if (!good) {
        lost();
      }
      return good;
    };
    if (saved !== undefined && !Array.isArray(saved?.cards)) {
      lost();
    }
    const cards = Array.isArray(saved?.cards)
      ? saved.cards.filter(known).map(c => makeCard(c.kind, c))
      : [
          makeCard("next", { w: 8 }),
          makeCard("clock", { w: 4, h: 2 }),
          makeCard("sites", { w: 4, h: 2 }),
          makeCard("tasks", { h: 4 }),
          makeCard("notes", { w: 4, h: 4 }),
        ];
    const ids = new Set();
    let next = 0;
    for (const card of cards) {
      while (!card.id || ids.has(card.id)) {
        card.id = `card${next++}`;
      }
      ids.add(card.id);
    }
    return { cards, look: cleanLook(saved?.look) };
  },

  /** The other cards, moved up over the rows that only the left out ones had. */
  without(cards, ids) {
    const rest = cards.filter(card => !ids.includes(card.id));
    const rows = card => Array.from({ length: card.h }, (_, i) => card.y + i);
    const used = new Set(rest.flatMap(rows));
    const free = [...new Set(cards.filter(card => ids.includes(card.id)).flatMap(rows))].filter(row => !used.has(row));
    return rest.map(card => ({ ...card, y: card.y - free.filter(row => row < card.y).length }));
  },

  /**
   * Places cards one after another. For windows with fewer than eight columns.
   *
   * @param {number[][]} sizes width and height of each card, in cells
   * @param {number} cols
   * @param {boolean | "wide"} grow true widens and deepens the cards until no cell is empty, "wide" only widens
   * @returns {{x: number, y: number, w: number, h: number}[]}
   */
  pack(sizes, cols, grow = false) {
    const used = [];
    const free = ([x, y, w, h]) => {
      if (x < 0 || y < 0 || x + w > cols) {
        return false;
      }
      for (let row = y; row < y + h; row++) {
        if (used[row]?.slice(x, x + w).includes(true)) {
          return false;
        }
      }
      return true;
    };
    const take = ([x, y, w, h]) => {
      for (let row = y; row < y + h; row++) {
        used[row] ??= Array(cols).fill(false);
        used[row].fill(true, x, x + w);
      }
    };
    let at = 0;
    const out = sizes.map(([wanted, h]) => {
      const w = Math.min(wanted, cols);
      const cell = () => [at % cols, Math.floor(at / cols), w, h];
      while (!free(cell())) {
        at++;
      }
      take(cell());
      const [x, y] = cell();
      return { x, y, w, h };
    });
    return grow ? this.fill(out, cols, grow) : out;
  },

  /** Widens and deepens placed cards until no cell is empty. The other half of pack(). */
  fill(out, cols, grow = true) {
    const rows = Math.max(0, ...out.map(b => b.y + b.h));
    const inside = b => b.x >= 0 && b.y >= 0 && b.x + b.w <= cols && b.y + b.h <= rows;
    // How a card can grow by one strip of cells.
    const ways = [
      b => ({ ...b, w: b.w + 1 }),
      b => ({ ...b, h: b.h + 1 }),
      b => ({ ...b, x: b.x - 1, w: b.w + 1 }),
      b => ({ ...b, y: b.y - 1, h: b.h + 1 }),
    ].slice(0, grow == "wide" ? 1 : 4);
    for (let again = true; again; ) {
      again = false;
      for (const way of ways) {
        for (const box of out) {
          const wanted = way(box);
          if (inside(wanted) && !out.some(other => other != box && meets(wanted, other))) {
            Object.assign(box, wanted);
            again = true;
          }
        }
      }
    }
    // Rarely a hole is ringed by cards that cannot reach it. Cards of one height that only widen fill every row.
    const filled = out.reduce((sum, b) => sum + b.w * b.h, 0) == rows * cols;
    return filled ? out : this.pack(out.map(({ w }) => [w, 3]), cols, "wide");
  },

  /**
   * Gives every card a place of its own on the eight columns. A card that has one keeps it, with the empty cells
   * around it. One without, or on top of another, goes to the first free cells.
   */
  settle(cards) {
    const fresh = cards.find(card => card.kind == "next" && !Number.isInteger(card.x));
    const placed = cards.filter(card => Number.isInteger(card.x));
    if (fresh && placed.length) {
      // The next step goes first and takes the row. What has a place already moves down as far as it must.
      const down = Math.max(0, fresh.h - Math.min(...placed.map(card => card.y)));
      placed.forEach(card => (card.y += down));
      Object.assign(fresh, { x: 0, y: 0, w: WIDE });
    }
    const done = [];
    const free = card => card.x + card.w <= WIDE && !done.some(other => meets(card, other));
    const rest = cards.filter(card => !(Number.isInteger(card.x) && free(card) && done.push(card)));
    let at = 0;
    for (const card of rest) {
      do {
        Object.assign(card, { x: at % WIDE, y: Math.floor(at / WIDE) });
      } while (!free(card) && ++at);
      done.push(card);
    }
    return cards;
  },

  /**
   * Puts one card somewhere, or gives it another size. A card in the way takes the place that became free if it fits
   * there, else it moves down.
   *
   * @param {object[]} cards settled ones
   * @param {string} id
   * @param {object} to any of x, y, w and h
   */
  put(cards, id, to) {
    const card = cards.find(c => c.id == id);
    const { x, y } = card;
    Object.assign(card, to);
    card.x = Math.max(0, Math.min(WIDE - card.w, card.x));
    card.y = Math.max(0, card.y);
    const others = cards.filter(other => other != card);
    if (card.x != x || card.y != y) {
      const other = others.find(o => meets(o, card));
      const there = { ...other, x, y };
      if (other && x + other.w <= WIDE && !cards.some(o => o != other && meets(o, there))) {
        Object.assign(other, { x, y });
      }
    }
    this.spread([card], others);
  },

  /** Moves cards down, from the top, until none stands on another. `first` holds the ones that stay. */
  spread(first, cards) {
    const done = [...first];
    for (const card of cards.toSorted(inOrder)) {
      while (done.some(other => meets(card, other))) {
        card.y++;
      }
      done.push(card);
    }
    return cards;
  },

  /**
   * The corners of each card where another one touches it, as "start-start" and so on. Joined cards are square there.
   *
   * @returns {string[][]}
   */
  joints(places) {
    const taken = (x, y) => places.some(p => x >= p.x && x < p.x + p.w && y >= p.y && y < p.y + p.h);
    return places.map(({ x, y, w, h }) => {
      const [right, low] = [x + w - 1, y + h - 1];
      const corners = { ss: [x, y, -1, -1], se: [right, y, 1, -1], es: [x, low, -1, 1], ee: [right, low, 1, 1] };
      return Object.keys(corners).filter(name => {
        const [cx, cy, dx, dy] = corners[name];
        return taken(cx + dx, cy) || taken(cx, cy + dy);
      });
    });
  },

  /** From top to bottom and from the start of the line to its end, as people read and Tab goes. */
  inOrder,

  /** Adds, subtracts, multiplies and divides. What is typed never runs as code. An empty text means no answer. */
  sum(typed) {
    if (typed.length > 200) {
      return "";
    }
    const signs = { "×": "*", "÷": "/", "−": "-" };
    // Only a comma between thousands is dropped. “1,5” has no answer, because a wrong one would look right.
    const plain = typed.replace(/(?<=\d),(?=\d{3}(?!\d))/g, "").replace(/[×÷−]/g, sign => signs[sign]);
    const parts = plain.match(/\d+\.?\d*|\.\d+|[-+*/()%]|\S/g) ?? [];
    let at = 0;
    const value = () => {
      const part = parts[at++];
      if (part == "-") {
        return -value();
      }
      let number;
      if (part == "(") {
        number = add();
        if (parts[at++] != ")") {
          throw new SyntaxError("no closing bracket");
        }
      } else if (/^[\d.]+$/.test(part ?? "")) {
        number = Number(part);
      } else {
        throw new SyntaxError("not a number");
      }
      if (parts[at] == "%") {
        at++;
        number /= 100;
      }
      return number;
    };
    const times = () => {
      let number = value();
      while (parts[at] == "*" || parts[at] == "/") {
        number = parts[at++] == "*" ? number * value() : number / value();
      }
      return number;
    };
    const add = () => {
      let number = times();
      while (parts[at] == "+" || parts[at] == "-") {
        number = parts[at++] == "+" ? number + times() : number - times();
      }
      return number;
    };
    try {
      const answer = add();
      return at < parts.length || !Number.isFinite(answer)
        ? ""
        : Number(answer.toPrecision(12)).toLocaleString("en", { maximumFractionDigits: 8 });
    } catch (e) {
      return ""; // Half typed, such as “2 +”.
    }
  },

  /** “Half past two”, to the nearest five minutes. */
  spoken(hours, minutes) {
    const names = "twelve one two three four five six seven eight nine ten eleven".split(" ");
    const near = Math.round(minutes / 5) * 5;
    const hour = names[(hours + (near > 30 ? 1 : 0)) % 12];
    const words = { 5: "five", 10: "ten", 15: "a quarter", 20: "twenty", 25: "twenty-five" };
    let text;
    if (near % 60 == 0) {
      text = `${hour} o’clock`;
    } else if (near == 30) {
      text = `half past ${hour}`;
    } else {
      text = near < 30 ? `${words[near]} past ${hour}` : `${words[60 - near]} to ${hour}`;
    }
    return text[0].toUpperCase() + text.slice(1);
  },

  /** The day where the person is, as the Library keeps it: 2026-12-24. */
  isoDay(date) {
    return [date.getFullYear(), date.getMonth() + 1, date.getDate()].map(n => String(n).padStart(2, "0")).join("-");
  },

  /** Whole days from the day of `now` to a day such as 2027-01-08. Negative when it is over. */
  daysUntil(day, now) {
    const [year, month, date] = day.split("-").map(Number);
    return (Date.UTC(year, month - 1, date) - Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())) / 864e5;
  },

  /** How many days in a row, up to today, or up to yesterday while today can still be done. */
  streak(days, now) {
    const done = new Set(days.map(day => this.daysUntil(day, now)));
    let day = done.has(0) ? 0 : -1;
    while (done.has(day)) {
      day--;
    }
    return done.has(0) ? -day : -day - 1;
  },

  /** The days of the whole weeks around this month, or of this week only. `first` is 0 for Sunday, 1 for Monday. */
  month(date, first, week = false) {
    const from = week ? date : new Date(date.getFullYear(), date.getMonth(), 1);
    const before = (from.getDay() - first + 7) % 7;
    const last = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
    const count = week ? 7 : Math.ceil((before + last) / 7) * 7;
    return Array.from(
      { length: count },
      (_, i) => new Date(from.getFullYear(), from.getMonth(), from.getDate() - before + i)
    );
  },
};
