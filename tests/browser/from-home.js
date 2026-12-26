// A page opened from Home is a new tab like any other: it comes last, also when tabs were opened behind Home.
await layout({ edge: "left" }, 1280, 800); const order = () => gBrowser.visibleTabs.map(t => t.label);
gBrowser.selectedTab = await open("Rake"); await open("Spade"); S.switchTo(S.now, S.emptyPage()); await wait(400); is("Home is in front", S.isEmptyPage(gBrowser.selectedTab), true);
await open("Hose"); await open("Barrow"); await wait(300); const before = order().filter(l => /Rake|Spade|Hose|Barrow/.test(l)); is("four tabs", before.length, 4);
is("Home is still in front", S.isEmptyPage(gBrowser.selectedTab), true); gBrowser.selectedBrowser.fixupAndLoadURIString(url("Trowel"), { triggeringPrincipal: Services.scriptSecurityManager.getSystemPrincipal() });
await until("the page is there", () => gBrowser.selectedTab.label == "Trowel"); await wait(400); is("the page from Home comes last", order().slice(-5), [...before, "Trowel"]);

// The Home button always ends at Home, also when a screen such as Your data stands over it.
{ const sheet = () => !!document.getElementById("sennit-sheet"), home = () => document.getElementById("home-button").click(), front = () => [sheet(), S.isEmptyPage(gBrowser.selectedTab)];
  await gSennit.data.open(); home(); await wait(400); is("from a screen over a page", front(), [false, true]);
  await gSennit.data.open(); home(); await wait(400); is("from a screen over Home", front(), [false, true]);
  home(); await wait(400); is("and once more goes back to the page", [front(), gBrowser.selectedTab.label], [[false, false], "Trowel"]); }
