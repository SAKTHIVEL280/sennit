// LAY-02: with tab titles hidden along the top or bottom, only the tab in front keeps its title ("Compact mode hides" in docs/layouts.md).
const [ash, beech, cedar, date] = [await open("Ash"), await open("Beech"), await open("Cedar"), await open("Date")];
gBrowser.addTabGroup([date], { label: "Field trials", color: "purple" });
const size = t => { const { width, height } = t.getBoundingClientRect(); return [Math.round(width), Math.round(height)]; };
const title = t => t.querySelector(".tab-label").getBoundingClientRect().width > 0;
const cross = t => t.querySelector(".tab-close-button").getBoundingClientRect().width > 0;
const middle = t => { const tab = t.getBoundingClientRect(), icon = t.querySelector(".tab-icon-image").getBoundingClientRect(); return Math.abs(tab.x + tab.width / 2 - icon.x - icon.width / 2) < 0.6; };
for (const edge of ["top", "bottom"]) for (const spacing of ["comfortable", "dense", "touch"]) {
  await layout({ edge, spacing, compact: true, hide: "titles" }, 1300, 800); gBrowser.selectedTab = beech; await wait(500);
  const others = [ash, cedar, date], name = `${edge}, ${spacing}`;
  is(`${name}: only the tab in front has a title and a close button`, [title(beech), cross(beech), others.map(title), others.map(cross)], [true, true, [false, false, false], [false, false, false]]);
  is(`${name}: the others are squares with the icon in the middle`, [others.map(t => size(t)[0] == size(t)[1]), others.map(middle)], [[true, true, true], [true, true, true]]);
  spacing == "comfortable" && await picture(`short-${edge}`);
}
await layout({ compact: true, hide: "titles" }, 1300, 800);
gBrowser.selectedTab = cedar; await wait(500);
is("the title goes with the tab in front", [title(beech), title(cedar)], [false, true]);
is("its name is still there for a screen reader and the preview", beech.label, "Beech");
beech.setAttribute("soundplaying", "true"); await wait(300);
const sound = beech.querySelector(".tab-audio-button").getBoundingClientRect(), box = beech.getBoundingClientRect();
is("a tab with sound shows its button, inside the tab", [sound.width > 0, sound.left >= box.left && sound.right <= box.right], [true, true]); await picture("short-sound"); beech.removeAttribute("soundplaying");
await layout({ compact: true, hide: "titles", close: "always" }, 1300, 800); await wait(300);
is("close buttons that always show stay with the tab in front", [cross(cedar), cross(ash)], [true, false]);

const view = gBrowser.addTabSplitView([ash, beech], { insertBefore: ash }); await wait(500);
is("a split view in the back is two icons", [title(ash), title(beech), Math.round(view.getBoundingClientRect().width) < 100], [false, false, true]); await picture("short-split-back");
gBrowser.selectedTab = ash; await wait(500); is("and in front it has both titles", [title(ash), title(beech)], [true, true]); await picture("short-split-front"); view.unsplitTabs(); await wait(300);

for (let i = 0; i < 40; i++) { gBrowser.addTrustedTab("about:blank", { skipAnimation: true }); }
gBrowser.selectedTab = gBrowser.tabs.at(-3); await wait(900);
const front = gBrowser.selectedTab.getBoundingClientRect(), row = gBrowser.tabContainer.arrowScrollbox.getBoundingClientRect();
is("with 40 more the tab in front is in view", front.left >= row.left - 1 && front.right <= row.right + 1, true); is("and its title has room", Math.round(front.width) >= 160, true); await picture("short-many");
