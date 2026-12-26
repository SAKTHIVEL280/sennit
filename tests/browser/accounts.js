// SPC-03: no page opens with another account silently. "localhost" is the site with a rule, 127.0.0.1 is not.
const { Accounts } = ChromeUtils.importESModule("resource:///modules/sennit/Accounts.sys.mjs");
const { Containers } = ChromeUtils.importESModule("resource:///modules/sennit/Containers.sys.mjs");
const { ContextualIdentityService } = ChromeUtils.importESModule("resource://gre/modules/ContextualIdentityService.sys.mjs");
const work = ContextualIdentityService.create("Work", "briefcase", "orange").userContextId;
const site = name => `http://localhost:8765/${name}?teal`;
const bar = (tab = gBrowser.selectedTab) => gBrowser.getNotificationBox(tab.linkedBrowser).getNotificationWithValue("sennit-account");
const press = async words => {
  const all = [...bar().buttonContainer.querySelectorAll("button")];
  all.find(b => b.textContent.includes(words) || b.label?.includes(words) || b.getAttribute("label")?.includes(words)).click();
  await wait(1200);
};
const asked = async () => (await (await fetch("http://127.0.0.1:8765/seen-requests")).json()).filter(p => !p.startsWith("/seen"));
const go = async (address, tab = gBrowser.selectedTab) => { tab.linkedBrowser.loadURI(Services.io.newURI(address), { triggeringPrincipal: Services.scriptSecurityManager.getSystemPrincipal() }); await wait(1200); };
const now = () => [gBrowser.selectedTab.label, gBrowser.selectedTab.userContextId, gBrowser.visibleTabs.length];

const home = await open("Reading"); gBrowser.selectedTab = home; await wait(300);
const mine = gBrowser.addTrustedTab(site("Desk"), { userContextId: work }); await until("Desk opens", () => mine.label == "Desk");

// The rule is made in the menu of a tab.
const menu = document.getElementById("tabContextMenu"), entry = document.getElementById("sennit-account");
const show = async tab => { gBrowser.selectedTab = tab; await wait(200); menu.openPopup(tab, "after_start", 0, 0, true, false); await until("the menu opens", () => menu.state == "open"); };
await show(mine);
is("a tab offers its own account", [entry.hidden, entry.getAttribute("label"), entry.hasAttribute("checked")], [false, "Always open this site with Work", false]);
menu.activateItem(entry); await wait(300);
is("the rule is made", Accounts.ruleFor(Services.io.newURI(site("x"))), work);
const said = () => document.getElementById("sennit-message"); is("and said, with a way back", [said()?.textContent.includes("localhost:8765 always opens with Work"), !!said()?.querySelector("button")], [true, true]);
[...said()?.querySelectorAll("button") ?? []].find(b => b.textContent == "Undo")?.click(); await wait(300); is("Undo ends the rule", Accounts.ruleFor(Services.io.newURI(site("x"))), null);
await show(mine); menu.activateItem(entry); await wait(300); is("made again", Accounts.ruleFor(Services.io.newURI(site("x"))), work);
gBrowser.selectedTab = home; gBrowser.removeTab(mine); await wait(200); await asked();

await go(site("Inbox"));
is("the page stays and nothing was sent", [now(), await asked()], [["Reading", 0, 1], []]);
is("both accounts are named", bar()?.shadowRoot.textContent.includes("You chose to open localhost:8765 with Work. This tab is without a container.") || bar()?.messageText?.textContent, true);
await picture("account");
bar().close(); await wait(500);
is("closing the bar changes nothing", [now(), await asked()], [["Reading", 0, 1], []]);

await go(site("Inbox")); await press("Open with Work");
is("the other account opens in a tab of its own", [now(), (await asked())], [["Inbox", work, 2], ["/Inbox?teal"]]);
is("beside the page, which is still there", gBrowser.visibleTabs.map(t => t.label), ["Reading", "Inbox"]);
await go(site("Next"));
is("the right account is never asked", [now(), !!bar()], [["Next", work, 2], false]);
gBrowser.removeTab(gBrowser.selectedTab); gBrowser.selectedTab = home; await wait(300); await asked();

await go(`http://127.0.0.1:8765/to/${encodeURIComponent(site("Sneaky"))}`);
is("a redirect does not slip through", [now()[0], !!bar(), (await asked()).filter(p => p.startsWith("/Sneaky"))], ["Reading", true, []]);
bar().close();

const tabs = gBrowser.tabs.length;
const form = `document.body.innerHTML='<form method=post action="${site("Send")}"><input name=secret value=marigold></form>'; document.forms[0].submit()`;
await go(`${url("Form")}#${encodeURIComponent(form)}`);
is("a form is not sent", [now()[0], !!bar(), (await asked()).filter(p => p.startsWith("/Send"))], ["Form", true, []]);
await press("Stay without a container");
is("nor sent again by itself", (await asked()).filter(p => p.startsWith("/Send")), []);

await go(site("Mine"));
is("staying holds for this tab", [now(), !!bar()], [["Mine", 0, 1], false]);
const second = await open("Second"); gBrowser.selectedTab = second; await wait(300);
await go(site("Mine"));
is("and for no other", [now()[0], !!bar()], ["Second", true]);
await press("Stay without a container");
is("where it opens too once chosen", now(), ["Mine", 0, 2]);
gBrowser.removeTab(second); gBrowser.selectedTab = home; await wait(300);

const framed = `document.body.innerHTML='<iframe src="${site("Frame")}"></iframe>'`;
const page = gBrowser.addTrustedTab(`${url("Framed")}#${encodeURIComponent(framed)}`); await until("the frame opens", async () => (await asked()).some(p => p.startsWith("/Frame")));
is("a part of a page is not asked", !!bar(page), false);
gBrowser.removeTab(page);

const fresh = gBrowser.addTrustedTab("about:blank"); gBrowser.selectedTab = fresh; await wait(300);
await go(site("Fresh")); await press("Open with Work");
is("an empty tab does not stay behind", [now(), fresh.closing || !fresh.isConnected], [["Fresh", work, 2], true]);
gBrowser.removeTab(gBrowser.selectedTab); await wait(200);
BrowserCommands.openTab(); await wait(500); const real = gBrowser.selectedTab; await go(site("Typed")); await press("Open with Work");
is("nor does the empty tab of Ctrl+T", [now()[0], real.closing || !real.isConnected], ["Typed", true]);
gBrowser.removeTab(gBrowser.selectedTab); await wait(200);

const secret = OpenBrowserWindow({ private: true }); await wait(2500);
const hidden = secret.gBrowser.addTrustedTab(site("Hidden")); await until("a private window is not asked", () => hidden.label == "Hidden");
secret.close();

// The container is deleted
ContextualIdentityService.remove(work); await wait(300);
const later = gBrowser.addTrustedTab(site("Later")); await until("a rule for a deleted container is no rule", () => later.label == "Later");
gBrowser.selectedTab = later; await wait(200); await show(later);
is("without containers there is no choice to offer", [Containers.all.length, entry.hidden], [0, true]);
menu.hidePopup();
