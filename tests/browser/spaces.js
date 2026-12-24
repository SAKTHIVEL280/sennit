// Spaces in a real window. The runner gives wait(ms) and serves invented pages on 127.0.0.1:8765.
window.wait = t => new Promise(r => setTimeout(r, t));
const bad = [];
const is = (what, got, want) => (window.sennitStep = what, JSON.stringify(got) == JSON.stringify(want) || bad.push(`${what}: got ${JSON.stringify(got)}, wanted ${JSON.stringify(want)}`));
const S = gSennit.spaces;
const { Spaces } = ChromeUtils.importESModule("resource:///modules/sennit/Spaces.sys.mjs");
const url = name => `http://127.0.0.1:8765/${name}`;
const open = async name => {
  const tab = gBrowser.addTrustedTab(url(name));
  for (let i = 0; i < 50 && tab.label != name; i++) await wait(50);
  return tab;
};
const shown = () => gBrowser.visibleTabs.map(t => t.label);
const close = () => BrowserCommands.closeTabOrWindow({ ctrlKey: true });
for (let i = 0; i < 40 && !S.row; i++) await wait(100);

is("a new profile has one Space", Spaces.all.map(s => s.name), ["Personal"]);
const first = S.now;
const begin = gBrowser.selectedTab = await open("Begin"); await wait(100);
S.create({ name: "Short stay", icon: "folder", color: "leaf", container: 0 }); await wait(200);
is("the first tab of a window stays in its Space", [shown(), S.tabsOf(first).includes(begin)], [[], true]);
await S.delete(S.now); await wait(300);
is("and is there again", [S.now.name, gBrowser.selectedTab == begin], ["Personal", true]);
for (let i = 0; i < 9 && gBrowser.visibleTabs.length; i++) { gBrowser.selectedTab = gBrowser.visibleTabs[0]; close(); await wait(100); }
is("closing the last tab shows no tab", shown(), []);
is("and the Space is empty", S.isEmpty, true);
close(); await wait(100);
is("Ctrl+W on the empty view does nothing", [window.closed, S.isEmpty], [false, true]);

openTrustedLinkIn(url("typed"), "current"); await wait(700);
is("an address opened on Home becomes a tab", shown(), ["typed"]);
is("of this Space", S.isEmpty, false);

// Essentials
const [mail, calendar, draft] = [await open("Mail"), await open("Calendar"), await open("Draft")];
gBrowser.pinTab(mail); gBrowser.pinTab(calendar); await wait(100);
is("two Essentials", Spaces.essentials(0).map(e => e.title), ["Mail", "Calendar"]);
is("they stand first", shown(), ["Mail", "Calendar", "typed", "Draft"]);
gBrowser.selectedTab = mail; await wait(100);
mail.linkedBrowser.fixupAndLoadURIString(url("Mail/deep"), { triggeringPrincipal: Services.scriptSecurityManager.getSystemPrincipal() }); await wait(600);
close(); await wait(600);
const again = gBrowser.visibleTabs[0];
is("closing an Essential keeps its icon", [shown().length, again.pinned, !!again.linkedPanel], [4, true, false]);
is("and never lands on another Essential", gBrowser.selectedTab.pinned, false);
gBrowser.selectedTab = again; await wait(800);
is("it opens its saved address again", gBrowser.currentURI.spec, url("Mail"));

// Pins
S.pin(draft); await wait(200);
is("a pin stands before the other tabs", shown(), ["Mail", "Calendar", "Draft", "typed"]);
gBrowser.selectedTab = draft; await wait(100); close(); await wait(500);
is("closing a pin keeps it", [shown(), gBrowser.visibleTabs[2].hasAttribute("sennit-idle")], [["Mail", "Calendar", "Draft", "typed"], true]);
for (const t of gBrowser.visibleTabs.filter(t => t.label == "typed")) { gBrowser.selectedTab = t; close(); } await wait(300);
is("pins and Essentials without a page do not stop Home", S.isEmpty, true);

// Another Space with its own logins
const { ContextualIdentityService: C } = ChromeUtils.importESModule("resource://gre/modules/ContextualIdentityService.sys.mjs");
is("Firefox's example containers are gone", C.getPublicIdentities().length, 0);
const box = C.create("University", "fingerprint", "toolbar").userContextId;
const thesis = S.create({ name: "Thesis", icon: "school", color: "violet", container: box }); await wait(300);
is("a new Space is empty and current", [S.now.name, shown(), S.isEmpty], ["Thesis", [], true]);
BrowserCommands.openTab({ url: url("Journal") }); await wait(700);
is("a new tab gets the logins of its Space", gBrowser.selectedTab.userContextId, box);
is("and is the only one shown", shown(), ["Journal"]);
const journal = gBrowser.selectedTab;
S.switchTo(first); await wait(200);
is("back in the first Space", [shown(), S.isEmpty], [["Mail", "Calendar", "Draft"], true]);
openTrustedLinkIn(url("Start"), "tab"); await wait(500);
is("this Space opens tabs without a container", gBrowser.selectedTab.userContextId, 0);
gBrowser.selectedTab = journal; await wait(200);
is("selecting a tab brings its Space", S.now.name, "Thesis");
S.switchTo(first); await wait(200);
is("returning finds the last tab", gBrowser.selectedTab.label, "Start");

// Moving keeps the login
S.switchTo(thesis); await wait(200);
S.moveTo(journal, first); await wait(200);
is("a moved tab leaves", [shown(), S.isEmpty], [[], true]);
S.switchTo(first); await wait(200);
is("and keeps its login in the other Space", [shown().includes("Journal"), journal.userContextId], [true, box]);

// Deleting and Undo
S.switchTo(thesis); BrowserCommands.openTab({ url: url("Data") }); await wait(600);
await S.delete(thesis); await wait(400);
is("a deleted Space is gone", [Spaces.all.map(s => s.name), S.now.name], [["Personal"], "Personal"]);
is("with its tab", gBrowser.tabs.some(t => t.label == "Data"), false);
document.querySelector("#sennit-message button").click(); await wait(700);
is("one Undo brings back both", [Spaces.all.map(s => s.name), shown().length, S.tabsOf(S.now)[0]?.userContextId], [["Personal", "Thesis"], 1, box]);
await S.delete(first); await S.delete(Spaces.get(thesis.id)); await wait(300);
// Undo takes back its own change and nothing after it
const added = await open("Added"); gBrowser.pinTab(added); await wait(200);
const undoAdded = document.querySelector("#sennit-message button");
const later = S.create({ name: "Made later", icon: "folder", color: "teal", container: 0 }); await wait(200);
undoAdded.click(); await wait(300);
is("a Space made after an Essential survives its Undo", [Spaces.all.some(s => s.id == later.id), Spaces.essentials(0).some(e => e.title == "Added")], [true, false]);

// The form gives way to the page a person chooses, and hands the keyboard back
const plus = document.querySelector(".sennit-add"); plus.focus(); S.openForm(); await wait(100);
document.getElementById("sennit-sheet").dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
is("Escape closes the form and returns to the button", [!!S.sheet, document.activeElement == plus], [false, true]);
S.openForm(); gBrowser.selectedTab = await open("Chosen"); await wait(200);
is("choosing a tab closes the form", [!!S.sheet, document.querySelectorAll("#sennit-sheet").length], [false, 0]);
is("one Space is a stop for Tab", [...document.querySelectorAll(".sennit-space")].filter(b => b.tabIndex >= 0).map(b => b.dataset.space), [S.now.id]);
S.dock.querySelector(".on").focus();
document.activeElement.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true }));
is("arrows reach the others", document.activeElement.dataset.space != S.now.id && S.dock.contains(document.activeElement), true);

await S.delete(Spaces.get(later.id)); await wait(200);
// Another window deletes the Space whose tabs are open here
const lone = S.now; const extra = S.create({ name: "Elsewhere", icon: "folder", color: "rose", container: 0 }); await wait(200);
const kept = await open("Kept"); gBrowser.selectedTab = kept; await wait(200);
const second = OpenBrowserWindow(); await wait(2500);
await second.gSennit.spaces.delete(Spaces.get(extra.id)); await wait(400);
is("a tab is never lost when another window deletes its Space", [S.now.name, shown().includes("Kept")], [lone.name, true]);
second.close(); await wait(200);
is("the last Space stays", Spaces.all.length, 1);
is("no error message is left behind", document.querySelectorAll("#sennit-message").length <= 1, true);
return bad.length ? bad : "PASS";
