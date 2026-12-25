// The History panel: every edge under the one above it.
await layout({ edge: "left" }, 1280, 800); for (const n of ["Oak", "A very long title of a page about plots and seasons"]) { gBrowser.selectedTab = await open(n); await wait(300); }
await PlacesUtils.history.insertMany([1, 2].map(i => ({ url: `http://127.0.0.1:8765/Old${i}`, title: `Older page ${i}`, visits: [{ date: new Date(Date.now() - i * 864e5 * 2) }] })));
await SidebarController.show("viewHistorySidebar"); const all = root => [...root.querySelectorAll("*")].flatMap(e => [e, ...(e.shadowRoot ? all(e.shadowRoot) : [])]);
const find = q => all(SidebarController.browser.contentDocument).filter(e => e.matches(q)), x = (e, side = "left") => Math.round(e.getBoundingClientRect()[side] * 10) / 10;
await until("the days show", () => find("moz-card.date-card").length > 1 && find("sidebar-tab-row").length > 1); await wait(500); await picture("history");
const [field] = find("moz-input-search"), [close] = find("sidebar-panel-header moz-button, .sidebar-panel-heading moz-button");
const same = (name, places) => is(name, [...new Set(places)].length, 1);
const edges = [field, ...find("article.moz-card"), ...find("sidebar-tab-row")];
is("left edges", [...new Set(edges.map(e => x(e)))], [x(field)]);
is("right edges", [...new Set(edges.slice(1).map(e => x(e, "right")))], [x(close, "right")]);
is("arrows above the icons", [...new Set([...find(".chevron-icon"), ...find("span.fxview-tab-row-favicon")].map(e => x(e)))].length, 1);
is("days above the titles", [...new Set([...find("moz-card.date-card").flatMap(c => [...c.shadowRoot.querySelectorAll("#heading")]), ...find("span.fxview-tab-row-title")].map(e => x(e)))].length, 1);
SidebarController.hide();
// The panel is a part of the window, not a card floating on it.
for (const saved of [{ edge: "left" }, { edge: "right" }, { edge: "top" }, { edge: "left", address: "column" }]) {
  const name = Object.values(saved).join(" ");
  await layout(saved, 1280, 800); await SidebarController.show("viewHistorySidebar"); await wait(700);
  const panel = document.getElementById("sidebar"), box = e => e.getBoundingClientRect(), page = box(document.getElementById("tabbrowser-tabbox")), its = box(panel);
  const between = its.left < page.left ? [its.right, page.left] : [page.right, its.left];
  is(`${name}: no strip beside it, above or below`, [between[1] - between[0], its.top - page.top, its.bottom - page.bottom].map(n => Math.abs(n) <= 1), [true, true, true]);
  is(`${name}: square corners`, getComputedStyle(panel).borderRadius, "0px");
  is(`${name}: its edge can be dragged`, document.elementFromPoint((between[0] + between[1]) / 2 + 1, its.top + 200).id, "sidebar-splitter");
  await picture(`flat-${name}`); SidebarController.hide(); await wait(200);
}
