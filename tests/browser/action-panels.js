// LAY-10, DLY-05: a window that belongs to a button of the address keeps that button in view. In the column the buttons come with the pointer,
// and Windows takes the pointer away from the field as soon as such a window opens. Without its button the window closed at once.
const by = id => document.getElementById(id), box = e => e.getBoundingClientRect(); by("remote-control-box").style.display = "none"; // Only a browser under test has this robot.
const { panel } = FullPageTranslationsPanel.elements, button = by("translations-button");
const point = (x, y) => window.synthesizeMouseEvent("mousemove", x, y, { inputSource: MouseEvent.MOZ_SOURCE_MOUSE }, { isDOMEventSynthesized: false });
const show = () => PanelMultiView.openPopup(panel, button, { position: "bottomright topright" }); // as Firefox opens it (fullPageTranslationsPanel.js)
for (const how of [{ edge: "left", address: "column" }, { edge: "right", address: "column" }, { edge: "left", address: "column", compact: true }, { edge: "left" }]) {
  const name = Object.values(how).join(" "); await layout(how, 1280, 800); const tab = await open("Kompost"); gBrowser.selectedTab = tab; tab.linkedBrowser.focus(); point(640, 600); await wait(700); button.hidden = false; // Only now: after a start Firefox looks at the language late and hides it.
  if (how.address) is(`${name}: at rest only the site`, button.checkVisibility(), false);
  await show(); await wait(700); // The offer Firefox makes by itself on the first page in another language
  is(`${name}: the offer is seen`, [panel.state, button.checkVisibility()], ["open", true]);
  { const b = box(button), p = drawn(panel); is(`${name}: under its button`, p.top >= b.bottom - 2 && p.top <= b.bottom + 12 && p.left < b.right && p.right > b.left, true); }
  if (how == undefined || how.address) await picture(`action-panel-${name.replaceAll(" ", "-")}`);
  point(640, 600); await wait(600); is(`${name}: it stays when the pointer is elsewhere`, panel.state, "open");
  PanelMultiView.hidePopup(panel); await wait(900); if (how.address) is(`${name}: afterwards only the site again`, button.checkVisibility(), false);
  button.hidden = true; gBrowser.removeTab(tab); await wait(200);
}
