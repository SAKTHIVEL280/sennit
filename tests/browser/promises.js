// Conditions of docs/beta.md that no other test proves.
const page = await open("Draft"), inner = () => page.linkedBrowser.browsingContext.currentWindowGlobal.innerWindowId; gBrowser.selectedTab = page; await wait(300);

// LAY-01: no change of the layout reloads a page
const loaded = inner();
for (const edge of ["top", "right", "bottom", "left"]) {
  for (const more of [{}, { compact: true }]) { await layout({ edge, ...more }, 1280, 800); is(`tabs ${edge}${more.compact ? ", compact" : ""}: the page was not loaded again`, inner(), loaded); }
}
await layout({ edge: "left", address: "column" }, 1280, 800); is("address in the column: neither", inner(), loaded);

// LAY-10: questions and warnings from the tab column
const inside = box => box.width > 0 && box.height > 0 && box.left >= 0 && box.top >= 0 && box.right <= innerWidth && box.bottom <= innerHeight;
const asked = PopupNotifications.show(gBrowser.selectedBrowser, "geolocation", "May this invented page know where you are?", "geo-notification-icon", { label: "Allow", accessKey: "A", callback() {} }, [{ label: "Block", accessKey: "B", callback() {} }], {});
await until("a page's question opens", () => PopupNotifications.panel.state == "open");
const anchor = PopupNotifications.panel.anchorNode;
is("it hangs on a sign that can be seen", [!!anchor, inside(anchor.getBoundingClientRect())], [true, true]);
asked.remove(); await until("and goes", () => PopupNotifications.panel.state == "closed");
const sign = [...document.querySelectorAll("#identity-icon-box, #trust-icon-container")].find(e => inside(e.getBoundingClientRect()));
is("the sign for the safety of the site is there", !!sign, true);

// HOM-06: taking the card away keeps the tasks
const { HomeRules } = ChromeUtils.importESModule("resource:///modules/sennit/HomeRules.sys.mjs"), L = gSennit.library.store, home = gSennit.home;
await L.add("task", { title: "Water the plants" });
BrowserCommands.home(); await wait(600); home.edit(true); await wait(400);
home.change(saved => (saved.cards = [HomeRules.makeCard("tasks", { id: "t1", w: 4, h: 4 })])); await wait(300);
await until("the card is on Home", () => home.boxes.has(home.saved.cards[0]?.id)); home.remove(home.saved.cards[0].id); await wait(300);
is("without the card the task is still there", [home.saved.cards.length, (await L.list("task")).map(t => t.title)], [0, ["Water the plants"]]);
