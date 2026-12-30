// TIM-01: lengths with a name of their own, and the time left in the tab column while a timer runs.
await until("Spaces are ready", () => S.row); await layout({ edge: "left" }, 1280, 800);
const { HomeRules } = ChromeUtils.importESModule("resource:///modules/sennit/HomeRules.sys.mjs"), { HomeTimer: T } = ChromeUtils.importESModule("resource:///modules/sennit/HomeTimer.sys.mjs");
gSennit.home.change(saved => (saved.cards = [HomeRules.makeCard("timer", { id: "t0", style: "digits" })])); await wait(300);
const card = () => document.querySelector('#sennit-home .card[data-kind="timer"]'), button = text => [...card().querySelectorAll("button")].find(b => b.textContent == text), line = () => document.getElementById("sennit-timer");
const lengths = () => gSennit.home.saved.cards[0].lengths, key = name => document.querySelector(`[data-key="${name}"]`);
is("none at first", lengths(), []);
// Made in Edit Home, like the cities of the world clock
gSennit.home.customize(); await wait(500); card().querySelector('[data-key="change"], [aria-label^="Change"]').click(); await wait(400);
const add = async (name, minutes) => { key("length-name").value = name; key("length-minutes").value = minutes; key("length-add").click(); await wait(300); };
await add("Tea", "4"); is("one is added", lengths(), [{ name: "Tea", minutes: 4 }]); is("the fields are empty again, and the keyboard is back at the name", [key("length-name").value, document.activeElement?.dataset.key], ["", "length-name"]); await picture("timer-names-edit");
await add("", "9"); is("without a name it is not added", [lengths().length, key("length-name").getAttribute("aria-invalid")], [1, "true"]);
await add("Rice", "0"); is("nor without minutes", [lengths().length, key("length-minutes").getAttribute("aria-invalid")], [1, "true"]); await add("Rice", "2000"); is("a day is the most", lengths().length, 1);
await add("Rice", "12"); is("two", lengths().map(l => l.name), ["Tea", "Rice"]); document.querySelector('[data-key="drop-Rice-1"]').click(); await wait(300); is("one is taken away", lengths().map(l => l.name), ["Tea"]);
await add("A very long name for a length of time that nobody would ever read", "25"); gSennit.home.edit(false); await wait(500);
// Used
is("it stands beside the others", !!button("Tea, 4 min"), true); await picture("timer-names"); is("nothing leaves its card", [...card().querySelectorAll("button")].filter(b => b.checkVisibility() && b.getBoundingClientRect().right > card().getBoundingClientRect().right + 0.5).length, 0);
is("nothing in the column yet", !!line()?.checkVisibility(), false); button("Tea, 4 min").click(); await wait(100); is("chosen", [T.total, T.name, button("Tea, 4 min").getAttribute("aria-pressed")], [240000, "Tea", "true"]); button("Start").click(); await wait(1300);
is("its name stands with the time", card().textContent.includes("Tea"), true);
gBrowser.selectedTab = await open("Plain"); await wait(300); is("the column says what is left", [line().checkVisibility(), /^Tea3:5\d$/.test(line().textContent)], [true, true]); const before = line().textContent; await wait(1200); is("and counts", line().textContent != before, true); await picture("timer-column");
{ const [a, b] = [line().getBoundingClientRect(), S.row.getBoundingClientRect()]; is("its name stands under the titles of the tabs", line().querySelector(".cut").getBoundingClientRect().left, gBrowser.selectedTab.querySelector(".tab-label").getBoundingClientRect().left); is("above the Spaces, inside the column", [a.bottom <= b.top + 1, a.left >= 8, a.right <= gBrowser.tabContainer.getBoundingClientRect().right], [true, true, true]); }
line().querySelector("button").click(); await wait(400); is("a click leads to Home", document.getElementById("sennit-home").checkVisibility(), true); gBrowser.selectedTab = gBrowser.tabs.find(t => t.label == "Plain"); await wait(300);
T.pause(); await wait(100); is("only while it runs", line().checkVisibility(), false); T.start(); await wait(100);
gSennit.focus.start({ text: "Write", what: "page", minutes: 0, sites: [] }); await wait(300); is("Focus shows it itself", line().checkVisibility(), false); gSennit.focus.end(); await wait(300);
await layout({ edge: "top" }, 1280, 800); await wait(200); is("not with tabs on top", !!line()?.checkVisibility(), false); await layout({ edge: "left" }, 1280, 800); await wait(200); is("back in the column", line().checkVisibility(), true);
T.choose(0.02, "Tea"); T.start(); await until("the end says what it was", () => document.querySelector("#sennit-message span")?.textContent == "Tea is over"); await wait(200); is("and the line is gone", line().checkVisibility(), false);
T.choose(25); is("a plain length has no name", T.name, "");
