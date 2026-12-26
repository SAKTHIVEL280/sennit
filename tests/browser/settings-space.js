// SPC-02, CUS-01: Settings and Customize always belong to the Space in front, and asking for Settings never takes anyone to another Space.
const one = S.now, two = { id: "", name: "Allotment" };
Spaces.change(data => { const id = Services.uuid.generateUUID().toString().slice(1, -1); data.spaces.push({ ...structuredClone(data.spaces[0]), id, name: "Allotment", icon: "tree", color: "violet", pins: [] }); two.id = id; });
await layout({ edge: "left", address: "column", width: 256 }, 1280, 800); await wait(300);
const own = () => gBrowser.tabs.filter(t => t.linkedBrowser.currentURI.spec.startsWith("about:preferences") && !t.closing), d = () => own()[0].linkedBrowser.contentDocument;
const color = () => d().querySelector('.swatches [data-key^="paint-"]:checked')?.dataset.key;
await open("Ash"); S.switchTo(Spaces.get(two.id)); await open("Beech");
openPreferences(); await until("Settings is there", () => own().length && d().querySelector(".swatches") && color()); await wait(500);
is("the tab in its picture has a name", [d().querySelector(".stage").textContent.includes("about:"), d().querySelector(".stage").textContent.includes("Sennit Settings")], [false, true]);
is("it opens in this Space", [S.now.name, color()], ["Allotment", "paint-violet"]);

// Something is saved while another Space is in front
S.switchTo(one); await wait(300); Spaces.change(data => { data.spaces[0].name = "House"; }); await wait(500);
S.switchTo(Spaces.get(two.id)); await wait(600);
is("back in the other Space, Settings shows its color", color(), "paint-violet"); await picture("settings-space-back");
d().querySelector('.swatches [data-key="paint-teal"]').click(); await wait(500);
is("and a color goes to the Space that is in front", [Spaces.get(one.id), Spaces.get(two.id)].map(s => s.theme.colors?.length ?? 0), [0, 1]);

// Settings, asked for in another Space
S.switchTo(one); await wait(300); openPreferences(); await wait(1200);
is("Settings comes to the person, not the other way round", [S.now.id, own().length, gBrowser.selectedTab == own()[0], own()[0].hidden], [one.id, 1, true, false]);
is("and shows this Space", color(), `paint-${one.color}`); await picture("settings-space-here");
S.switchTo(Spaces.get(two.id)); await wait(500); is("it left the other one", own()[0].hidden, true);

// The small panel
gSennit.customize.open(); await wait(400); S.switchTo(one); await wait(500); const look = id => Spaces.get(id).theme.look ?? "", before = look(two.id);
document.querySelector('#sennit-customize [data-key="light-dark"], #sennit-customize input[name="light"][value="dark"]')?.click(); await wait(500);
is("Customize stayed open, and changes the Space in front", [look(one.id), look(two.id)], ["dark", before]); gSennit.customize.close();
