/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/** What a record in the Library may hold. Pure rules, so they run without a browser (tests/library.mjs). */

import { ReminderRules } from "./ReminderRules.sys.mjs";

class Invalid extends Error {
  name = "Invalid";
}

const fail = why => {
  throw new Invalid(why);
};

// Each type is a function that returns the clean value or fails.
const text = (most, { needed = false, trim = true } = {}) => value => {
  if (value === undefined && !needed) {
    return "";
  }
  if (typeof value != "string" || value.includes("\0")) {
    fail("text");
  }
  value = trim ? value.trim() : value;
  if (value.length > most || (needed && !value)) {
    fail("length");
  }
  return value;
};
const has = (all, name) => typeof name == "string" && Object.hasOwn(all, name); // ["note"] would read as "note".
const yes = value => (value === undefined ? false : typeof value == "boolean" ? value : fail("boolean"));
const maybe = type => value => (value === undefined || value === null ? null : type(value));
const id = value => (typeof value == "string" && /^[\w-]{1,64}$/.test(value) ? value : fail("id"));
const date = value => {
  if (typeof value != "string" || !/^\d{4}-\d\d-\d\d$/.test(value)) {
    fail("date");
  }
  const day = new Date(`${value}T00:00:00Z`);
  return !isNaN(day) && day.toISOString().startsWith(value) ? value : fail("date");
};
const address = value => {
  const url = typeof value == "string" && value.length <= 8192 ? URL.parse(value) : null;
  if (!url || !/^https?:$/.test(url.protocol) || url.username || url.password) {
    fail("address");
  }
  return value;
};
const list = (type, most) => value => {
  if (value === undefined) {
    return [];
  }
  if (!Array.isArray(value) || value.length > most) {
    fail("list");
  }
  return value.map(type);
};

const ids = value => [...new Set(list(id, 1000)(value))];

/** In pixels, or 0 for "as wide as there is room" */
const width = value => (value === undefined ? 0 : Number.isInteger(value) && value >= 0 && value <= 20000 ? value : fail("width"));

// One line of a comparison, with an answer for each page in the order of the bookmarks
const point = value => {
  if (!value || typeof value != "object" || Array.isArray(value)) {
    fail("point");
  }
  return { name: text(200, { needed: true })(value.name), answers: list(text(500, { trim: false }), 2)(value.answers) };
};

// When it is due says ReminderRules. `told`: whatever was due until then was shown and answered.
const remind = maybe(value => {
  const rule = ReminderRules.check(value) ?? fail("reminder");
  const told = value.told ?? 0;
  return Number.isSafeInteger(told) && told >= 0 ? { ...rule, told } : fail("told");
});

const minute = value => (Number.isInteger(value) && value >= 0 && value <= 2880 ? value : fail("minute"));

const container = value => (Number.isSafeInteger(value) && value >= 0 ? value : fail("container"));

const title = text(500, { needed: true });
const space = maybe(id);

const NOTE = 200000; // letters

const KINDS = {
  note: { text: text(NOTE, { trim: false }), title: text(500), space, source: maybe(address), pinned: yes },
  task: { title, due: maybe(date), space, source: maybe(address), container: maybe(container), bookmark: maybe(id), remind },
  habit: { title, days: value => [...new Set(list(date, 20000)(value))].sort(), space },
  countdown: { title, date, space },
  // "Pick up here": what to do next, and the bookmarks it belongs to, in the order they were chosen.
  step: { text: text(2000, { needed: true }), bookmarks: ids, space, answer: text(20000, { trim: false }), points: list(point, 30), mark: text(300), width },
  // A time block, in minutes after midnight on the clock of the wall. See DayRules.
  block: {
    title,
    day: date,
    from: minute,
    to: minute,
    space,
    repeat: value => (ReminderRules.repeats.includes(value ?? "") ? (value ?? "") : fail("repeat")),
    skip: value => [...new Set(list(date, 5000)(value))].sort(),
    until: maybe(date),
  },
  collection: { title },
  // What Sennit adds to a bookmark of Firefox's, with a copy of its address and title (ADR 6). `pending`: Firefox
  // does not have this address and title yet. `lost`: the bookmark was deleted without Sennit.
  bookmark: {
    guid: value => (/^[\w-]{12}$/.test(value) ? value : fail("guid")),
    url: address,
    title: text(4096),
    reason: text(2000),
    collections: ids,
    unread: yes,
    container: value => container(value ?? 0),
    space,
    pending: yes,
    lost: yes,
    remind,
  },
};

const NEXT = { open: ["done", "archived"], done: ["open", "archived"], archived: ["open"] };
const plain = words => words.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
const words = value => (typeof value == "string" ? [value] : value && typeof value == "object" ? Object.values(value).flatMap(words) : []);

export const LibraryRules = {
  Invalid,
  kinds: Object.keys(KINDS),
  longestNote: NOTE,

  /** Returns the fields of a record, complete and clean, or throws Invalid. */
  check(kind, fields) {
    const shape = has(KINDS, kind) ? KINDS[kind] : fail("kind");
    if (!fields || typeof fields != "object" || Array.isArray(fields)) {
      fail("fields");
    }
    for (const name of Object.keys(fields)) {
      if (!Object.hasOwn(shape, name)) {
        fail(`unknown field ${name}`);
      }
    }
    const clean = Object.fromEntries(Object.entries(shape).map(([name, type]) => [name, type(fields[name])]));
    if (kind == "block" && (clean.to <= clean.from || clean.from >= 1440 || clean.to - clean.from > 1440)) {
      fail("it ends before it begins, or after more than a day");
    }
    return clean;
  },

  merge(kind, now, change) {
    return this.check(kind, { ...now, ...change });
  },

  /** Reads an exported file as strangers' data: only known fields, and nothing larger than it has to be. */
  readExport(content) {
    let data;
    try {
      data = JSON.parse(content.length <= 200_000_000 ? content : "");
    } catch {
      fail("not an export");
    }
    if (data?.format !== "sennit-library" || data.version !== 1 || !Array.isArray(data.records) || data.records.length > 100000) {
      fail("not an export this version reads");
    }
    const records = [];
    const seen = new Set();
    for (const record of data.records) {
      try {
        const { id: own, kind, revision, state, created, changed, ...fields } = record;
        if (!has(NEXT, state) || ![created, changed].every(t => Number.isSafeInteger(t) && t >= 0)) {
          fail("record");
        }
        if (seen.size == seen.add(id(own)).size) {
          fail("an id twice");
        }
        records.push({ ...this.check(kind, fields), id: id(own), kind, state, created, changed });
      } catch {}
    }
    return { records, refused: data.records.length - records.length };
  },

  /** Whether a link may carry a login, so the person sees it before it is saved. A hint, not a guarantee. */
  looksPrivate(url) {
    const { searchParams, hash } = new URL(url);
    return [...searchParams.keys(), ...new URLSearchParams(hash.slice(1)).keys()].some(name =>
      /(^|[_.-])(token|secret|password|passwd|pwd|auth|session|sessionid|sid|signature|sig|apikey|key|otp|ticket|jwt)$/i.test(name)
    );
  },

  canGo: (from, to) => !!NEXT[from]?.includes(to),

  /** Every word has to appear somewhere in the record, in any case and with or without accents. */
  matches(fields, search) {
    const all = plain(words(fields).join("\n"));
    return plain(search).split(/\s+/).every(word => all.includes(word));
  },
};
