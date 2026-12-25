// Owner's decision of 25 December 2026: with the floating address bar a new tab begins as an address, as in Zen. The tab
// itself comes with Enter (docs/layouts.md).
const A = gSennit.address, field = gURLBar.inputField, login = document.getElementById("userContext-icons");
const tip = Cc["@mozilla.org/text-input-processor;1"].createInstance(Ci.nsITextInputProcessor);
const keys = async (...names) => {
  tip.beginInputTransactionForTests(window);
  for (const key of names) {
    const event = new KeyboardEvent("", { key, keyCode: { Escape: 27, Enter: 13 }[key] ?? key.toUpperCase().charCodeAt(0) });
    tip.keydown(event); tip.keyup(event);
  }
  await wait(400);
};
const newTab = async () => { document.getElementById("cmd_newNavigatorTab").doCommand(); await wait(400); };
const count = () => gBrowser.visibleTabs.length, at = tab => tab.linkedBrowser.currentURI.spec;
const first = await open("Reading"); gBrowser.selectedTab = first; await wait(300);
const address = field.value;

await layout({ edge: "left", address: "column" }, 1280, 800);
await newTab();
is("Ctrl+T opens the empty bar over the page", [A.isOpen, gURLBar.focused, field.value, count(), gBrowser.selectedTab == first], [true, true, "", 1, true]);
await picture("new-tab");
await keys("x", "y"); await keys("Escape");
is("Escape leaves no tab behind and brings the address back", [A.isOpen, count(), gURLBar.untrimmedValue], [false, 1, address]);
await newTab(); await newTab();
is("Ctrl+T once more closes it", [A.isOpen, count(), gURLBar.untrimmedValue, gURLBar.view.isOpen, gURLBar.focused], [false, 1, address, false, false]);

await newTab(); gURLBar.value = url("Garden"); await keys("Enter");
await until("the page opens in a tab of its own", () => gBrowser.selectedTab.label == "Garden");
is("and the first one stays as it was", [count(), at(first)], [2, url("Reading")]);
gBrowser.selectedTab = first; await wait(300);
is("with its own address", gURLBar.untrimmedValue, address);

A.open(); await wait(200); gURLBar.value = url("Letters"); await keys("Enter");
await until("Ctrl+L still opens it in the same tab", () => first.label == "Letters");
is("and adds none", count(), 2);

await newTab(); field.blur(); await wait(200); A.open(); await wait(200); gURLBar.value = url("Reading"); await keys("Enter");
await until("a new tab that was given up is forgotten", () => first.label == "Reading");
is("nothing was added", count(), 2);

// The button does the same, and says whose logins the page will use.
const work = ContextualIdentityService.create("Work", "briefcase", "orange").userContextId;
const space = S.create({ name: "Office", icon: "briefcase", color: "ochre", container: work }); await wait(500);
const other = gBrowser.addTrustedTab(url("Plain"), { userContextId: 0 }); await until("Plain opens", () => other.label == "Plain"); gBrowser.selectedTab = other; await wait(300);
is("the page shows no container", login.hidden, true);
[...document.querySelectorAll("#tabs-newtab-button")].find(b => b.checkVisibility()).click(); await wait(400);
is("the plus opens it too", [A.isOpen, field.value], [true, ""]);
is("with the logins of the Space", [login.hidden, document.getElementById("userContext-label").textContent], [false, "Work"]);
gURLBar.value = url("Desk"); await keys("Enter"); await until("Desk opens", () => gBrowser.selectedTab.label == "Desk");
is("and the tab has them", gBrowser.selectedTab.userContextId, work);
gBrowser.selectedTab = other; await wait(300); await newTab(); await keys("Escape");
is("afterwards the page shows its own again", login.hidden, true);

// On Home the bar opens over it. Without the floating bar a new tab is Home, as before.
S.switchTo(S.now); document.getElementById("home-button")?.click(); await wait(500); await newTab();
is("on Home it opens over the cards", [A.isOpen, !!gSennit.home.element.checkVisibility()], [true, true]);
await keys("Escape"); gBrowser.selectedTab = other; await wait(300);
const before = count(); await layout({ edge: "left" }, 1280, 800); await newTab();
is("with the address on top a new tab opens Home", [A.isOpen, count(), !!gSennit.home.element.checkVisibility()], [false, before + 1, true]);
await layout({ edge: "left", address: "column" }, 1280, 800); const n = count(); BrowserCommands.openTab({ url: url("Given") }); await until("a given address opens at once", () => gBrowser.selectedTab.label == "Given"); is("in a tab", [A.isOpen, count()], [false, n + 1]);
