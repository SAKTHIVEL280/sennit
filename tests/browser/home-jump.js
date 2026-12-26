// HOM-14: at the bottom of a long Home nothing jumps when a card changes, also when a card got more rows than it asked for.
const { HomeRules } = ChromeUtils.importESModule("resource:///modules/sennit/HomeRules.sys.mjs"), home = gSennit.home, s = home.scroller;
await layout({ edge: "left", address: "column" }, 1000, 800);
home.change(saved => (saved.cards = [["notes", { h: 8 }], ["calc", { y: 8, h: 6 }], ["timer", { y: 14, w: 2, h: 2 }]].map(([kind, more], i) => HomeRules.makeCard(kind, { id: `j${i}`, x: 0, y: 0, ...more })))); await wait(300);
home.edit(true); await wait(600); s.scrollTop = 99999; await wait(200); const before = s.scrollTop, timer = home.boxes.get("j2");
is("Home is longer than the window", before > 100, true);
is("the timer got more rows than it asked for", [timer.card.h, timer.element.style.gridRowEnd], [2, "span 3"]);
let least = before; s.addEventListener("scroll", () => (least = Math.min(least, s.scrollTop)));
home.change(saved => (saved.cards.find(c => c.id == "j1").w += 1)); await wait(300); is("the page stays where it was", [s.scrollTop, least], [before, before]);
