// LAY-09, LAY-08: a finger or a pen brings a hidden bar in from its edge, uses it, and puts it away by touching the page. Scrolling along the edge brings nothing.
await until("Spaces are ready", () => S.row); let pen = false; const one = await open("Field notes"), two = await open("Drafts"); gBrowser.selectedTab = two;
const send = (type, x, y) => window.synthesizeTouchEvent(type, [{ identifier: 7, offsetX: Math.round(x), offsetY: Math.round(y) }], {}, { isAsyncEnabled: true, isDOMEventSynthesized: false, isPen: pen });
const swipe = async (from, to) => { send("touchstart", ...from); for (let i = 1; i <= 6; i++) { send("touchmove", from[0] + (to[0] - from[0]) * i / 6, from[1] + (to[1] - from[1]) * i / 6); await wait(16); } send("touchend", ...to); await wait(500); };
const away = async () => { window.synthesizeMouseEvent("mousemove", 640, 400, { inputSource: MouseEvent.MOZ_SOURCE_MOUSE }, { isDOMEventSynthesized: false }); await wait(900); }; const shown = () => ["tabs", "bar"].filter(s => gSennit.isShown(s)).join("+");
for (const [settings, side, from, to, along] of [[{ edge: "left", compact: true }, "tabs", [6, 400], [90, 406], [8, 200]], [{ edge: "right", compact: true }, "tabs", [1274, 400], [1190, 396], [1272, 200]], [{ edge: "left", compact: true }, "bar", [700, 5], [704, 80], [500, 6]], [{ edge: "bottom", compact: true }, "tabs", [700, 795], [700, 720], [500, 794]]]) {
  await layout(settings, 1280, 800); await away(); const name = `${settings.edge}, ${side}`; is(`${name}: hidden at first`, shown(), "");
  const flat = side == "tabs" && settings.edge != "bottom"; await swipe(from, flat ? [along[0], along[1]] : [along[0], from[1]]); is(`${name}: moving along the edge brings nothing`, shown(), "");
  await swipe([640, 400], flat ? [560, 402] : [642, 320]); is(`${name}: neither does the middle of the page`, shown(), "");
  await swipe(from, to); is(`${name}: a finger brings it`, shown(), side); await wait(1500); is(`${name}: it stays while nothing else is touched`, shown(), side);
  if (side == "tabs") { await picture(`touch-edges-${settings.edge}`); const box = one.getBoundingClientRect(); is(`${name}: the tab can be reached`, box.width > 20 && document.elementFromPoint(box.left + 20, box.top + box.height / 2)?.closest("tab") == one, true); }
  await swipe([640, 420], [640, 419]); await wait(900); is(`${name}: touching the page puts it away`, shown(), "");
}
await layout({ edge: "left" }, 1280, 800); await swipe([6, 400], [90, 400]); is("nothing hidden, nothing comes", shown(), "");
pen = true; await layout({ edge: "left", compact: true }, 1280, 800); await away(); await swipe([6, 400], [90, 404]); is("a pen brings it too", shown(), "tabs"); await swipe([640, 420], [640, 419]); await wait(900); is("and puts it away", shown(), "");
window.synthesizeMouseEvent("mousemove", 640, 400, { inputSource: MouseEvent.MOZ_SOURCE_MOUSE }, { isDOMEventSynthesized: false }); window.synthesizeMouseEvent("mousemove", 0, 400, { inputSource: MouseEvent.MOZ_SOURCE_MOUSE }, { isDOMEventSynthesized: false }); await wait(700); is("the mouse still does it by resting there", shown(), "tabs"); await away(); is("and by leaving", shown(), "");
