// The cards of Home, in a real window. The runner gives wait(ms) and serves invented pages on 127.0.0.1:8765.
window.wait = t => new Promise(r => setTimeout(r, t));
const bad = [];
const is = (what, got, want) => (window.sennitStep = what, JSON.stringify(got) == JSON.stringify(want) || bad.push(`${what}: got ${JSON.stringify(got)}, wanted ${JSON.stringify(want)}`));
const url = name => `http://127.0.0.1:8765/${name}`;
const { home, spaces } = gSennit;
const { Spaces } = ChromeUtils.importESModule("resource:///modules/sennit/Spaces.sys.mjs");
const { HomeRules } = ChromeUtils.importESModule("resource:///modules/sennit/HomeRules.sys.mjs");
for (let i = 0; i < 40 && !spaces.row; i++) await wait(100);
await wait(300);
const card = kind => document.querySelector(`#sennit-home .card[data-kind="${kind}"]`);
const kinds = () => [...document.querySelectorAll("#sennit-home .card")].map(c => c.dataset.kind);
const set = async (...cards) => (home.change(saved => (saved.cards = cards.map(([kind, more], i) => HomeRules.makeCard(kind, { id: `${kind}${i}`, ...more })))), await wait(150));

// The grid
await set(["clock", { w: 4, h: 2 }], ["month"], ["zones"], ["calc"], ["spaces"], ["closed"]);
is("every card stands in its order", kinds(), ["clock", "month", "zones", "calc", "spaces", "closed"]);
const problems = () => {
  const grid = document.querySelector("#sennit-home .cards");
  const all = [...grid.children].map(c => [c.dataset.kind, c.getBoundingClientRect(), c]);
  const page = grid.getBoundingClientRect();
  const out = [];
  for (const [kind, box, element] of all) {
    if (box.left < page.left - 0.5 || box.right > page.right + 0.5) out.push(`${kind} leaves the page`);
    for (const [other, b] of all) {
      if (kind < other && box.left < b.right - 0.5 && b.left < box.right - 0.5 && box.top < b.bottom - 0.5 && b.top < box.bottom - 0.5) out.push(`${kind} covers ${other}`);
    }
    const inside = element.querySelector(".in");
    for (const part of inside.querySelectorAll("*")) {
      const p = part.getBoundingClientRect();
      if (!part.closest(".scroll") && p.width && (p.bottom > inside.getBoundingClientRect().bottom + 1.5 || p.right > inside.getBoundingClientRect().right + 1.5)) {
        out.push(`${kind} cuts ${part.localName} ${part.className?.baseVal ?? part.className}`);
        break;
      }
    }
  }
  return out;
};
is("no card covers another, leaves the page or cuts its words", problems(), []);
const scroll = document.querySelector("#sennit-home > .scroller");
for (const width of [540, 380, 300]) {
  scroll.style.maxWidth = `${width}px`; await wait(200);
  is(`nor when Home is ${width} pixels wide`, problems(), []);
}
scroll.style.maxWidth = ""; await wait(200);
is("a narrow window never changes the saved sizes", home.saved.cards.map(c => c.w), [4, 2, 2, 2, 4, 2]);

// The clock
const time = () => card("clock").querySelector("time").textContent;
const shown = options => new Services.intl.DateTimeFormat(undefined, options).format(new Date());
is("the clock follows Windows", time(), shown({ timeStyle: "short" }));
await set(["clock", { hours: 24, seconds: true }]);
is("it can show 24 hours and seconds", /^\d\d:\d\d:\d\d$/.test(time()), true);
await set(["clock", { hours: 12 }]);
is("or 12 hours", / (AM|PM)$/.test(time()), true);
await set(["clock", { hours: 24, seconds: true }]);
const before = time(); await wait(1300);
is("the seconds go on", time() != before, true);
gBrowser.selectedTab = gBrowser.addTrustedTab(url("Start")); await wait(700);
is("nothing ticks while Home is hidden", home.ticking, false);
BrowserCommands.home(); await wait(200);
is("it goes on when Home comes back, with the right time", [home.ticking, Math.abs(new Date(`2026-01-01T${time()}`) - new Date(`2026-01-01T${shown({ hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" })}`)) <= 1000], [true, true]);
await set(["clock", { style: "words" }]);
is("it can speak", /o’clock|past|to /.test(time()), true);
await set(["clock", { style: "dial" }]);
is("or be a dial with a name for screen readers", !!card("clock").querySelector("svg[role=img]").getAttribute("aria-label"), true);

// Typing survives everything around it
await set(["calc"], ["spaces"], ["clock"]);
const field = card("calc").querySelector("input");
field.focus(); field.value = "366 - 263"; field.dispatchEvent(new Event("input", { bubbles: true }));
is("the calculator answers while typing", card("calc").querySelector("output").textContent, "103");
gBrowser.addTrustedTab(url("Second")); await wait(900);
gSennit.Layout.set({ edge: "top" }); await wait(900);
is("a new tab and tabs on top keep the cursor and the words", [document.activeElement == field, field.isConnected, field.value], [true, true, "366 - 263"]);
gSennit.Layout.set({ edge: "left" }); await wait(500);
home.change(saved => saved.cards.reverse()); await wait(200);
is("so does moving the card", [document.activeElement == field, kinds(), field.value], [true, ["clock", "spaces", "calc"], "366 - 263"]);

// Other cards
const undo = spaces.create({ name: "Thesis", icon: "book", color: "teal", container: 0 }); await wait(400);
is("a new Space shows the same Home", kinds(), ["clock", "spaces", "calc"]);
is("Other Spaces names the others", card("spaces").textContent.includes("Personal") && !card("spaces").textContent.includes("Thesis"), true);
is("with what is open there", /2 open tabs/.test(card("spaces").textContent), true);
card("spaces").querySelector("button").click(); await wait(500);
is("and goes there", spaces.now.name, "Personal");
await set(["closed"]);
const gone = gBrowser.tabs.find(t => t.label == "Second");
gBrowser.removeTab(gone); await wait(500);
if (home.element.hidden) { BrowserCommands.home(); await wait(200); }
is("Recently closed lists the tab", card("closed").querySelector("button").textContent, "Second");
card("closed").querySelector("button").click(); await wait(900);
is("and brings it back", [gBrowser.selectedTab.label, home.element.hidden], ["Second", true]);
BrowserCommands.home(); await wait(200);
gBrowser.removeTab(gBrowser.tabs.find(t => t.label == "Second")); await wait(400);
Services.obs.notifyObservers(null, "browser:purge-session-history"); await wait(400);
is("clearing history empties it", card("closed").querySelectorAll("button").length, 0);
await set(["zones", { zones: ["Asia/Tokyo", "Not/A_City", "America/New_York"] }], ["month"]);
is("World clock names cities and leaves out what is none", [...card("zones").querySelectorAll(".in .cut")].map(e => e.firstChild.textContent), ["Tokyo", "New York"]);
is("the calendar marks today", card("month").querySelector(".today").textContent, String(new Date().getDate()));

// Undo takes back one change and nothing that came after it
const back = home.change(saved => saved.cards.splice(0, 1)); await wait(150);
const count = Spaces.all.length;
spaces.create({ name: "Later", icon: "book", color: "leaf", container: 0 }); await wait(300);
back(); await wait(200);
is("undoing a removed card keeps the Space made since", [kinds(), Spaces.all.length], [["zones", "month"], count + 1]);
const old = home.change(saved => saved.cards.reverse());
home.change(saved => (saved.cards[0].w = 5)); old(); await wait(150);
is("an old Undo never takes a newer change with it", [kinds(), home.saved.cards[0].w], [["month", "zones"], 5]);

// A blank Home stays blank, damage does not
await set();
is("a Home without cards is blank", [kinds(), look()], [[], true]);
function look() { return !home.element.hidden; }
return bad.length ? bad : "PASS";
