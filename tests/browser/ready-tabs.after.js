// After a start the tabs that were used last get their pages ahead, so that a click shows them at once. The rest wait.
const { Sleep } = ChromeUtils.importESModule("resource:///modules/sennit/Sleep.sys.mjs"), READY = "sennit.ready.tabs";
const tab = name => gBrowser.tabs.find(t => t.label == name), waits = () => ["Front", "Oldest", "Older", "Recent", "Latest", "Mail", "Elsewhere"].filter(name => tab(name).hasAttribute("pending")), seen = async () => (await (await fetch("http://127.0.0.1:8765/seen-requests")).text());
await until("the tabs are back", () => tab("Latest")); await wait(1500);
is("by itself only the front tab has its page", waits(), ["Oldest", "Older", "Recent", "Latest", "Mail", "Elsewhere"]); await seen();
is("0 turns it off", [await Sleep.wakeRecent(window), waits().length], [0, 6]);
// During Focus nothing loads that nobody opened. A tab that was on a listed site before opens without a question, asleep or not, and stays.
const F = window.gSennit.focus, count = gBrowser.tabs.length; F.start({ text: "Write", what: "page", minutes: 0, sites: ["127.0.0.1"] }); await wait(300);
Services.prefs.setIntPref(READY, 3); is("nothing loads ahead during Focus", [await Sleep.wakeRecent(window), waits().length], [0, 6]);
is("its address counts as open", tab("Oldest").linkedBrowser.currentURI.host, "127.0.0.1"); gBrowser.selectedTab = tab("Oldest"); await until("it opens", () => !tab("Oldest").hasAttribute("busy") && gBrowser.selectedBrowser.contentTitle == "Oldest"); is("without a question", [F.asks.length, gBrowser.tabs.length], [0, count]);
F.end(); await wait(500); gBrowser.selectedTab = tab("Front"); await wait(300); await seen();
const slept = waits().length;
// On battery two at most, those used last. Plugged in later, the rest of the share may still come.
const { navigator } = window; Object.defineProperty(navigator, "getBattery", { value: async () => ({ charging: false }), configurable: true }); const loading = () => gBrowser.tabs.filter(t => Sleep.woken.has(t) && (t.hasAttribute("pending") || t.hasAttribute("busy"))).length; is("two on battery, both at the same time", [await Sleep.wakeRecent(window), loading()], [2, 2]); await until("both have their page", () => waits().length == slept - 2 && !loading()); is("and no more", [await Sleep.wakeRecent(window), waits().length], [0, slept - 2]); delete navigator.getBattery;
window.dispatchEvent(new CustomEvent("SSWindowRestored")); await until("they come", () => waits().length <= slept - 3); await wait(1500);
is("the last three, in any Space", waits(), ["Older", "Mail"]); is("the front stays in front", gBrowser.selectedTab.label, "Front");
const asked = await seen(); is("each page is asked for once", ["Latest", "Recent", "Elsewhere", "Older"].map(name => asked.split(name).length - 1), [1, 1, 1, 0]);
await Sleep.check(Date.now() + 60 * 60 * 1000); is("they do not fall asleep again at once", waits().filter(name => name != "Oldest"), ["Older", "Mail"]);
gBrowser.selectedTab = tab("Latest"); await wait(50); is("a click shows it at once", [tab("Latest").hasAttribute("busy"), gBrowser.selectedBrowser.contentTitle], [false, "Latest"]);
is("by memory, and when speed comes first", [false, true].map(isFast => [4, 8, 16, 32].map(gb => Sleep.readyTabs(isFast, gb * 1e9 * 0.98))), [[0, 2, 5, 5], [1, 4, 10, 10]]);
window.dispatchEvent(new CustomEvent("SSWindowRestored")); await wait(2500); is("a second window or a reopened one does not start the count again", waits().length, slept - 3);
// Its switch in Sennit Settings
await openPreferences("paneSennitTabs"); await wait(2000); const page = gBrowser.selectedBrowser.contentDocument, tick = () => page.querySelector('[data-key="ready"]'); is("the switch says on", tick().checked, true);
tick().click(); await wait(300); is("off", [Services.prefs.getIntPref(READY), tick().checked], [0, false]); tick().scrollIntoView({ block: "center" }); await wait(200); await picture("ready-switch"); page.querySelector('[data-key="undo"]').click(); await wait(300); is("Undo", Services.prefs.getIntPref(READY), 3);
