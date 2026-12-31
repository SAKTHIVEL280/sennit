// DSN-03: only what the catalog in docs/motion.md allows moves, with its curves and times. Nothing moves after a key.
Services.prefs.setIntPref("ui.prefersReducedMotion", 0); const root = getComputedStyle(document.documentElement), token = name => root.getPropertyValue(`--sennit-${name}`).trim();
const times = ["fast", "base", "moderate", "slow"].map(name => parseFloat(token(`duration-${name}`))), curves = ["out", "in-out", "fade"].map(name => token(`ease-${name}`).replace(/\s/g, "")), allowed = ["transform", "translate", "opacity", "background-color", "color"];
let act = "", watching = true; const wrong = new Set(), main = new Set(), ran = {};
const watch = () => {
  for (const one of document.getAnimations()) {
    const { effect } = one, { target } = effect ?? {}; if (!target || one.playState != "running" || target.closest(".tab-throbber") || target.matches("panel:not([panelopen], [animating])")) continue; // Nobody sees a closed panel. The sign of a page that loads is progress.
    const { duration, easing } = effect.getComputedTiming(), frames = effect.getKeyframes(), curve = [easing, frames[0].easing].map(e => e.replace(/\s/g, "")).find(e => e != "linear") ?? "linear", name = `${act}: ${target.id || target.localName + "." + target.className + " in " + target.parentElement?.id}`;
    for (const { property, runningOnCompositor } of effect.getProperties()) { (ran[act] ??= new Set()).add(property); if (!allowed.includes(property)) wrong.add(`${name} ${property}`); if (/transform|opacity/.test(property) && !runningOnCompositor && one.currentTime > 60) main.add(`${name} ${property}`); }
    if (!times.includes(duration)) wrong.add(`${name} ${duration} ms`); if (!curves.includes(curve)) wrong.add(`${name} ${curve}`);
  }
  if (watching) requestAnimationFrame(watch);
};
requestAnimationFrame(watch);
const mouse = el => { const r = el.getBoundingClientRect(); for (const type of ["mousemove", "mousedown", "mouseup"]) window.synthesizeMouseEvent(type, r.x + r.width / 2, r.y + r.height / 2, { button: 0, clickCount: 1, inputSource: MouseEvent.MOZ_SOURCE_MOUSE }, { isDOMEventSynthesized: false }); };
const key = (name, more) => { const tip = Cc["@mozilla.org/text-input-processor;1"].createInstance(Ci.nsITextInputProcessor); tip.beginInputTransactionForTests(window); const control = new KeyboardEvent("", { key: "Control", code: "ControlLeft", keyCode: 17 }), e = new KeyboardEvent("", { key: name, ...more }); tip.keydown(control); tip.keydown(e); tip.keyup(e); tip.keyup(control); };
const step = async (name, run) => { act = name; await run(); await wait(500); }, moves = name => ["transform", "opacity"].filter(part => ran[name]?.has(part));
S.create({ name: "Thesis", icon: "school", color: "green" }); S.switchTo(Spaces.all[0]); await layout({ edge: "left" }, 1280, 800);
const names = ["One", "Two", "Three", "Four"], tabs = []; for (const name of names) tabs.push(await open(name));
for (const edge of ["left", "top"]) {
  await step(`${edge}: the tabs change their side`, () => layout({ edge }, 1280, 800)); gBrowser.selectedTab = tabs[1]; await wait(400);
  await step(`${edge}: a tab opens beside the others`, () => { window.dispatchEvent(new MouseEvent("mousedown")); gBrowser.addTrustedTab(url("Between"), { tabIndex: gBrowser.tabs.indexOf(tabs[1]) }); });
  is(`${edge}: the new one fades in, the others make room`, moves(`${edge}: a tab opens beside the others`), ["transform", "opacity"]); const between = gBrowser.tabs.find(t => t.label == "Between"); mouse(between); await wait(500);
  await step(`${edge}: a tab closes`, () => mouse(between.querySelector(".tab-close-button"))); is(`${edge}: the others close the gap`, [between.isConnected, moves(`${edge}: a tab closes`)[0]], [false, "transform"]);
  const at = tabs.map(t => t.getBoundingClientRect()).map(r => (edge == "left" ? r.top : r.left)); is(`${edge}: they stand in line again`, new Set(at.slice(1).map((a, i) => Math.round(a - at[i]))).size, 1);
  const count = gBrowser.visibleTabs.length; await step(`${edge}: Ctrl+T`, () => { key("t", { code: "KeyT", keyCode: 84 }); gBrowser.addTrustedTab(url("Typed")); }); is(`${edge}: nothing moves after a key`, moves(`${edge}: Ctrl+T`).filter(p => p == "transform"), []); gBrowser.removeTab(gBrowser.tabs.find(t => t.label == "Typed")); await wait(300);
  await step(`${edge}: another Space`, () => { window.dispatchEvent(new MouseEvent("mousedown")); S.switchTo(Spaces.all[1]); }); await step(`${edge}: and back`, () => { window.dispatchEvent(new MouseEvent("mousedown")); S.switchTo(Spaces.all[0]); }); is(`${edge}: the tabs of the Space slide in`, moves(`${edge}: and back`), ["transform", "opacity"]);
}
window.synthesizeMouseEvent("mousemove", 640, 500, { inputSource: MouseEvent.MOZ_SOURCE_MOUSE }, { isDOMEventSynthesized: false }); await wait(500); // away from the tabs and their previews
await step("a choice of the look", () => layout({ edge: "top", corners: "round", spacing: "dense" }, 1280, 800)); is("spacing and corners change at once", moves("a choice of the look"), []); await layout({ edge: "top" }, 1280, 800);
watching = false; is("only what the catalog allows", [...wrong], []); is("on the compositor", [...main], []); Services.prefs.setIntPref("ui.prefersReducedMotion", 1);
