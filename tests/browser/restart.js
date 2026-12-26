// Leaves two Spaces with tabs, Essentials and a pin. restart.after.js looks at them after a restart.
const { ContextualIdentityService: C } = ChromeUtils.importESModule("resource://gre/modules/ContextualIdentityService.sys.mjs");
gBrowser.selectedTab = await open("Start"); await wait(200);
gBrowser.removeTab(gBrowser.tabs[0]);
for (const name of ["Mail", "Calendar"]) {
  gBrowser.pinTab(await open(name));
}
S.pin(await open("Draft")); await wait(200);
// An Essential that was closed sleeps under its saved icon.
gBrowser.selectedTab = gBrowser.tabs.find(t => t.label == "Mail"); await wait(300); BrowserCommands.closeTabOrWindow(); await wait(500);
is("a closed Essential keeps its icon", gBrowser.tabs.find(t => t.label == "Mail").getAttribute("image")?.startsWith("page-icon:"), true);
gBrowser.selectedTab = gBrowser.tabs.find(t => t.label == "Start"); await wait(200);
gBrowser.addTabGroup([await open("Oak"), await open("Elm")], { label: "Trees", color: "green" }).collapsed = true;
const box = C.create("University", "fingerprint", "toolbar").userContextId;
S.create({ name: "Thesis", icon: "school", color: "violet", container: box }); await wait(200);
BrowserCommands.openTab({ url: url("Journal") });
await until("Journal opens", () => gBrowser.selectedTab.label == "Journal"); await wait(500);
await fetch("http://127.0.0.1:8765/seen-requests"); // starts a new list
