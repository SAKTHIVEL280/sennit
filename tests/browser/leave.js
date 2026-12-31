// DSN-03: what a click closes fades away, is out of use at once, and can come back meanwhile. After a key it is gone at once. A tab changes its color softly.
const REDUCED = "ui.prefersReducedMotion"; Services.prefs.getDefaultBranch("").setIntPref(REDUCED, 0); Services.prefs.clearUserPref(REDUCED); await layout({ edge: "left" }, 1280, 800);
const press = el => { const r = el.getBoundingClientRect(); for (const type of ["mousemove", "mousedown", "mouseup"]) window.synthesizeMouseEvent(type, r.x + r.width / 2, r.y + r.height / 2, { button: 0, clickCount: 1, inputSource: MouseEvent.MOZ_SOURCE_MOUSE }, { isDOMEventSynthesized: false }); };
const click = () => { gSennit.pressed = Date.now(); gSennit.pressedAt = [200, 700]; }, key = () => (gSennit.pressed = 0), by = id => document.getElementById(id);
const going = el => el.getAnimations().map(a => [a.effect.getProperties().map(p => p.property).join(), a.effect.getTiming().duration, a.effect.getKeyframes().at(-1).opacity]);
const L = gSennit.library.store, a = await open("One"), b = await open("Two"); gBrowser.selectedTab = a; await wait(300);
const PLACES = {
  "sennit-sheet": [() => S.openForm(), () => S.closeForm()], "sennit-customize": [() => gSennit.customize.open(), () => gSennit.customize.close()],
  "sennit-shelf": [() => gSennit.bookmarks.openShelf(), () => gSennit.bookmarks.closeShelf()], "sennit-focus-form": [() => gSennit.focus.open(), () => gSennit.focus.close()],
  "sennit-next": [() => gSennit.pickUp.open(), () => gSennit.pickUp.close()], "sennit-profiles": [() => gSennit.profiles.toggle(), () => gSennit.profiles.close()],
  "sennit-remind": [() => gSennit.remind.open({ title: "Beans", named: true, save: () => null }), () => gSennit.remind.close()],
};
for (const [id, [show, close]] of Object.entries(PLACES)) {
  click(); await show(); const el = await until(`${id} opens`, () => by(id)); await wait(300);
  click(); close(); is(`${id}: it fades`, going(el), [["opacity", 100, "0"]]); is(`${id}: out of use at once`, [getComputedStyle(el.querySelector("button")).pointerEvents, el.contains(document.activeElement)], ["none", false]);
  click(); await show(); await wait(400); const now = by(id); is(`${id}: opened again meanwhile, one is there`, [document.querySelectorAll(`#${id}`).length, now?.hasAttribute("sennit-leaving"), now?.checkVisibility(), now && getComputedStyle(now).opacity], [1, false, true, "1"]);
  key(); close(); is(`${id}: after a key it is gone at once`, by(id), null);
}
// Text that was typed and not saved comes back in the same window, also while that one still fades
click(); gSennit.remind.open({ title: "Beans", named: true, save: () => null }); await wait(300); const form = by("sennit-remind"), field = form.querySelector("input"); let changes = 0; field.addEventListener("change", () => changes++); field.focus(); field.setUserInput("Water the beans");
click(); gSennit.remind.close(); is("closing saves nothing by itself", changes, 0); click(); by("sennit-message").querySelector("button").click(); await wait(400); is("the same window again, with its text", [by("sennit-remind") == form, form.hasAttribute("sennit-leaving"), form.checkVisibility(), field.value], [true, false, true, "Water the beans"]); key(); gSennit.remind.close();
// The panel of Edit Home leaves to its side, and Home has its room at once
{ const { home } = gSennit; await BrowserCommands.home(); await until("Home", () => home.editButton?.checkVisibility()); await wait(500); click(); press(home.editButton); await wait(600); const { panel } = home; press(home.editButton); const [one] = panel.getAnimations();
  is("Edit Home slides out", [one?.effect.getProperties().map(p => p.property), one?.effect.getTiming().duration, getComputedStyle(panel).position], [["transform"], 160, "absolute"]); await wait(400); is("and is gone", panel.isConnected, false); }
// The tabs of a group make room, and the others follow
{ const c = await open("Three"), d = await open("Four"), g = gBrowser.addTabGroup([c], { label: "Trip" }); await wait(500); press(g.labelElement); await wait(20); is("a group shuts: what is below slides", d.getAnimations().length + document.getElementById("tabbrowser-arrowscrollbox-periphery").getAnimations().length > 0, true); await wait(400);
  press(g.labelElement); await wait(20); is("and opens: its tab fades in", c.getAnimations().map(a => a.effect.getProperties()[0].property), ["opacity"]); await wait(300); }
// A tab
await wait(300); press(b); const back = b.querySelector(".tab-background"); await until("the color of a tab changes softly", () => back.getAnimations().some(one => one.transitionProperty == "background-color" && one.effect.getTiming().duration == 100));
