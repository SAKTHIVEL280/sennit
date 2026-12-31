// DLY-07: Tab reaches every control of the window, and the arrow keys the buttons that share one stop, in every layout. No mouse.
const tip = Cc["@mozilla.org/text-input-processor;1"].createInstance(Ci.nsITextInputProcessor); tip.beginInputTransactionForTests(window);
const press = async (key, keyCode) => { const e = new KeyboardEvent("", { key, code: key, keyCode }); tip.keydown(e); tip.keyup(e); await wait(40); };
const label = e => e.id || e.getAttribute("aria-label") || e.className || e.localName, focus = () => document.activeElement;
const CONTROLS = "button, input, select, textarea, a, toolbarbutton, .tabbrowser-tab, [role=button], [tabindex='0']";
// The cross of a tab is a picture for the mouse. Ctrl+W and the tab's menu close it. The tabs of one list share a stop.
const needed = () => [...document.querySelectorAll(CONTROLS)].filter(e => e.checkVisibility({ visibilityProperty: true, opacityProperty: true }) && e.getBoundingClientRect().width && !e.disabled && !e.closest("[aria-hidden=true], [inert], .titlebar-buttonbox-container") && !e.matches(".tab-close-button"));
const swatch = document.createElement("i"); document.body.append(swatch); swatch.style.color = "var(--sennit-color-focus-ring)"; const ring = getComputedStyle(swatch).color; swatch.remove();
const pages = [await open("Ash"), await open("Birch")];
for (const how of [{ edge: "left" }, { edge: "right" }, { edge: "top" }, { edge: "bottom" }, { edge: "left", address: "column" }, { edge: "right", address: "column" }, { edge: "left", compact: true, hide: "titles" }]) {
  const name = Object.values(how).join(" "); await layout(how, 1280, 800); gBrowser.selectedTab = pages[0]; gBrowser.tabContainer.ariaFocusedItem = null; await wait(300); gBrowser.selectedBrowser.focus(); await wait(100);
  const seen = new Set(), hidden = [], bare = [];
  const mark = e => { const fresh = !seen.has(e); seen.add(e); const r = e.getBoundingClientRect(); if (fresh && e != gBrowser.selectedBrowser && !(e.checkVisibility({ visibilityProperty: true, opacityProperty: true }) && r.width && r.left >= 0 && r.right <= innerWidth + 1 && r.top >= 0 && r.bottom <= innerHeight + 1)) hidden.push(label(e)); if (fresh && e != gBrowser.selectedBrowser && !e.closest("#urlbar") && ![e, ...e.querySelectorAll("*")].some(x => { const c = getComputedStyle(x); return c.outlineStyle == "solid" && c.outlineColor == ring || x == e && e.localName == "splitter" && c.backgroundColor.includes(ring.match(/\d+, \d+, \d+/)[0]); })) bare.push(label(e)); return fresh; };
  for (let i = 0, again = 0; i < 60 && again < 3; i++) {
    await press("Tab", 9); again = mark(focus()) ? 0 : again + 1;
    if (focus().matches("toolbarbutton, .tabbrowser-tab, .sennit-space, #urlbar :not(input)")) for (let j = 0; j < 20; j++) { const was = focus(); await press("ArrowRight", 39); if (focus() == was) break; mark(focus()); }
  }
  is(`${name}: never reached`, needed().filter(e => !seen.has(e)).map(label), []);
  is(`${name}: each shows the ring of Sennit`, bare, []);
  is(`${name}: the focus is never out of sight`, hidden, []);
}
