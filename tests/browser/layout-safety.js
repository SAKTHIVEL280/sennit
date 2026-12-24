// LAY-07: a layout that someone cannot use any more is repaired with the keyboard alone.
const { Layout } = gSennit;
const tip = Cc["@mozilla.org/text-input-processor;1"].createInstance(Ci.nsITextInputProcessor);
const key = async (name, code, hold = null) => {
  tip.beginInputTransactionForTests(window);
  const alt = new KeyboardEvent("", { key: "Alt", code: "AltLeft", keyCode: 18 });
  hold && tip.keydown(alt);
  const event = new KeyboardEvent("", { key: name, keyCode: code });
  tip.keydown(event); tip.keyup(event);
  hold && tip.keyup(alt);
  await wait(500);
};
const bar = document.getElementById("toolbar-menubar"), view = document.getElementById("view-menu"), mine = document.getElementById("sennit-layout-menu");
gBrowser.selectedTab = await open("Reading");
const buttons = () => CustomizableUI.getWidgetIdsInArea("nav-bar");
await layout({ edge: "top" }, 1280, 800);
const usual = buttons();
for (const broken of [
  { edge: "left", address: "column", compact: true, floating: "never" },
  { edge: "bottom", compact: true },
  { edge: "right", compact: true, hide: "titles" },
  { edge: "top", compact: true, spacing: "touch" },
]) {
  const name = JSON.stringify(broken);
  await layout(broken, 1280, 800);
  CustomizableUI.removeWidgetFromArea("home-button"); CustomizableUI.removeWidgetFromArea("back-button");
  gBrowser.selectedBrowser.focus(); await wait(1500);
  await key("v", 86, "Alt");
  is(`${name}: Alt+V opens View`, view.open, true);
  const place = bar.getBoundingClientRect();
  is(`${name}: where it can be seen`, [place.width > 200, place.height > 10, place.top >= 0, getComputedStyle(bar).opacity], [true, true, true, "1"]);
  await key("l", 76);
  is(`${name}: L opens Layout`, mine.open, true);
  await key("r", 82); await wait(600);
  is(`${name}: R resets it`, [Layout.get().edge, Layout.get().compact, buttons()], ["top", false, usual]);
  is(`${name}: the address is there`, gURLBar.checkVisibility({ opacityProperty: true }), true);
  document.querySelector("#sennit-message button").click(); await wait(600);
  is(`${name}: with Undo`, [Layout.get().edge, Layout.get().compact, buttons().includes("home-button")], [broken.edge, true, false]);
  CustomizableUI.reset();
}

// Tabs move from the top to the side of an open window. Firefox's own sidebar buttons stay away there too.
await layout({ edge: "top" });
const moved = OpenBrowserWindow(); await until("a window with tabs on top", () => moved.gSennit?.spaces.row || moved.gSennit?.spaces.dock); await wait(500);
await layout({ edge: "left" }); await wait(800);
const tools = moved.document.querySelector("sidebar-main").shadowRoot.querySelector(".buttons-wrapper");
is("no Firefox buttons under the tabs", tools && moved.getComputedStyle(tools).display, "none");
moved.close();
// A hidden bar comes to a pointer at the edge and stays for as long as the pointer does, also when it is held still.
const point = (x, y) => window.synthesizeMouseEvent("mousemove", x, y, { inputSource: MouseEvent.MOZ_SOURCE_MOUSE }, { isDOMEventSynthesized: false });
for (const [edge, address] of [["top"], ["bottom"], ["left"], ["right"], ["left", "column"]]) {
  await layout({ edge, address: address ?? "bar", compact: true }, 1280, 800); point(640, 400); await wait(900);
  const at = { top: [640, 0], bottom: [640, innerHeight - 1], left: [0, 400], right: [innerWidth - 1, 400] }[edge];
  const shows = () => gSennit.root.hasAttribute("sennit-show-tabs");
  is(`${edge} ${address ?? ""}: hidden`, shows(), false); point(...at); await wait(1500); is(`${edge} ${address ?? ""}: stays under a still pointer`, shows(), true);
  point(640, 400); await wait(900); is(`${edge} ${address ?? ""}: and goes when it leaves`, shows(), false);
}
await layout({}, 1280, 800);
// Whoever hides the bars is told the way back (docs/layouts.md).
const told = () => document.querySelector("#sennit-message span")?.textContent ?? "";
for (const [edge, words] of [["top", "top edge"], ["left", "left or top edge"], ["bottom", "bottom or top edge"]]) {
  await layout({ edge }, 1280, 800); Layout.set({ compact: true }); await wait(400); is(`${edge}: the way back`, told(), `Move to the ${words} to see the hidden bars`);
  document.querySelector("#sennit-message button").click(); await wait(400); is(`${edge}: Undo`, Layout.get().compact, false);
}
await layout({}, 1280, 800);
