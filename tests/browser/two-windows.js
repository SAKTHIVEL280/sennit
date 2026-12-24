// Quits with two windows open. two-windows.after.js looks at both after the restart.
gBrowser.selectedTab = await open("Start"); await wait(200);
gBrowser.removeTab(gBrowser.tabs[0]);
S.pin(await open("Draft"));
gBrowser.pinTab(await open("Mail"));
await open("Oak");
const second = OpenBrowserWindow(); await wait(2500);
for (const name of ["Elm", "Ash"]) {
  second.gBrowser.selectedTab = second.gBrowser.addTrustedTab(url(name));
  await until(`${name} opens`, () => second.gBrowser.selectedTab.label == name);
}
second.gBrowser.removeTab(second.gBrowser.tabs.find(t => t.label == "New Tab")); await wait(500);
