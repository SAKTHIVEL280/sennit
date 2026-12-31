// CUS-02: Show works for every control the search knows, wherever it stands and also while it is gray.
const { FindControl } = ChromeUtils.importESModule("resource:///modules/sennit/FindControl.sys.mjs");
const page = await open("Reading"); gBrowser.selectedTab = page; const CUI = CustomizableUI;
const marked = () => document.querySelector("[sennit-found]") ?? document.activeElement;
const close = async () => { for (const p of document.querySelectorAll("panel")) if (p.state == "open") p.hidePopup(); document.getElementById("widget-overflow").hidePopup(); gBrowser.selectedBrowser.focus(); await wait(250); };
for (const c of FindControl.all) if (c.id && !CUI.getPlacementOfWidget(c.id)) { is(`${c.name} can be added`, CUI.isWidgetRemovable(c.id) && FindControl.where(window, c), "Not in the window now"); CUI.addWidgetToArea(c.id, "nav-bar"); }
for (const [name, change] of Object.entries({ bar: { edge: "left", address: "bar", compact: false }, column: { edge: "left", address: "column", width: 220, compact: false }, top: { edge: "top", compact: false }, hidden: { edge: "left", address: "bar", compact: true, hide: "both" } })) {
  await layout(change, 1280, 800); await wait(700);
  const wrong = [];
  for (const c of FindControl.all) {
    const place = FindControl.where(window, c); await FindControl.show(window, c); await wait(name == "hidden" ? 450 : 120);
    if (c.id == "downloads-button") { await until("the downloads open", () => document.getElementById("downloadsPanel").state == "open"); await close(); continue; }
    const element = FindControl.element(window, c), now = marked(), r = now.getBoundingClientRect();
    // A menu in Windows is a window of its own and may stand out over Sennit's edge, but not over that of the screen.
    const [x, y, right, low] = now.closest("panel") ? [screen.availLeft - mozInnerScreenX, screen.availTop - mozInnerScreenY, screen.availLeft + screen.availWidth - mozInnerScreenX, screen.availTop + screen.availHeight - mozInnerScreenY] : [0, 0, innerWidth, innerHeight];
    const seen = now.checkVisibility() && r.width > 0 && r.left >= x && r.top >= y && r.right <= right && r.bottom <= low;
    if (!(element == now || element.contains(now)) || !seen) wrong.push([c.name, place, now.id || now.localName, seen]);
    if (name == "column" && c.name == "Back") await picture("control-gray");
    await close();
  }
  is(`${name}: shown`, wrong, []);
}
CUI.reset();
