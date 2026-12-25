// PUH-04: several tabs become one next step, chosen from the menu of a tab. Saving never closes one.
await until("Spaces are ready", () => S.row);
const L = gSennit.library.store, form = () => document.getElementById("sennit-next"), menu = document.getElementById("tabContextMenu"), entry = () => document.getElementById("sennit-tab-pick-up");
await layout({ edge: "left", address: "bar" }, 1280, 800);
const [flat, other, bus, rest] = [await open("Oak Street flat"), await open("Station Road flat"), await open("Evening bus"), await open("Cinema")];
const inner = await (async () => { const tab = gBrowser.addTrustedTab("about:license"); await wait(800); return tab; })();
// Real clicks with the right button, so the menu belongs to the tab that was hit.
const right = async tab => { const box = tab.getBoundingClientRect(); for (const type of ["mousedown", "contextmenu"]) window.synthesizeMouseEvent(type, box.x + 60, box.y + box.height / 2, { button: 2, clickCount: 1, inputSource: MouseEvent.MOZ_SOURCE_MOUSE }, { isDOMEventSynthesized: false }); await until("the menu opens", () => menu.state == "open"); };
const choose = async () => { menu.activateItem(entry()); await wait(300); };
gBrowser.selectedTab = flat; await wait(300);

// One tab that is not in view: its own page, and the tab in view stays
await right(rest); is("the entry is there", [entry().hidden, entry().disabled, entry().label], [false, false, "Pick up here"]); await picture("pick-up-tab-menu"); await choose();
is("one tab: its page", [form().querySelector(".source .cut").textContent, form().querySelectorAll("fieldset").length, gBrowser.selectedTab == flat], ["Cinema", 0, true]); gSennit.pickUp.close();

// Three chosen tabs and one of Sennit's own pages
gBrowser.addToMultiSelectedTabs(other); gBrowser.addToMultiSelectedTabs(bus); gBrowser.addToMultiSelectedTabs(inner);
await right(bus); await choose();
const boxes = [...form().querySelectorAll("fieldset input")];
is("the clicked one leads, the others are ticked", [form().querySelector(".source .cut").textContent, boxes.map(b => [b.parentElement.textContent, b.checked])], ["Evening bus", [["Oak Street flat", true], ["Station Road flat", true]]]); await picture("pick-up-tabs");
form().querySelector("textarea").value = "Check the late bus home from Oak Street";

// A failed save keeps the form, the words and every tab
const before = gBrowser.tabs.length, add = L.add; L.add = async (kind, ...more) => { if (kind == "step") throw new L.NotSaved(); return add.call(L, kind, ...more); };
form().requestSubmit(); await wait(500); is("a failed save closes nothing", [gBrowser.tabs.length, form()?.querySelector("textarea").value, !!form()?.querySelector(".sennit-wrong").textContent], [before, "Check the late bus home from Oak Street", true]);
L.add = add; form().requestSubmit(); await until("it is saved", () => !form());
const [step] = await L.list("step"), marks = await L.list("bookmark");
is("one step with three pages, in this order", [step.text, step.bookmarks.map(id => marks.find(m => m.id == id).title), gBrowser.tabs.length], ["Check the late bus home from Oak Street", ["Evening bus", "Oak Street flat", "Station Road flat"], before]);

// Nothing to save
gBrowser.clearMultiSelectedTabs(); await right(inner); is("a page of the browser itself has no entry", entry().hidden, true); menu.hidePopup();
