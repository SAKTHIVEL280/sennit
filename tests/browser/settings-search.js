// Engine Settings: a search in Sennit's colors, no way to Mozilla's help, and no sideways scrolling.
const tab = gBrowser.addTrustedTab("about:preferences#about"); gBrowser.selectedTab = tab; await wait(3000); const d = tab.linkedBrowser.contentDocument, v = d.defaultView;
for (const width of [1100, 1280, 1902]) { await layout({ edge: "left" }, width, 800); await wait(400); const main = d.querySelector(".main-content"); is(`${width}: it does not scroll sideways`, main.scrollWidth - main.clientWidth, 0); }
await layout({ edge: "left" }, 1280, 800); const field = d.getElementById("searchInput"); field.focus(); field.value = "cookies"; field.dispatchEvent(new v.Event("input", { bubbles: true })); await until("bubbles", () => d.querySelector(".search-tooltip")); await wait(1500);
const tip = v.getComputedStyle(d.querySelector(".search-tooltip")); is("the bubble is not yellow", tip.backgroundColor, v.getComputedStyle(d.body).color); await picture("engine-search");
is("nothing leads to Mozilla's help", [...d.querySelectorAll('a[is="moz-support-link"], [slot="support-link"], [data-l10n-name="learn-more"]')].filter(e => e.checkVisibility()).length, 0);
