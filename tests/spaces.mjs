// The rules of Spaces, pins and Essentials, without a browser. Run with: node tests/spaces.mjs
import assert from "node:assert/strict";
import { SpaceRules as R } from "../sennit/modules/SpaceRules.sys.mjs";

let n = 0;
const id = () => `id${++n}`;

// A new profile, and a file that is damaged or empty, always gives one usable Space.
for (const saved of [undefined, null, {}, { spaces: [] }, { spaces: "x" }, { spaces: [null, 3, { name: "" }] }]) {
  const data = R.clean(saved, id);
  assert.equal(data.spaces.length, 1);
  assert.equal(data.spaces[0].name, "Personal");
  assert.equal(data.spaces[0].container, 0);
  assert.equal(data.home.look.mode, "plain", "and one Home that every Space shows");
  assert.equal(data.spaces[0].home, null);
}
assert.deepEqual(R.clean({ spaces: [{ name: "A", home: { cards: [] } }] }, id).spaces[0].home.cards, [], "or its own");

// Known fields stay, unknown ones go, and a repeated id does not make two Spaces one.
let data = R.clean(
  {
    spaces: [
      { id: "a", name: "  Thesis ", icon: "school", color: "violet", container: 2, evil: 1 },
      { id: "a", name: "Copy", color: "no such color", container: -4 },
    ],
    essentials: { 2: [{ id: "e", url: "https://mail.example/", title: "Inbox" }, { url: "javascript:alert(1)" }] },
  },
  id
);
assert.equal(data.spaces[0].name, "Thesis");
assert.equal("evil" in data.spaces[0], false);
assert.notEqual(data.spaces[0].id, data.spaces[1].id);
assert.deepEqual([data.spaces[1].color, data.spaces[1].container], ["violet", 0]);
assert.equal(data.essentials[2].length, 1);

// Essentials fill their rows: at most four in a row and no empty place.
assert.deepEqual(R.rows(1), [12]);
assert.deepEqual(R.rows(4), [3, 3, 3, 3]);
assert.deepEqual(R.rows(5), [4, 4, 4, 6, 6]);
assert.deepEqual(R.rows(9), Array(9).fill(4));
for (let count = 1; count <= 12; count++) {
  assert.equal(R.rows(count).length, count);
  assert.equal(R.rows(count).reduce((a, b) => a + b) % 12, 0);
}

// At most 12 Essentials, one per address, and only from the same container.
data = R.clean({ spaces: [{ id: "a", name: "A", container: 2 }] }, id);
for (let i = 0; i < 12; i++) {
  assert.equal(R.canAddEssential(data, 2, `https://s${i}.example/`, 2), "");
  data.essentials[2] = [...(data.essentials[2] ?? []), { id: id(), url: `https://s${i}.example/`, title: "" }];
}
assert.equal(R.canAddEssential(data, 2, "https://one-more.example/", 2), "full");
assert.equal(R.canAddEssential(data, 5, "https://s1.example/", 2), "other container");
assert.equal(R.canAddEssential(R.clean(null, id), 0, "about:config", 0), "no address");
data.essentials[2].length = 3;
assert.equal(R.canAddEssential(data, 2, "https://s1.example/", 2), "there already");

// Which tabs a window shows. A tab without a Space belongs to the current one.
const spaces = [{ id: "a", container: 2 }, { id: "b", container: 0 }];
const shown = (tab, now) => R.isShown(tab, spaces.find(s => s.id == now));
assert.equal(shown({ space: "a" }, "a"), true);
assert.equal(shown({ space: "a" }, "b"), false);
assert.equal(shown({ essential: true, container: 2 }, "a"), true);
assert.equal(shown({ essential: true, container: 2 }, "b"), false);
assert.equal(shown({ essential: true, container: 0 }, "b"), true);

// The Home decision table: only open tabs of this Space count as Here. A live Essential is Elsewhere.
const here = tabs => R.isEmpty(tabs, spaces[0]);
assert.equal(here([]), true);
assert.equal(here([{ essential: true, container: 2, live: true }]), true);
assert.equal(here([{ space: "a", pin: true, live: false }]), true);
assert.equal(here([{ space: "a", pin: true, live: true }]), false);
assert.equal(here([{ space: "a", live: false }]), false); // A sleeping tab is still open.
assert.equal(here([{ space: "b", live: true }]), true);

// Every change hands back its own way back. Undo puts back that one change and leaves later ones alone.
const three = () => R.clean({ spaces: [{ id: "a", name: "A" }, { id: "b", name: "B" }, { id: "c", name: "C" }] }, id);
const order = d => d.spaces.map(s => s.id).join("");
const pin = n => ({ id: n, url: `https://${n}.example/`, title: n });
data = three();
let back = R.addAnchor(data, { container: 0 }, pin("mail"));
data.spaces.push({ ...data.spaces[0], id: "new", pins: [] });
back(data);
assert.deepEqual([order(data).startsWith("abc"), data.spaces.length, data.essentials[0]], [true, 4, []]);

data = three();
["x", "y", "z"].forEach(n => R.addAnchor(data, { space: "b" }, pin(n)));
back = R.removeAnchor(data, { space: "b" }, "y");
R.addAnchor(data, { space: "b" }, pin("later"));
assert.deepEqual(data.spaces[1].pins.map(p => p.id), ["x", "z", "later"]);
back(data);
assert.deepEqual(data.spaces[1].pins.map(p => p.id), ["x", "y", "z", "later"]);

const goBack = R.removeSpace(data, "b");
R.editSpace(data, "a", { name: "Renamed later" });
assert.equal(order(data), "ac");
back(data); // An older Undo for a pin of the deleted Space does nothing.
goBack(data);
assert.deepEqual([order(data), data.spaces[0].name, data.spaces[1].pins.length], ["abc", "Renamed later", 4]);

back = R.editSpace(data, "a", { name: "Second name", color: "rose" });
data.spaces[0].icon = "home";
back(data);
assert.deepEqual([data.spaces[0].name, data.spaces[0].icon], ["Renamed later", "home"]);

back = R.moveSpace(data, "c", -2);
assert.equal(order(data), "cab");
back(data);
assert.equal(order(data), "abc");
R.moveSpace(data, "a", -1);
assert.equal(order(data), "abc");

// The last Space cannot be deleted.
data = three();
R.removeSpace(data, "a");
R.removeSpace(data, "b");
assert.equal(R.removeSpace(data, "c"), null);
assert.equal(order(data), "c");

// A container that is gone takes its Essentials along, and its Spaces go on without it.
assert.deepEqual(
  R.clean({ spaces: [{ name: "A" }], containers: { 2: { icon: "school", color: "leaf" }, 3: { icon: 7, color: "red" }, x: {}, 4: null } }, id).containers,
  { 2: { icon: "school", color: "leaf" }, 3: { icon: "user", color: "violet" } },
  "containers with a damaged look get a plain one"
);
data = R.clean({ spaces: [{ id: "a", name: "A", container: 2 }, { id: "b", name: "B", container: 3 }], essentials: { 2: [pin("x")], 3: [pin("y")] } }, id);
data.containers = { 2: { icon: "school", color: "leaf" }, 3: { icon: "user", color: "rose" } };
R.dropContainer(data, 2);
assert.deepEqual(Object.keys(data.containers), ["3"], "its icon and color go with it");
assert.deepEqual([data.spaces.map(s => s.container), Object.keys(data.essentials)], [[0, 3], ["3"]]);

// Whatever cannot be read is reported, so the file is kept before anything is saved over it.
const lost = saved => {
  let count = 0;
  R.clean(saved, id, () => count++);
  return count;
};
assert.equal(lost({ version: 1, spaces: [{ id: "a", name: "A", pins: [pin("x")] }], essentials: { 0: [pin("y")] } }), 0);
assert.equal(lost(R.clean(null, id)), 0);
assert.equal(lost({ spaces: [{ id: "a" }, 7, { id: "b", name: "B", pins: [{ url: "junk" }] }], essentials: { zero: [] } }), 4);
assert.equal(lost({ spaces: "no list" }), 1);
assert.deepEqual(R.clean({ spaces: [{ name: "A", pins: [{ url: "junk" }] }] }, id, () => true).spaces[0].pins, []);
assert.equal(lost({ version: 2, spaces: [{ id: "a", name: "A" }] }), 1);

console.log("PASS Spaces: damaged files, containers, Essentials, pins, Home, Undo and the last Space");

// A site chosen in setup keeps its drawing until it was open. Anything else in that place is left out, and nothing counts as lost.
{
  const look = value => R.clean({ version: 1, spaces: [{ id: "a", name: "A" }], essentials: { 0: [{ ...pin("x"), look: value }] } }, id).essentials[0][0].look;
  assert.deepEqual(look({ icon: "movie", color: "rose", more: 1 }), { icon: "movie", color: "rose" });
  assert.deepEqual([look({ icon: 7, color: "rose" }), look({ icon: "movie", color: "url(x)" }), look("movie"), look()], [undefined, undefined, undefined, undefined]);
}
