// Which Home appears, in a real window.
await until("Spaces are ready", () => S.row);
// Real key presses, as Firefox receives them from a keyboard, so its own shortcuts answer too.
const key = (name, { alt = false, code = 0 } = {}, win = window) => {
  const input = Cc["@mozilla.org/text-input-processor;1"].createInstance(Ci.nsITextInputProcessor);
  input.beginInputTransactionForTests(win);
  const held = alt && new win.KeyboardEvent("", { key: "Alt", keyCode: 18 });
  const pressed = new win.KeyboardEvent("", { key: name, keyCode: code });
  held && input.keydown(held);
  input.keydown(pressed);
  input.keyup(pressed);
  held && input.keyup(held);
};
const escape = () => key("Escape", { code: 27 });
const altHome = () => key("Home", { alt: true, code: 36 });
const look = (win = window) => [win.gSennit.home.surface, !win.document.getElementById("sennit-home").hidden];
const typing = () => gURLBar.focused;
const button = document.getElementById("home-button");
const press = async () => (button.click(), await wait(250));
const close = async (win = window) => (win.BrowserCommands.closeTabOrWindow({ ctrlKey: true }), await wait(250));

// The empty view
is("a new window opens on Home without a tab", [look(), gBrowser.visibleTabs.length], [["empty-local", true], 0]);
const second = OpenBrowserWindow(); await wait(2000);
// Not in the first window, because the test tool moves the focus there when it connects.
is("its address bar is ready for typing", [look(second), second.gURLBar.focused, second.gURLBar.value], [["empty-local", true], true, ""]);
second.close(); await wait(200);
is("the Home button is pressed", button.getAttribute("aria-pressed"), "true");
await close();
is("Ctrl+W on the empty view does nothing", [look(), window.closed], [["empty-local", true], false]);
escape(); await wait(200);
is("neither does Escape", look(), ["empty-local", true]);

// A page takes its place
gURLBar.value = url("Start"); gURLBar.handleCommand(); await wait(900);
is("an address typed on Home opens a tab", [look(), gBrowser.visibleTabs.map(t => t.label)], [["tabs", false], ["Start"]]);
is("the button is no longer pressed", button.getAttribute("aria-pressed"), "false");
const start = gBrowser.selectedTab;

// Home over a page
await press();
is("the button shows Home over the page", [look(), gBrowser.visibleTabs.length], [["overlay-local", true], 1]);
is("with an empty address ready for typing", [gURLBar.value, typing()], ["", true]);
await press();
is("and goes back to the same page", [look(), gBrowser.selectedTab == start], [["tabs", false], true]);
await press(); escape(); await wait(250);
is("Escape goes back too", [look(), gBrowser.selectedTab == start], [["tabs", false], true]);
await press(); gSennit.spaces.openForm(); await wait(300);
is("a form can open over Home", [!!document.getElementById("sennit-sheet"), look()], [true, ["overlay-local", true]]);
escape(); await wait(250);
is("Escape closes only the form", [!!document.getElementById("sennit-sheet"), look()], [false, ["overlay-local", true]]);
const menu = document.getElementById("toolbar-context-menu");
menu.openPopup(button, "after_start"); await wait(500);
is("a menu is open over Home", menu.state, "open");
escape(); await wait(300);
is("Escape closes only the menu", [menu.state, look()], ["closed", ["overlay-local", true]]);
escape(); await wait(250);
is("and the next one closes Home", look(), ["tabs", false]);
await press(); await close();
is("so does Ctrl+W, and it closes nothing", [look(), start.closing, gBrowser.visibleTabs.length], [["tabs", false], false, 1]);
altHome(); await wait(250);
is("Alt+Home does the same as the button", look(), ["overlay-local", true]);
gURLBar.value = url("Second"); gURLBar.handleCommand(); await wait(900);
is("an address typed there opens its own tab", gBrowser.visibleTabs.map(t => t.label).sort(), ["Second", "Start"]);
is("and the page below is still there", start.linkedBrowser.currentURI.spec, url("Start"));

// Cards fade in for the pointer, and are there at once for the keyboard
gBrowser.selectedTab = start; await wait(200);
gURLBar.focus(); // A focused page would get the key first, and the window a little later.
const fades = () => document.querySelector("#sennit-home .cards").getAnimations().length;
altHome();
is("nothing fades after a key press", [look(), fades()], [["overlay-local", true], 0]);
altHome(); await wait(100);
const place = button.getBoundingClientRect();
for (const type of ["mousedown", "mouseup"]) {
  window.synthesizeMouseEvent(type, place.x + 9, place.y + 9, { button: 0, clickCount: 1 }, { isDOMEventSynthesized: false });
}
is("the cards fade in after a click", [look(), fades()], [["overlay-local", true], 1]);
await press();

// A new tab is a real tab
BrowserCommands.openTab(); await wait(700);
is("Ctrl+T opens a tab with Home", [look(), gBrowser.visibleTabs.length, typing()], [["tab-local", true], 3, true]);
await close();
is("and Ctrl+W closes it", gBrowser.visibleTabs.length, 2);
Services.prefs.setBoolPref("sennit.newtab.blank", true);
BrowserCommands.openTab(); await wait(600);
is("it can be blank", [look(), document.querySelector("#sennit-home .page").getClientRects().length], [["tab-blank", true], 0]);
is("and nothing ticks behind it", gSennit.home.ticking, false);
await close(); Services.prefs.clearUserPref("sennit.newtab.blank");

// Their own Home site
Services.prefs.setStringPref("browser.startup.homepage", url("Work"));
await press(); await wait(700);
is("the button opens their own site in a tab", [look(), gBrowser.selectedTab.label, gBrowser.visibleTabs.length], [["tabs", false], "Work", 3]);
for (let i = 0; i < 3; i++) await close();
is("closing the last tab never loads that site", [look(), gBrowser.visibleTabs.length], [["empty-local", true], 0]);
Services.prefs.clearUserPref("browser.startup.homepage");

// The button can go, the shortcut stays
CustomizableUI.removeWidgetFromArea("home-button");
gBrowser.selectedTab = gBrowser.addTrustedTab(url("Alone")); await wait(600);
altHome(); await wait(250);
is("Alt+Home works without the button", [!!document.getElementById("home-button"), look()], [false, ["overlay-local", true]]);
CustomizableUI.addWidgetToArea("home-button", "nav-bar", 3); await wait(200);
is("a button that comes back knows its state", document.getElementById("home-button").getAttribute("aria-pressed"), "true");

// A private window shows nothing personal
const secret = OpenBrowserWindow({ private: true }); await wait(2500);
is("a private window opens on a blank Home", [look(secret), secret.gBrowser.visibleTabs.length], [["empty-blank", true], 0]);
is("it says that it is private", /private/i.test(secret.document.getElementById("sennit-home").textContent), true);
is("and has no cards", secret.document.querySelectorAll("#sennit-home .card").length, 0);
is("nor Spaces", [secret.gSennit.spaces.on, !!secret.document.getElementById("sennit-spaces")], [false, false]);
secret.gBrowser.selectedTab = secret.gBrowser.addTrustedTab(url("Hidden")); await wait(700);
secret.BrowserCommands.home(); await wait(250);
is("Home over a private page is blank too", look(secret), ["overlay-blank", true]);
secret.BrowserCommands.home(); await wait(250); await close(secret);
is("closing its last tab keeps the window and shows blank Home", [secret.closed, look(secret), secret.gBrowser.visibleTabs.length], [false, ["empty-blank", true], 0]);
secret.close(); await wait(200);

// Leaving with the last tab, for people who want that
Services.prefs.setBoolPref("browser.tabs.closeWindowWithLastTab", true);
const last = OpenBrowserWindow(); await wait(2500);
last.gBrowser.selectedTab = last.gBrowser.addTrustedTab(url("Only")); await wait(700);
last.BrowserCommands.closeTabOrWindow({ ctrlKey: true }); await wait(900);
is("the window closes with its last tab if they chose that", last.closed, true);
Services.prefs.clearUserPref("browser.tabs.closeWindowWithLastTab");
