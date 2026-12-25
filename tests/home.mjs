// The rules of Home. The two decision tables are read from docs/home.md. Run with: node tests/home.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { HomeRules } from "../sennit/modules/HomeRules.sys.mjs";

const doc = readFileSync(new URL("../docs/home.md", import.meta.url), "utf8");
const table = header => {
  const lines = doc.slice(doc.indexOf(header)).split("\n").slice(2);
  return lines.slice(0, lines.findIndex(l => !l.startsWith("|"))).map(l => l.split("|").slice(1, -1).map(c => c.trim()));
};

// Which Home appears
const rows = table("| Event | Here | Elsewhere | Private | Last exit | Target | Outcome |");
assert.equal(rows.length, 22);
let cases = 0;
for (const [event, targets] of [["enter", ["-"]], ["closed", ["-"]], ["home", ["local", "site"]], ["new", ["blank", "site", "local"]]]) {
  for (const here of ["empty", "awake", "asleep"]) {
    for (const elsewhere of ["no", "yes"]) {
      for (const secret of ["no", "yes"]) {
        for (const lastExit of ["no", "yes"]) {
          for (const target of targets) {
            const now = [event, here, elsewhere, secret, lastExit, target];
            const hits = rows.filter(row => now.every((value, i) => row[i] == "*" || row[i] == value));
            assert.equal(hits.length, 1, `one row for ${now}`);
            const got = HomeRules.outcome(event, {
              here,
              elsewhere: elsewhere == "yes",
              private: secret == "yes",
              lastExit: lastExit == "yes",
              target,
            });
            assert.equal(got, hits[0][6], String(now));
            cases++;
          }
        }
      }
    }
  }
}

// What Ctrl+W does
for (const [surface, stable, replaced] of table("| Surface | Stable target | Replaced target |")) {
  assert.equal(HomeRules.close(surface, true), stable, surface);
  assert.equal(HomeRules.close(surface, false), replaced, surface);
}

// A new profile is not empty, and a blank Home stays blank
const kinds = home => home.cards.map(c => c.kind);
assert.deepEqual(kinds(HomeRules.clean(undefined)), ["next", "clock", "sites", "tasks", "notes"]);
assert.deepEqual(HomeRules.clean({ cards: [] }).cards, []);

// Damaged data becomes something that can be drawn
const odd = HomeRules.clean({
  cards: [
    { kind: "clock", w: 99, h: -4, style: "none", frame: "x", tint: "red;}" },
    { kind: "malware" },
    null,
    { kind: "notes", id: "a" },
    { kind: "notes", id: "a", tint: "#a99be0" },
  ],
  look: { mode: "own", colors: ["#zzz", "#7a3e9d", 4], strength: 900, scale: 7, pattern: "url(x)", picture: "../../key4.db" },
});
assert.deepEqual(kinds(odd), ["clock", "notes", "notes"]);
assert.deepEqual([odd.cards[0].w, odd.cards[0].h, odd.cards[0].style, odd.cards[0].frame, odd.cards[0].tint], [8, 1, "digits", "auto", ""]);
assert.equal(new Set(odd.cards.map(c => c.id)).size, 3, "every card has its own id");
assert.equal(odd.cards[2].tint, "#a99be0");
assert.deepEqual(odd.look.colors, ["#7a3e9d"]);
assert.deepEqual([odd.look.strength, odd.look.scale, odd.look.pattern, odd.look.picture], [100, 1, "", ""]);

const clock = saved => HomeRules.makeCard("clock", saved);
assert.deepEqual([clock().hours, clock({ hours: 12 }).hours, clock({ hours: 24 }).hours, clock({ hours: 13 }).hours], [0, 12, 24, 0]);
assert.deepEqual([clock().seconds, clock({ seconds: true }).seconds, clock({ seconds: "yes" }).seconds], [false, true, false]);
const zones = HomeRules.makeCard("zones", { zones: [3, "x".repeat(64), "a", "b", "c", "d", "e", "f", "g"] }).zones;
assert.deepEqual(zones, ["a", "b", "c", "d", "e", "f"], "at most six cities");
assert.deepEqual([undefined, false, "no"].map(names => HomeRules.cleanLook({ names }).names), [true, false, true]);

// Whatever cannot be kept is reported, so Spaces.sys.mjs copies the file before it is saved without it.
const losses = saved => {
  let n = 0;
  HomeRules.clean(saved, () => n++);
  return n;
};
assert.deepEqual([undefined, { cards: [] }, HomeRules.clean()].map(losses), [0, 0, 0]);
assert.deepEqual([{ cards: [{ kind: "from a newer Sennit" }, null, { kind: "clock" }] }, { cards: "x" }, "x"].map(losses), [2, 1, 1]);

// A card remembers which record it shows, or that it shows this Space only. The records stay in the Library.
assert.equal(HomeRules.makeCard("notes", { record: "a-1" }).record, "a-1");
for (const record of ["../x", undefined, null, 7]) {
  assert.equal(HomeRules.makeCard("until", { record }).record, "");
}
assert.deepEqual([undefined, true, 1].map(here => HomeRules.makeCard("tasks", { here }).here), [false, true, false]);

// Days are calendar days where the person is, also around a clock change and a new year.
assert.equal(HomeRules.isoDay(new Date(2026, 0, 5, 23, 59)), "2026-01-05");
assert.deepEqual(["2026-12-31", "2027-01-01", "2027-01-02", "2026-12-24"].map(d => HomeRules.daysUntil(d, new Date(2026, 11, 31, 23, 30))), [0, 1, 2, -7]);
assert.equal(HomeRules.daysUntil("2026-03-30", new Date(2026, 2, 28, 12)), 2, "over the night when clocks change");
const did = ["2026-12-20", "2026-12-22", "2026-12-23", "2026-12-24"];
assert.equal(HomeRules.streak(did, new Date(2026, 11, 24)), 3);
assert.equal(HomeRules.streak(did, new Date(2026, 11, 25)), 3, "today can still be done");
assert.equal(HomeRules.streak(did, new Date(2026, 11, 26)), 0);
assert.equal(HomeRules.streak([], new Date()), 0);

// Cards never overlap, never leave the grid and keep their size. Growing leaves no gap.
const overlap = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
let seed = 7;
const random = most => 1 + ((seed = (seed * 48271) % 2147483647) % most);
for (let round = 0; round < 400; round++) {
  const cols = [8, 4, 2][round % 3];
  const sizes = Array.from({ length: random(12) }, () => [random(8), random(8)]);
  for (const grow of [false, true]) {
    const out = HomeRules.pack(sizes, cols, grow);
    out.forEach((a, i) => {
      assert.ok(a.x >= 0 && a.x + a.w <= cols);
      assert.ok(out.every((b, j) => i == j || !overlap(a, b)));
      if (!grow) {
        assert.deepEqual([a.w, a.h], [Math.min(cols, sizes[i][0]), sizes[i][1]]);
      }
    });
    if (grow) {
      const high = Math.max(...out.map(b => b.y + b.h));
      assert.equal(out.reduce((n, b) => n + b.w * b.h, 0), high * cols, "no cell stays empty");
    }
  }
}

// Free places: gaps stay, nothing overlaps, and a card in the way makes room.
const at = cards => Object.fromEntries(cards.map(c => [c.id, [c.x, c.y]]));
const box = (id, x, y, w = 2, h = 2) => ({ id, x, y, w, h });
assert.deepEqual(at(HomeRules.settle([box("a", 3, 5), box("b"), box("c", 4, 6)])), { a: [3, 5], b: [0, 0], c: [2, 0] }, "only cards without a place get one");
const put = (cards, ...to) => (HomeRules.put(cards, ...to), at(cards));
assert.deepEqual(put([box("a", 0, 0), box("b", 4, 0)], "a", { x: 6, y: 3 }), { a: [6, 3], b: [4, 0] }, "a gap is left behind");
assert.deepEqual(put([box("a", 0, 0), box("b", 4, 0)], "a", { x: 4, y: 0 }), { a: [4, 0], b: [0, 0] }, "two of one size change places");
assert.deepEqual(put([box("a", 0, 0), box("b", 2, 0, 6), box("c", 2, 2)], "a", { x: 2, y: 0 }), { a: [2, 0], b: [2, 2], c: [2, 4] }, "else the others move down");
assert.deepEqual(put([box("a", 0, 0), box("b", 2, 0)], "a", { w: 4 }), { a: [0, 0], b: [2, 2] }, "also for a larger card");
assert.deepEqual(put([box("a", 0, 0)], "a", { x: 40, y: -3 }), { a: [6, 0] }, "it never leaves the grid");
for (let round = 0; round < 400; round++) {
  const cards = HomeRules.settle(Array.from({ length: random(10) }, (_, i) => ({ id: `c${i}`, w: random(8), h: random(5) })));
  for (let turn = 0; turn < 5; turn++) {
    const { id } = cards[random(cards.length) - 1];
    HomeRules.put(cards, id, { x: random(8) - 1, y: random(9) - 1 });
    assert.ok(cards.every((a, i) => a.x >= 0 && a.x + a.w <= 8 && a.y >= 0 && cards.every((b, j) => i == j || !overlap(a, b))));
  }
  const high = Math.max(...cards.map(b => b.y + b.h));
  const full = HomeRules.fill(structuredClone(cards), 8);
  assert.ok(full.reduce((n, b) => n + b.w * b.h, 0) % 8 == 0 && high > 0, "growing leaves no gap here either");
}
assert.deepEqual([clock({ x: 3, y: 2 }), clock({ x: 9, y: -1 }), clock({ x: 1 })].map(c => [c.x, c.y]), [[3, 2], [6, 0], [undefined, undefined]]);

// Joined cards are square where they touch, and round where nothing is.
assert.deepEqual(HomeRules.joints([box("a", 0, 0), box("b", 2, 0), box("c", 6, 5)]), [["se", "ee"], ["ss", "es"], []]);
assert.deepEqual(HomeRules.joints([box("a", 0, 0, 4), box("b", 2, 2)]), [["ee"], ["ss", "se"]]);
assert.deepEqual([HomeRules.cleanLook().design, HomeRules.cleanLook({ design: "open" }).design, HomeRules.cleanLook({ design: "x" }).design], ["tiles", "open", "tiles"]);

// The calculator reads arithmetic only, and never answers for half of what was typed
for (const [text, want] of [
  ["366 - 263", "103"], ["2 + 3 × 4", "14"], ["(2+3)*4", "20"], ["1,200 ÷ 4", "300"], ["-3 + 5", "2"], ["50 % * 80", "40"],
  ["0.1 + 0.2", "0.3"], ["1 / 0", ""], ["", ""], ["2 +", ""], ["alert(1)", ""], ["constructor", ""], ["1.2.3", ""], ["((((", ""],
  ["1,234,567 + 1", "1,234,568"], ["1,5 + 1", ""], ["12,34", ""], ["1,2345", ""], [",5", ""],
  ["(".repeat(5000), ""], ["1+".repeat(300) + "1", ""],
]) {
  assert.equal(HomeRules.sum(text), want, text.slice(0, 20));
}

// Words of the clock
for (const [h, m, want] of [
  [14, 30, "Half past two"], [0, 0, "Twelve o’clock"], [12, 58, "One o’clock"], [9, 14, "A quarter past nine"], [23, 40, "Twenty to twelve"],
]) {
  assert.equal(HomeRules.spoken(h, m), want);
}

// A month starts on the chosen first day of the week and shows whole weeks
const days = HomeRules.month(new Date(2026, 11, 24), 1);
assert.deepEqual([days.length, days[0].getDate(), days[0].getMonth(), days.at(-1).getDate()], [35, 30, 10, 3]);
assert.equal(HomeRules.month(new Date(2026, 1, 10), 0)[0].getDay(), 0);
assert.equal(HomeRules.month(new Date(2026, 1, 10), 1, true).length, 7);

// A next step comes and goes by itself. Without one, the cards below move up, but only over rows that nothing else uses.
{
  const at = (id, y, h) => ({ id, x: 0, y, w: 4, h });
  const ys = cards => cards.map(c => [c.id, c.y]);
  assert.deepEqual(ys(HomeRules.without([at("a", 0, 2), at("next", 2, 3), at("b", 5, 2)], ["next"])), [["a", 0], ["b", 2]]);
  assert.deepEqual(ys(HomeRules.without([at("next", 0, 3), { ...at("beside", 0, 2), x: 4 }, at("b", 3, 2)], ["next"])), [["beside", 0], ["b", 2]]);
  assert.deepEqual(ys(HomeRules.without([at("a", 0, 2), at("b", 4, 2)], [])), [["a", 0], ["b", 4]]); // A gap that someone left stays.
  // A Home that was arranged before this card existed shows it first, and nothing changes its order.
  const old = [{ kind: "next", id: "n", w: 8, h: 3 }, { kind: "tasks", id: "t", x: 0, y: 0, w: 4, h: 3 }, { kind: "notes", id: "o", x: 4, y: 1, w: 4, h: 3 }];
  assert.deepEqual(HomeRules.settle(old).map(c => [c.id, c.x, c.y]), [["n", 0, 0], ["t", 0, 3], ["o", 4, 4]]);
  // It fills the row, and a gap at the top that is already there is used before anything moves.
  const gap = [{ kind: "next", id: "n", w: 6, h: 3 }, { kind: "tasks", id: "t", x: 0, y: 2, w: 4, h: 3 }];
  assert.deepEqual(HomeRules.settle(gap).map(c => [c.id, c.y, c.w]), [["n", 0, 8], ["t", 3, 4]]);
}

console.log(`PASS Home: ${cases} situations, ${rows.length} rows, 800 arrangements of cards`);
