// Engine Settings: a search in Sennit's colors, no way to Mozilla's help, and no sideways scrolling.
const tab = gBrowser.addTrustedTab("about:preferences#about"); gBrowser.selectedTab = tab; await wait(3000); const d = tab.linkedBrowser.contentDocument, v = d.defaultView;
for (const width of [1100, 1280, 1902]) { await layout({ edge: "left" }, width, 800); await wait(400); const main = d.querySelector(".main-content"); is(`${width}: it does not scroll sideways`, main.scrollWidth - main.clientWidth, 0); }
await layout({ edge: "left" }, 1280, 800); const field = d.getElementById("searchInput"); field.focus(); field.value = "cookies"; field.dispatchEvent(new v.Event("input", { bubbles: true })); await until("bubbles", () => d.querySelector(".search-tooltip")); await wait(1500);
const tip = v.getComputedStyle(d.querySelector(".search-tooltip")); is("the bubble is not yellow", tip.backgroundColor, v.getComputedStyle(d.body).color); await picture("engine-search");
is("nothing leads to Mozilla's help", [...d.querySelectorAll('a[is="moz-support-link"], [slot="support-link"], [data-l10n-name="learn-more"]')].filter(e => e.checkVisibility()).length, 0);
// The picture of Sennit Settings stays in view, whole and under the search
for (const [width, height] of [[1280, 800], [1902, 1000]]) {
  await layout({ edge: "left" }, width, height); d.defaultView.gotoPref("paneSennitLook"); await wait(700); const main = d.querySelector(".main-content"); main.scrollTop = 9999; await wait(300);
  const box = q => d.querySelector(q).getBoundingClientRect(); is(`${width}x${height}: scrolled, the search does not cover the words over the picture`, box(".sennit-map > p").top >= box("#search-container").bottom, true);
  is(`${width}x${height}: and the way to Engine Settings is in view`, box(".sennit-map .sennit-other").bottom <= v.innerHeight, true); main.scrollTop = 0;
}
// The Space's own color has its ring in the dark too, where it is drawn lighter
for (const [look, height] of [["dark", 800], ["light", 800]]) {
  S.now.theme.look = look; await wait(100); Spaces.change(data => (data.spaces[0].theme = { look })); await wait(600); d.defaultView.gotoPref("paneSennitLook"); await wait(500);
  is(`${look}: its own color is marked`, [...d.querySelectorAll('.swatches [data-key^="paint-"]')].filter(e => e.checked).map(e => e.dataset.key), [`paint-${S.now.color}`]);
}
Spaces.change(data => (data.spaces[0].theme = {})); await wait(300);
