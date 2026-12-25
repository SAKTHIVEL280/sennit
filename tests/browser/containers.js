// SPC-02: containers can be named, given an icon and a color, and deleted after what depends on them was listed.
const { ContextualIdentityService: Firefox } = ChromeUtils.importESModule("resource://gre/modules/ContextualIdentityService.sys.mjs");
const sheet = () => document.getElementById("sennit-sheet");
const button = words => [...sheet().querySelectorAll("button")].find(b => (b.getAttribute("aria-label") || b.textContent) == words);
const press = async words => { button(words).click(); await wait(200); };
const names = () => Firefox.getPublicIdentities().map(c => c.name);
const cookies = id => Services.cookies.cookies.filter(c => c.originAttributes.userContextId == id).length;

// A new container takes the look of the Space it is made with.
S.openForm(); await wait(200);
is("it starts in a color no Space has", sheet().querySelector(".sennit-tile").style.getPropertyValue("--mark"), "var(--sennit-mark-violet)");
sheet().querySelector("#sennit-name").value = "Thesis";
{ const own = sheet().querySelector('[data-key="own"]'); own.value = gSennit.token("mark-leaf"); own.dispatchEvent(new Event("change", { bubbles: true })); } // The icon takes the nearest color.
sheet().querySelector('[name="container"][value="new"]').click();
sheet().querySelector("#sennit-container-name").value = "University";
sheet().requestSubmit(); await wait(400);
const thesis = S.now, id = thesis.container;
is("the container is made", [names(), Spaces.data.containers[id]], [["University"], { icon: "folder", color: "leaf" }]);
is("Firefox gets its nearest color", Firefox.getPublicIdentityFromId(id).color, "green");

// The list and the form
S.openContainers(); await wait(200);
is("the list says who uses it", [...sheet().querySelectorAll("li")].map(l => l.querySelector(".text").innerText.split("\n")), [["University", "Used by Thesis"]]);
await picture("list");
await press("Edit University");
is("the form starts with its name", [sheet().querySelector("#sennit-name").value, document.activeElement.id], ["University", "sennit-name"]);
sheet().querySelector("#sennit-name").value = " "; sheet().requestSubmit(); await wait(100);
is("a name is needed", [names(), sheet().querySelector(".sennit-wrong").hidden], [["University"], false]);
const nameField = sheet().querySelector("#sennit-name"), missing = () => [nameField.getAttribute("aria-invalid"), sheet().querySelector(".sennit-wrong").checkVisibility()];
is("a screen reader hears that it is wrong", missing(), ["true", true]);
// A refused Save keeps what was typed, also when another command closes the form.
nameField.focus(); nameField.setUserInput(""); sheet().requestSubmit(); await wait(100); S.openContainers(); await wait(200);
[...document.querySelectorAll("#sennit-message button")].find(b => b.textContent == "Open them again").click(); await wait(200);
is("the form is back", [sheet().contains(nameField), document.activeElement == nameField], [true, true]);
nameField.focus(); nameField.select(); nameField.setUserInput("Library card"); await wait(50);
is("typing a name takes the message away", missing(), ["false", false]);
sheet().querySelector('[name="color"][value="rose"]').click();
await picture("form");
sheet().requestSubmit(); await wait(300);
is("it is renamed and recolored", [names(), Spaces.data.containers[id].color, Firefox.getPublicIdentityFromId(id).color], [["Library card"], "rose", "pink"]);
is("the list is back with the focus where it was", document.activeElement.getAttribute("aria-label"), "Edit Library card");
await press("New container");
sheet().querySelector("#sennit-name").value = "Bakery"; sheet().requestSubmit(); await wait(300);
is("a container can be made without a Space", names(), ["Library card", "Bakery"]);
await press("Done");
is("Done closes the list", !!sheet(), false);

gBrowser.selectedTab = await open("Card", { userContextId: id }); await wait(300);
const login = document.getElementById("userContext-icons");
is("the address bar shows the name and the container's own icon", [login.hidden, login.querySelector("label").textContent, login.querySelector(".sennit-tile").getAttribute("style")], [false, "Library card", "--mark: var(--sennit-mark-rose)"]);
await picture("address");
const label = login.querySelector("label"), stripe = gBrowser.selectedTab.querySelector(".tab-context-line");
is("no stripe of Firefox on the tab", stripe.checkVisibility(), false);
for (const [name, how, shown] of [["tabs on the side", { edge: "left" }, true], ["one column", { edge: "left", address: "column" }, false]]) {
  await layout(how); await wait(400);
  is(`${name}: the container's icon is there, its name where there is room`, [login.querySelector(".sennit-tile").checkVisibility(), label.checkVisibility(), login.getAttribute("aria-label"), login.title], [true, shown, "Uses the logins in Library card", "Uses the logins in Library card"]);
  is(`${name}: no stripe`, stripe.checkVisibility(), false);
  await picture(`address-${how.address ?? "bar"}`);
}
await layout({ edge: "left" }); gBrowser.removeTab(gBrowser.selectedTab);

// Deleting lists what depends on it. "Keep" changes nothing.
const page = await open("Reading", { userContextId: id }); await open("Notes", { userContextId: id }, "olive");
gBrowser.selectedTab = page; gBrowser.pinTab(page); await wait(500);
const nameAt = () => document.getElementById("sennit-space-name").getBoundingClientRect().top;
const other = S.create({ name: "Invoices", icon: "receipt", color: "ochre", container: 0 }); const plain = await open("Plain");
is("Essentials of another container leave no gap", nameAt(), 4);
Services.cookies.add("127.0.0.1", "/", "account", "mira", false, false, false, Date.now() + 1e8, { userContextId: id }, Ci.nsICookie.SAMESITE_LAX, Ci.nsICookie.SCHEME_HTTP);
Services.cookies.add("127.0.0.1", "/", "account", "ravi", false, false, false, Date.now() + 1e8, {}, Ci.nsICookie.SAMESITE_LAX, Ci.nsICookie.SCHEME_HTTP);
S.openContainers(); await wait(200); await press("Delete Library card");
const words = sheet().innerText;
is("its Essentials, tabs and Spaces are listed", ["Reading", "Notes", "Thesis", "cannot be undone"].map(w => words.includes(w)), [true, true, true, true]);
is("the safe choice has the focus", document.activeElement.textContent, "Keep it");
await picture("delete");
await press("Keep it");
is("nothing is gone", [names(), gBrowser.tabs.filter(t => t.userContextId == id).length >= 2, cookies(id)], [["Library card", "Bakery"], true, 1]);
await press("Delete Library card"); await press("Delete container");
await until("the container goes", () => names().join() == "Bakery");
await until("its cookies go", () => !cookies(id));
await wait(500);
is("only its own tabs, Essentials and logins are gone", [gBrowser.tabs.filter(t => t.userContextId == id).length, Spaces.data.essentials[id], Spaces.data.containers[id], cookies(0), plain.isConnected], [0, undefined, undefined, 1, true]);
is("its Space goes on without a container", Spaces.get(thesis.id).container, 0);
is("its closed tabs cannot come back", SessionStore.getClosedTabDataForWindow(window).filter(t => t.state.userContextId == id).length, 0);
await press("Done");
S.switchTo(Spaces.get(thesis.id)); await wait(300);
is("that Space shows Home", gSennit.home.surface, "empty-local");

// In the Space that is on show, from Home, where only the hidden page has the container.
const last = Firefox.getPublicIdentities()[0].userContextId;
S.edit(S.now, { container: last }); await wait(300);
const unused = Firefox.create("Orchard", "tree", "green"); S.openForm(); await wait(200);
is("a container without a Space shows its name only", [...sheet().querySelectorAll(".sennit-choice")].map(n => n.innerText).filter(text => text.startsWith("Orchard")), ["Orchard"]); Firefox.remove(unused.userContextId);
S.openContainers(); await wait(200); await press("Delete Bakery"); await press("Delete container");
await until("the last container goes", () => !names().length); await wait(300);
is("the window lives on without it", [gBrowser.tabs.filter(t => t.userContextId == last).length, S.now.container, gBrowser.tabs.length > 0], [0, 0, true]);
is("the empty list says so", sheet().innerText.includes("No containers yet"), true);
await picture("empty");
sheet().dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })); await wait(100);
is("Escape closes it", !!sheet(), false);
document.getElementById("Browser:OpenAboutContainers").doCommand(); await wait(300);
is("Firefox's own menus open this list", [sheet()?.querySelector("h1").textContent, gBrowser.tabs.some(t => t.linkedBrowser.currentURI.spec.startsWith("about:preferences"))], ["Containers", false]);
