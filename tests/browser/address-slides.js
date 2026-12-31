// DSN-03: Firefox draws the address in a layer of its own. It moves with its bar in every frame, in and out, and is never seen without it.
const point = (x, y) => window.synthesizeMouseEvent("mousemove", x, y, { inputSource: MouseEvent.MOZ_SOURCE_MOUSE }, { isDOMEventSynthesized: false });
Services.prefs.setIntPref("ui.prefersReducedMotion", 0);
gBrowser.selectedTab = await open("Reading"); await wait(2000);
const bar = document.getElementById("nav-bar"), box = e => e.getBoundingClientRect(), middle = () => { const [f, b] = [box(gURLBar), box(bar)]; return [f.left - b.left, f.top - b.top]; };
const watch = async (time, rest) => {
  const saw = { off: 0, bare: 0, moving: false }, end = performance.now() + time; let last;
  while (performance.now() < end) {
    await new Promise(requestAnimationFrame); const b = box(bar), inView = b.bottom > 2 && b.right > 2 && b.left < innerWidth - 2; if (!inView) { last = 0; continue; }
    const place = b.left + b.top; if (last && place != last) saw.moving = true; last = place || .001;
    saw.off = Math.max(saw.off, ...middle().map((at, i) => Math.round(Math.abs(at - rest[i])))); saw.bare += getComputedStyle(gURLBar).opacity < 1;
  }
  return saw;
};
const good = { off: 0, bare: 0, moving: true };
for (const [name, choice, at] of [["left, both", { edge: "left", hide: "both" }, [640, 0]], ["left, bar", { edge: "left", hide: "bar" }, [640, 0]], ["top, both", { edge: "top", hide: "both" }, [640, 0]], ["top, bar", { edge: "top", hide: "bar" }, [640, 0]], ["bottom, bar", { edge: "bottom", hide: "bar" }, [640, 0]], ["left, column", { edge: "left", address: "column", hide: "both" }, [0, 400]], ["right, column", { edge: "right", address: "column", hide: "both" }, [1279, 400]]]) {
  await layout({ compact: true, motion: "full", ...choice }, 1280, 800); gBrowser.selectedBrowser.focus(); point(640, 400); await wait(900);
  point(...at); await wait(700); const rest = middle(); point(640, 400); await wait(900);
  point(...at); is(`${name}: in`, await watch(600, rest), good); point(640, 400); is(`${name}: out`, await watch(800, rest), good);
  point(...at); await wait(220); point(640, 400); is(`${name}: turned back halfway`, await watch(900, rest), good);
}
// Closing the open address with the bar away shows no field sliding out.
await layout({ edge: "left", compact: true, hide: "both", motion: "full" }, 1280, 800); point(640, 400); await wait(900);
gURLBar.focus(); await wait(500); gBrowser.selectedBrowser.focus(); await wait(700); is("away again", [gSennit.isShown("bar"), getComputedStyle(gURLBar).opacity, gURLBar.getAnimations().length], [false, "0", 0]);
await layout({}, 1280, 800);
