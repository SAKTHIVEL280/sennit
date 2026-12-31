// SPC-05: pins stand in no group. Put into one, by the menu of several chosen tabs or by an extension, they go back to their places, and the window goes on.
const label = tab => tab.label, own = () => gBrowser.tabs.filter(t => !t.hidden && /^(One|Two|Three)/.test(t.label)).map(label);
const [one, two, three, page, next] = [await open("One"), await open("Two"), await open("Three"), await open("Page"), await open("Page 2")];
for (const tab of [one, two, three]) { await S.pin(tab); await wait(200); }
let moves = 0; const count = () => { if (++moves > 300) { throw new Error("it moves without end"); } }; gBrowser.tabContainer.addEventListener("TabMove", count);
const order = Spaces.all[0].pins.map(p => p.title);
for (const chosen of [[three, two, page], [one, three], [two, one, three, page], [one, two, page, next], [one, two, three, page, next]]) {
  moves = 0; for (const tab of gBrowser.tabs) if (tab.group) gBrowser.ungroupTab(tab); await wait(200);
  gBrowser.addTabGroup(chosen, { label: "Mix" }); await wait(700); const what = chosen.map(label).join(", ");
  is(`${what}: the pins are out of the group, in their order`, [own(), [one, two, three].map(t => !!t.group), Spaces.all[0].pins.map(p => p.title)], [["One", "Two", "Three"], [false, false, false], order]);
  is(`${what}: it took few moves`, moves < 30, true);
}
// A group that stands above the pins for a moment, as after dragging it there: a pin that goes back to its place does not join it.
gBrowser.tabs.forEach(t => t.group && gBrowser.ungroupTab(t)); moves = 0; S.sorting = true; const top = gBrowser.addTabGroup([page, next], { label: "Top", insertBefore: gBrowser.tabs[0] }); gBrowser.moveTabTo(top, { tabIndex: 0 }); S.sorting = false; S.refresh(); await wait(700);
is("pins above, the group below", [own(), [one, two, three].map(t => !!t.group), top.tabs.length, moves < 30], [["One", "Two", "Three"], [false, false, false], 2, true]);
gBrowser.tabContainer.removeEventListener("TabMove", count);
