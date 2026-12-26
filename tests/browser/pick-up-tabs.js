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
is("one tab: its page", [form().querySelector(".source .cut").textContent, [...form().querySelectorAll("fieldset")].filter(f => f.checkVisibility()).length, gBrowser.selectedTab == flat], ["Cinema", 0, true]); gSennit.pickUp.close();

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

// It opens with the login it was saved with, also when the same address is open with another one
const { Containers } = ChromeUtils.importESModule("resource:///modules/sennit/Containers.sys.mjs");
await L.clear(); await PlacesUtils.bookmarks.eraseEverything();
const { ContextualIdentityService: Ids } = ChromeUtils.importESModule("resource://gre/modules/ContextualIdentityService.sys.mjs");
const work = Ids.create("Work", "briefcase", "blue").userContextId; await wait(300);
const signed = gBrowser.addTrustedTab(url("Rota"), { userContextId: work }), plain = gBrowser.addTrustedTab(url("Rota")); await wait(900);
gBrowser.selectedTab = signed; await wait(300); gSennit.pickUp.open(); form().querySelector("textarea").value = "Swap Tuesday"; form().requestSubmit(); await until("saved", () => !form());
gBrowser.removeTab(signed); BrowserCommands.home(); const next = () => document.querySelector('#sennit-home .card[data-kind="next"]');
const press = async text => { const b = await until(text, () => [...(next()?.querySelectorAll("button") ?? [])].find(b => b.textContent.startsWith(text))); b.click(); await wait(500); };
await press("Open the page"); is("its own login, not that of the other tab", [gBrowser.selectedTab.userContextId, gBrowser.selectedTab == plain], [work, false]);

// Another Space, also an empty one, closes the form. It would save there otherwise.
gSennit.pickUp.open(); is("open", !!form(), true); const here = S.now; S.create({ name: "Garden", icon: "leaf", color: "green" }); S.switchTo(Spaces.all.at(-1)); await wait(500); is("another Space closes it", form(), null); S.switchTo(here); await wait(400);
gSennit.pickUp.open(); BrowserCommands.home(); await wait(400); is("so does Home", form(), null);

// Many pages are not opened without a question
const { Bookmarks: B } = ChromeUtils.importESModule("resource:///modules/sennit/Bookmarks.sys.mjs"), many = []; for (let i = 0; i < 20; i++) many.push((await B.save({ url: url(`Paper ${i}`), title: `Paper ${i}` })).bookmark.id);
await L.add("step", { text: "Read them all", bookmarks: many, space: S.now.id }); await wait(500);
const asks = Services.prompt; let asked = 0; Services.prompt = { ...asks, BUTTON_POS_0: 1, BUTTON_TITLE_IS_STRING: 127, BUTTON_TITLE_CANCEL: 2, BUTTON_POS_1: 256, confirmEx: () => { asked++; return 1; } };
const tabs = gBrowser.tabs.length; if (!gSennit.home.isOver) { BrowserCommands.home(); await wait(300); } await picture("pick-up-many"); await press("Open all 20 pages"); Services.prompt = asks;
is("it asks first, and No opens nothing", [asked, gBrowser.tabs.length], [1, tabs]);
