// Pictures of Home for the seven tests in docs/engineering/design-system.md. Run with --pictures <folder>.
await until("Spaces are ready", () => S.row);
const { HomeRules } = ChromeUtils.importESModule("resource:///modules/sennit/HomeRules.sys.mjs");
const { home } = gSennit;
for (const name of ["Biology", "Reports"]) {
  gBrowser.removeTab(await open(name));
}
S.create({ name: "Thesis", icon: "school", color: "teal", container: 0 });
const cards = [["clock", { w: 4, h: 2 }], ["month", { h: 4 }], ["calc", { h: 4, style: "keys" }], ["zones", { w: 4, style: "day" }], ["spaces"], ["closed"], ["clock", { style: "dial", h: 3 }]];
home.change(saved => (saved.cards = cards.map(([kind, more], i) => HomeRules.makeCard(kind, { id: `p${i}`, ...more }))));
const all = async name => {
  for (const [edge, width, height] of [["top", 1920, 1000], ["left", 1280, 768], ["top", 760, 700], ["top", 500, 700]]) {
    await layout({ edge }, width, height);
    await picture(`${name}-${width}`);
  }
};
await all("home");
home.edit(true);
await all("edit");
await layout({ edge: "left" }, 1280, 768);
home.openMenu("p0", home.boxes.get("p0").sizer); await wait(200); await picture("menu");
home.menu.hidePopover();
home.change(saved => Object.assign(saved.look, { mode: "own", colors: ["#5aa9e6", "#8fb52b"], strength: 60 })); await wait(200);
home.drawPanel(); await picture("own");
home.change(saved => saved.cards.forEach((card, i) => (card.frame = ["plain", "line", "fill", "color", "solid"][i % 5]))); home.edit(false); await wait(200);
await picture("frames");
