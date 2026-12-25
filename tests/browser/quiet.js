// What a person writes in Sennit never leaves the computer (BKM-03, HOM-12): every web request is written down meanwhile.
await until("Spaces are ready", () => S.row); await layout({ edge: "left" }, 1280, 900);
const { HomeRules } = ChromeUtils.importESModule("resource:///modules/sennit/HomeRules.sys.mjs"), { Bookmarks } = ChromeUtils.importESModule("resource:///modules/sennit/Bookmarks.sys.mjs"), store = gSennit.library.store;
const seen = [], spy = { observe: subject => { const c = subject.QueryInterface(Ci.nsIHttpChannel); seen.push([c.URI.spec, c.loadInfo?.loadingPrincipal?.spec ?? ""].join(" for ")); } };
Services.obs.addObserver(spy, "http-on-opening-request");
try {
  const probe = await open("Probe"); is("the listener hears a page", seen.some(u => u.includes("/Probe")), true); gBrowser.removeTab(probe); seen.length = 0;
  await Bookmarks.start(); await store.add("note", { text: "zanzibar plan" }); await store.add("task", { title: "zanzibar tickets" }); await PlacesUtils.bookmarks.insert({ parentGuid: PlacesUtils.bookmarks.unfiledGuid, url: url("Ferry"), title: "Zanzibar ferry" });
  gSennit.home.change(saved => (saved.cards = Object.keys(HomeRules.CARDS).map((kind, i) => HomeRules.makeCard(kind, { id: `k${i}` })))); await wait(1500);
  const search = async (field, text) => { field.focus(); for (let n = 1; n <= text.length; n++) { field.value = text.slice(0, n); field.dispatchEvent(new InputEvent("input", { bubbles: true })); await wait(40); } await wait(600); };
  await gSennit.bookmarks.openShelf(); await wait(500); const field = document.querySelector("#sennit-shelf input, .sennit-shelf input"); is("the shelf has a search", !!field, true); if (field) { await search(field, "zanzibar"); is("and it finds the bookmark", document.querySelector("#sennit-shelf").innerText.includes("Zanzibar ferry"), true); }
  is("nothing written or searched is in a request", seen.filter(u => /zanz/i.test(u)), []); is("all cards", [document.querySelectorAll("#sennit-home .card").length > 8, seen.filter(u => !/mozilla|firefox/i.test(u))], [true, []]); await picture("quiet");
} finally { Services.obs.removeObserver(spy, "http-on-opening-request"); }
