// PUH-04: after several tabs were saved, a small list offers to close them. What is unsaved, playing or changed stays open, and Undo brings the tabs back.
await until("Spaces are ready", () => S.row); await layout({ edge: "left", address: "bar" }, 1280, 800);
const L = gSennit.library.store, P = gSennit.pickUp, form = () => document.getElementById("sennit-next"), list = () => document.getElementById("sennit-close-tabs"), by = text => [...list().querySelectorAll("button")].find(b => b.textContent.startsWith(text));
const said = () => document.querySelector("#sennit-message span")?.textContent, rows = () => [...list().querySelectorAll("label")].map(r => [r.querySelector(".cut").textContent, r.querySelector("input").checked, r.querySelector(".note")?.textContent ?? ""]);
const doing = async (name, code) => { const tab = gBrowser.addTrustedTab(`${url(name)}#${encodeURIComponent(code)}`); await until(`${name} opens`, () => tab.label == name); return tab; };
const save = async (lead, tabs, text = "Compare the three prices and book") => { gBrowser.selectedTab = lead; await wait(300); P.open(lead, tabs); form().querySelector("textarea").value = text; form().requestSubmit(); };
const names = () => gBrowser.tabs.filter(t => !t.closing && !t.hidden).map(t => t.label), other = await open("Cinema");
let [birch, lake] = [await open("Birch hut"), await open("Lakeside hut")]; const dog = await doing("Ask for a dog bed", "document.body.append(Object.assign(document.createElement('textarea'), { value: 'Two dogs' }))"), box = await open("Mail"); gBrowser.pinTab(box); await wait(800);

// A failed save offers nothing
const add = L.add; L.add = async (kind, ...more) => { if (kind == "step") throw new L.NotSaved(); return add.call(L, kind, ...more); }; await save(birch, [birch, lake]); await wait(1200); is("a failed save never offers to close", [list(), names().length], [null, 5]); L.add = add; P.close();
// One page alone: nothing to ask
await save(birch, undefined, "Book it"); await until("saved", () => !form()); await wait(1200); is("one page alone asks nothing", list(), null);

await save(birch, [birch, lake, dog, box]); await until("the list", list); await wait(300); await picture("close-list");
is("what stays, and why", rows(), [["Birch hut", true, ""], ["Lakeside hut", true, ""], ["Ask for a dog bed", false, "Text not sent"], ["Mail", false, "Essential"]]); is("it says how many", !!by("Close 2 tabs"), true);
is("a second Enter closes nothing", [document.activeElement.localName, list().contains(document.activeElement)], ["input", true]);
{ const l = list().getBoundingClientRect(); is("inside the window", [l.right <= innerWidth, l.bottom <= innerHeight], [true, true]); }
by("Keep all open").click(); await wait(300); is("Keep all open", [list(), names().length, said()?.startsWith("Saved")], [null, 5, true]);

// None ticked, one unticked, and closing
await save(birch, [birch, lake]); await until("the list", list); const ticks = [...list().querySelectorAll("input")]; ticks.forEach(t => t.click()); await wait(50); is("none", [by("Close no tab").disabled], [true]); ticks.forEach(t => t.click()); by("Close 2 tabs").click(); await until("closed", () => names().length == 3); await wait(300);
is("closed, and said", [list(), said()], [null, "2 tabs closed"]); await picture("close-done"); [...document.querySelectorAll("#sennit-message button")].find(b => b.textContent == "Undo").click(); await until("Undo opens them again", () => names().length == 5); await wait(1000); is("both, each once", names().filter(n => /hut/.test(n)).sort(), ["Birch hut", "Lakeside hut"]);
[birch, lake] = ["Birch hut", "Lakeside hut"].map(n => gBrowser.tabs.find(t => t.label == n));

// One goes to another page while the list is open, and one gets text
gBrowser.selectedTab = lake; await wait(500); await save(birch, [birch, lake]); await until("the list", list); lake.linkedBrowser.loadURI(Services.io.newURI(url("Another lake")), { triggeringPrincipal: Services.scriptSecurityManager.getSystemPrincipal() }); await until("it went on", () => lake.label == "Another lake"); by("Close 2 tabs").click(); await until("said", () => /closed/.test(said() ?? "")); await wait(300);
is("the changed one stays", [names().includes("Another lake"), names().includes("Birch hut"), said()], [true, false, "1 tab closed. “Another lake” changed and stays open"]);
// Text typed after the list came
const late = await doing("Late text", "setTimeout(() => document.body.append(Object.assign(document.createElement('textarea'), { value: 'Just now' })), 3500)"), calm = await open("Calm"); await save(calm, [calm, late]); await until("the list", list); is("at first both", rows().map(r => r[1]), [true, true]); await wait(3500); by("Close 2 tabs").click(); await until("said", () => /1 tab closed/.test(said() ?? "")); is("new text keeps its tab", names().includes("Late text"), true);
// Escape is Keep all open; another tab takes the list away
const again = await open("Again"), more = await open("More"); await save(again, [again, more]); await until("the list", list); document.activeElement.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true })); await wait(200); is("Escape", [list(), names().includes("More")], [null, true]);
await save(again, [again, more]); await until("the list", list); gBrowser.selectedTab = other; await wait(400); is("another tab", [list(), names().includes("More")], [null, true]);
// All tabs of the window
for (const t of gBrowser.tabs.filter(t => ![again, more].includes(t) && !S.isEmptyPage(t))) { t.pinned && gBrowser.unpinTab(t); gBrowser.removeTab(t, { skipPermitUnload: true }); } await wait(500); await save(again, [again, more]); await until("the list", list); by("Close 2 tabs").click(); await wait(1500); is("the window stays, with Home", [window.closed, document.getElementById("sennit-home").checkVisibility(), S.tabs.length], [false, true, 0]);
// Undo puts tabs back into their group and place, when the group is still there and when it went with them
const undo = async () => { [...document.querySelectorAll("#sennit-message button")].find(b => b.textContent == "Undo").click(); await wait(1000); }, order = () => S.tabs.map(t => `${t.label}${t.group ? ` in ${t.group.label}` : ""}`);
const [a, b, c, d] = [await open("A"), await open("B"), await open("C"), await open("D")]; gBrowser.addTabGroup([b, c], { label: "Trip", color: "blue", insertBefore: b }); await wait(300); const stood = order(); is("before", stood, ["A", "B in Trip", "C in Trip", "D"]);
await save(a, [a, b]); await until("the list", list); by("Close 2 tabs").click(); await until("closed", () => S.tabs.length == 2); await undo(); is("the group was still there", order(), stood);
const at = n => S.tabs.find(t => t.label == n); await save(at("D"), [at("D"), at("B"), at("C")]); await until("the list", list); by("Close 3 tabs").click(); await until("closed", () => S.tabs.length == 1); await undo(); is("the group went too", order(), stood);
// Many
const lot = []; for (let i = 0; i < 26; i++) lot.push(await open(`A page with quite a long title, number ${i}`)); await save(lot[0], lot); await until("the list", list); await wait(300); await picture("close-many"); { const l = list().getBoundingClientRect(), b = by("Close 26").getBoundingClientRect(); is("a long list scrolls, its buttons stay", [l.bottom <= innerHeight, b.bottom <= l.bottom, list().querySelector(".list").scrollTopMax > 0], [true, true, true]); }
