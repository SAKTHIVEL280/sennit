await SessionStore.promiseAllWindowsRestored; await wait(1500);
const windows = () => [...Services.wm.getEnumerator("navigator:browser")];
const names = () => windows().map(win =>
  win.gBrowser.tabs.filter(t => !win.gSennit.spaces.isEmptyPage(t)).map(t => t.label).join()).sort();
const both = ["Mail,Draft,Elm,Ash", "Mail,Draft,Start,Oak"];
is("both windows return with every tab, and with one Essential and one pin each", names(), both);

// The same for a window that was closed and brought back.
const other = windows().find(win => win != window);
other.close(); await until("it closes", () => windows().length == 1); await wait(500);
SessionStore.undoCloseWindow(0); await until("it returns", () => windows().length == 2); await wait(2500);
is("a closed window returns whole", names(), both);
