// DSN-01: what Firefox counts differently in Windows looks the same in Sennit. Firefox for Linux gets those values here:
// the text size of the window (nsLookAndFeel), of the address and of a list on a page, and the air around the words of a menu.
const WINDOWS = `:root { font-size: 12px; } #urlbar { font-size: 1.15em; } .menu-text, .menu-accel { padding-block: 1px; }
  #ContentSelectDropdown > menupopup { font: 14px/1.2 sans-serif; > menuitem { padding: 0 6px; > .menu-text { padding-block: 0.3333em; } } }`;
window.windowUtils.loadSheetUsingURIString(`data:text/css,${encodeURIComponent(WINDOWS)}`, window.windowUtils.AUTHOR_SHEET); document.documentElement.setAttribute("customtitlebar", "true");
const $ = q => document.querySelector(q), r = e => e.getBoundingClientRect(), size = e => getComputedStyle(e).fontSize;
const page = await open("One"); gBrowser.selectedTab = page; await layout({ edge: "left", address: "bar" }, 1280, 800);
is("one size of text", [document.documentElement, $("#nav-bar"), gURLBar.inputField].map(size), ["14px", "14px", "14px"]);
await layout({ edge: "left", address: "column" }, 1280, 800); gSennit.address.open(); await wait(400); is("opened in the middle it is larger", [size(gURLBar.inputField), size($(".urlbarView"))], ["20px", "14px"]); gSennit.address.close(); gURLBar.blur(); await wait(200);
for (const [spacing, tall] of [["dense", 28], ["comfortable", 32], ["touch", 44]]) {
  await layout({ edge: "left", spacing }, 1280, 800); S.openMenu(S.now, S.name); await wait(500);
  is(`${spacing}: rows of a menu are as high as every control`, [...new Set([...S.popup.querySelectorAll("menuitem")].map(e => r(e).height).filter(Boolean))], [tall]); S.popup.hidePopup(); await wait(300);
}
// Alt brings the menus. Above one column they are as high as the room they get.
const bar = $("#toolbar-menubar");
for (const edge of ["left", "right"]) {
  await layout({ edge, address: "column" }, 1280, 800); bar.removeAttribute("inactive"); await wait(300);
  is(`${edge}: the menu bar covers nothing`, [r(bar).bottom, r($("#nav-bar")).top >= 32], [32, true]); bar.setAttribute("inactive", ""); await wait(200);
}
// In the site panel the icon, the name and the words below begin on one line, also without an icon.
await layout({ edge: "left", address: "bar" }, 1280, 800); const shield = $("#trust-icon-container"), q = r(shield);
for (const type of ["mousemove", "mousedown", "mouseup"]) window.synthesizeMouseEvent(type, q.x + q.width / 2, q.y + q.height / 2, { button: 0, clickCount: 1, inputSource: MouseEvent.MOZ_SOURCE_MOUSE }, { isDOMEventSynthesized: false });
await until("the site panel opens", () => $("#trustpanel-popup")?.state == "open"); await wait(400);
is("the site panel begins on one line", new Set(["popup-icon", "etp-label", "etp-description"].map(id => Math.round(r($(`#trustpanel-${id}`)).x))).size, 1); $("#trustpanel-popup").hidePopup();
