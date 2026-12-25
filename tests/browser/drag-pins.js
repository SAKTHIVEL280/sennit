// SPC-05: a tab dropped among the pins becomes a pin, and a pin dropped among the tabs is one no longer. Firefox tells a drop from other moves.
await layout({ edge: "left" }, 1280, 800);
const labels = () => gBrowser.visibleTabs.map(t => t.label), pins = () => S.now.pins.map(p => p.title), said = () => document.getElementById("sennit-message")?.textContent ?? "";
const undo = async () => { document.querySelector("#sennit-message button").click(); await wait(500); };
const drop = async (tab, how, other) => { gBrowser[how]([tab], other, gBrowser.TabMetrics.userTriggeredContext(gBrowser.TabMetrics.METRIC_SOURCE.DRAG_AND_DROP)); await wait(500); };
gBrowser.selectedTab = await open("Start"); gBrowser.removeTab(gBrowser.tabs[0]);
const ash = await open("Ash"), beech = await open("Beech"), cedar = await open("Cedar"), start = gBrowser.selectedTab;
S.pin(ash); await wait(300); S.pin(beech); await wait(300);
is("two pins, two tabs", [labels(), pins()], [["Ash", "Beech", "Start", "Cedar"], ["Ash", "Beech"]]);
await drop(cedar, "moveTabsBefore", beech);
is("dropped between the pins it is one, in that place", [labels(), pins(), said().includes("Pinned to Personal")], [["Ash", "Cedar", "Beech", "Start"], ["Ash", "Cedar", "Beech"], true]);
await undo(); is("Undo takes it back", [labels(), pins()], [["Ash", "Beech", "Cedar", "Start"], ["Ash", "Beech"]]);
await drop(start, "moveTabsAfter", beech);
is("right under the pins it stays a tab", [labels(), pins()], [["Ash", "Beech", "Start", "Cedar"], ["Ash", "Beech"]]);
await drop(ash, "moveTabsAfter", beech);
is("a pin moves among the pins", [labels(), pins()], [["Beech", "Ash", "Start", "Cedar"], ["Beech", "Ash"]]);
await drop(beech, "moveTabsAfter", start);
is("a pin dropped below a tab is unpinned and stays there", [labels(), pins(), said().includes("Unpinned")], [["Ash", "Start", "Beech", "Cedar"], ["Ash"], true]);
await undo(); is("Undo pins it again", pins(), ["Beech", "Ash"]);
gBrowser.moveTabTo(cedar, { tabIndex: 0 }); await wait(500);
is("a tab moved by anything else is not pinned", pins(), ["Beech", "Ash"]);

// The words beside the pointer say the same as what then happens
const now = () => Object.fromEntries(gBrowser.visibleTabs.map(t => [t.label, t])), box = gBrowser.tabContainer.arrowScrollbox;
gBrowser.moveTabToEnd(cedar); await wait(500); is("pins and tabs", [pins(), labels()], [["Beech", "Ash"], ["Beech", "Ash", "Start", "Cedar"]]);
const says = (tab, other, dropBefore, more = {}, over = box) => S.willDo(now()[tab], { dropElement: now()[other], dropBefore, ...more }, over);
is("a tab: above the pins, between them, under them, at the end", [says("Cedar", "Beech", true), says("Cedar", "Ash", true), says("Cedar", "Ash", false), says("Cedar", "Start", false)], ["Pin to Personal", "Pin to Personal", "", ""]);
is("a pin: among the pins, right under them, below a tab", [says("Beech", "Ash", false), says("Beech", "Start", true), says("Beech", "Start", false)], ["", "", "Unpin"]);
is("over the Essentials, and when a group is made", [says("Cedar", "Beech", true, {}, gBrowser.tabContainer.pinnedTabsContainer), says("Cedar", "Beech", true, { shouldCreateGroupOnDrop: true })], ["Add to Essentials", ""]);
const drag = new DataTransfer(), words = document.getElementById("sennit-drag"); drag.mozSetDataAt("application/x-moz-tabbrowser-tab", now().Cedar, 0);
is("nothing shows before", words.hidden, true);
now().Cedar._dragData = { dropElement: now().Beech, dropBefore: true, movingTabs: [now().Cedar], movingTabsSet: new Set([now().Cedar]), fromTabList: true };
gBrowser.tabContainer.dispatchEvent(new DragEvent("dragover", { bubbles: true, cancelable: true, dataTransfer: drag, clientX: 90, clientY: 80 })); await wait(100);
is("the words stand beside the pointer", [words.hidden, words.textContent, ...["x", "y"].map(k => Math.round(words.getBoundingClientRect()[k]))], [false, "Pin to Personal", 106, 96]); await picture("drag-words");
delete now().Cedar._dragData; window.dispatchEvent(new DragEvent("dragend")); is("and go with the drag", words.hidden, true);
