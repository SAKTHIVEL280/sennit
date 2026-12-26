// DSN-02, SPC-08: after a search the address bar keeps the words. Everything in it stands on the lines it has on a page, with or without a container.
const by = id => document.getElementById(id), box = e => e.getBoundingClientRect();
const { SearchService: search } = ChromeUtils.importESModule("moz-src:///toolkit/components/search/SearchService.sys.mjs");
by("remote-control-box").style.display = "none"; // Only a browser under test has this robot.
// Firefox keeps the words for its built-in engines only, and a test has no network: the default engine says that the test page is its own.
const real = await search.getDefault(), { parseSubmissionURL } = search;
real.searchTermFromResult = () => "youtube"; search.parseSubmissionURL = url => url.includes("/Seeds?") ? { engine: real, terms: "youtube" } : parseSubmissionURL.call(search, url);
const login = ContextualIdentityService.create("Allotment club", "tree", "purple").userContextId;
const middle = e => { const r = box(e); return r.top + r.height / 2; }, near = (name, got, wanted) => is(`${name}: ${Math.round(got * 10) / 10}, wanted ${Math.round(wanted * 10) / 10}`, Math.abs(got - wanted) <= 0.5, true);
for (const [name, change] of Object.entries({ top: { edge: "top" }, left: { edge: "left", address: "bar" }, column: { edge: "left", address: "column", width: 256 } })) {
  await layout(change, 1280, 800);
  const blank = gBrowser.addTrustedTab("about:blank"); gBrowser.selectedTab = blank; await wait(400); const arrow = () => document.querySelector("#urlbar .searchmode-switcher-dropmarker");
  const home = box(gURLBar.inputField).left - box(arrow()).right, start = box(gURLBar.inputField).left; gBrowser.removeTab(blank);
  const tab = gBrowser.addTrustedTab("http://127.0.0.1:8765/Seeds?q=youtube", { userContextId: login }); gBrowser.selectedTab = tab;
  await until(`${name}: the words stay after a search`, () => gURLBar.hasAttribute("persistsearchterms")); await wait(400); await picture(`words-${name}`);
  const engineArrow = arrow(), words = box(gURLBar.inputField).left, field = box(by("urlbar"));
  const sign = by("sennit-login"), label = by("userContext-label"), globe = by("urlbar-revert-button");
  near(`${name}: the words begin where they do on an empty tab`, words, start);
  if (name != "column") {
    near(`${name}: from the arrow to the words, as on Home`, words - box(engineArrow).right, home);
    is(`${name}: the sign stands before the name`, box(sign).right < box(label).left, true);
    near(`${name}: from the sign to the name`, box(label).left - box(sign).right, 4);
    near(`${name}: the name ends 12 px before the edge`, field.right - box(label).right, 12);
  }
  for (const part of [globe, sign, name != "column" && label].filter(Boolean)) near(`${name}: ${part.id} on the middle line`, middle(part), middle(by("urlbar")));
  gBrowser.removeTab(tab); await wait(200);
}
search.parseSubmissionURL = parseSubmissionURL; delete real.searchTermFromResult;
