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

console.log("PASS saved layout: width limits, undo, narrow window, damaged setting");
