// LAY-10: Windows moves the window by whatever is "drag" and not also "no-drag", whichever lies on top (nsDisplayListBuilder::AdjustWindowDraggingRegion).
// So whatever stands above the window has to say so, or its buttons are dead there and a right click opens the menu of the window.
const by = id => document.getElementById(id), said = /-moz-window-dragging: ([a-z-]+)/;
/** What an element says about it. The computed style leaves this property out, so the last matching rule tells it. */
const rule = (e, part = "") => InspectorUtils.getMatchingCSSRules(e, part).map(r => said.exec(r.style?.cssText ?? r.cssText)?.[1]).findLast(Boolean) ?? "default";
const area = () => { const all = [...document.querySelectorAll("*")].filter(e => rule(e) != "default" && e.checkVisibility({ visibilityProperty: true })); const behind = [...document.querySelectorAll(":popover-open")].filter(e => getComputedStyle(e, "::backdrop").display != "none").map(e => rule(e, "::backdrop")); return ["drag", "no-drag"].map(kind => [...all.filter(e => rule(e) == kind).map(e => e.getBoundingClientRect()), ...behind.filter(r => r == kind).map(() => new DOMRect(0, 0, innerWidth, innerHeight))]); }; // A backdrop covers the whole window and is no element.
const holds = (rects, x, y) => rects.some(r => x >= r.left && x < r.right && y >= r.top && y < r.bottom);
/** The places in a box where Windows would move the window, looked at every 8 pixels. */
const moves = box => { const [drag, not] = area(), r = box.getBoundingClientRect(), found = []; for (let y = r.top + 2; y < r.bottom; y += 8) for (let x = r.left + 2; x < r.right; x += 8) if (holds(drag, x, y) && !holds(not, x, y)) found.push([Math.round(x), Math.round(y)]); return found.length; };
const FORMS = {
  "sennit-customize": () => gSennit.customize.open(),
  "sennit-shelf": () => gSennit.bookmarks.toggleShelf(),
  "sennit-profiles": () => gSennit.profiles.toggle(),
  "sennit-next": () => gSennit.pickUp.open(),
  "sennit-remind": () => gSennit.remind.open({ title: "Water the beans", named: true, save: () => null }),
  "sennit-focus-form": () => gSennit.focus.open(),
  "urlbar": () => gSennit.address.open(),
};
const a = await open("Ash"); gBrowser.selectedTab = a;
for (const how of [{ edge: "left", address: "column" }, { edge: "right", address: "column" }, { edge: "left", address: "column", compact: true }, { edge: "left" }, { edge: "top" }]) {
  const name = Object.values(how).join(" "); await layout(how, 1280, 800);
  if (how.address && !how.compact) is(`${name}: the free column does move it`, moves(by("sidebar-container")) > 100, true);
  if (!how.address) is(`${name}: the free ground of the bars does move it`, moves(by("navigator-toolbox")) > (how.edge == "top" ? 100 : 5), true);
  for (const [id, show] of Object.entries(FORMS)) {
    await show(); await wait(350); const box = by(id); if (!box?.checkVisibility()) { if (id != "urlbar") bad.push(`${name}, ${id}: did not open`); continue; }
    is(`${name}, ${id}: nothing of it moves the window`, moves(box), 0);
    S.leaveForms(); gSennit.focus.close(); gSennit.customize.close(); gSennit.address.close(); await wait(100);
  }
}
// The first launch is a popover over the whole window. Its upper edge moves the window, and nothing behind it holds it.
gSennit.setUp({ first: true }); await until("the first launch", () => by("sennit-setup")); await wait(400);
is("the first launch: its upper edge moves the window, its buttons do not", [moves(by("sennit-setup").querySelector("header")) > 500, ...[...by("sennit-setup").querySelectorAll("header button")].map(moves)], [true, 0, 0]);
