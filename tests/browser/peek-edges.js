// "Cases that need care" under "Peek" in docs/product.md.
const P = gSennit.peek;
const shown = () => P.shown?.label ?? null;
const page = (win, name, script = "") => {
  const tab = win.gBrowser.addTrustedTab(`${url(name)}#${encodeURIComponent(script)}`);
  return until(`${name} opens`, () => tab.label == name && tab);
};
const peek = async (win, under, name, script = "") => {
  win.gSennit.peek.next = under;
  const tab = await page(win, name, script);
  await wait(500);
  return tab;
};
const click = async (x, y) => {
  const box = gBrowser.selectedBrowser.getBoundingClientRect();
  for (const type of ["mousedown", "mouseup"]) {
    window.synthesizeMouseEvent(type, box.x + x, box.y + y, { button: 0, clickCount: 1, inputSource: MouseEvent.MOZ_SOURCE_MOUSE }, { isDOMEventSynthesized: false });
  }
  await wait(700);
};
const dialog = () => {
  const found = gBrowser.getTabDialogBox(gBrowser.selectedBrowser).getContentDialogManager()._dialogs[0]?._frame.contentDocument?.getElementById("commonDialog");
  return found?._buttons && found;
};
Services.prefs.setBoolPref("dom.disable_beforeunload", false);

const first = gBrowser.selectedTab;
const home = await page(window, "Reading"); gBrowser.selectedTab = home; await wait(400);
gBrowser.removeTab(first);

// Unsaved text
const big = "position:fixed;inset:0;width:100%;height:100%";
await peek(window, home, "Letter", `document.body.innerHTML='<textarea style="${big}"></textarea>'; addEventListener("beforeunload", e => e.preventDefault())`);
await click(100, 100);
P.close(); await until("the page's own warning comes", dialog);
is("before Peek closes", shown(), "Letter");
await wait(800); dialog().cancelDialog(); await wait(700);
is("staying keeps Peek", shown(), "Letter");
P.close(); await until("the warning comes again", dialog);
await wait(800); dialog().acceptDialog(); await until("leaving closes it", () => !P.shown);
is("and only it", gBrowser.selectedTab.label, "Reading");

// A link inside Peek that asks for a new tab stays in the same Peek
const inside = await peek(window, home, "Chapter", `document.body.innerHTML='<a style="${big}" target="_blank" href="${url("Footnote")}">x</a>'`);
await click(100, 100); await wait(900);
is("one Peek for each tab", [shown(), inside.closing || !inside.isConnected, gBrowser.visibleTabs.length], ["Footnote", true, 1]);

// The page under it cannot ask for anything while it is covered
const at = home.linkedBrowser.browsingContext.currentWindowGlobal;
is("the covered page is not the active one", [Services.focus.activeBrowsingContext == at.browsingContext, gBrowser.selectedBrowser == home.linkedBrowser], [false, false]);

// Full screen
gBrowser.selectedTab = home; await wait(300);
await peek(window, home, "Film", `document.body.innerHTML='<button style="${big}">x</button>'; document.querySelector("button").onclick = () => document.body.requestFullscreen()`);
await click(100, 100); await until("the film fills the screen", () => document.documentElement.hasAttribute("inDOMFullscreen")); await wait(800);
const film = P.shown.linkedBrowser.getBoundingClientRect();
is("whole", [film.width, film.height], [window.innerWidth, window.innerHeight]);
document.exitFullscreen?.call(document); await FullScreen.exitDomFullScreen?.(); await until("full screen ends", () => !document.documentElement.hasAttribute("inDOMFullscreen")); await wait(500);
is("back in Peek", [shown(), !!document.getElementById("sennit-peek-bar")], ["Film", true]);

// Spaces and pins
const other = S.create({ name: "Thesis", icon: "book", color: "teal" }); await wait(300);
const [one, two] = Spaces.all;
S.switchTo(two); await wait(500);
is("it hides with its Space", shown(), null);
S.switchTo(one); await wait(500);
is("and comes back with it", shown(), "Film");
S.pin(home); await wait(500);
is("pinning its tab keeps it", shown(), "Film");
gBrowser.removeTab(home); await wait(700);
is("putting the pin's page away closes it", [shown(), gBrowser.tabs.some(t => !t.closing && t.label == "Film")], [null, false]);

// A private window
const secret = OpenBrowserWindow({ private: true }); await wait(2500);
const under = await page(secret, "Secret"); secret.gBrowser.selectedTab = under;
const closedBefore = SessionStore.getClosedTabCountForWindow(window);
const over = await peek(secret, under, "Hidden");
is("Peek is private too", [secret.gSennit.peek.shown == over, over.linkedBrowser.browsingContext.usePrivateBrowsing], [true, true]);
await secret.gSennit.peek.close(); await wait(300);
is("and leaves nothing here", [SessionStore.getClosedTabCountForWindow(window), !!(await PlacesUtils.history.fetch(url("Hidden")))], [closedBefore, false]);
secret.close();

// For the restart
const kept = await page(window, "Kept"); gBrowser.selectedTab = kept; await wait(400);
await peek(window, kept, "Aside"); await wait(1500);
is("it is open before the restart", shown(), "Aside");
