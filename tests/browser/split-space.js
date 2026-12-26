// A split view belongs to its Space: another Space shows neither its tabs nor the frame around them.
const personal = S.now, [ash, beech] = [await open("Ash"), await open("Beech")];
const view = gBrowser.addTabSplitView([ash, beech], { insertBefore: ash }); await wait(400);
const other = S.create({ name: "Plot", icon: "school", color: "leaf", container: 0 }); await wait(300);
const box = () => { const { width, height } = view.getBoundingClientRect(); return [Math.round(width), Math.round(height)]; };
for (const [name, where] of [["column", { edge: "left", address: "column" }], ["left with a bar", { edge: "left" }], ["top", { edge: "top" }], ["bottom", { edge: "bottom" }]]) {
  await layout(where, 1440, 800); S.switchTo(other); const cedar = await open("Cedar"); gBrowser.selectedTab = cedar; await wait(400);
  is(`${name}: nothing of it stands in another Space`, box().some(size => size == 0), true);
  await picture(name.replaceAll(" ", "-")); gBrowser.removeTab(cedar, { animate: false });
  S.switchTo(personal); await wait(400); is(`${name}: it is there again in its own`, box().every(size => size > 0), true);
}
