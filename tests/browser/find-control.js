// CUS-02: the search of the settings says where a control of the window is, shows it and brings back one that was taken out.
const CUI = CustomizableUI; await layout({ edge: "left", address: "bar", width: 260 }, 1280, 800);
const page = await open("Reading"); gBrowser.selectedTab = page;
const tab = gBrowser.addTrustedTab("about:preferences#sennitLook"); gBrowser.selectedTab = tab; await wait(2500); const d = tab.linkedBrowser.contentDocument, v = d.defaultView;
const field = d.getElementById("searchInput");
const ask = async text => { gBrowser.selectedTab = tab; field.focus(); field.value = text; const done = new Promise(r => v.addEventListener("PreferencesSearchCompleted", r, { once: true })); field.dispatchEvent(new v.Event("input", { bubbles: true })); if (text) await Promise.race([done, wait(2000)]); /* The same question again is no new search. */ await wait(200); };
const rows = () => [...d.querySelectorAll(".sennit-found .line")].filter(e => e.checkVisibility()).map(e => [e.querySelector("b").textContent, e.querySelector(".small").textContent, e.querySelector("button")?.textContent]);
const press = async name => { [...d.querySelectorAll(".sennit-found .line")].find(e => e.querySelector("b").textContent == name).querySelector("button").click(); await wait(500); };
const none = () => d.getElementById("no-results-message").checkVisibility();
const focused = () => document.activeElement?.closest("[id]")?.id;

await ask("where are downloads?");
is("a question in whole words", rows()[0][0], "Downloads"); is("no sentence says that nothing was found", none(), false); await picture("control-downloads");
await ask("reload"); is("a control in the bar", rows()[0], ["Reload", "In the bar with the address", "Show"]);
await press("Reload"); is("it has the focus, with a ring", [document.getElementById("stop-reload-button").contains(document.activeElement), document.activeElement.matches(":focus-visible")], [true, true]); await picture("control-shown");
await ask("add-ons"); is("another word for it", rows()[0][0], "Extensions");
await ask("zoom"); is("one that is not in the window", rows()[0], ["Zoom", "Not in the window now", "Add"]);
await press("Zoom"); is("Add puts it in the bar", CUI.getPlacementOfWidget("zoom-controls")?.area, "nav-bar"); is("and the row follows", rows()[0].slice(1), ["In the bar with the address", "Show"]);
const undo = [...document.querySelectorAll("#sennit-message button")].find(b => b.textContent == "Undo"); undo.click(); await wait(300); is("Undo takes it out again", CUI.getPlacementOfWidget("zoom-controls"), null);
await ask("xylophone"); is("nothing fits", [rows(), none()], [[], true]);
await ask("the"); is("a word that says nothing finds no control", rows(), []);
await ask("cookies"); is("settings are found as before", [rows(), d.querySelectorAll(".search-tooltip").length > 0], [[], true]);
await ask(""); is("without a search it is gone", rows(), []);

// In the column, and behind the »
await layout({ edge: "left", address: "column", width: 200 }, 1280, 800); await wait(600);
await ask("home"); const home = rows().find(r => r[0] == "Home"); is("behind the »", home, ["Home", "Behind the » above the tabs", "Show"]); await picture("control-column");
await press("Home"); await until("the » opens", () => document.getElementById("widget-overflow").state == "open"); await wait(300); is("and shows it", focused(), "home-button"); document.getElementById("widget-overflow").hidePopup(); await wait(300);
await ask("reading list bookmarks"); await ask("bookmarks"); is("Sennit's own", rows().find(r => r[0] == "Bookmarks"), ["Bookmarks", "Beside the Spaces", "Show"]);
await press("Bookmarks"); is("shown", document.activeElement.matches(".sennit-ribbon"), true);

// Hidden by compact mode
await layout({ edge: "left", address: "bar", compact: true, hide: "both", width: 260 }, 1280, 800); await wait(700);
await ask("reload"); is("a hidden bar", rows()[0], ["Reload", "In the bar with the address, which is hidden until you point at its edge", "Show"]);
await press("Reload"); await wait(500); is("Show brings the bar", gSennit.isShown("bar"), true); await picture("control-compact");
for (const edge of ["top", "bottom", "right"]) { await layout({ edge, compact: false, address: "bar" }, 1280, 800); await wait(400); await ask("new tab"); const r = rows().find(r => r[0] == "New tab"); is(`${edge}: New tab`, r?.slice(1), [edge == "right" ? "In the tab column" : "Beside the tabs", "Show"]); await press("New tab"); is(`${edge}: shown`, /newtab-button$/.test(focused()), true); }
