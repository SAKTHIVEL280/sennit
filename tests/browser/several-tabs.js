// SPC-05, SPC-01: what the menu does with one tab it does with all chosen ones, and one Undo takes all of it back.
const other = S.create({ name: "Other", icon: "book", color: "teal" }); S.switchTo(Spaces.all[0]); const here = S.now.id; await wait(300);
const tabs = []; for (const name of ["One", "Two", "Three", "Four"]) { tabs.push(await open(name)); }
const [one, two, three, four] = tabs, undo = () => [...document.querySelectorAll("#sennit-message button")].find(b => b.textContent.trim() == "Undo").click(), said = () => document.querySelector("#sennit-message span").textContent;
const choose = (...list) => { gBrowser.clearMultiSelectedTabs(); gBrowser.selectedTab = list[0]; list.forEach(t => gBrowser.addToMultiSelectedTabs(t)); };
const pinItem = tab => { TabContextMenu.contextTab = tab; document.getElementById("sennit-pin-tab").doCommand(); TabContextMenu.contextTab = null; };
const moved = () => tabs.map(t => S.describe(t).space == other.id), pinned = () => tabs.map(t => S.describe(t).pin), saved = () => Spaces.get(here).pins.map(p => p.title);
choose(one, two, three); S.moveTo(two, other); await wait(500); is("all chosen tabs move", [moved(), said()], [[true, true, true, false], "Moved 3 tabs to Other"]);
is("the window stays with a page of this Space, and nothing hidden is chosen", [S.now.id == here, gBrowser.selectedTab.label, gBrowser.selectedTabs.length], [true, "Four", 1]); undo(); await wait(500); is("Undo brings them back", moved(), [false, false, false, false]);
choose(one, two); S.moveTo(four, other); await wait(500); is("a tab that is not chosen moves alone", [moved(), said()], [[false, false, false, true], "Moved to Other"]); undo(); await wait(500);
const group = gBrowser.addTabGroup([one, two], { label: "Trip", insertBefore: one }); await wait(300); choose(one, two, three); S.moveTo(one, other); await wait(500); is("also out of a group", [moved(), gBrowser.tabGroups.length], [[true, true, true, false], 0]);
undo(); await wait(500); is("and back into it", [moved(), gBrowser.tabGroups.map(g => [g.label, g.tabs.map(t => t.label)])], [[false, false, false, false], [["Trip", ["One", "Two"]]]]); gBrowser.tabGroups[0].ungroupTabs(); await wait(300);
choose(one, two, three); pinItem(three); await wait(500); is("all chosen tabs are pinned, in their order", [pinned(), saved(), said()], [[true, true, true, false], ["One", "Two", "Three"], "3 tabs pinned to Personal"]);
undo(); await wait(500); is("Undo unpins them", [pinned(), saved()], [[false, false, false, false], []]);
choose(one, two); pinItem(one); await wait(500); choose(one, two); pinItem(one); await wait(500); is("all chosen pins are unpinned", [pinned(), said()], [[false, false, false, false], "2 tabs unpinned"]);
undo(); await wait(500); is("Undo pins them again", [pinned(), saved()], [[true, true, false, false], ["One", "Two"]]);
