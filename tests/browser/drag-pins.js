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
is("over the Essentials, and when it rests on another tab", [says("Cedar", "Beech", true, {}, gBrowser.tabContainer.pinnedTabsContainer), says("Cedar", "Beech", true, { shouldCreateGroupOnDrop: true })], ["Add to Essentials", "Open side by side"]);
const drag = new DataTransfer(), words = document.getElementById("sennit-drag"); drag.mozSetDataAt("application/x-moz-tabbrowser-tab", now().Cedar, 0);
is("nothing shows before", words.hidden, true);
now().Cedar._dragData = { dropElement: now().Beech, dropBefore: true, movingTabs: [now().Cedar], movingTabsSet: new Set([now().Cedar]), fromTabList: true };
gBrowser.tabContainer.dispatchEvent(new DragEvent("dragover", { bubbles: true, cancelable: true, dataTransfer: drag, clientX: 90, clientY: 80 })); await wait(100);
is("the words stand beside the pointer", [words.hidden, words.textContent, ...["x", "y"].map(k => Math.round(words.getBoundingClientRect()[k]))], [false, "Pin to Personal", 106, 96]); await picture("drag-words");
delete now().Cedar._dragData; window.dispatchEvent(new DragEvent("dragend")); is("and go with the drag", words.hidden, true);

// Both areas are outlined while a tab is dragged
const areas = () => [...document.querySelectorAll(".sennit-drop")].map(a => (a.hidden ? null : a.getBoundingClientRect())), box2 = e => e.getBoundingClientRect(), name = document.getElementById("sennit-space-name");
const fire = (type, on, more = {}) => on.dispatchEvent(new DragEvent(type, { bubbles: true, cancelable: true, dataTransfer: drag, ...more }));
is("no outline before", areas(), [null, null]);
fire("dragstart", now().Cedar); is("the pins and the name of the Space, and no Essentials", [areas()[0], areas()[1].top == box2(name).top, areas()[1].bottom == box2(now().Ash).bottom], [null, true, true]); await picture("drag-areas");
window.dispatchEvent(new DragEvent("dragend")); is("gone after it", areas(), [null, null]);
gBrowser.pinTab(now().Start); await wait(400); fire("dragstart", now().Cedar); is("an Essential has its outline too", areas().map(a => !!a), [true, true]); await picture("drag-areas-essential"); window.dispatchEvent(new DragEvent("dragend"));
// The first pin of a Space goes on its name
S.unpin(now().Beech); await wait(300); S.unpin(now().Ash); await wait(400); is("no pins left", pins(), []);
fire("dragstart", now().Cedar); is("the name alone is the area", [areas()[1].top, areas()[1].bottom], [box2(name).top, box2(name).bottom]);
fire("dragover", name, { clientX: 60, clientY: 40 }); is("it says so", words.textContent, "Pin to Personal"); await picture("drag-first-pin"); fire("drop", name); await wait(500);
is("and does so", [pins(), areas()], [["Cedar"], [null, null]]);
is("the area for the first Essential has Sennit's word", document.getElementById("pinned-drop-indicator-text").textContent, "Add to Essentials");
// Both outlines end where the ground of a tab ends
{ const ground = box2(now().Cedar.querySelector(".tab-background")); fire("dragstart", now().Cedar); is("both stand on the edges of the tabs", areas().map(a => [a.left, a.right]), [[ground.left, ground.right], [ground.left, ground.right]]); window.dispatchEvent(new DragEvent("dragend")); }

// With tabs on top the words lie over the address field, which Firefox draws above everything else
await layout({ edge: "top" }, 1280, 800); { const field = document.getElementById("urlbar").getBoundingClientRect();
drag.mozSetDataAt("application/x-moz-tabbrowser-tab", now().Ash, 0); now().Ash._dragData = { dropElement: now().Cedar, dropBefore: true, movingTabs: [now().Ash], movingTabsSet: new Set([now().Ash]), fromTabList: true };
fire("dragover", now().Cedar, { clientX: field.x + 60, clientY: field.y - 12 }); await wait(200); await picture("drag-words-top");
words.style.pointerEvents = "auto"; const r = words.getBoundingClientRect(); is("the words are whole over the address field", [words.textContent, document.elementsFromPoint(r.x + r.width / 2, r.bottom - 3)[0] == words, r.bottom > field.y], ["Pin to Personal", true, true]); words.style.pointerEvents = "";
delete now().Ash._dragData; window.dispatchEvent(new DragEvent("dragend")); }

// Where the name does not show, the button of the Space takes the first pin
for (const tab of gBrowser.visibleTabs.filter(t => S.describe(t).pin)) { S.unpin(tab); } await wait(400); is("no pins on top", pins(), []);
{ const place = document.querySelector("#tabbrowser-tabs > .sennit-space-button"), edges = box => [box.left, box.top, box.right, box.bottom].map(Math.round);
drag.mozSetDataAt("application/x-moz-tabbrowser-tab", now().Cedar, 0); fire("dragstart", now().Cedar); is("the button is outlined", areas()[1] && edges(areas()[1]), edges(box2(place))); await picture("drag-first-pin-top");
fire("dragover", place, { clientX: 40, clientY: 20 }); is("it says so too", words.textContent, "Pin to Personal"); fire("drop", place); await wait(500); is("and pins it", pins(), ["Cedar"]); }
