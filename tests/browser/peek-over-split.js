// SPC-13: Peek stands over one half of a split view, and something happens to the other half. The window goes on, and no page stays awake behind it.
const peek = async name => { gSennit.peek.next = gBrowser.selectedTab; gBrowser.addTrustedTab(url(name)); await until(`${name} opens in Peek`, () => gSennit.peek.shown?.label == name); };
const rest = await open("Rest");
for (const [what, act] of [
  ["the other half closes", (a, b) => gBrowser.removeTab(b)],
  ["the half under it closes", a => gBrowser.removeTab(a)],
  ["the other half is a pin and closes", (a, b) => gBrowser.removeTab(b), true],
  ["the split view ends", a => a.splitview.unsplitTabs()],
  ["Peek closes first", (a, b) => { gBrowser.removeTab(gSennit.peek.shown); gBrowser.removeTab(b); }],
]) {
  const a = await open(`${what} A`), b = await open(`${what} B`); gBrowser.selectedTab = a; await wait(200);
  if (what.includes("pin")) { await S.pin(b); await wait(300); }
  gSennit.split.join([b], a); await wait(600); gBrowser.selectedTab = a; await wait(200); is(`${what}: side by side`, a.splitview?.tabs.length, 2);
  await peek(`${what} Peek`); act(a, b); await wait(600);
  gBrowser.selectedTab = rest; await wait(400); is(`${what}: another tab opens`, [gBrowser.selectedTab.label, gBrowser.selectedBrowser.currentURI.pathQueryRef, gSennit.peek.shown?.label], ["Rest", "/Rest?teal", undefined]);
  is(`${what}: nothing stays awake`, [gBrowser._printPreviewBrowsers.size, gBrowser.tabs.filter(t => t.linkedPanel && !t.selected && t.linkedBrowser.docShellIsActive).map(t => t.label)], [0, []]);
}
// The key for a split view, while Peek is open, does what "Open beside this page" does.
const [near, far] = [await open("Near"), await open("Far")]; gBrowser.selectedTab = near; await wait(300); await peek("Beside"); const beside = gSennit.peek.shown;
gSennit.split.toggle(); await wait(600);
is("the key puts the page in Peek beside the one under it", [gSennit.peek.shown?.label, beside.splitview?.tabs.map(t => t.label), beside.hidden, gBrowser.selectedBrowser.checkVisibility()], [undefined, ["Near", "Beside"], false, true]);
