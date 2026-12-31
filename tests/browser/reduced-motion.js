// DSN-04: with less movement nothing moves, fades last 100 ms at most, and every action still ends the same way.
const PREF = "ui.prefersReducedMotion", { Layout } = gSennit; Services.prefs.clearUserPref(PREF); await wait(200); const WINDOWS = matchMedia("(prefers-reduced-motion: reduce)").matches; Services.prefs.setIntPref(PREF, 0); // Like Windows, which moves here.
let act = "", watching = true; const moved = new Set(), long = new Set(), seen = { windows: new Set(), less: new Set() }; let mode = "windows";
const watch = () => {
  for (const one of document.getAnimations()) {
    const { effect } = one, { target } = effect ?? {}; if (!target || one.playState != "running") continue;
    const parts = new Set(effect.getProperties().map(({ property }) => property)), name = `${act}: ${target.id || target.localName}${effect.pseudoElement ?? ""}`;
    for (const part of parts) { seen[mode].add(part); if (mode == "less" && !["opacity", "visibility", "background-color", "color"].includes(part)) moved.add(`${name} ${part}`); }
    if (mode == "less" && effect.getComputedTiming().duration > 100) long.add(`${name} ${effect.getComputedTiming().duration}`);
  }
  if (watching) requestAnimationFrame(watch);
};
requestAnimationFrame(watch);
const mouse = (el, ...types) => { const r = el.getBoundingClientRect(); for (const type of types.length ? types : ["mousemove", "mousedown", "mouseup"]) window.synthesizeMouseEvent(type, r.x + r.width / 2, r.y + r.height / 2, { button: 0, clickCount: 1, inputSource: MouseEvent.MOZ_SOURCE_MOUSE }, { isDOMEventSynthesized: false }); };
const shown = e => { const r = e?.getBoundingClientRect(); return !!r && r.width > 0 && r.right > 0 && r.bottom > 0 && r.left < innerWidth && r.top < innerHeight && e.checkVisibility({ opacityProperty: true, visibilityProperty: true }); };
const $ = id => document.getElementById(id), home = () => shown(document.querySelector("#sennit-home .cards"));
S.create({ name: "Thesis", icon: "school", color: "green" }); S.switchTo(Spaces.all[0]); const paper = await open("Sample sizes");
const ends = {};
const all = async () => {
  const end = (ends[mode] = []); const step = async (name, run, look) => { act = name; await run(); await wait(450); end.push(`${name}: ${look()}`); };
  const layoutOf = change => layout({ motion: mode, ...change }, 1280, 800);
  for (const edge of ["left", "top"]) {
    await step(`tabs ${edge}`, () => layoutOf({ edge }), () => shown(paper)); gBrowser.selectedTab = paper; await wait(300); const count = gBrowser.visibleTabs.length;
    await step("a tab opens", () => gBrowser.addTrustedTab("about:blank"), () => gBrowser.visibleTabs.length - count); await step("a tab closes", () => gBrowser.removeTab(gBrowser.visibleTabs.at(-1), { animate: true }), () => gBrowser.visibleTabs.length - count);
    await step("Home opens", () => mouse($("home-button")), home); await step("Home closes", () => mouse($("home-button")), home);
    await step("another Space", () => S.switchTo(Spaces.all[1]), () => S.now.name); await step("and back", () => S.switchTo(Spaces.all[0]), () => S.now.name); gBrowser.selectedTab = paper;
    await step("a message", () => gSennit.say("Saved"), () => shown($("sennit-message")));
    await step("Customize opens", () => gSennit.customize.open(), () => shown($("sennit-customize"))); await step("Customize closes", () => gSennit.customize.close(), () => shown($("sennit-customize")));
  }
  await step("Peek opens", () => { gSennit.peek.next = paper; gBrowser.addTrustedTab(url("Asks")); }, () => gSennit.peek.shown?.label); await step("Peek closes", () => gSennit.peek.close({ detail: 1 }), () => !!gSennit.peek.shown);
  await step("the address opens in the middle", async () => { await layoutOf({ edge: "left", address: "column" }); mouse(gURLBar); }, () => [document.documentElement.getAttribute("sennit-seek"), getComputedStyle(gURLBar, "::backdrop").opacity]);
  await step("and closes", () => { gURLBar.view.close(); gURLBar.handleRevert(); gURLBar.blur(); }, () => document.documentElement.hasAttribute("sennit-seek"));
  await layoutOf({ edge: "left", compact: true }); const column = $("sidebar-container");
  await step("hidden tabs come back", () => gSennit.show("tabs", true), () => shown(column)); await step("and hide", () => gSennit.show("tabs", false), () => shown(column));
  await step("the hidden bar comes back", () => gSennit.show("bar", true), () => shown($("nav-bar"))); await step("and hides", () => gSennit.show("bar", false), () => shown($("nav-bar")));
  await layoutOf({ edge: "left" }); if (!home()) mouse($("home-button")); await wait(400);
  await step("Edit Home opens", () => mouse(gSennit.home.editButton), () => shown(gSennit.home.panel)); await step("a card grows", () => gSennit.home.change(saved => (saved.cards[0].w = saved.cards[0].w == 4 ? 6 : 4)), () => home());
  const held = document.querySelector(".sennit-button:enabled"); act = "a pressed button"; mouse(held, "mousemove", "mousedown"); await wait(60); end.push(["pressed", mode == "less" ? getComputedStyle(held).scale == "none" : getComputedStyle(held).scale == "0.97"].join(" ")); mouse(document.documentElement, "mousemove", "mouseup"); await wait(100);
};
await all(); mode = "less"; await all(); watching = false;
is("it did move before", ["transform", "opacity"].every(part => seen.windows.has(part)), true); is("nothing moves", [...moved], []); is("no fade is longer than 100 ms", [...long], []); is("every action ends the same way", ends.less, ends.windows);
is("the fades are still there", seen.less.has("opacity"), true);
// The choice: for every page too, with Undo, and Windows decides again afterwards
is("pages are told", [matchMedia("(prefers-reduced-motion: reduce)").matches, Layout.get().motion], [true, "less"]);
Layout.set({ motion: "windows" }); await wait(200); is("Windows decides", [Services.prefs.prefHasUserValue(PREF), matchMedia("(prefers-reduced-motion: reduce)").matches], [false, WINDOWS]);
Layout.undo(); await wait(200); is("Undo", matchMedia("(prefers-reduced-motion: reduce)").matches, true); Layout.set({ motion: "windows" }); await wait(200);
