// The list of a field on a page has the rows of all other menus, also with the tighter rows that Firefox gives it in Windows.
const WINDOWS = `#ContentSelectDropdown > menupopup { font: -moz-list; > menucaption, > menuitem { padding: 0 6px; border-width: 0; > .menu-text { padding-block: 0.3333em; } } > menuitem[indented] > .menu-text { padding-inline-start: 20px; } }`; // toolkit/themes/windows/global/global.css, "Content select"
window.windowUtils.loadSheetUsingURIString(`data:text/css,${encodeURIComponent(WINDOWS)}`, window.windowUtils.AUTHOR_SHEET);
await layout({ edge: "left", address: "bar", width: 240, compact: false }, 1280, 800);
const list = () => document.getElementById("ContentSelectDropdownPopup"), css = e => getComputedStyle(e);
for (const size of [14, 16]) {
  const html = `<select style="position:fixed;left:40px;top:40px;width:240px;height:36px;font-size:${size}px"><option>Oak<option selected>Beech<optgroup label=Fruit><option>Pear</select>`;
  const tab = gBrowser.addTrustedTab(`${url("form")}#${encodeURIComponent(`document.body.innerHTML = '${html}'`)}`); gBrowser.selectedTab = tab; tab.linkedBrowser.focus(); await wait(1500);
  const r = gBrowser.selectedBrowser.getBoundingClientRect(); for (const type of ["mousemove", "mousedown", "mouseup"]) window.synthesizeMouseEvent(type, r.x + 100, r.y + 58, { button: 0, clickCount: 1, inputSource: MouseEvent.MOZ_SOURCE_MOUSE }, { isDOMEventSynthesized: false });
  await until(`${size}: the list opens`, () => list()?.state == "open"); await wait(400); const rows = [...list().children], pear = rows.at(-1).querySelector(".menu-text");
  is(`${size}: four rows`, rows.length, 4); is(`${size}: room beside the words`, rows.map(e => css(e).paddingInlineStart), rows.map(() => "12px"));
  is(`${size}: rows as in other menus`, rows.map(e => e.getBoundingClientRect().height).filter(h => h < 30 || h > 34), []);
  is(`${size}: what belongs to a heading is set in`, css(pear).paddingInlineStart, "20px"); is(`${size}: the size of the page`, css(rows[0]).fontSize, `${size}px`);
  list().hidePopup(); await wait(300); gBrowser.removeTab(tab);
}
