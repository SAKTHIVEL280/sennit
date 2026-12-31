// SPC-01: asked twice to delete a Space, for example in two windows, Sennit does it once and Undo still brings all of it back.
await open("Stays"); S.create({ name: "Third", icon: "book", color: "teal" }); const work = S.create({ name: "Work", icon: "book", color: "teal" }); await wait(300); const tab = await open("Report"); gBrowser.selectedTab = tab; await wait(300); await S.pin(await open("Pin"));
const names = () => [Spaces.all.map(s => s.name), gBrowser.tabs.map(t => t.label).filter(l => l != "New Tab").sort()]; const before = names();
await Promise.all([S.delete(work), S.delete(work)]); await wait(500); is("it is gone once", names(), [before[0].slice(0, 2), ["Stays"]]);
[...document.querySelectorAll("#sennit-message button")].find(b => b.textContent.trim() == "Undo").click(); await wait(800); is("Undo brings all of it back", names(), before);
