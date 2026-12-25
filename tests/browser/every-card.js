// HOM-11 and HOM-14: every style of every card fits at every size, and words are never cut.
await until("Spaces are ready", () => S.row); await layout({ edge: "left" }, 1400, 1000);
const { HomeRules } = ChromeUtils.importESModule("resource:///modules/sennit/HomeRules.sys.mjs"), store = gSennit.library.store;
for (const title of ["Call the lab", "Sort photos", "Mail Ines about the plots"]) await store.add("task", { title });
await store.add("note", { text: "Paint: two liters\nBrushes\nTape" }); await store.add("habit", { title: "Stretch" }).catch(() => null);
S.create({ name: "Thesis", icon: "school", color: "green" }); S.switchTo(Spaces.all[0]); await wait(300);
// The clock says its longest words, whatever the time is.
const spoken = HomeRules.spoken; HomeRules.spoken = () => "Twenty-five past eleven"; is("it cannot say anything longer", Math.max(...Array.from({ length: 1440 }, (_, m) => spoken(Math.floor(m / 60), m % 60).length)), HomeRules.spoken().length);
const bad = [], beside = []; const { Bookmarks: B } = ChromeUtils.importESModule("resource:///modules/sennit/Bookmarks.sys.mjs");
const page = await B.save({ url: "https://trains.example/", title: "Timetable of the night trains" }); await gSennit.library.store.add("step", { text: "Ask Ines whether plot 7 was measured after the tape was replaced", bookmarks: [page.bookmark.id], space: S.now.id }); await wait(300);
for (const design of Object.keys(HomeRules.DESIGNS)) for (const [kind, { styles, min = [2, 2], w = 2, h = 2 }] of Object.entries(HomeRules.CARDS).filter(([kind]) => gSennit.cards[kind])) for (const style of Object.keys(styles)) {
  const sizes = new Map(); for (const [a, b] of [min, [w, h], [min[0], h], [w, min[1]], [w + 2, h + 2], [8, 6]]) sizes.set(`${a}x${b}`, [a, b]);
  for (const [size, [a, b]] of sizes) {
    gSennit.home.change(saved => { saved.look.design = design; saved.cards = [HomeRules.makeCard(kind, { id: "one", style, w: a, h: b })]; }); await wait(90);
    const card = document.querySelector("#sennit-home .card"), frame = card.getBoundingClientRect(), walk = document.createTreeWalker(card, NodeFilter.SHOW_TEXT);
    for (let node = walk.nextNode(); node; node = walk.nextNode()) {
      if (!node.data.trim() || !node.parentElement.checkVisibility()) continue;
      const range = document.createRange(); range.selectNodeContents(node); const r = range.getBoundingClientRect(); if (!r.width || !r.height || node.parentElement.closest("header")?.offsetWidth < 4) continue; // A hidden name is for screen readers.
      let scrolls = false, clip = null; for (let e = node.parentElement; e && e != card.parentElement; e = e.parentElement) { const s = getComputedStyle(e); if (/auto|scroll/.test(s.overflowY)) scrolls = true; if (s.overflowX != "visible" || e == card) { const c = e.getBoundingClientRect(); if (r.right > c.right + 1 || r.left < c.left - 1 || (!scrolls && (r.bottom > c.bottom + 2 || r.top < c.top - Math.max(2, r.height * 0.15) /* the empty top of a line of large letters */))) clip = e.className || e.localName; } }
      if (clip) bad.push(`${design} ${kind} ${style} ${size}: "${node.data.trim().slice(0, 24)}" cut by ${clip}`);
    }
    for (const e of card.querySelectorAll("svg, canvas, input, button, .big")) { const r = e.getBoundingClientRect(); if (r.width && e.checkVisibility() && !e.closest(".scroll") && (r.bottom > frame.bottom + 1 || r.right > frame.right + 1)) bad.push(`${design} ${kind} ${style} ${size}: ${e.localName}.${e.getAttribute("class") ?? ""} leaves the card`); }
    if (size == `${w}x${h}`) for (const e of card.querySelectorAll("*")) if (/auto|scroll/.test(getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight + 1 && e.localName != "textarea") beside.push(`${design} ${kind} ${style}: ${e.scrollHeight - e.clientHeight}`);
  }
}
gSennit.home.change(saved => (saved.look.design = "tiles"));
// A card has the size it was given, unless its words need more
for (const [style, w, h] of [["dial", 2, 1], ["dial", 2, 2], ["dial", 4, 3], ["words", 3, 1]]) { gSennit.home.change(saved => (saved.cards = [HomeRules.makeCard("clock", { id: "one", style, w, h })])); await wait(300); const box = document.querySelector("#sennit-home .card").getBoundingClientRect(); is(`clock ${style} ${w}x${h} stays that high`, Math.round((box.height + 16) / 92), h); }
is("the cards that exist", Object.keys(HomeRules.CARDS).filter(kind => gSennit.cards[kind]).length > 9, true);
is("no word is cut", [...new Set(bad)], []); is("a new card shows all of a few things without scrolling", beside, []);
HomeRules.spoken = spoken;
