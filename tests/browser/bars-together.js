// LAY-09: tabs at the side and the top bar both hide. Whichever comes or leaves, the bar never lies over the tabs, also while they move.
const point = (x, y) => window.synthesizeMouseEvent("mousemove", x, y, { inputSource: MouseEvent.MOZ_SOURCE_MOUSE }, { isDOMEventSynthesized: false });
Services.prefs.setIntPref("ui.prefersReducedMotion", 0);
gBrowser.selectedTab = await open("Reading"); await wait(2000);
const [tabs, bar] = ["sidebar-container", "navigator-toolbox"].map(id => document.getElementById(id)), box = e => e.getBoundingClientRect();
/** Looks at every frame: the most pixels of the tabs under the bar or its address, and whether each one was there and moved. */
const watch = async time => {
  const saw = { over: 0, tabs: false, bar: false, moved: false }, end = performance.now() + time;
  while (performance.now() < end) {
    await new Promise(requestAnimationFrame); const t = box(tabs), b = box(bar), f = box(gURLBar);
    const across = r => Math.max(0, Math.min(t.right, r.right, innerWidth) - Math.max(t.left, r.left, 0)), high = b.bottom > 1;
    if (high) saw.over = Math.max(saw.over, Math.round(across(b)), getComputedStyle(gURLBar).opacity > 0 ? Math.round(across(f)) : 0);
    saw.tabs ||= t.right > 1 && t.left < innerWidth - 1; saw.bar ||= high; saw.moved ||= (b.top < -1 && high) || (t.left < -1 && t.right > 1) || (t.left < innerWidth - 1 && t.right > innerWidth + 1);
  }
  return saw;
};
for (const edge of ["left", "right"]) {
  await layout({ edge, compact: true, hide: "both", motion: "full" }, 1280, 800); gBrowser.selectedBrowser.focus();
  const far = edge == "left" ? 0 : 1279, on = edge == "left" ? 100 : 1180, rest = async () => { point(640, 400); await wait(900); }, both = { over: 0, tabs: true, bar: true, moved: true };
  await rest(); point(far, 400); await wait(500); point(on, 0);
  is(`${edge}: the top of the tabs does not bring the bar`, await watch(700), { over: 0, tabs: true, bar: false, moved: false });
  point(640, 0); await wait(200); is(`${edge}: both are there`, [gSennit.isShown("tabs"), gSennit.isShown("bar")], [true, true]); await picture(`${edge}-both`);
  point(on, 400); is(`${edge}: the bar leaves beside the tabs`, await watch(700), both);
  point(640, 0); is(`${edge}: the tabs leave and the bar stays`, await watch(900), both); is(`${edge}: then it is as wide as the window`, [box(bar).left, box(bar).right], [0, 1280]);
  point(far, 400); is(`${edge}: the tabs come and the bar leaves`, await watch(900), both);
  await rest();
}
await layout({}, 1280, 800);
