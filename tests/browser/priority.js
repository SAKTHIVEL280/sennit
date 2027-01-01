// What matters most: one choice sets how many tabs are ready after a start, when a tab sleeps, and how Windows runs the pages in the background.
const { Priority } = ChromeUtils.importESModule("resource:///modules/sennit/Priority.sys.mjs"), P = Services.prefs, [READY, MINUTES, ECO] = Priority.prefs;
const state = () => [P.getIntPref(READY, 0), P.getIntPref(MINUTES, 120), P.getBoolPref(ECO, true)], usual = state();
const own = () => Priority.prefs.filter(name => P.prefHasUserValue(name));
is("what Sennit has at first is a balance on Windows too, where Firefox sets the efficiency mode", Priority.prefs.slice(2).every(name => P.getPrefType(name) == P.PREF_INVALID || P.getDefaultBranch("").getBoolPref(name) === true), true); P.setIntPref(READY, -1); is("usually a balance", Priority.now, "balance"); P.clearUserPref(READY); const before = own();
const back = Priority.set("speed"); is("speed", [Priority.now, state()], ["speed", [-2, 480, false]]);
back(); is("the way back leaves nothing behind", [state(), own()], [usual, before]);

const mouse = el => { const label = el.closest("label"), r = label.getBoundingClientRect(), view = el.ownerDocument.defaultView; for (const type of ["mousemove", "mousedown", "mouseup"]) view.synthesizeMouseEvent(type, r.x + r.width / 2, r.y + r.height / 2, { button: 0, clickCount: 1, inputSource: MouseEvent.MOZ_SOURCE_MOUSE }, { isDOMEventSynthesized: false }); };
await openPreferences("paneSennitTabs"); await wait(2000); const page = () => gBrowser.selectedBrowser.contentDocument, radio = id => page().querySelector(`[data-key="priority-${id}"]`);
radio("saving").scrollIntoView({ block: "center" }); await wait(200);
mouse(radio("saving")); await wait(300); is("a click on Battery and memory", [Priority.now, state(), radio("saving").checked], ["saving", [0, 30, true], true]);
is("the other switch goes with it", page().querySelector('[data-key="ready"]').checked, false); is("it says what it does", /30 minutes/.test(radio("saving").closest("fieldset").textContent), true); await picture("priority");
page().querySelector('[data-key="ready"]').click(); await wait(300); is("something of one's own is none of the three", [Priority.now, ["balance", "speed", "saving"].filter(id => radio(id).checked)], ["", []]);
page().querySelector('[data-key="undo"]').click(); await wait(300); is("Undo", [Priority.now, radio("saving").checked], ["saving", true]);
mouse(radio("balance")); await wait(300); is("back to a balance", [Priority.now, state()], ["balance", [-1, 120, true]]);
// A damaged value is no reason to stop.
P.setIntPref(MINUTES, -7); await wait(200); is("a strange number is one's own", Priority.now, ""); Priority.set("balance"); own().forEach(name => P.clearUserPref(name));
