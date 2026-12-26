// DLY-05: a translated page says its language in the address bar. The letters stand in the middle of their sign, clear of the icons beside them.
const by = id => document.getElementById(id), box = e => e.getBoundingClientRect(), middle = r => r.top + r.height / 2;
by("remote-control-box").style.display = "none"; // Only a browser under test has this robot.
for (const [name, change] of Object.entries({ top: { edge: "top" }, column: { edge: "left", address: "column", width: 360 } })) {
  await layout(change, 1280, 800); const tab = await open("Kompost"); gBrowser.selectedTab = tab; await wait(400);
  // As Firefox sets it when a translation is done. A test has no network for the languages.
  const button = by("translations-button"), sign = by("translations-button-locale"), icon = by("translations-button-icon");
  button.hidden = false; by("translations-button-circle-arrows").hidden = true; sign.hidden = false; button.setAttribute("translationsactive", true);
  for (const language of ["en", "zh-Hant"]) {
    sign.innerText = language; by("nav-bar").toggleAttribute("inert", false); by("star-button-box").setAttribute("tabindex", "-1");
    window.synthesizeMouseEvent("mousemove", box(by("urlbar")).left + 60, middle(box(by("urlbar"))), { inputSource: MouseEvent.MOZ_SOURCE_MOUSE }, { isDOMEventSynthesized: false }); await wait(400);
    const range = document.createRange(); range.selectNodeContents(sign); const text = box(range), s = box(sign), b = box(button), at = `${name}, ${language}`;
    is(`${at}: the letters stand in the middle of the sign`, [Math.abs(middle(text) - middle(s)) <= 0.5, Math.abs(text.left - s.left - (s.right - text.right)) <= 1], [true, true]);
    is(`${at}: the sign holds all of them`, text.left >= s.left && text.right <= s.right && text.top >= s.top && text.bottom <= s.bottom, true);
    is(`${at}: and stands on the line of the bar`, Math.abs(middle(s) - middle(box(by("urlbar")))) <= 0.5, true);
    is(`${at}: 4 px after its icon`, Math.round(s.left - box(icon).left - 16), 4);
    is(`${at}: with the room of every button at its end`, Math.round(b.right - s.right), Math.round(box(icon).left - b.left));
    await picture(`translated-${name}-${language}`);
  }
  button.removeAttribute("translationsactive"); button.hidden = true; gBrowser.removeTab(tab); await wait(200);
}
