// After a start the tabs that were used last get their pages ahead, so that a click shows them at once. The rest wait.
const { Sleep } = ChromeUtils.importESModule("resource:///modules/sennit/Sleep.sys.mjs"), READY = "sennit.ready.tabs";
const tab = name => gBrowser.tabs.find(t => t.label == name), waits = () => ["Front", "Oldest", "Older", "Recent", "Latest", "Mail", "Elsewhere"].filter(name => tab(name).hasAttribute("pending")), seen = async () => (await (await fetch("http://127.0.0.1:8765/seen-requests")).text());
await until("the tabs are back", () => tab("Latest")); await wait(1500);
is("by itself only the front tab has its page", waits(), ["Oldest", "Older", "Recent", "Latest", "Mail", "Elsewhere"]); await seen();
is("0 turns it off", [await Sleep.wakeRecent(window), waits().length], [0, 6]);
Services.prefs.setIntPref(READY, 3); window.dispatchEvent(new CustomEvent("SSWindowRestored")); await until("they come", () => waits().length == 3); await wait(1500);
is("the last three, in any Space", waits(), ["Oldest", "Older", "Mail"]); is("the front stays in front", gBrowser.selectedTab.label, "Front");
const asked = await seen(); is("each page is asked for once", ["Latest", "Recent", "Elsewhere", "Older"].map(name => asked.split(name).length - 1), [1, 1, 1, 0]);
await Sleep.check(Date.now() + 60 * 60 * 1000); is("they do not fall asleep again at once", waits(), ["Oldest", "Older", "Mail"]);
gBrowser.selectedTab = tab("Latest"); await wait(50); is("a click shows it at once", [tab("Latest").hasAttribute("busy"), gBrowser.selectedBrowser.contentTitle], [false, "Latest"]);
is("by memory", [4, 8, 16, 32].map(gb => Sleep.readyTabs(gb * 1e9 * 0.98)), [0, 2, 5, 5]);
// Its switch in Sennit Settings
await openPreferences("paneSennitTabs"); await wait(2000); const page = gBrowser.selectedBrowser.contentDocument, tick = () => page.querySelector('[data-key="ready"]'); is("the switch says on", tick().checked, true);
tick().click(); await wait(300); is("off", [Services.prefs.getIntPref(READY), tick().checked], [0, false]); tick().scrollIntoView({ block: "center" }); await wait(200); await picture("ready-switch"); page.querySelector('[data-key="undo"]').click(); await wait(300); is("Undo", Services.prefs.getIntPref(READY), 3);
