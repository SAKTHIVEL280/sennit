await wait(1500);
is("the tab returns without its Peek", [gSennit.peek.shown?.label ?? null, gBrowser.tabs.filter(t => /Kept|Aside/.test(t.label)).map(t => t.label)], [null, ["Kept"]]);
is("which is among the closed tabs", SessionStore.getClosedTabData().map(t => t.title).includes("Aside"), true);
SessionWindowUI.undoCloseTab(window); await wait(1000);
is("and comes back as a tab", [gSennit.peek.shown?.label ?? null, gBrowser.visibleTabs.some(t => t.label == "Aside")], [null, true]);
