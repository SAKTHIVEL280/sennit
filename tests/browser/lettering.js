// Large text on Home is really set in the typeface of the designs, not only asked for by name.
await until("Spaces are ready", () => S.row);
const { HomeRules } = ChromeUtils.importESModule("resource:///modules/sennit/HomeRules.sys.mjs");
const { home } = gSennit;
const fonts = selector => { const range = document.createRange(); range.selectNodeContents(document.querySelector(selector)); return InspectorUtils.getUsedFontFaces(range).map(f => f.CSSFamilyName + (f.rule ? ", ours" : "")); };
home.change(saved => (saved.cards = [HomeRules.makeCard("clock", { id: "t", w: 4, h: 2 })]));
await until("the clock", () => document.querySelector("#sennit-home .card time")); await document.fonts.ready; await wait(300);
is("the clock", fonts("#sennit-home .card time"), ["Hanken Grotesk, ours"]);
home.change(saved => (saved.look.face = "ui")); await wait(300);
is("Segoe UI is another choice", fonts("#sennit-home .card time").includes("Hanken Grotesk, ours"), false);
home.change(saved => (saved.look.face = "")); await wait(300);
// Names of Spaces come in many languages.
S.create({ name: "Łódź Việt Ω", icon: "school", color: "teal" }); await wait(300); S.openForm(S.now); await wait(500);
is("the heading of a sheet", fonts("#sennit-sheet h1"), ["Hanken Grotesk, ours"]);
await picture("lettering");
