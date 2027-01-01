// The start after damaged-settings.js. Errors of our own files fail the test by themselves (run.py).
const el = id => document.getElementById(id);
await until("Spaces are ready", () => S.row); await wait(800); is("the window is there and works", [S.now.name, gSennit.now.edge, gBrowser.tabs.filter(t => !t.hidden && !S.isEmptyPage(t)).length > 0, gURLBar.isConnected], ["Personal", "left", true, true]);
await open("Later"); is("a page opens", gBrowser.selectedBrowser.checkVisibility(), true); await gSennit.panel.open("notes"); gSennit.panel.close(); gSennit.focus.open(); await wait(100); is("Focus too", !!el("sennit-focus-form"), true); gSennit.focus.close();
for (const pane of ["paneSennitLook", "paneSennitTabs", "paneSennitData"]) { openPreferences(pane); await wait(600); is(`${pane} is filled`, gBrowser.selectedBrowser.contentDocument.body.textContent.length > 200, true); }
