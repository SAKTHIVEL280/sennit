// The calendar that a page opens for a date look like the calendar on Home, light and dark, and nothing is cut off.
await layout({ edge: "left", address: "bar", width: 240, compact: false }, 1280, 800);
const token = (name, property = "color") => { const e = document.createElement("i"); e.style[property] = `var(--sennit-${name})`; document.body.append(e); const v = getComputedStyle(e)[property]; e.remove(); return v; };
const STYLE = "position:fixed;left:40px;top:40px;width:260px;height:36px;font-size:16px", panel = () => document.getElementById("DateTimePickerPanel");
const press = async (x, y) => { const r = gBrowser.selectedBrowser.getBoundingClientRect(); for (const type of ["mousemove", "mousedown", "mouseup"]) window.synthesizeMouseEvent(type, r.x + x, r.y + y, { button: 0, clickCount: 1, inputSource: MouseEvent.MOZ_SOURCE_MOUSE }, { isDOMEventSynthesized: false }); };
const show = async name => { const w = panel().querySelector("iframe").contentWindow, c = await capture.canvas(w, w.browsingContext, 0, 0, w.innerWidth, w.innerHeight), e = document.createElement("img"); e.src = c.toDataURL(); e.style.cssText = "position:fixed;z-index:9999;left:300px;top:120px;padding:12px;background:var(--sennit-color-surface);border-radius:14px"; document.body.append(e); await wait(300); await picture(name); e.remove(); };
for (const dark of [0, 1]) for (const [kind, value] of [["date", "2026-12-26"], ["datetime-local", "2026-12-26T09:30"]]) {
  Services.prefs.setIntPref("ui.systemUsesDarkTheme", dark); await wait(700); const what = `${dark ? "dark" : "light"} ${kind}`;
  const tab = gBrowser.addTrustedTab(`${url("form")}#${encodeURIComponent(`document.body.innerHTML = '<input type=${kind} value=${value} style="${STYLE}">'`)}`); gBrowser.selectedTab = tab; tab.linkedBrowser.focus(); await wait(1500); await press(284, 58);
  await until(`${what} opens`, () => panel()?.state == "open"); await wait(900); const d = panel().querySelector("iframe").contentDocument, v = d.defaultView, css = e => v.getComputedStyle(e), seen = q => [...d.querySelectorAll(q)].filter(e => e.checkVisibility());
  is(`${what}: ground and words`, [css(d.body).backgroundColor, css(d.body).color, css(d.body).fontSize], [token("color-surface"), token("color-text"), "14px"]);
  is(`${what}: the box around it`, getComputedStyle(panel().shadowRoot.querySelector(".panel-arrowcontent, [part~=content]")).backgroundColor, token("color-surface"));
  is(`${what}: no line below it`, css(d.documentElement).backgroundColor, token("color-surface"));
  const chosen = seen(".selection"); is(`${what}: what is chosen`, chosen.map(e => [css(e).backgroundColor, css(e).color, css(e).borderTopLeftRadius]), chosen.map(() => [token("color-action"), token("color-on-action"), token("radius-control", "borderTopLeftRadius")])); is(`${what}: something is chosen`, chosen.length > 0, true);
  is(`${what}: no outlines`, seen("button").filter(b => !/, 0\)$|\/ 0\)$/.test(css(b).borderTopColor)).length, 0);
  is(`${what}: weekends are days as all others`, new Set(seen(".days-view td:not(.selection, .outside, .today)").map(e => css(e).color)).size, 1);
  const cells = seen(".days-view td, .week-header th, #clear-button, .spinner-container"), all = d.documentElement; is(`${what}: nothing is cut off`, [all.scrollWidth <= v.innerWidth, all.scrollHeight <= v.innerHeight, cells.every(e => { const r = e.getBoundingClientRect(); return r.left >= 0 && r.right <= v.innerWidth && r.bottom <= v.innerHeight; })], [true, true, true]);
  await show(`picker-${what.replaceAll(" ", "-")}`); panel().hidePopup(); await wait(300); gBrowser.removeTab(tab);
}
Services.prefs.clearUserPref("ui.systemUsesDarkTheme");
// Right to left the button of the field stands on the left, and the calendar begins on the right.
Services.prefs.setStringPref("intl.l10n.pseudo", "bidi"); await wait(1200);
const field = gBrowser.addTrustedTab(`${url("form")}#${encodeURIComponent(`document.body.innerHTML = '<input type=date value=2026-12-26 style="${STYLE}">'`)}`); gBrowser.selectedTab = field; field.linkedBrowser.focus(); await wait(1500); await press(56, 58);
await until("right to left: it opens", () => panel()?.state == "open"); await wait(900); const sheet = panel().querySelector("iframe").contentDocument, days = [...sheet.querySelectorAll(".days-view tr:first-child td")].map(e => e.getBoundingClientRect().left);
is("right to left: the week begins on the right", days[0] > days[6], true); is("right to left: nothing is cut off", [sheet.documentElement.scrollWidth <= sheet.defaultView.innerWidth, sheet.documentElement.scrollHeight <= sheet.defaultView.innerHeight], [true, true]);
panel().hidePopup(); Services.prefs.clearUserPref("intl.l10n.pseudo");
