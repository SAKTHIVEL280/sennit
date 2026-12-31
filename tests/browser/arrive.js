// DSN-03: what a click opens comes from the place of that click. After a key it only fades. DSN-04: Sennit can move although Windows says no.
const REDUCED = "ui.prefersReducedMotion", { Layout } = gSennit, standard = Services.prefs.getDefaultBranch("");
const windowsMoves = on => (standard.setIntPref(REDUCED, on ? 0 : 1), Services.prefs.clearUserPref(REDUCED)), still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
let ran = new Set(), firsts = [], watching = true;
const watch = () => { for (const doc of [document, gBrowser.selectedBrowser.contentDocument]) for (const one of doc?.getAnimations() ?? []) { const { target } = one.effect ?? {}; if (!target || !(target.classList.contains("sennit-pop") || ["sennit-sheet", "sennit-customize", "sennit-message", "mainPrefPane"].includes(target.id))) continue; const name = target.id || "pop"; for (const { property } of one.effect.getProperties()) ran.add(`${name} ${property} ${one.effect.getComputedTiming().duration}`); if (one.effect.getKeyframes()[0].transform) firsts.push([target, one.effect.getKeyframes()[0].transform]); } if (watching) requestAnimationFrame(watch); };
requestAnimationFrame(watch);
const press = (el, win = window) => { const r = el.getBoundingClientRect(); for (const type of ["mousemove", "mousedown", "mouseup"]) win.synthesizeMouseEvent(type, r.x + r.width / 2, r.y + r.height / 2, { button: 0, clickCount: 1, inputSource: MouseEvent.MOZ_SOURCE_MOUSE }, { isDOMEventSynthesized: false }); };
const key = () => { const tip = Cc["@mozilla.org/text-input-processor;1"].createInstance(Ci.nsITextInputProcessor); tip.beginInputTransactionForTests(window); const e = new KeyboardEvent("", { key: "Shift", code: "ShiftLeft", keyCode: 16 }); tip.keydown(e); tip.keyup(e); };
const step = async run => { ran = new Set(); firsts = []; await run(); await wait(500); return [...ran].sort(); };
windowsMoves(true); await layout({ edge: "left" }, 1280, 800); await wait(300); is("Windows moves", still(), false);

// Each kind of window that opens over the page
const ribbon = [...document.querySelectorAll(".sennit-ribbon")].find(one => one.checkVisibility());
is("bookmarks by a click", await step(() => press(ribbon)), ["sennit-shelf opacity 160", "sennit-shelf transform 160"]);
{ const [[shelf, frame]] = firsts, r = shelf.getBoundingClientRect(), b = ribbon.getBoundingClientRect(), m = new DOMMatrix(frame), c = [r.x + r.width / 2, r.y + r.height / 2], p = [b.x + b.width / 2, b.y + b.height / 2]; // The pressed point is the one that does not move.
  is("it grows from the button", p.map((at, i) => Math.abs(c[i] + (at - c[i]) * m.a + [m.e, m.f][i] - at) < 1), [true, true]); is("from a little smaller", m.a.toFixed(2), "0.96"); }
gSennit.bookmarks.closeShelf(); is("bookmarks by a key", await step(() => (key(), gSennit.bookmarks.openShelf())), ["sennit-shelf opacity 100"]); gSennit.bookmarks.closeShelf();
const pressed = () => press(document.getElementById("sennit-spaces"));
is("Customize", await step(() => (pressed(), gSennit.customize.open())), ["sennit-customize opacity 160", "sennit-customize transform 160"]); gSennit.customize.close(); await wait(200);
is("a new Space rises", await step(() => (pressed(), S.openForm())), ["sennit-sheet opacity 160", "sennit-sheet transform 160"]); is("by a key", await step(() => (key(), S.openForm())), ["sennit-sheet opacity 100"]); S.closeForm();
// A message leaves as it came, and its buttons work once.
let undone = 0; gSennit.say("Saved", () => undone++); await wait(300); const message = document.getElementById("sennit-message"), undo = message.querySelector("button"); press(undo); press(undo); await wait(300); is("Undo works once", [undone, message.isConnected], [1, false]);

// Sennit Settings: another section by a click
await openPreferences("paneSennitLook"); await wait(1500); const page = gBrowser.selectedBrowser.contentWindow, chip = id => page.document.querySelector(`[data-key="section-${id}"]`);
is("another section", await step(() => press(chip("tabs"), page)), ["mainPrefPane opacity 160", "mainPrefPane transform 160"]);
is("by a key", await step(() => { key(); page.gotoPref("paneSennitHome"); }), ["mainPrefPane opacity 100"]);

// Windows shows no animations: nobody is told twice, and one click lets Sennit move.
const TOLD = "sennit.motion.told", note = () => document.getElementById("sennit-motion-note"); is("no note while Windows moves", !!note(), false);
gBrowser.removeTab(gBrowser.selectedTab); windowsMoves(false); Services.prefs.clearUserPref(TOLD); await wait(500);
is("the note", [still(), note()?.checkVisibility()], [true, true]); await picture("motion-note-left"); await layout({ edge: "top" }, 1280, 800); await wait(300); await picture("motion-note-top");
Services.prefs.clearUserPref("sennit.corner.told"); await layout({ edge: "left", address: "column" }, 1280, 800); is("one note after the other", [!!document.getElementById("sennit-corner-note"), !!note()], [true, false]); Services.prefs.setBoolPref("sennit.corner.told", true); await wait(300); is("then this one", !!note(), true); await picture("motion-note-column");
note().querySelector(".main").click(); await wait(500); is("Sennit moves, and smooth scrolling too", [Layout.get().motion, still(), Services.prefs.getBoolPref("general.smoothScroll"), !!note()], ["full", false, true, false]);
Layout.set({ motion: "windows" }); await wait(400); is("Windows decides again, without a second note", [still(), Services.prefs.getBoolPref("general.smoothScroll"), !!note()], [true, false, false]);
Services.prefs.clearUserPref(TOLD); await wait(300); [...note().querySelectorAll("button")].at(-1).click(); await wait(300); is("Keep it still", [Layout.get().motion, still(), !!note()], ["windows", true, false]);
watching = false; windowsMoves(true); Services.prefs.setIntPref(REDUCED, 1);
