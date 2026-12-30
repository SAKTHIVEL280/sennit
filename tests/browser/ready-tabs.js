// DLY-08: leaves tabs that were used at different times. ready-tabs.after.js looks at them after a restart.
gBrowser.selectedTab = await open("Front"); await wait(200); gBrowser.removeTab(gBrowser.tabs[0]);
for (const name of ["Oldest", "Older", "Recent", "Latest"]) { await open(name); await wait(100); }
gBrowser.pinTab(await open("Mail")); await wait(300);
for (const name of ["Oldest", "Older", "Recent", "Latest", "Front"]) { gBrowser.selectedTab = gBrowser.tabs.find(t => t.label == name); await wait(1200); }
S.create({ name: "Thesis", icon: "school", color: "violet" }); await wait(300); BrowserCommands.openTab({ url: url("Elsewhere") }); await until("it opens", () => gBrowser.selectedTab.label == "Elsewhere"); await wait(1200); S.switchTo(Spaces.all[0]); await wait(1200);
is("the front tab", gBrowser.selectedTab.label, "Front");
await fetch("http://127.0.0.1:8765/seen-requests"); // starts a new list
