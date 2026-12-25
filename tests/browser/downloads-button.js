// The downloads open under their button in every layout. Firefox calls showPanel for a new download, and a click does the same.
const button = document.getElementById("downloads-button"), panel = () => document.getElementById("downloadsPanel");
const page = await open("Reading"); gBrowser.selectedTab = page;
const LOOKS = { bar: { edge: "left", address: "bar" }, wide: { edge: "left", address: "column", width: 320 }, narrow: { edge: "left", address: "column", width: 200 }, right: { edge: "right", address: "column", width: 260 }, top: { edge: "top" }, hidden: { edge: "left", address: "column", width: 260, compact: true, hide: "both" } };
for (const [name, change] of Object.entries(LOOKS)) {
  await layout({ compact: false, ...change }, 1280, 800); gBrowser.selectedBrowser.focus(); DownloadsButton.hide(); await wait(700);
  is(`${name}: before a download there is no button`, button.checkVisibility(), false);
  DownloadsPanel.showPanel(); await until(`${name}: the downloads open`, () => panel()?.state == "open"); await wait(400);
  const more = document.getElementById("nav-bar-overflow-button"), from = button.checkVisibility() ? button : more, a = from.getBoundingClientRect(), p = panel().getOuterScreenRect();
  is(`${name}: the button stands whole in the window, or behind the »`, [from.checkVisibility(), a.left >= 0, a.right <= innerWidth], [true, true, true]);
  if (["wide", "narrow"].includes(name)) is(`${name}: and inside the column`, a.right <= gSennit.width, true);
  const x = window.mozInnerScreenX + a.left + a.width / 2, y = window.mozInnerScreenY + a.bottom; is(`${name}: under its button`, [p.left <= x && p.right >= x, Math.abs(p.top - y) < 24], [true, true]);
  await picture(`downloads-${name}`); panel().hidePopup(); await wait(500);
}
// A click on it
await layout({ ...LOOKS.wide, compact: false }, 1280, 800); await wait(500); Services.prefs.setBoolPref("browser.download.autohideButton", false); await wait(500);
is("it stays when asked to", button.checkVisibility(), true); button.click(); await until("a click opens the downloads", () => panel().state == "open"); panel().hidePopup(); await wait(300); Services.prefs.clearUserPref("browser.download.autohideButton");
