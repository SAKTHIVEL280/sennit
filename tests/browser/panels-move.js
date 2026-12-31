// DSN-03: Firefox's own panels follow the catalog in docs/motion.md: from a click they grow from their button, after a key they only fade.
// In Windows Firefox slides them down by 70 pixels with a curve of its own. Firefox for Linux does not, unless it is told to be like Windows.
Services.prefs.setIntPref("ui.panelAnimations", 1); Services.prefs.setIntPref("ui.prefersReducedMotion", 0); await layout({ edge: "left", address: "bar" }, 1280, 800);
const root = getComputedStyle(document.documentElement), token = name => root.getPropertyValue(`--sennit-${name}`).trim(), menu = document.getElementById("appMenu-popup"), button = document.getElementById("PanelUI-menu-button");
is("as in Windows", matchMedia("(-moz-panel-animations)").matches, true); const tab = await open("Kompost"); gBrowser.selectedTab = tab; await wait(400);
/** What moves on the menu while something is done: each property with its time, its curve and where it began */
const watch = async run => { const seen = {}; let on = true; const look = () => { for (const a of menu.getAnimations()) for (const { property, values } of a.effect.getProperties()) seen[property] ??= [a.effect.getComputedTiming().duration, a.effect.getComputedTiming().easing.replace(/\s/g, ""), values[0].value]; if (on) requestAnimationFrame(look); }; requestAnimationFrame(look); await run(); await wait(500); on = false; return seen; };
const mouse = () => { const r = button.getBoundingClientRect(); for (const type of ["mousemove", "mousedown", "mouseup"]) window.synthesizeMouseEvent(type, r.x + r.width / 2, r.y + r.height / 2, { button: 0, clickCount: 1, inputSource: MouseEvent.MOZ_SOURCE_MOUSE }, { isDOMEventSynthesized: false }); };
const key = () => { const tip = Cc["@mozilla.org/text-input-processor;1"].createInstance(Ci.nsITextInputProcessor); tip.beginInputTransactionForTests(window); const e = new KeyboardEvent("", { key: "Shift", code: "ShiftLeft", keyCode: 16 }); tip.keydown(e); tip.keyup(e); };
/** A Linux without transparent windows shows no fades (popup.css of Firefox). Windows does. */
const clear = fade => (getComputedStyle(document.getElementById("downloadsPanel") ?? document.getElementById("widget-overflow")).opacity == "0" ? fade : undefined);
const curve = name => token(`ease-${name}`).replace(/\s/g, "");
for (const round of [1, 2]) {
  const open = await watch(mouse); is(`${round}: a click opens it`, menu.state, "open");
  is(`${round}: it grows`, [open.transform, open.opacity], [[160, curve("out"), "scale(0.96)"], clear([160, curve("out"), "0"])]);
  const [x, y] = getComputedStyle(menu).transformOrigin.split(" ").map(parseFloat), frame = menu.getBoundingClientRect(), b = button.getBoundingClientRect();
  is(`${round}: from its button`, [Math.abs(frame.x + x - (b.x + b.width / 2)) < 2, Math.abs(frame.y + y - (b.y + b.height / 2)) < 12], [true, true]);
  const close = await watch(() => menu.hidePopup()); is(`${round}: it leaves with a short fade`, [close.transform, close.opacity?.slice(0, 2)], [undefined, clear([100, curve("fade")])]); is(`${round}: and is gone`, menu.state, "closed");
  await wait(1100); const typed = await watch(() => { key(); PanelUI.show(); }); is(`${round}: after a key it only fades`, [typed.transform, typed.opacity?.slice(0, 2)], [undefined, clear([100, curve("fade")])]); menu.hidePopup(); await wait(300);
}
Services.prefs.setIntPref("ui.prefersReducedMotion", 1); await wait(300); const less = await watch(mouse); is("with less movement: a short fade", [less.transform, less.opacity?.[0]], [undefined, clear(100)]); menu.hidePopup(); await wait(300);
Services.prefs.clearUserPref("ui.panelAnimations");
