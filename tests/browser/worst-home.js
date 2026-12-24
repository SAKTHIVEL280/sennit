// Home with the kindest and the worst records a person could really have. They come in through the Library.
await until("Spaces are ready", () => S.row);
const { HomeRules } = ChromeUtils.importESModule("resource:///modules/sennit/HomeRules.sys.mjs");
const { Bookmarks } = ChromeUtils.importESModule("resource:///modules/sennit/Bookmarks.sys.mjs");
const { home } = gSennit;
const { store } = gSennit.library;
const day = by => { const d = new Date(); return HomeRules.isoDay(new Date(d.getFullYear(), d.getMonth(), d.getDate() + by)); };
const DATA = {
  demo: {
    tasks: [["Email the lab about plot 14", 0], ["Return two library books", 1], ["Book a desk for January"]],
    notes: ["Ines: the 2023 plots were measured twice. Use the second reading."],
    until: ["Methods section due", 36], habits: [["Write 200 words", [0, -1, -2]], ["Walk outside", [-1]]],
    pages: ["Thesis handbook", "Bread notes", "Buses to the library"],
  },
  worst: {
    tasks: [
      ["Wniosek o przedłużenie terminu złożenia pracy: wydrukować, podpisać i zanieść do dziekanatu przed świętami", -12],
      ["?"], ["bartholomew.fitzgerald@northwind-industries-holdings.example.com", 0], ["إرسال التقرير", 400], ["<b>Bold</b> &amp; Co.", 3],
      ["Donaudampfschifffahrtsgesellschaftskapitänswitwenrentenantragsformular", 1], ["🧪 Đặng Thị Ngọc Hân", 12],
    ],
    notes: ["Second reading only.\nhttps://data.example/exports/2026/trials_final_v12_corrected_FINAL.csv?download=true\n\n" + "Plot 14 was moved by two meters after the fence was repaired. ".repeat(12), "x"],
    until: ["Donaudampfschifffahrtsgesellschaftskapitänswitwenrentenantragsformular bei der Rechtsanwaltskanzlei Wiśniewska-Kowalczyk abgeben", 12345],
    habits: [["Donaudampfschifffahrtsgesellschaftskapitänswitwenrente", Array.from({ length: 1284 }, (_, i) => -i)], ["J", []], ["المشي في الخارج كل يوم بعد العمل", [0]]],
    pages: ["Donaudampfschifffahrtsgesellschaftskapitänswitwenrentenantragsformular", "x", "مراجعة الميزانية السنوية للمكتب الرئيسي", ...Array.from({ length: 24 }, (_, i) => `Q3 Board Deck, FINAL (revised) v${i} [approved by legal].pdf`)],
  },
  one: { tasks: [["Jo", 1]], notes: ["J"], until: ["x", 1], habits: [["J", [0]]], pages: ["x"] },
  many: { tasks: Array.from({ length: 200 }, (_, i) => [`Task ${i}`, i % 9]), notes: [], habits: [], pages: [] },
  empty: { tasks: [], notes: [], habits: [], pages: [] },
};
const load = async ({ tasks, notes, until: date, habits, pages }) => {
  await store.clear();
  for (const b of await Bookmarks.list()) { await Bookmarks.remove(b); }
  for (const [title, due] of tasks) { await store.add("task", { title, due: due === undefined ? undefined : day(due) }); }
  for (const text of notes) { await store.add("note", { text }); }
  if (date) { await store.add("countdown", { title: date[0], date: day(date[1]) }); }
  for (const [title, days] of habits) { await store.add("habit", { title, days: days.map(day) }); }
  const { record } = await store.add("collection", { title: "Shortcuts" });
  for (const title of pages) {
    const { bookmark } = await Bookmarks.save({ url: url(title), title, container: 0 });
    await Bookmarks.change(bookmark, { unread: true, collections: [record.id] });
  }
  return record.id;
};
const show = (id, small) => {
  const cards = [];
  for (const kind of ["tasks", "notes", "until", "habits", "sites", "reading"]) {
    const [w, high] = HomeRules.least(kind);
    for (const style of Object.keys(HomeRules.CARDS[kind].styles)) {
      cards.push(HomeRules.makeCard(kind, { id: kind + style, style, ...(kind == "sites" && { record: id }), ...(small && { w, h: high }), frame: ["plain", "fill", "line"][cards.length % 3] }));
    }
  }
  home.change(saved => (saved.cards = cards));
};
/** Whatever is wider than its place, or is cut although it does not scroll. Text with an ellipsis has its full words in `title`. */
const faults = () => {
  const found = [];
  for (const { element, inside, card } of home.boxes.values()) {
    const name = `${card.kind} ${card.style}`, frame = inside.getBoundingClientRect();
    for (const part of inside.querySelectorAll("*")) {
      const r = part.getBoundingClientRect();
      if (!r.width || part.closest("option")) continue;
      if (r.right > frame.right + 9 || r.left < frame.left - 9) found.push(`${name}: ${part.className || part.localName} leaves the card`);
      if (part.matches(".cut") && part.scrollWidth > part.clientWidth + 1 && !part.closest("[title]")) found.push(`${name}: cut words without a way to read them`);
      if (part.matches("button, .big, .title, .num, .due") && !part.matches("textarea") && part.scrollWidth > part.clientWidth + 1 && getComputedStyle(part).display != "inline") found.push(`${name}: ${part.className || part.localName} is wider than its place`);
    }
    // Everything starts on the line of the heading, on either side of the page.
    const rtl = getComputedStyle(home.element).direction == "rtl";
    const start = e => { const range = document.createRange(); range.selectNodeContents(e); const r = (e.matches(".cut") || e.childElementCount || !e.textContent ? e : range).getBoundingClientRect(); return rtl ? -r.right : r.left; };
    const line = start(element.querySelector("h3"));
    for (const part of inside.querySelectorAll("[type=checkbox], .site, .big, .name > .cut, p.muted, h4, .row > .muted")) {
      if (!part.closest(".sites") && Math.abs(start(part) - line) > 1) found.push(`${name}: ${part.className || part.localName} stands ${Math.round(start(part) - line)} from the heading`);
    }
    for (const label of inside.querySelectorAll(".task > label")) {
      const from = start(label.querySelector(".title")) - start(label);
      if (Math.abs(from - 24) > 1) found.push(`${name}: a title stands ${Math.round(from)} from its box`);
    }
    const low = Math.max(0, ...[...inside.children].map(e => e.offsetTop + e.offsetHeight));
    if (low > inside.clientHeight + 1) found.push(`${name}: cut at the bottom by ${low - inside.clientHeight}`);
  }
  return [...new Set(found)];
};
const pads = () => [...document.querySelectorAll("#sennit-home textarea")].map(t => t.value);
for (const [data, sizes] of [["demo", [1600, 760]], ["worst", [1600, 1000, 500]], ["one", [1280]], ["empty", [1280]]]) {
  const id = await load(DATA[data]);
  for (const small of [false, true]) {
    show(id, small); await wait(300);
    for (const width of sizes) {
      await layout({ edge: "top" }, width, 1000); await wait(200);
      if (data == "empty") { is("no note is left on a card", pads(), ["", "", ""]); }
      is(`${data}, ${small ? "smallest cards" : "usual cards"}, ${width} wide`, faults(), []);
      await picture(`${data}-${small ? "small" : "usual"}-${width}`);
    }
  }
}
await layout({ edge: "left" }, 1280, 900);
Services.prefs.setStringPref("intl.l10n.pseudo", "bidi"); await load(DATA.worst).then(id => show(id, false)); await wait(500);
is("right to left", [getComputedStyle(home.element).direction, faults()], ["rtl", []]); await picture("worst-rtl"); Services.prefs.clearUserPref("intl.l10n.pseudo");
const many = await load(DATA.many); show(many, false); await wait(800);
const before = performance.now(); await store.add("task", { title: "One more" }); home.refresh(); document.body?.offsetTop; const took = performance.now() - before;
is(`200 tasks draw in less than 200 ms, took ${Math.round(took)}`, took < 200, true);
await picture("many");
