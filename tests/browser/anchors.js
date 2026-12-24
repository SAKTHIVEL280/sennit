// Essentials and pins stay single and whole, whatever happens to their tabs.
const { ContextualIdentityService: C } = ChromeUtils.importESModule("resource://gre/modules/ContextualIdentityService.sys.mjs");
const labels = (win = window) => win.gBrowser.visibleTabs.map(t => t.label);
const undo = async () => { document.querySelector("#sennit-message button").click(); await wait(500); };
gBrowser.selectedTab = await open("Start"); gBrowser.removeTab(gBrowser.tabs[0]);
const mail = await open("Mail"), draft = await open("Draft");
gBrowser.pinTab(mail); S.pin(draft); await wait(300);
const whole = ["Mail", "Draft", "Start"];
is("one of each", labels(), whole);

gBrowser.selectedTab = mail; await wait(200);
gBrowser.unpinTab(mail); await wait(300); await undo();
is("Undo of Remove from Essentials uses the open page", [labels(), mail.pinned, mail.selected], [whole, true, true]);
gBrowser.selectedTab = draft; await wait(200);
S.unpin(draft); await wait(300); await undo();
is("Undo of Unpin too", [labels(), S.describe(draft).pin], [whole, true]);

const copy = gBrowser.duplicateTab(draft); await until("the copy opens", () => copy.label == "Draft" && copy.linkedPanel); await wait(500);
is("a copy of a pin is an ordinary tab", [S.describe(copy).pin, S.describe(draft).pin], [false, true]);
gBrowser.removeTab(copy); await wait(500);
is("and closes like one", labels(), whole);

gBrowser.moveTabTo(gBrowser.tabs.find(t => t.label == "Start"), { tabIndex: 1 }); await wait(400);
is("an ordinary tab cannot stand above the pins", labels(), whole);

for (const [name, tab] of [["an Essential", mail], ["a pin", draft]]) {
  gBrowser.selectedTab = tab; await until(`${name} is loaded`, () => tab.linkedPanel); await wait(300);
  const other = gBrowser.replaceTabWithWindow(tab); await wait(3500);
  is(`${name} dragged out stays here`, labels(), whole);
  is(`and is in the new window once, with its page`, [labels(other).filter(l => l == tab.label || l == name).length, labels(other).length, other.gBrowser.selectedTab.label], [1, 2, name == "a pin" ? "Draft" : "Mail"]);
  other.close(); await wait(500);
}

const secret = gBrowser.addTrustedTab("http://user:secret@127.0.0.1:8765/Private?teal"); await until("it opens", () => secret.label == "Private");
S.pin(secret); await wait(200);
is("no password is saved", JSON.stringify(Spaces.data).includes("secret"), false);

const box = C.create("Work", "fingerprint", "toolbar").userContextId;
const work = S.create({ name: "Work", icon: "briefcase", color: "leaf", container: box }); await wait(300);
const from = window.browserDOMWindow.openURI(Services.io.newURI(url("Letter")), null, Ci.nsIBrowserDOMWindow.OPEN_NEWTAB, Ci.nsIBrowserDOMWindow.OPEN_EXTERNAL, Services.scriptSecurityManager.getSystemPrincipal());
await until("the link opens", () => gBrowser.tabs.some(t => t.label == "Letter"));
is("a link from another program uses the logins of the Space", gBrowser.tabs.find(t => t.label == "Letter").userContextId, box);
gBrowser.pinTab(gBrowser.tabs.find(t => t.label == "Letter")); await wait(300);
C.remove(box); await wait(500);
is("a removed container is used by nothing", [Spaces.get(work.id).container, Object.keys(Spaces.data.essentials).includes(String(box))], [0, false]);
