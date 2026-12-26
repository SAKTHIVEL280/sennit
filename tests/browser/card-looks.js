// HOM-11: cards beside each other line up whatever their background, and the calendar has its days in columns in both styles.
const { HomeRules } = ChromeUtils.importESModule("resource:///modules/sennit/HomeRules.sys.mjs"), home = gSennit.home;
await layout({ edge: "left", address: "column" }, 1400, 800);
const frames = Object.keys(HomeRules.FRAMES).filter(f => !["auto", "none"].includes(f)), start = card => { const c = card.getBoundingClientRect(), t = card.querySelector("h3").getBoundingClientRect(); return [t.x - c.x, t.y - c.y]; };
is("backgrounds to choose from", frames.length > 2, true);
for (const design of ["tiles", "joined"]) for (const editing of [false, true]) {
  home.edit(false); home.change(saved => { saved.look.design = design; saved.cards = frames.map((frame, i) => HomeRules.makeCard("zones", { id: frame, x: i * 2, y: 0, w: 2, h: 3, frame })); }); home.edit(editing); await wait(400);
  const all = frames.filter(f => editing || home.boxes.get(f).element.matches(".in-line, .in-fill, .in-color, .in-solid")).map(f => start(home.boxes.get(f).element)); is(`${design}${editing ? ", edited" : ""}: every name starts at the same place`, [all.length > 3, ...all], [true, ...all.map(() => all[0])]); // Without a background it stands on the edge.
  if (design == "tiles") await picture(`frames${editing ? "-edit" : ""}`);
}
home.edit(false);
for (const [style, w, h] of [["month", 2, 3], ["week", 2, 2], ["week", 4, 3]]) {
  home.change(saved => { saved.look.design = "tiles"; saved.cards = [HomeRules.makeCard("month", { id: "m", x: 0, y: 0, w, h, style })]; }); await wait(300);
  const card = home.boxes.get("m").element, mid = e => { const r = e.getBoundingClientRect(); return r.x + r.width / 2; }, letters = [...card.querySelectorAll(".small")], days = [...card.querySelectorAll(".num")];
  is(`${style} ${w}x${h}: each letter stands over its day`, letters.map((l, i) => Math.abs(mid(l) - mid(days[i])) < 1 && l.getBoundingClientRect().bottom <= days[i].getBoundingClientRect().top + 1), letters.map(() => true));
  await picture(`${style}-${w}x${h}`);
}
