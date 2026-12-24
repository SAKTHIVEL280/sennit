// Ctrl+Shift+T brings a tab back where it was. See "Resolve competing rules predictably" in docs/product.md.
const personal = S.now;
gBrowser.selectedTab = await open("Start"); gBrowser.removeTab(gBrowser.tabs[0]);
const thesis = S.create({ name: "Thesis", icon: "school", color: "violet", container: 0 }); await wait(200);
await open("Stays");
const close = async name => { const tab = await open(name); await wait(300); gBrowser.removeTab(tab); await wait(500); };
const shown = () => [S.now.name, gBrowser.selectedTab.label, gBrowser.visibleTabs.includes(gBrowser.selectedTab)];

await close("Oak");
SessionWindowUI.undoCloseTab(window); await wait(800);
is("in the same Space", shown(), ["Thesis", "Oak", true]);
gBrowser.removeTab(gBrowser.selectedTab); await wait(500);
S.switchTo(personal); await wait(300);
SessionWindowUI.undoCloseTab(window); await wait(800);
is("from another Space it opens that Space", shown(), ["Thesis", "Oak", true]);

gBrowser.removeTab(gBrowser.selectedTab); await wait(500);
S.switchTo(personal); await S.delete(thesis); await wait(500);
let back = null;
for (let i = 0; i < 3 && back?.label != "Oak"; i++) { back = SessionWindowUI.undoCloseTab(window); await wait(800); }
is("a tab whose Space is gone still shows, and the message says why",
  [...shown(), document.getElementById("sennit-message")?.textContent.includes("Its Space was deleted")], ["Personal", "Oak", true, true]);
