// DSN-03, DSN-05: every kind of movement ten times, and how long each frame stood on the screen. Runs in Sennit's window with the
// helpers of tests/browser/kit.js in front, and gives back one line for each. TABS is how many tabs are open.
const page = name => `data:text/html,<title>${name}</title><body style="font:18px serif;margin:32px 48px"><h1>${name}</h1>${"<p>Trials that run for more than one season lose plots at a steady rate.</p>".repeat(60)}`;
const press = el => { const r = el.getBoundingClientRect(); for (const type of ["mousedown", "mouseup"]) window.synthesizeMouseEvent(type, r.x + r.width / 2, r.y + r.height / 2, { button: 0, clickCount: 1, inputSource: MouseEvent.MOZ_SOURCE_MOUSE }, { isDOMEventSynthesized: false }); };
const hand = () => window.dispatchEvent(new MouseEvent("mousedown")), el = id => document.getElementById(id), add = (name, more = {}) => gBrowser.addTrustedTab(page(name), more);
const settings = async more => { Services.prefs.setStringPref("sennit.layout", JSON.stringify({ edge: "left", motion: "full", ...more })); await wait(900); };
await settings(); const [here] = Spaces.all; if (Spaces.all.length < 2) { S.create({ name: "Garden" }); S.switchTo(here); }
const tabs = gBrowser.tabs.filter(t => /^data:/.test(t.linkedBrowser.currentURI.spec)); while (tabs.length < TABS) { tabs.push(add(`Page ${tabs.length + 1}`)); await wait(40); } gBrowser.selectedTab = tabs[0]; await wait(1500);
// What the display does, with something that moves without any work
const box = document.createElement("div"); box.style.cssText = "position:fixed;top:200px;left:500px;width:120px;height:120px;background:teal;z-index:99"; document.body.append(box); const calm = (await frames(async () => box.animate([{ transform: "none" }, { transform: "translateX(300px)" }], 1000))).times.sort((a, b) => a - b), usual = calm[calm.length >> 1] || 0; box.remove();
let between = null; const group = tabs.length > 9 ? gBrowser.addTabGroup(tabs.slice(5, 9), { label: "Trip", insertBefore: tabs[5] }) : null; await gBrowser.getFindBar(); await wait(500);
const turn = () => { gSennit.pressed = Date.now(); gSennit.places = gSennit.tabPlaces(); group.collapsed = !group.collapsed; };
const pairs = [
  ["A tab opens", () => { hand(); between = add("Between", { tabIndex: 1 }); }, "A tab closes", () => { hand(); gBrowser.removeTab(between); }],
  ["Another Space", () => { hand(); S.switchTo(Spaces.all[1]); }, "And back", () => { hand(); S.switchTo(Spaces.all[0]); }],
  ...(group ? [["A group shuts", turn, "A group opens", turn]] : []),
  ["Peek opens", () => { gSennit.peek.next = gBrowser.selectedTab; add("Asks"); }, "Peek closes", () => gSennit.peek.close({ detail: 1 })],
  ["Home appears", () => press(el("home-button")), null, () => gSennit.home.goBack()],
  ["The find bar opens", () => gFindBar.onFindCommand(), "The find bar closes", () => gFindBar.close()],
  ["The side panel opens", () => { hand(); gSennit.panel.open("notes"); }, "The side panel closes", () => { hand(); gSennit.panel.close(); }],
  ["Customize opens", () => gSennit.customize.open(), "Customize closes", () => gSennit.customize.close()],
  ["The tabs are hidden with the button", () => press(el("sennit-compact")), "The tabs come back with the button", () => press(el("sennit-compact")), () => gSennit.show("tabs", true)],
];
const seen = new Map(), measure = async (name, run) => { const got = await frames(run); if (name) seen.getOrInsertComputed(name, () => []).push(got); await wait(250); };
for (let i = 0; i < TIMES; i++) for (const [open, run, close, back, before] of pairs) { await measure(open, run); if (before) { before(); await wait(500); } await measure(close, back); if (open == "Another Space") gBrowser.selectedTab = tabs[0]; }
await settings({ compact: true, hide: "tabs" }); for (let i = 0; i < TIMES; i++) { await measure("Hidden tabs slide in", () => gSennit.show("tabs", true)); await measure("Hidden tabs slide out", () => gSennit.show("tabs", false)); } await settings();
// SPC-11: the collection of icons, from its first row to its last and back
S.openForm(); await wait(400); [...document.querySelectorAll(".sennit-button")].find(b => b.textContent == "Change icon").click(); await wait(600);
const long = [...document.querySelectorAll(".sennit-icons, .sennit-icons *")].find(e => e.scrollHeight > e.clientHeight + 20 && /auto|scroll/.test(getComputedStyle(e).overflowY));
for (let i = 0; i < TIMES; i++) { const from = long.scrollTop, record = window.windowUtils.startFrameTimeRecording(); long.scrollTo({ top: from > 9 ? 0 : long.scrollHeight, behavior: "smooth" }); await new Promise(done => { long.addEventListener("scrollend", done, { once: true }); setTimeout(done, 3000); }); const [, start = 0, ...times] = window.windowUtils.stopFrameTimeRecording(record).map(Math.round); seen.getOrInsertComputed("The icons scroll", () => []).push({ moved: Math.abs(long.scrollTop - from) > 9, start, times }); await wait(250); }
S.closeForm();
if (group) gBrowser.ungroupTabs?.(group) ?? group.ungroupTabs?.();
return JSON.stringify({ usual, tabs: tabs.length, wrong: bad.splice(0), lines: [...seen].map(([name, all]) => { const times = all.flatMap(one => one.times); return { name, runs: all.length, moved: all.filter(one => one.moved).length, frames: times.length, longest: Math.max(0, ...times), start: Math.max(...all.map(one => one.start)), slow: times.filter(t => t > 25).length, late: times.filter(t => t > usual * 1.5 + 1).length }; }) });
