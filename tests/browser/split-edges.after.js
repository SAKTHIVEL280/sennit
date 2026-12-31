// After a restart the pages stand as they stood, with their sizes.
const X = gSennit.split, panels = gBrowser.tabpanels, box = e => e.getBoundingClientRect();
await until("the split view is back", () => X.now); await wait(800); const tabs = X.now.tabs;
is("the same pages in the same order", tabs.map(t => t.label), ["Ivy", "Juniper", "Kale"]); is("with their sizes", X.read(X.now), { way: "columns", columns: [0.5, 0.25, 0.25], rows: [1] });
is("and as they are seen", tabs.map(t => Math.round(box(gBrowser.getPanel(t.linkedBrowser)).width * 100 / (box(panels).width - 16))), [50, 25, 25]); is("the page in front", gBrowser.selectedTab.label, "Juniper"); await picture("split-restart");
