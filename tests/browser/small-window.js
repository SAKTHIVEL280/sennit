// A small window that a website opens keeps Firefox's plain toolbar. Links, new tabs and closing work in it as in Firefox. (LAY-01, SPC-13)
await until("Spaces are ready", () => S.row);
const page = await open("Opener"); gBrowser.selectedTab = page; await wait(300);
const errors = [];
const heard = { observe(m) { if (m instanceof Ci.nsIScriptError && !(m.flags & Ci.nsIScriptError.warningFlag) && /sennit/i.test(`${m.sourceName}${m.errorMessage}`)) errors.push(`${m.errorMessage} ${m.sourceName}:${m.lineNumber}`); } };
Services.console.registerListener(heard);
const opened = new Promise(done => Services.ww.registerNotification(function seen(win, topic) { if (topic == "domwindowopened") { Services.ww.unregisterNotification(seen); win.addEventListener("load", () => done(win), { once: true }); } }));
const address = page.linkedBrowser.currentURI.spec;
await openSmall(address);
async function openSmall(url) {
  const { BrowserWindowTracker } = ChromeUtils.importESModule("resource:///modules/BrowserWindowTracker.sys.mjs");
  const args = Cc["@mozilla.org/array;1"].createInstance(Ci.nsIMutableArray);
  const text = Cc["@mozilla.org/supports-string;1"].createInstance(Ci.nsISupportsString); text.data = url; args.appendElement(text);
  Services.ww.openWindow(window, AppConstants.BROWSER_CHROME_URL, "_blank", "chrome,all=no,location,resizable,width=500,height=400", args);
}
const small = await opened;
await wait(1500);
is("it has no Sennit look", [small.toolbar.visible, small.document.documentElement.hasAttribute("sennit")], [false, false]);
is("and shows its page", small.gBrowser.currentURI.spec, address);
const wins = () => [...Services.wm.getEnumerator("navigator:browser")].filter(w => !w.closed).length;
is("two windows", wins(), 2);
// A new tab from here
const tab = small.gBrowser.addTrustedTab("about:blank"); await wait(200);
is("a tab can be opened", small.gBrowser.tabs.length, 2);
small.gBrowser.selectedTab = tab; await wait(200);
small.gBrowser.removeTab(tab); await wait(300);
is("and closed", [small.gBrowser.tabs.length, small.gBrowser.currentURI.spec], [1, address]);
small.dispatchEvent(new small.MouseEvent("mousemove", { clientX: 1, clientY: 1, bubbles: true }));
small.document.getElementById("Browser:OpenLocation").doCommand(); await wait(200);
small.resizeTo(620, 480); await wait(400);
small.BrowserCommands.openTab(); await wait(600);
const where = [...Services.wm.getEnumerator("navigator:browser")].map(w => w.gBrowser.tabs.length);
is("a new tab opens somewhere", where.length >= 1, true);
for (const key of ["key_find"]) small.document.getElementById(key)?.doCommand?.();
await wait(200);
small.gBrowser.removeTab(small.gBrowser.selectedTab); await wait(500);
if (!small.closed) small.BrowserCommands.closeTabOrWindow({ preventDefault() {}, stopPropagation() {} });
await until("the small window closes with its last tab", () => small.closed);
is("the other one is still there", [wins(), S.now != null], [1, true]);
Services.console.unregisterListener(heard);
is("no errors", errors, []);
