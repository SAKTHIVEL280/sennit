// The rules of the saved layout, without a browser. Run with: node tests/layout.mjs
import assert from "node:assert/strict";

let saved = "{}";
globalThis.Services = {
  prefs: {
    getStringPref: () => saved,
    setStringPref: (_, value) => (saved = value),
    addObserver() {},
  },
};
const kept = new Map();
globalThis.ChromeUtils = {
  defineESModuleGetters: lazy =>
    (lazy.SessionStore = {
      getCustomWindowValue: win => kept.get(win) ?? "",
      setCustomWindowValue: (win, _, value) => kept.set(win, value),
      deleteCustomWindowValue: win => kept.delete(win),
    }),
};
const { Layout } = await import("../sennit/modules/Layout.sys.mjs");

// Width of the tab column: 256 at first, never under 200 or over 360.
assert.equal(Layout.get().width, 256);
for (const [asked, kept] of [
  [300, 300],
  [200, 200],
  [360, 360],
  [199, 200],
  [0, 200],
  [-50, 200],
  [361, 360],
  [9999, 360],
  [280.6, 281],
  ["300", 256],
  [null, 256],
  [{}, 256],
]) {
  assert.equal(Layout.clean({ width: asked }).width, kept, `width ${asked}`);
}

// One drag is one step to undo, and a new width leaves every other choice alone.
Layout.set({ edge: "left" });
Layout.set({ width: 320 });
assert.deepEqual([Layout.get().edge, Layout.get().width], ["left", 320]);
Layout.undo();
assert.deepEqual([Layout.get().edge, Layout.get().width], ["left", 256]);

// A narrow window shows the icon rail and keeps the chosen width for later.
Layout.set({ width: 320 });
assert.equal(Layout.resolve(Layout.get(), 600).rail, true);
assert.equal(Layout.get().width, 320);

// A damaged setting gives the default layout.
saved = "{broken";
assert.deepEqual(Layout.get(), Layout.DEFAULTS);

// The worked example of docs/field-tests.md, for a window with its own layout. Strip or column is one choice for all.
{
  Layout.save({ ...Layout.DEFAULTS, edge: "left" });
  const [one, two] = [{}, {}].map(win => Layout.forWindow(() => win));
  two.setOwn(true);
  const back = two.set({ edge: "right" });
  assert.deepEqual([one.get().edge, two.get().edge], ["left", "right"]);
  one.set({ corners: "round" });
  back();
  assert.deepEqual([one.get().edge, two.get().edge, two.get().corners], ["left", "left", "round"], "what changed elsewhere since then stays");
  two.set({ edge: "right" });
  two.set({ edge: "top" });
  assert.deepEqual([one.get().edge, two.get().edge], ["left", "right"], "a window cannot leave the column alone");
  one.set({ edge: "top" });
  assert.equal(two.get().edge, "top");
  one.set({ edge: "left" });
  assert.equal(two.get().edge, "right", "its own side waits");
  two.setOwn(false);
  assert.deepEqual([one.get().edge, two.get().edge, kept.size], ["left", "left", 0]);
}

console.log("PASS saved layout: width limits, undo, narrow window, damaged setting");
