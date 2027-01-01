// LAY-09: tabs at the side and the top bar both hide. Each comes at its own edge. The bar comes over the tabs, as wide as the window in every frame, and nothing jumps.
const point = (x, y) => window.synthesizeMouseEvent("mousemove", x, y, { inputSource: MouseEvent.MOZ_SOURCE_MOUSE }, { isDOMEventSynthesized: false });
Services.prefs.setIntPref("ui.prefersReducedMotion", 0);
gBrowser.selectedTab = await open("Reading"); await wait(2000);
const [tabs, bar] = ["sidebar-container", "navigator-toolbox"].map(id => document.getElementById(id)), box = e => e.getBoundingClientRect();
/** Looks at every frame: which way each one went, and whether the bar was ever narrower than the window. */
const watch = async time => {
  const saw = { bar: new Set(), tabs: new Set(), narrow: 0 }, end = performance.now() + time; let last;
  const way = (set, now, old, inward) => Math.abs(now - old) > .5 && set.add((now > old) == inward ? "in" : "out");
  while (performance.now() < end) {
    await new Promise(requestAnimationFrame); const t = box(tabs), b = box(bar);
    if (last) { way(saw.bar, b.top, last.b.top, true); way(saw.tabs, t.left, last.t.left, t.left < 400 && last.t.left < 400); }
    saw.narrow = Math.max(saw.narrow, innerWidth - b.width); last = { t, b };
  }
  return { bar: [...saw.bar].join(), tabs: [...saw.tabs].join(), narrow: saw.narrow };
};
const moves = (bar, tabs) => ({ bar, tabs, narrow: 0 }), shown = () => [gSennit.isShown("tabs"), gSennit.isShown("bar")];
for (const edge of ["left", "right"]) {
  await layout({ edge, compact: true, hide: "both", motion: "full" }, 1280, 800); gBrowser.selectedBrowser.focus();
  const far = edge == "left" ? 0 : 1279, on = edge == "left" ? 100 : 1180, rest = async () => { point(640, 400); await wait(900); };
  const above = () => document.elementFromPoint(on, 10)?.closest("#navigator-toolbox, #sidebar-container, #urlbar")?.id;
  await rest(); point(far, 400); is(`${edge}: the side brings the tabs alone`, await watch(600), moves("", "in")); is(`${edge}: their top is free`, above(), "sidebar-container");
  point(on, 0); is(`${edge}: the top of the tabs brings the bar`, await watch(600), moves("in", "")); is(`${edge}: over them`, [shown(), above() != "sidebar-container"], [[true, true], true]); await picture(`${edge}-both`);
  point(on, 400); is(`${edge}: the bar leaves and the tabs stay`, await watch(800), moves("out", "")); is(`${edge}: their top is free again`, above(), "sidebar-container");
  point(640, 0); is(`${edge}: the tabs leave while the bar comes, and it goes one way`, await watch(900), moves("in", "out"));
  point(far, 400); is(`${edge}: the tabs come and the bar leaves`, await watch(900), moves("out", "in"));
  // The tabs change in the middle of the way of the bar.
  await rest(); gSennit.show("bar", true); await wait(90); gSennit.show("tabs", true); is(`${edge}: the bar goes on from where it is`, await watch(500), moves("in", "in"));
  gSennit.show("bar", false); await wait(60); const at = box(bar).top; gSennit.show("tabs", false); is(`${edge}: also on its way out`, box(bar).top <= at, true);
  await rest();
}
// A click on a pin at the top changes the tab, which shows the address too. No button of the bar slides under the pointer: a second click would go Back.
const pin = await open("Pinned"); gBrowser.pinTab(pin);
for (const edge of ["left", "right"]) {
  await layout({ edge, compact: true, hide: "both", motion: "full" }, 1280, 800); gBrowser.selectedTab = gBrowser.visibleTabs.find(tab => !tab.pinned); await wait(2600); point(640, 400); await wait(900);
  point(edge == "left" ? 0 : 1279, 400); await wait(600); const r = box(pin), [x, y] = [r.left + 30, (r.top + r.bottom) / 2]; // The first 12 pixels are the edge itself, which brings the bar.
  point(x, y); await wait(100); for (const type of ["mousedown", "mouseup"]) window.synthesizeMouseEvent(type, x, y, { button: 0, clickCount: 1, inputSource: MouseEvent.MOZ_SOURCE_MOUSE }, { isDOMEventSynthesized: false });
  await wait(900); is(`${edge}: the pin stays under the pointer`, [pin.selected, shown(), document.elementFromPoint(x, y)?.closest("tab") == pin], [true, [true, false], true]);
  point(x, 400); await wait(500); is(`${edge}: the address shows as soon as the pointer is out of its way`, shown(), [true, true]); await wait(2200); is(`${edge}: and leaves again`, shown(), [true, false]);
}
gBrowser.removeTab(pin); await layout({}, 1280, 800);
