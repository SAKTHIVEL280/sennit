// "The floating address bar" in docs/layouts.md.
const A = gSennit.address, root = document.documentElement, field = gURLBar.inputField;
const isOpen = () => root.hasAttribute("sennit-seek");
const mouse = async (x, y) => {
  for (const type of ["mousedown", "mouseup"]) {
    window.synthesizeMouseEvent(type, x, y, { button: 0, clickCount: 1, inputSource: MouseEvent.MOZ_SOURCE_MOUSE }, { isDOMEventSynthesized: false });
  }
  await wait(400);
};
const tip = Cc["@mozilla.org/text-input-processor;1"].createInstance(Ci.nsITextInputProcessor);
const keys = async (...names) => {
  tip.beginInputTransactionForTests(window);
  for (const key of names) {
    const code = { Escape: 27, Enter: 13, ArrowDown: 40, Tab: 9, F6: 117 }[key] ?? key.toUpperCase().charCodeAt(0);
    const event = new KeyboardEvent("", { key, keyCode: code });
    tip.keydown(event); tip.keyup(event);
  }
  await wait(400);
};
const centre = element => { const r = element.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; };
const box = element => { const r = element.getBoundingClientRect(); return [r.x, r.y, r.width]; };
const shade = () => getComputedStyle(gURLBar, "::backdrop");

const first = await open("Reading"); gBrowser.selectedTab = first;
await open("Garden");
await layout({ edge: "left", address: "column" }, 1280, 800);
gBrowser.selectedBrowser.focus(); await wait(300);
const small = box(gURLBar);

await mouse(...centre(field));
is("a click opens it", [isOpen(), gURLBar.focused], [true, true]);
is("in the middle, 720 wide", box(gURLBar), [(window.innerWidth - 720) / 2, Math.round(window.innerHeight * 0.18), 720]);
is("with the whole address selected", [field.value, field.selectionStart, field.selectionEnd == field.value.length && field.value.length > 0], ["http://127.0.0.1:8765/Reading?teal", 0, true]);
is("nothing lies over the rest of the window, and a click anywhere still closes it", [shade().backgroundColor, shade().backgroundImage, parseFloat(shade().width), parseFloat(shade().height)], ["rgba(0, 0, 0, 0)", "none", window.innerWidth, window.innerHeight]);
const place = box(gURLBar);
await picture("address-open");
await keys("g", "a", "r");
is("typing keeps every letter", field.value.slice(0, 3), "gar");
is("and the field stays still", box(gURLBar), place);
await until("it finds the open tab", () => [...document.querySelectorAll(".urlbarView-row")].some(row => /Garden/.test(row.textContent)));
await picture("address-typed");
document.getElementById("remote-control-box").style.display = "none"; // only there in tests
const middle = s => centre([...gURLBar.querySelectorAll(s)].find(e => e.checkVisibility()))[0];
const start = s => [...gURLBar.querySelectorAll(s)].find(e => e.checkVisibility()).getBoundingClientRect().left;
is("the icons of the list stand under each other", new Set([...gURLBar.querySelectorAll(".urlbarView-favicon")].filter(e => e.checkVisibility()).map(e => centre(e)[0])).size, 1);
const [icons, words] = [middle(".urlbarView-favicon"), start(".urlbarView-title")];
await keys("Escape"); A.open(); await wait(300);
is("and under the icon and the words of the field", [middle("#trust-icon") - icons, start(".urlbar-input") - words].map(gap => Math.abs(gap) < 0.5), [true, true]);
await keys("Escape");
is("Escape closes it and forgets the words", [isOpen(), gURLBar.focused, gURLBar.untrimmedValue], [false, false, "http://127.0.0.1:8765/Reading?teal"]);
is("and the field is back in its place", box(gURLBar), small);

A.open(); await wait(200); await keys("k", "e", "e", "p");
const spot = gBrowser.visibleTabs[1];
await mouse(...centre(spot));
is("a click outside only closes it", [isOpen(), gBrowser.selectedTab.label, field.value], [false, "Reading", "keep"]);
gBrowser.selectedTab = spot; await wait(200); gBrowser.selectedTab = first; await wait(200);
is("and the words stay with the tab", field.value, "keep");
gURLBar.handleRevert();

document.getElementById("Browser:OpenLocation").doCommand(); await wait(300);
is("Ctrl+L opens it", [isOpen(), field.selectionEnd - field.selectionStart == field.value.length], [true, true]);
await keys("Escape");

// Whatever leads into the address of a page opens it, because nobody could edit it in its small place.
gURLBar.focus(); await wait(300);
is("the focus opens it", [isOpen(), field.value.length > 10], [true, true]);
gURLBar.select(); await keys("G", "a", "r", "d", "e", "n");
is("the first letter opens it and none is lost", [isOpen(), field.value.slice(0, 6)], [true, "Garden"]);
await until("the open tab is in the list", () => [...document.querySelectorAll(".urlbarView-row[type=switchtab]")].length);
const rows = () => [...document.querySelectorAll(".urlbarView-row")];
for (let i = 0; i < rows().length && !gURLBar.view.selectedElement?.closest("[type=switchtab]"); i++) {
  await keys("ArrowDown");
}
await keys("Enter"); await wait(500);
is("Enter shows the open tab again", [gBrowser.selectedTab.label, gBrowser.visibleTabs.length, isOpen()], ["Garden", 2, false]);

// An input method: the field moves before the word begins and never in the middle.
gBrowser.selectedTab = first; await wait(300); gURLBar.focus(); gURLBar.select();
tip.beginInputTransactionForTests(window);
tip.setPendingCompositionString("にほ"); tip.appendClauseToPendingComposition(2, tip.ATTR_RAW_CLAUSE); tip.flushPendingComposition();
await wait(300);
is("half a word stays", [isOpen(), field.value], [true, "にほ"]);
tip.commitCompositionWith("日本"); await wait(300);
is("a whole one opens it", [isOpen(), field.value], [true, "日本"]);
await keys("Escape");

// The hidden column stays hidden.
gBrowser.selectedTab = first;
await layout({ edge: "left", address: "column", compact: true }, 1280, 800); gBrowser.selectedBrowser.focus(); await wait(3500);
is("the column is hidden", root.hasAttribute("sennit-show-tabs"), false);
document.getElementById("Browser:OpenLocation").doCommand(); await wait(400);
is("and stays so", [isOpen(), root.hasAttribute("sennit-show-tabs"), box(gURLBar)[2]], [true, false, 720]);
await picture("address-compact");
await keys("Escape");

for (const [name, now] of Object.entries({ left: { edge: "left" }, top: { edge: "top" }, "one column": { edge: "left", address: "column", floating: "never" } })) {
  await layout({ ...now, compact: true }, 1280, 800); gBrowser.selectedBrowser.focus(); await wait(3000);
  is(`${name}: the address is hidden`, getComputedStyle(gURLBar).opacity, "0");
  document.getElementById("Browser:OpenLocation").doCommand(); await wait(400);
  is(`${name}: Ctrl+L brings it back`, [gURLBar.focused, getComputedStyle(gURLBar).opacity, isOpen()], [true, "1", false]);
}

await layout({ edge: "left", address: "column" }, 740, 420);
A.open(); await wait(300); await keys("a"); await wait(500);
const list = document.querySelector("#urlbar .urlbarView").getBoundingClientRect();
is("a small window holds it", [box(gURLBar)[0] >= 16, list.bottom <= window.innerHeight], [true, true]);
await picture("address-small");
await keys("Escape");

await layout({ edge: "top" }, 1280, 800);
document.getElementById("Browser:OpenLocation").doCommand(); await wait(300);
is("with the address on top it opens where it is", isOpen(), false);
await layout({ edge: "top", floating: "always" }, 1280, 800);
document.getElementById("Browser:OpenLocation").doCommand(); await wait(300);
is("unless it always floats", isOpen(), true);
await picture("address-top");
await keys("Escape");
// The domain stays emphasized through every change of the layout, not only those from the settings.
{ const parts = () => gURLBar.editor.selectionController.getSelection(Ci.nsISelectionController.SELECTION_URLSECONDARY).rangeCount; for (const edge of ["left", "top"]) { await layout({ edge, address: "bar" }, 1280, 800); const tab = await open("Emphasis"); gBrowser.selectedTab = tab; gBrowser.selectedBrowser.focus(); await wait(600); is(`${edge}: the domain is emphasized`, parts() > 0, true);
  window.resizeTo(640, 700); await wait(700); is("also in a window made narrow", [parts() > 0, gSennit.now.narrow], [true, true]); window.resizeTo(1280, 800); await wait(700); is("and made wide again", parts() > 0, true);
  gSennit.focus.start({ text: "Read", what: "page", minutes: 0, sites: [] }); await wait(500); is(`${edge}: in Focus`, parts() > 0, true); gSennit.focus.end(); await wait(500); is(`${edge}: and after it`, parts() > 0, true); gBrowser.removeTab(tab); } }

// What lies behind the bar shines through a little. Every word in it can be read over a black and a white page, in the colors of the Space.
{
  const light = c => { const [r, g, b] = c.map(v => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const ratio = (a, b) => { const [x, y] = [light(a), light(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
  const paint = text => { const { r, g, b, a } = InspectorUtils.colorToRGBA(text); return [[r, g, b], a]; }, over = ([color, a], ground) => color.map((v, i) => v * a + ground[i] * (1 - a));
  const theme = S.now.theme; await layout({ edge: "left", address: "column" }, 1280, 800);
  for (const look of ["light", "dark"]) for (const [colors, strength] of [[[], 0], [["#2f7d6b"], 16], [["#2f7d6b"], 60], [["#d9480f"], 100]]) {
    S.edit(S.now, { theme: { colors, strength, look } }); gSennit.address.open("mouse"); await wait(300); gURLBar.search("gar"); await until("rows", () => document.querySelector(".urlbarView-row")); await wait(300);
    const ground = paint(getComputedStyle(document.querySelector("#urlbar > .urlbar-background")).backgroundColor), name = `${look} ${strength}`; is(`${name}: it can be seen through`, ground[1] > 0.8 && ground[1] < 0.95, true); let words = 0;
    for (const e of gURLBar.querySelectorAll("*")) {
      if (!e.checkVisibility() || ![...e.childNodes].some(one => one.nodeType == 3 && one.data.trim())) continue;
      const marks = []; for (let box = e; box != gURLBar; box = box.parentElement) marks.unshift(paint(getComputedStyle(box).backgroundColor)); words++;
      const least = Math.min(...[[0, 0, 0], [255, 255, 255]].map(page => { const below = [ground, ...marks].reduce((under, mark) => over(mark, under), page); return ratio(over(paint(getComputedStyle(e).color), below), below); }));
      if (least < 4.5) bad.push(`${name}: "${e.textContent.trim().slice(0, 20)}" has only ${least.toFixed(1)}:1`);
    }
    is(`${name}: words were measured`, words > 2, true); gBrowser.selectedBrowser.focus(); await wait(200);
  }
  S.edit(S.now, { theme });
}
