// DLY-07: Tab reaches every control of Home, Edit Home and each small window or form, and goes on after the last one.
const tip = Cc["@mozilla.org/text-input-processor;1"].createInstance(Ci.nsITextInputProcessor); tip.beginInputTransactionForTests(window); const by = id => document.getElementById(id);
const tab = async () => { const e = new KeyboardEvent("", { key: "Tab", code: "Tab", keyCode: 9 }); tip.keydown(e); tip.keyup(e); await wait(12); };
const label = e => `${e.localName}#${e.id}.${e.className} "${(e.getAttribute("aria-label") || e.textContent || e.title || "").trim().slice(0, 30)}"`;
const CONTROLS = "button, input, select, textarea, a[href], summary, [role=button], [role=slider], [contenteditable=true], [tabindex='0']";
// Buttons that share one stop have -1 except for one, and choices of one kind are moved through with the arrow keys.
const needed = where => [...where.querySelectorAll(CONTROLS)].filter(e => e.checkVisibility({ visibilityProperty: true, opacityProperty: true }) && e.getBoundingClientRect().width && !e.disabled && !e.closest("[aria-hidden=true], [inert]") && e.getAttribute("tabindex") != "-1");
const walk = async (name, id, least) => {
  const where = by(id); needed(where)[0].focus(); const seen = new Set([document.activeElement]); for (let same = 0; same < 3 && seen.size < 300;) { await tab(); same = seen.has(document.activeElement) ? same + 1 : 0; seen.add(document.activeElement); }
  is(`${name}: never reached`, needed(where).filter(e => !seen.has(e) && !(e.type == "radio" && [...seen].some(o => o.type == "radio" && o.name == e.name))).map(label), []); is(`${name}: at least ${least} stops, not ${seen.size}`, seen.size >= least, true);
  if (Services.appinfo.name == "Sennit") { const last = needed(where).findLast(e => e.type != "radio"); last.focus(); await tab(); await wait(200); is(`${name}: Tab goes on from the last, ${label(last)}`, document.activeElement != last, true); } // Needs patches/0019, which Firefox for Linux does not have.
};
const L = gSennit.library.store; await L.add("task", { title: "Water the beans" }); await L.add("task", { title: "Call Ines" }); const page = await open("Ash"); await layout({ edge: "left" }, 1280, 800);
by("home-button").click(); await wait(700); await walk("Home", "sennit-home", 4); gSennit.home.customize(); await wait(800); await walk("Edit Home", "sennit-home", 30); gSennit.home.edit(false); await wait(400);
for (const [name, id, show, least] of [
  ["Customize", "sennit-customize", () => gSennit.customize.open(), 7], ["the shelf", "sennit-shelf", () => gSennit.bookmarks.toggleShelf(), 4], ["profiles", "sennit-profiles", () => gSennit.profiles.toggle(), 4], ["Pick up here", "sennit-next", () => gSennit.pickUp.open(), 3],
  ["Remind me", "sennit-remind", () => gSennit.remind.open({ title: "Water the beans", named: true, save: () => null }), 5], ["Focus", "sennit-focus-form", () => gSennit.focus.open(), 5], ["Edit Space", "sennit-sheet", () => S.openForm(S.now), 7], ["Your day", "sennit-sheet", () => gSennit.day.open(), 5], ["Bookmarks", "sennit-sheet", () => gSennit.bookmarks.open(), 4],
]) { gBrowser.selectedTab = page; await wait(200); await show(); await wait(600); await walk(name, id, least); S.leaveForms(); gSennit.customize.close(); await wait(200); }
