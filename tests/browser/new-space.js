// Owner's rule: New Space offers the same colors, blends and patterns as Sennit Settings (docs/customization.md).
const root = document.documentElement, sheet = () => document.getElementById("sennit-sheet"), key = name => sheet().querySelector(`[data-key="${name}"]`);
const keys = part => new Set([...part.querySelectorAll("[data-key]")].map(e => e.dataset.key)), ground = () => [getComputedStyle(root).getPropertyValue("--sennit-color-frame"), getComputedStyle(root).getPropertyValue("--sennit-ground-image")];
const site = await open("Reading"); gBrowser.selectedTab = site; const before = ground(), old = S.now;
await gSennit.customize.open(); await wait(400); const theirs = keys(document.getElementById("sennit-customize")); gSennit.customize.close(); await wait(300);
S.openForm(); await wait(400);
const mine = keys(sheet()), look = [...theirs].filter(k => /^(light|slot|paint|own|blend|shape|angle|strength|pattern|ink|more)/.test(k));
is("it has everything Customize has for colors", look.filter(k => !mine.has(k)), []); is("and that is a lot", mine.size > 40, true);
is("no second place for the color of the icon", sheet().querySelectorAll(".sennit-dots").length, 0); await picture("new-space");
key("blend-Dawn").click(); await wait(200); const dawn = ground(); is("the window shows it at once", dawn[0] != before[0] && dawn[1] != before[1], true);
key("pattern-dots").click(); await wait(200); is("a pattern too", [ground()[1] != dawn[1], !!key("ink-9")], [true, true]); is("the form has the window's color", getComputedStyle(sheet()).backgroundImage == getComputedStyle(document.getElementById("sennit-sheet")).backgroundImage, true);
await picture("new-space-blend"); is("the Space behind it stays as it is", [S.now.id, JSON.stringify(S.now.theme)], [old.id, "{}"]);
sheet().dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })); await wait(300); is("Escape brings the colors back", ground(), before);
const again = [...document.querySelectorAll("#sennit-message button")].find(b => b.textContent.startsWith("Open them again")); is("what was chosen can be brought back", !!again, true); again.click(); await wait(300); is("with its colors", ground()[0], dawn[0]);
key("light-dark").click(); await wait(300); is("dark shows at once", root.getAttribute("sennit-look"), "dark"); await picture("new-space-dark"); key("light-").click(); await wait(300);
const name = document.getElementById("sennit-name"); name.value = "Garden"; name.dispatchEvent(new Event("input", { bubbles: true })); const shown = ground(); sheet().querySelector(".main").click(); await wait(600);
is("the new Space has it", [S.now.name, S.now.theme.colors.length > 1, S.now.theme.pattern, ground().join() == shown.join()], ["Garden", true, "dots", true]); await picture("new-space-made");
S.openForm(S.now); await wait(300); is("Edit Space keeps the color of the icon", sheet().querySelectorAll(".sennit-dots input").length > 5, true); S.closeForm(); await wait(200);
S.openForm(); await wait(300); S.switchTo(old); await wait(400); is("another Space has its own colors", ground(), sheet() ? ground() : before); S.closeForm(); await wait(300); is("in the end the first Space looks as before", ground(), before);
S.openForm(); await wait(300); const groups = [...sheet().querySelectorAll(".choices > *")].map(e => e.getBoundingClientRect()).filter(r => r.height); is("the same room between all groups", [...new Set(groups.slice(1).map((r, i) => Math.round(r.top - groups[i].bottom)))], [24]);
sheet().scrollTop = 1e6; await wait(200); is("it scrolls to its end", sheet().querySelector(".main").getBoundingClientRect().bottom < innerHeight, true); await picture("new-space-end"); S.closeForm();
// Whether a color was drawn weaker is said about the new Space, not about the one before it.
S.edit(S.now, { theme: { colors: ["#1d9a88", "#2f78cf"], strength: 100, pattern: "dots", ink: 16 } }); await wait(400); is("the Space before is drawn weaker", gSennit.weaker, true);
S.openForm(); await wait(300); is("the new one is not, and says so", [gSennit.weaker, sheet().textContent.includes("Drawn weaker")], [false, false]); S.closeForm();
// Nothing that is not there may leave its "false" behind
S.openForm(); await wait(300); [...sheet().querySelectorAll("button")].find(b => b.textContent == "Change icon").click(); await wait(300);
{ const find = sheet().querySelector('input[type="search"]'), under = () => find.closest(".sennit-icons, div").parentElement.innerText; find.value = "house"; find.dispatchEvent(new Event("input", { bubbles: true })); await wait(200);
  is("the icon search shows icons and no stray word", [/\bfalse\b/.test(under()), /Home and places/.test(under())], [false, true]);
  find.value = "zzzz"; find.dispatchEvent(new Event("input", { bubbles: true })); await wait(200); is("and says when there is none", /No icon has that name/.test(under()), true); }
S.closeForm(); await wait(200);
