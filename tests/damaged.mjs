// Thousands of damaged inputs against every rule that reads something saved or typed. Nothing may throw in a way that
// nobody expects, hang, or give back what the same rule would not accept the next time. docs/resilience.md
import assert from "node:assert/strict";
import { SpaceRules as S } from "../sennit/modules/SpaceRules.sys.mjs";
import { HomeRules as H } from "../sennit/modules/HomeRules.sys.mjs";
import { LibraryRules as L } from "../sennit/modules/LibraryRules.sys.mjs";
import { FocusRules as F } from "../sennit/modules/FocusRules.sys.mjs";
import { ReminderRules as R } from "../sennit/modules/ReminderRules.sys.mjs";
import { DayRules as D } from "../sennit/modules/DayRules.sys.mjs";

let state = Number(process.argv[2] ?? 11);
const chance = most => (state = (state * 48271) % 2147483647) % most;
const one = list => list[chance(list.length)];
const deep = depth => (depth ? { a: deep(depth - 1) } : 1);
const ODD = [null, true, false, 0, -1, 1.5, 1e308, 9007199254740993, "", " ", "x", "\u0000", "\u202Eevil", "\uD800", "👩‍👩‍👧‍👦", "constructor", "__proto__", "toString", "<b>", "a".repeat(70000), "javascript:alert(1)", "http://", "data:text/html,x", "2027-02-30", "+275761-01-01", "0000-01-01", "2027-01-01", [], {}, [null], [[]], { length: 5 }, { __proto__: null }, deep(50), [1, "1", null], NaN, Infinity];
const copy = value => (value === undefined ? undefined : JSON.parse(JSON.stringify(value)));

/** Changes one to three places somewhere in it. */
const damage = value => {
  const all = { top: copy(value) };
  for (let times = 1 + chance(3); times; times--) {
    let at = all;
    let key = "top";
    while (at[key] && typeof at[key] == "object" && Object.keys(at[key]).length && chance(5)) {
      at = at[key];
      key = one(Object.keys(at));
    }
    const how = chance(7);
    if (how == 0 && Array.isArray(at)) {
      at.push(copy(at[key])); // The same twice
    } else if (how == 1) {
      delete at[key];
    } else if (how == 2 && at[key] && typeof at[key] == "object") {
      at[key][one(["extra", "toString", "constructor", "id"])] = copy(one(ODD));
    } else if (how == 3) {
      at[key] = [copy(at[key])]; // ["week"] reads as "week" in careless code
    } else {
      at[key] = copy(one(ODD));
    }
  }
  return copy(all.top);
};

const tell = value => (JSON.stringify(value) ?? "undefined").slice(0, 400);
const tries = (name, count, good, work) => {
  const started = performance.now();
  for (let i = 0; i < count; i++) {
    const bad = damage(one(good));
    try {
      work(bad);
    } catch (error) {
      if (error.name == "Invalid" || error.constructor.name == "Invalid") {
        continue;
      }
      error.message = `${name}, number ${i}: ${error.message}\nfrom ${tell(bad)}`;
      throw error;
    }
  }
  assert.ok(performance.now() - started < 20000, `${name} took too long`);
};

const id = () => `n${++made}`;
let made = 0;
const spaces = S.clean({}, id);
const full = copy(spaces);
full.spaces.push({ ...copy(full.spaces[0]), id: "second", name: "Work", color: "teal", container: 2, home: { cards: [{ kind: "clock" }], look: {} }, pins: [{ id: "p1", url: "https://a.example/", title: "A" }] });
full.essentials ??= {};
full.essentials["0"] = [{ id: "e1", url: "https://b.example/", title: "B" }];
tries("Spaces", 6000, [spaces, full], bad => {
  const clean = S.clean(bad, id);
  assert.ok(clean.spaces.length, "there is a Space");
  assert.equal(new Set(clean.spaces.map(space => space.id)).size, clean.spaces.length, "each has its own number");
  const pins = [...clean.spaces.flatMap(space => space.pins), ...Object.values(clean.essentials).flat()].map(pin => pin.id);
  assert.equal(new Set(pins).size, pins.length, "each pin has its own number");
  const again = S.clean(copy(clean), id);
  assert.deepEqual(copy(again), copy(clean), "what is clean stays as it is");
});

const home = H.clean({ cards: Object.keys(H.kinds ?? { clock: 1, tasks: 1, zones: 1 }).map(kind => ({ kind })), look: {} });
tries("Home", 6000, [home], bad => {
  const clean = H.clean(bad);
  assert.ok(clean.cards.every(card => [card.kind, card.style, card.frame].every(value => typeof value == "string")), "only words");
  const cards = clean.cards.map(card => card.id);
  assert.equal(new Set(cards).size, cards.length, "each card has its own number");
  assert.deepEqual(copy(H.clean(copy(clean))), copy(clean), "what is clean stays as it is");
});

const rule = { at: "2027-01-31T09:30", zone: null, repeat: "month" };
tries("Reminders", 6000, [rule, { ...rule, zone: "Europe/Berlin", repeat: "" }, { ...rule, repeat: "workday", at: "2027-03-28T02:30" }], bad => {
  const fine = R.check(bad);
  if (!fine) {
    return;
  }
  assert.ok([fine.at, fine.repeat, fine.zone ?? ""].every(value => typeof value == "string"), "only words");
  for (const after of [0, Date.UTC(2027, 2, 28), Date.UTC(2400, 1, 29), 8e15]) {
    const next = R.next(fine, after, "Europe/Berlin");
    assert.ok(!next || next.time > after, "the next one comes later");
  }
  R.missed(fine, 0, Date.UTC(2027, 5, 1), "Europe/Berlin");
});

const number = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const block = { title: "Write", day: "2027-01-31", from: 540, to: 1500, space: number, repeat: "month", skip: ["2027-03-31"] };
tries("Time blocks", 6000, [block, { ...block, repeat: "workday" }, { ...block, repeat: "", to: 600 }], bad => {
  const fine = { id: "b", ...L.check("block", bad) };
  for (const day of D.days("2027-03-31", true)) {
    D.lanes(D.on([fine], day));
  }
  D.meets(fine, [fine, { ...fine, id: "c" }]);
  L.check("block", { ...fine, ...D.move(fine, 15, 1), id: undefined });
  L.check("block", { ...fine, ...D.stretch(fine, 15), id: undefined });
});

const record = { id: number, revision: 1, state: "open", created: 1, changed: 2 };
const file = { format: "sennit-library", version: 1, records: [{ ...record, kind: "block", ...block }, { ...record, id: "two", kind: "note", text: "x", title: "", space: number, source: null, pinned: true }, { ...record, id: "three", kind: "task", title: "Pay", due: "2027-01-02", space: number, source: null, remind: rule }] };
tries("An exported Library", 6000, [file], bad => {
  const { records, refused } = L.readExport(JSON.stringify(bad));
  assert.ok(refused >= 0 && Array.isArray(records));
  assert.ok(records.every(({ kind, state }) => typeof kind == "string" && typeof state == "string"), "only words");
  for (const { id: _id, kind, state: _state, created: _created, changed: _changed, ...fields } of records) {
    assert.deepEqual(copy(L.check(kind, copy(fields))), copy(fields), "what is clean stays as it is");
  }
});
for (const text of ["", "null", "5", "[]", "{", '"x"', "\u0000", `${"[".repeat(5000)}`]) {
  assert.throws(() => L.readExport(text), undefined, `an export of ${tell(text)}`);
}

const session = { text: "Write", what: "two", timed: true, before: 25, task: "", sites: ["news.example"], since: 5 };
tries("Focus", 4000, [session], bad => {
  const clean = F.check(JSON.stringify(bad));
  clean && assert.deepEqual(F.check(JSON.stringify(clean)), clean, "what is clean stays as it is");
});
for (const text of ODD.filter(odd => typeof odd == "string")) {
  F.sites(text);
  H.sum(text);
}

// The calculator with anything that can be typed
const SIGNS = [..."0123456789.,+-−*×/÷()%^ eE", "1e999", "()", "..", "1/0", "²", "９", "√"];
for (let i = 0; i < 20000; i++) {
  const typed = Array.from({ length: 1 + chance(14) }, () => one(SIGNS)).join("");
  const sum = H.sum(typed);
  assert.ok(!/NaN|undefined|null/.test(String(typeof sum == "object" ? JSON.stringify(sum ?? "") : (sum ?? ""))), `${typed} gives ${tell(sum)}`);
}
console.log("PASS damaged: Spaces, Home, reminders, time blocks, exports, Focus and the calculator");
