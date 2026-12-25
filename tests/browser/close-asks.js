// "request-close" in the Home decision table (docs/home.md): a page may ask before it goes. Staying changes nothing, leaving goes on as usual.
await until("Spaces are ready", () => S.row); await layout({ edge: "left" }, 1280, 800);
Services.prefs.setBoolPref("dom.disable_beforeunload", false);
const ask = "addEventListener('beforeunload', e => e.preventDefault())";
const page = async (name, script = "") => { const tab = (gBrowser.selectedTab = gBrowser.addTrustedTab(`${url(name)}#${encodeURIComponent(script)}`)); await until(`${name} opens`, () => tab.label == name); await wait(400); return tab; };
const click = async () => { const box = gBrowser.selectedBrowser.getBoundingClientRect(); for (const type of ["mousedown", "mouseup"]) { window.synthesizeMouseEvent(type, box.x + 300, box.y + 300, { button: 0, clickCount: 1, inputSource: MouseEvent.MOZ_SOURCE_MOUSE }, { isDOMEventSynthesized: false }); } await wait(400); };
const dialog = () => { const found = gBrowser.getTabDialogBox(gBrowser.selectedBrowser).getContentDialogManager()._dialogs[0]?._frame.contentDocument?.getElementById("commonDialog"); return found?._buttons && found; };
const answer = async stay => { await until("the page asks", dialog); await wait(800); stay ? dialog().cancelDialog() : dialog().acceptDialog(); await wait(900); };
const labels = () => gBrowser.visibleTabs.filter(tab => !S.isEmptyPage(tab)).map(tab => tab.label);

const start = gBrowser.selectedTab, letter = await page("Letter", ask); gBrowser.removeTab(start); await click(); await wait(300);
is("one tab in this Space", labels(), ["Letter"]);
setTimeout(() => BrowserCommands.closeTabOrWindow()); /* It waits for the answer. */ await answer(true); is("staying keeps the last tab, and Home does not cover it", [labels(), gBrowser.selectedTab == letter, gSennit.home.isOver ?? false], [["Letter"], true, false]);
setTimeout(() => BrowserCommands.closeTabOrWindow()); /* It waits for the answer. */ await answer(false); is("leaving shows Home, and the window lives", [labels(), !!document.querySelector("#sennit-home .card"), window.closed], [[], true, false]);

// Unload of a pin: closing puts it to sleep, unless its page asks to stay
const pin = await page("Draft", ask); S.pin(pin, 0); await wait(400); await click();
setTimeout(() => BrowserCommands.closeTabOrWindow()); /* It waits for the answer. */ await answer(true); is("a pin that stays is open and awake", [labels(), !!S.describe(pin).pin, pin.hasAttribute("pending")], [["Draft"], true, false]);
setTimeout(() => BrowserCommands.closeTabOrWindow()); /* It waits for the answer. */ await answer(false); is("a pin that goes stays in its place", labels(), ["Draft"]);

