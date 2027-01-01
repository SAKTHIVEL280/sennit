// "Pick up here" with words and pages as real people have them, in every design, color and direction.
await until("Spaces are ready", () => S.row);
const { Bookmarks: B } = ChromeUtils.importESModule("resource:///modules/sennit/Bookmarks.sys.mjs");
const { home } = gSennit, L = gSennit.library.store;
await PlacesUtils.bookmarks.eraseEverything(); await L.clear();
const card = () => document.querySelector('#sennit-home .card[data-kind="next"]'), form = () => document.getElementById("sennit-next");
const long = "Ask Ines whether the 2023 readings for Harrow Lane and Quarry Field were both taken after the tape was replaced, then recalculate the totals in table 2 and correct the paragraph about Stichprobenverteilungsfunktionen";
const mark = async (title, address = `https://${title.length}.example/`) => (await B.save({ url: address, title })).bookmark.id;
const pages = [await mark("Bartholomew Fitzgerald-Northwind: Annual report on soil moisture in the lower plots, corrected second edition"), await mark("", "https://a-very-long-subdomain-of-the-county-records.archive.northwind-holdings.example/2023/readings?plot=7&page=2"), await mark("جدول مواعيد القطارات"), await mark("X")];
const bounds = where => {
  const box = card().getBoundingClientRect(), parts = [...card().querySelectorAll(".source, .statement, button")].filter(e => e.checkVisibility());
  is(`${where}: nothing leaves the card`, parts.filter(e => { const r = e.getBoundingClientRect(); return r.right > box.right + 1 || r.left < box.left - 1 || r.bottom > box.bottom + 1; }).map(e => e.className || e.textContent), []);
  is(`${where}: no word is cut without a way to read it`, [...card().querySelectorAll(".statement")].filter(e => e.scrollWidth > e.clientWidth + 1 || (getComputedStyle(e).overflowY != "visible" && e.scrollHeight > e.clientHeight + 1 && e.tabIndex != 0)).length, 0);
  const line = card().querySelector(".sennit-line circle:last-of-type")?.getBoundingClientRect(), words = card().querySelector(".statement"), first = words.getBoundingClientRect().top + parseFloat(getComputedStyle(words).lineHeight) / 2;
  if (line) is(`${where}: the line ends beside the first line of the words`, Math.abs(line.top + line.height / 2 - first) < 5, true);
  if (line && Math.abs(line.top + line.height / 2 - first) >= 5) is(`${where}: numbers`, line.top + line.height / 2, first);
};
const cases = [["short", "Ring Jo", [pages[3]]], ["long", long, pages], ["endless", `${long}. `.repeat(8), pages.slice(0, 1)], ["arabic", "تحقق من آخر قطار بعد غروب الشمس", [pages[2]]], ["one-word", "Donaudampfschifffahrtsgesellschaftskapitänsmützenabzeichen".repeat(2), [pages[1]]], ["no-page", "Buy a new tape", []]];
await layout({ edge: "left", address: "bar" }, 1280, 800);
for (const [name, text, bookmarks] of cases) {
  const { record } = await L.add("step", { text, bookmarks, space: S.now.id }); await wait(500);
  bounds(name); await picture(`worst-step-${name}`);
  if (name != "long") await L.remove(record);
}
await wait(300);
for (const design of ["open", "joined", "tiles"]) { home.change(saved => (saved.look.design = design)); await wait(400); bounds(design); await picture(`worst-step-${design}`); }
for (const [w, h] of [[1920, 1000], [860, 700], [520, 640]]) { await layout({ edge: "left", address: "bar" }, w, h); await wait(300); bounds(`${w} wide`); await picture(`worst-step-${w}`); }
await layout({ edge: "left", address: "bar" }, 1280, 800);
for (const scale of [1.25, 1.5]) { home.change(saved => (saved.look.scale = scale)); await wait(300); bounds(`letters ${scale}`); } home.change(saved => (saved.look.scale = 1));
home.change(saved => (saved.cards.find(c => c.kind == "next").style = "words")); await wait(300); is("only the words", [card().querySelectorAll(".source, .sennit-line").length, card().querySelectorAll(".statement").length], [0, 1]); await picture("worst-step-words"); home.change(saved => (saved.cards.find(c => c.kind == "next").style = "page"));

// The form with a long page and many tabs of one group
const tabs = [await open("Bartholomew Fitzgerald-Northwind and the annual report on soil moisture in the lower plots, corrected second edition")]; for (let i = 0; i < 9; i++) tabs.push(await open(`Reading ${i + 1} of the plots beside the canal, with the corrected tape`));
gBrowser.addTabGroup(tabs, { label: "Plots" }); gBrowser.selectedTab = tabs[0]; await wait(500);
const fits = where => { const r = form().getBoundingClientRect(); is(`${where}: the form fits`, [r.left >= 8, r.right <= innerWidth - 8, r.bottom <= innerHeight - 7.5, form().scrollWidth <= form().clientWidth + 1], [true, true, true, true]); is(`${where}: nothing runs over something else`, (all => all.slice(1).filter((r, i) => r.top < all[i].bottom - 1).length)([form().querySelector("h2"), ...form().querySelectorAll(".sennit-path > .source > *:nth-child(2), .name, textarea")].map(e => e.getBoundingClientRect())), 0); };
gSennit.pickUp.open(); await wait(300); fits("many"); is("their boxes stand under the words", Math.round(form().querySelector("fieldset input").getBoundingClientRect().left) == Math.round(form().querySelector(".name").getBoundingClientRect().left), true); is("every page of the group is offered, and the width", form().querySelectorAll("fieldset input").length, 10); await picture("worst-form"); gSennit.pickUp.close();
await layout({ edge: "left", address: "bar" }, 520, 480); await wait(300); gSennit.pickUp.open(); await wait(300); fits("small"); is("small: its buttons can be reached", (form().querySelector(".main").scrollIntoView(), form().querySelector(".main").checkVisibility()), true); await picture("worst-form-small"); gSennit.pickUp.close();
await layout({ edge: "left", address: "bar" }, 1280, 800);

const button = document.getElementById("sennit-pick-up"), rings = () => [button, ...button.children].filter(e => { const css = getComputedStyle(e); return css.outlineStyle != "none" && parseFloat(css.outlineWidth) && css.outlineColor != "rgba(0, 0, 0, 0)"; }).length;
gBrowser.selectedTab = tabs[0]; await wait(300); for (const state of [":focus-visible", ":hover"]) { InspectorUtils.addPseudoClassLock(button, state); is(`one ring at most: ${state}`, rings() < 2 && (rings() || state != ":focus-visible") && true, true); InspectorUtils.removePseudoClassLock(button, state); }
const looks = async name => { gBrowser.selectedTab = tabs[0]; await wait(300); gSennit.pickUp.open(); await wait(300); await picture(`worst-form-${name}`); gSennit.pickUp.close(); gBrowser.selectedTab = gBrowser.tabs[0]; await wait(500); bounds(name); await picture(`worst-step-${name}`); };
Services.prefs.setIntPref("ui.systemUsesDarkTheme", 1); await wait(500); await looks("dark"); Services.prefs.clearUserPref("ui.systemUsesDarkTheme");
window.browsingContext.forcedColorsOverride = "active"; await wait(400); await looks("contrast"); { button.setAttribute("open", "true"); const css = getComputedStyle(button); is("contrast: the open button can be read", css.color != css.backgroundColor, true); button.removeAttribute("open"); } window.browsingContext.forcedColorsOverride = "none";
Services.prefs.setStringPref("intl.l10n.pseudo", "bidi"); await wait(800); await looks("rtl"); Services.prefs.clearUserPref("intl.l10n.pseudo");
