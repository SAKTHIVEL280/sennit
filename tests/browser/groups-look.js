// "Tab groups" in docs/product.md: a named, colored run of tabs. Its color and both ends can be seen on every edge.
const [a, b, c, d, e] = [await open("Before"), await open("Plums"), await open("Pears"), await open("After"), await open("Last")];
gBrowser.removeTab(gBrowser.tabs[0]);
const S2 = S.create({ name: "Thesis", icon: "school", color: "violet", container: 0 }); await wait(200); const far = await open("Elsewhere"); S.switchTo(Spaces.all[0]); await wait(300);
const group = gBrowser.addTabGroup([b, c], { label: "Orchard trial", color: "purple", insertBefore: b }), label = () => group.querySelector(".tab-group-label"), head = () => group.querySelector(".tab-group-label-container");
gBrowser.moveTabBefore(far, d); await wait(200); is("the group is as made", group.tabs.map(t => t.label), ["Plums", "Pears"]); // a hidden tab of another Space stands behind the group
gBrowser.selectedTab = e; await wait(300);
for (const edge of ["top", "bottom", "left", "right"]) {
  await layout({ edge, address: "bar", width: 256 }, 1280, 800); await wait(400);
  const flat = ["top", "bottom"].includes(edge), box = el => { const r = el.getBoundingClientRect(); return flat ? [r.left, r.right] : [r.top, r.bottom]; };
  const step = parseFloat(getComputedStyle(gSennit.root).getPropertyValue("--sennit-tab-height")) / 2 || 18, near = (what, got, want) => is(`${edge}: ${what}`, Math.abs(got - want) <= 1 || got, true);
  const usual = box(e)[0] - box(d)[1], look = getComputedStyle(label());
  is(`${edge}: an arrow stands before the name`, /arrow-down/.test(look.backgroundImage), true);
  is(`${edge}: in the color of the group`, look.fill != look.color, true);
  near("the gap before the group", box(head())[0] - box(a)[1], usual + step); near("is as wide as the one after it", box(d)[0] - box(c)[1], usual + step);
  await picture(edge);
  group.collapsed = true; await wait(400); is(`${edge}: closed, the arrow points at the name`, /arrow-right/.test(getComputedStyle(label()).backgroundImage), true);
  is(`${edge}: closed, it has no frame`, /rgba\(0, 0, 0, 0\)|transparent/.test(getComputedStyle(label()).outlineColor) || getComputedStyle(label()).outlineStyle, true);
  near("the gap after a closed group", box(d)[0] - box(head())[1], usual + step); await picture(`${edge}-closed`); group.collapsed = false; await wait(400);
}
