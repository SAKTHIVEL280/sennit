// SPC-13: Undo brings a closed Peek back. When its tab was closed meanwhile, the page comes back as a tab in front.
const P = gSennit.peek, undo = () => [...document.querySelectorAll("#sennit-message button")].find(b => b.textContent.trim() == "Undo").click();
const [rest, under] = [await open("Rest"), await open("Under")]; gBrowser.selectedTab = under; await wait(300);
const peek = async name => { P.next = under; gBrowser.addTrustedTab(url(name)); await until(`${name} in Peek`, () => P.shown?.label == name); await wait(300); };
await peek("Over"); await P.close(); await wait(300); undo(); await until("Over is back", () => P.shown?.label == "Over"); is("over the same tab", P.under(P.shown) == under, true);
await P.close(); await wait(300); gBrowser.removeTab(under); await wait(300); is("the tab under it is gone", gBrowser.selectedTab == rest, true); undo(); await wait(1200);
const back = gBrowser.selectedTab; is("the page is a tab in front", [back.label, back.hidden, P.shown?.label, gBrowser.selectedBrowser.checkVisibility(), S.describe(back).space == S.now.id], ["Over", false, undefined, true, true]);
