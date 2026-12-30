// Changing Home by keyboard and by pointer, in a real window.
await until("Spaces are ready", () => S.row);
await layout({ edge: "left" }, 1600, 900); // In a narrow card some buttons are only in its menu.
const { HomeRules } = ChromeUtils.importESModule("resource:///modules/sennit/HomeRules.sys.mjs");
const { home, spaces } = gSennit;
const $ = selector => document.querySelector(`#sennit-home ${selector}`);
const card = kind => $(`.card[data-kind="${kind}"]`);
const kinds = () => home.saved.cards.map(c => c.kind);
const shown = () => [...document.querySelectorAll("#sennit-home .card")].map(c => c.dataset.kind);
const size = kind => home.saved.cards.filter(c => c.kind == kind).map(c => [c.w, c.h])[0];
const named = label => [...document.querySelectorAll("#sennit-home button")].find(b => (b.getAttribute("aria-label") ?? b.textContent) == label && b.getClientRects().length);
const press = async (element, name, code, times = 1) => {
  element?.focus();
  const input = Cc["@mozilla.org/text-input-processor;1"].createInstance(Ci.nsITextInputProcessor);
  input.beginInputTransactionForTests(window);
  const event = new KeyboardEvent("", { key: name, keyCode: code });
  for (let i = 0; i < times; i++) input.keydown(event);
  input.keyup(event); await wait(150);
};
const mouse = (type, x, y, more = {}) => window.synthesizeMouseEvent(type, x, y, { button: 0, clickCount: 1, ...more }, { isDOMEventSynthesized: false });
const drag = async (from, to) => {
  mouse("mousemove", ...from); mouse("mousedown", ...from);
  for (let i = 1; i <= 8; i++) { mouse("mousemove", from[0] + ((to[0] - from[0]) * i) / 8, from[1] + ((to[1] - from[1]) * i) / 8); await wait(30); }
  return async () => { mouse("mouseup", ...to); await wait(250); };
};
const middle = element => { const r = element.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; };
const undo = async () => (document.querySelector("#sennit-message button:not(.close)").click(), await wait(200));
home.change(saved => (saved.cards = [["clock", { w: 4, h: 2 }], ["month"], ["calc"]].map(([kind, more], i) => HomeRules.makeCard(kind, { id: `t${i}`, ...more })))); await wait(200);

// Open and leave
is("the buttons on a card wait until Home is edited", named("Remove Clock"), undefined);
await press(named("Edit Home"), "Enter", 13);
is("Edit Home opens the choices beside the cards", [!!home.editing, !!$("aside").getClientRects().length], [true, true]);
const panel = $("aside").getBoundingClientRect(), page = $(".scroller").getBoundingClientRect();
is("and covers none of them", Math.abs(page.right - panel.left) < 0.5, true);
is("a card that is being edited cannot be typed in", card("calc").querySelector(".in").inert, true);
await press($("aside button"), "Escape", 27);
is("Escape closes them, and the focus goes back", [!!home.editing, document.activeElement?.textContent], [false, "Edit Home"]);
await press(named("Edit Home"), "Enter", 13);

// Everything by keyboard
const place = kind => home.saved.cards.filter(c => c.kind == kind).map(c => [c.x, c.y])[0];
const grip = kind => card(kind).querySelector(".move");
is("cards saved without a place follow each other", ["clock", "month", "calc"].map(place), [[0, 0], [4, 0], [6, 0]]);
await press(grip("clock"), "ArrowDown", 40, 4);
is("a card moves by the arrow keys on its handle, and leaves its place empty", [place("clock"), place("month"), shown()], [[0, 4], [4, 0], ["month", "calc", "clock"]]);
is("the handle says where it is and keeps the focus", document.activeElement.getAttribute("aria-label"), "Move Clock, now in column 1 and row 5. Use the arrow keys.");
is("Tab goes from top to bottom", shown(), ["month", "calc", "clock"]);
await undo();
is("undo puts it back", [place("clock"), shown()], [[0, 0], ["clock", "month", "calc"]]);
await press(grip("clock"), "ArrowUp", 38);
is("it stays on the page", place("clock"), [0, 0]);
await press(grip("clock"), "ArrowRight", 39);
is("a card in the way makes room", [place("clock"), place("month")], [[1, 0], [4, 2]]);
await undo();
await press(card("clock").querySelector(".size"), "ArrowRight", 39, 2);
is("the arrow keys on its corner make it wider", size("clock"), [6, 2]);
is("and say so", /6 wide and 2 high/.test(card("clock").querySelector(".size").getAttribute("aria-label")), true);
await undo();
is("one held key is one step to undo", size("clock"), [4, 2]);
await press(card("clock").querySelector(".size"), "ArrowLeft", 37, 9);
is("it never gets too small for its words", size("clock"), [2, 2]);
await undo();
await press(named("Remove Calendar"), "Enter", 13);
is("a card can go, and its gap stays", [kinds(), place("calc")], [["clock", "calc"], [6, 0]]);
is("the focus stays in Home", $("").contains(document.activeElement), true);
await undo();
is("and come back to its place", shown(), ["clock", "month", "calc"]);
await press(named("Add World clock"), "Enter", 13);
is("a new one takes the first free cells", place("zones"), [0, 2]);
is("a card can be added", kinds(), ["clock", "month", "calc", "zones"]);
await press(named("Change Clock"), "Enter", 13);
const menu = $(":popover-open");
is("a card has a menu of its own", menu?.getAttribute("aria-label"), "Change Clock");
const choose = async label => { const input = [...menu.querySelectorAll("label")].find(l => l.textContent == label).querySelector("input"); input.click(); await wait(200); };
await choose("Dial"); await choose("Outline");
is("style and background", [card("clock").querySelector("svg") != null, card("clock").classList.contains("in-line")], [true, true]);
await choose("Digits"); await choose("24 hours"); await choose("Seconds");
is("hours and seconds", /^\d\d:\d\d:\d\d$/.test(card("clock").querySelector("time").textContent), true);
const slider = menu.querySelector("input[type=range]");
slider.value = 7; slider.dispatchEvent(new Event("input", { bubbles: true })); await wait(100);
is("a slider shows the size before it is saved", [card("clock").style.gridArea.includes("span 7"), Spaces.data.home.cards[0].w], [true, 4]);
slider.dispatchEvent(new Event("change", { bubbles: true })); await wait(150);
is("and saves it at the end", size("clock"), [7, 2]);
await press(slider, "Escape", 27);
is("Escape closes only the menu", [!!$(":popover-open"), !!home.editing], [false, true]);
await press(named("Change Clock"), "Enter", 13); const go = label => press(named(label), "Enter", 13);
await go("Move down"); await go("Move down"); await go("Move down"); await go("Move right");
is("the menu moves it too and stays open", [place("clock"), !!$(":popover-open"), document.activeElement.getAttribute("aria-label")], [[1, 3], true, "Move right"]);
await go("Move left"); await go("Move up"); await go("Move up"); await go("Move up");
is("not past the edge", named("Move up").getAttribute("aria-disabled"), "true");
named("Duplicate").click(); await wait(200);
is("the same card can be there twice", [kinds(), new Set(home.saved.cards.map(c => c.id)).size], [["clock", "clock", "month", "calc", "zones"], 5]);
await undo();

home.change(saved => (saved.cards = [HomeRules.makeCard("calc", { id: "e", x: 6, y: 0 })])); await wait(200);
await press(card("calc").querySelector(".size"), "ArrowRight", 39, 2);
is("a card at the edge gets wider too, and moves to make room", [size("calc"), place("calc")], [[4, 3], [4, 0]]);
await undo();

// By pointer
home.change(saved => (saved.cards = [["clock", { x: 0, y: 0, w: 4, h: 2 }], ["month", { x: 4, y: 0 }], ["calc", { x: 6, y: 0 }]].map(([kind, more], i) => HomeRules.makeCard(kind, { id: `t${i}`, ...more })))); await wait(200);
const all = $(".cards").getBoundingClientRect(), cell = [(all.width + 16) / 8, card("month").getBoundingClientRect().height / 3 + 8];
const head = kind => middle(card(kind).querySelector("h3"));
{
  const from = head("month"), start = card("month").getBoundingClientRect(), to = [from[0] - 2 * cell[0], from[1] + 4 * cell[1]];
  const drop = await drag(from, to), held = card("month").getBoundingClientRect();
  is("a dragged card follows the pointer", [held.x - start.x, held.y - start.y].map((v, i) => Math.abs(v - (to[i] - from[i])) < 1.5), [true, true]);
  const spot = $(".spot").getBoundingClientRect();
  is("an outline shows where it will land", Math.abs(spot.x - held.x) < cell[0] / 2 + 1 && Math.abs(spot.y - held.y) < cell[1] / 2 + 1, true);
  await picture("home-carried"); await drop(); await wait(200);
  is("it lands there, and the gap stays", [place("month"), place("clock"), place("calc"), !!$(".spot"), card("month").style.translate], [[2, 4], [0, 0], [6, 0], false, ""]);
  await picture("home-gaps");
}
await undo();
is("in one step", place("month"), [4, 0]);
await (await drag(head("month"), head("calc")))(); await wait(200);
is("dropped on a card of its size they change places", [place("month"), place("calc")], [[6, 0], [4, 0]]);
await undo();
await drag(head("month"), head("clock")); await press(null, "Escape", 27); mouse("mouseup", 5, 5); await wait(150);
is("Escape puts everything back", [place("month"), place("clock"), !!home.editing, !!$(".carried")], [[4, 0], [0, 0], true, false]);
const before = size("month");
const corner = middle(card("month").querySelector(".size"));
const drop = await drag(corner, [corner[0] + 160, corner[1] + 90]);
is("nothing is saved while the corner is dragged", JSON.stringify(Spaces.data.home.cards[1].w), String(before[0]));
await drop();
is("others make room below", [size("month")[0] > before[0], place("calc")[1] > 0], [true, true]);
is("dragging the corner resizes", size("month")[0] > before[0] && size("month")[1] > before[1], true);
await undo();
is("which one step undoes", size("month"), before);
await drag(corner, [corner[0] + 160, corner[1]]); await press(null, "Escape", 27); mouse("mouseup", 5, 5); await wait(150);
is("Escape gives up a drag and stays in Edit Home", [size("month"), home.draft, !!home.editing], [before, null, true]);
const [x, y] = middle(card("calc").querySelector("h3"));
mouse("contextmenu", x, y, { button: 2 }); await wait(200);
is("a right click opens the menu of the card", $(":popover-open")?.getAttribute("aria-label"), "Change Calculator");
$(":popover-open").hidePopover();

// The look
const look = async label => { const all = [...$("aside").querySelectorAll("label")].filter(l => l.textContent.trim().endsWith(label)); all[0].querySelector("input").click(); await wait(200); };
await look("Its own colors");
is("Home can have its own colors", [home.saved.look.mode, $(".page").hasAttribute("tint")], ["own", true]);
named("Tide").focus(); named("Tide").click(); await wait(200);
is("or a blend", [home.saved.look.colors.length, getComputedStyle($(".page")).backgroundImage.includes("linear-gradient")], [3, true]);
is("and the focus stays on it", document.activeElement.getAttribute("aria-label") ?? document.activeElement.textContent, "Tide");
await look("Dots"); await look("Serif"); await look("Extra large"); await look("Much"); await look("Centered column"); await look("Cards grow to fill them"); await look("Solid"); await look("Show the names of cards");
const { look: now } = home.saved;
is("everything else about it too", [now.pattern, now.face, now.scale, now.gap, now.width, now.fill, now.names, home.saved.cards.every(c => c.frame == "solid")], ["dots", "serif", 1.5, "much", "narrow", "grow", false, true]);
named("Reset the look of Home").click(); await wait(200);
is("reset gives the plain look and keeps the cards", [home.saved.look.mode, home.saved.look.pattern, kinds()], ["plain", "", ["clock", "month", "calc"]]);
await undo();
is("which can be undone", home.saved.look.colors.length, 3);
for (let i = 0; i < 30 && !named("Undo").disabled && named("Undo").getAttribute("aria-disabled") != "true"; i++) { named("Undo").click(); await wait(60); }
is("Undo in the panel goes all the way back", [kinds(), home.saved.look.mode, size("clock")], [["clock", "month", "calc"], "plain", [4, 2]]);

// Three designs
{
  const face = kind => { const c = getComputedStyle(card(kind)); return [c.backgroundColor != "rgba(0, 0, 0, 0)", parseFloat(c.borderStartEndRadius) > 5]; };
  const gapOf = () => Math.round(card("month").getBoundingClientRect().left - card("clock").getBoundingClientRect().right);
  is("tiles stand apart", [home.saved.look.design, face("clock"), gapOf()], ["tiles", [true, true], 16]);
  document.querySelector('#sennit-home [data-key="design-joined"]').click(); await wait(300);
  is("joined cards touch, and are square where they do", [face("clock"), gapOf(), card("calc").getAttribute("joined")], [[true, false], 3, "ss es"]);
  is("their gap is not a question", [...$("aside").querySelectorAll("legend")].some(l => l.textContent == "Space between cards"), false);
  home.edit(false); await wait(200); await picture("home-joined"); home.edit(true); await wait(200);
  document.querySelector('#sennit-home [data-key="design-open"]').click(); await wait(300); home.edit(false); await wait(200);
  is("open cards have no box", face("clock")[0], false); await picture("home-open");
  home.edit(true); await wait(200); await picture("home-open-edit"); document.querySelector('#sennit-home [data-key="design-tiles"]').click(); await wait(300);
  home.edit(false); await wait(200); await picture("home-tiles"); home.edit(true); await wait(200);
}

// A picture from this computer
const folder = PathUtils.join(PathUtils.profileDir, "sennit");
const pictures = async () => (await IOUtils.getChildren(folder)).map(path => PathUtils.filename(path)).filter(name => name.startsWith("home-"));
const canvas = new OffscreenCanvas(40, 30);
canvas.getContext("2d").fillRect(0, 0, 40, 30);
const png = new File([await canvas.convertToBlob()], "invented.png", { type: "image/png" });
const choosePicture = async file => {
  const input = $("aside input[type=file]"), files = new DataTransfer();
  files.items.add(file);
  input.files = files.files;
  input.dispatchEvent(new Event("change", { bubbles: true })); await wait(400);
};
await look("A picture");
await choosePicture(new File(['<svg xmlns="http://www.w3.org/2000/svg"/>'], "drawing.png", { type: "image/png" }));
is("a file that only says it is a picture is refused", [home.saved.look.picture, await pictures(), $(".wall")], ["", [], null]);
await choosePicture(png);
const [first] = await pictures();
is("a picture is copied into the profile and shows", [home.saved.look.picture, $(".wall")?.naturalWidth], [first, 40]);
await choosePicture(png);
is("another one takes its place", [home.saved.look.picture != first, (await pictures()).length], [true, 2]);
named("Undo").click(); await wait(300);
is("Undo still finds the one before", [home.saved.look.picture, $(".wall")?.naturalWidth], [first, 40]);
home.edit(false);
S.create({ name: "Two", icon: "leaf", color: "leaf", container: 0, home: structuredClone(home.saved) }); await wait(300);
const two = S.now; Spaces.change(data => ((data.home.look.picture = ""), () => {}));
await S.delete(two); await wait(300);
home.edit(true); await wait(400); document.querySelector("#sennit-message button:not(.close)").click(); await wait(300);
is("a Space that comes back has its picture file", [Spaces.get(two.id).home?.look.picture, (await pictures()).includes(first)], [first, true]);
S.switchTo(Spaces.get(two.id)); await wait(300); home.edit(false); await S.delete(S.now); await wait(300);
if (home.element.hidden) { BrowserCommands.home(); await wait(300); }
home.change(saved => Object.assign(saved.look, { mode: "picture", picture: first })); await wait(200);
if (!home.editing) { home.edit(true); await wait(200); }
await look("Like the window");

// It ends by itself
spaces.create({ name: "Lab", icon: "flask", color: "leaf", container: 0 }); await wait(500);
is("another Space ends editing", !!home.editing, false);
S.edit(spaces.now, { home: structuredClone(home.saved) }); await wait(200);
const lab = spaces.now;
home.edit(true); await wait(200); await press(card("clock").querySelector(".size"), "ArrowRight", 39);
S.switchTo(Spaces.all[0]); await wait(300);
await undo();
is("Undo works from another Space and says nothing wrong", [Spaces.get(lab.id).home.cards[0].w, document.getElementById("sennit-message")?.textContent ?? ""], [4, ""]);
S.switchTo(lab); await wait(300);
await press(named("Edit Home"), "Enter", 13);
gBrowser.selectedTab = gBrowser.addTrustedTab("http://127.0.0.1:8765/Start"); await wait(600);
is("so does another page", !!home.editing, false);
await gSennit.spaces.delete(spaces.now); await wait(400);
home.change(saved => (saved.cards.length = 1)); await wait(1800);

// The Undo on the screen belongs to its own change
home.edit(true); await wait(200);
const many = home.saved.cards.length;
home.remove(home.saved.cards.at(-1).id); await wait(200);
home.edit(false); await wait(100); home.edit(true); await wait(200);
await undo();
is("Undo still works after editing ended and began again", home.saved.cards.length, many);

// Words are never cut, and Home is never covered
home.change(saved => saved.cards.push(HomeRules.makeCard("zones", { id: "z", w: 2, h: 3, style: "day", zones: ["America/Argentina/Buenos_Aires", "Indian/Antananarivo", "Europe/London"] }))); await wait(200);
for (const [width, style] of [[1280, "day"], [1280, "digits"], [1000, "day"], [640, "day"]]) {
  await layout({ edge: "left" }, width, 800);
  home.change(saved => (saved.cards.find(c => c.id == "z").style = style)); await wait(200);
  const cities = [...document.querySelectorAll("#sennit-home .cities :is(.city, .num)")];
  is(`cities and times are whole at ${width}, ${style}`, [cities.length, cities.filter(c => c.scrollWidth > c.clientWidth || (c.matches(".num") && c.clientHeight > 24) || c.getBoundingClientRect().right > c.closest(".in").getBoundingClientRect().right + 0.5).map(c => c.textContent)], [6, []]);
  if (width == 1280) {
    const [name, time] = [".city span", ".num"].map(s => { const r = document.createRange(); r.selectNodeContents(document.querySelector(`#sennit-home .cities ${s}`)); return r.getBoundingClientRect(); });
    is("in a narrow card the time stands below its city", [Math.round(time.left - name.left), time.top >= name.bottom - 1], [0, true]);
  }
  await picture(`panel-${width}-${style}`);
  const [page, panel] = [home.scroller, home.panel].map(e => e.getBoundingClientRect());
  is(`Home can be seen beside its panel at ${width}`, page.width * page.height > 0.3 * innerWidth * page.height && (panel.top >= page.bottom - 1 || panel.left >= page.right - 1) && page.height >= 200 || [page, panel, innerWidth].map(r => r.width ? [r.x, r.y, r.width, r.height] : r), true);
}

// With fewer columns, moving changes the order
await layout({ edge: "left" }, 600, 800);
home.change(saved => (saved.cards = [["clock", { w: 4, h: 1 }], ["tasks"], ["calc"]].map(([kind, more], i) => HomeRules.makeCard(kind, { id: `n${i}`, ...more })))); await wait(200);
if (AppConstants.platform == "linux") is("there are fewer columns", $(".cards").hasAttribute("wide"), false); // The window buttons keep a window in Windows wider.
await press(named("Change Clock"), "Enter", 13); await press(named("Move down"), "Enter", 13);
is("one step down is one place later", shown(), ["tasks", "clock", "calc"]);
await press(named("Move up"), "Enter", 13);
is("and back", shown(), ["clock", "tasks", "calc"]);
$(":popover-open").hidePopover(); home.scroller.scrollTop = 0; await wait(100);
await (await drag(middle(card("tasks").querySelector("h3")), middle(card("clock").querySelector("h3"))))(); await wait(200);
is("dragging does the same", shown(), ["tasks", "clock", "calc"]);
await picture("home-few-columns");
await layout({ edge: "left" }, 1280, 800); home.edit(false);
home.change(saved => { saved.cards = [HomeRules.makeCard("clock")]; Object.assign(saved.look, { mode: "picture", picture: first }); }); await wait(500);
is("two pictures are left, and one is in use", (await pictures()).length, 2);

// Sennit stopped while it saved a picture. home-edit.after.js looks whether the rest of it is gone.
await IOUtils.writeUTF8(PathUtils.join(folder, "home-3f2a.webp.part"), "x");

// The message goes with the change it speaks of. Its Undo after an Undo would say that Home was changed since.
{ const H = gSennit.home; if (!H.editing) { H.edit(true); await wait(300); } H.alter(saved => saved.cards.pop(), "Removed a card"); await wait(200);
  const text = () => document.getElementById("sennit-message")?.textContent ?? ""; is("a removed card is spoken of", text().includes("Removed a card"), true);
  H.undoButton.click(); await wait(400); is("undone in the panel, nobody offers it again", text(), ""); H.edit(false); }
// Editing can end while the menu of a card is open, as when the keyboard goes to another Space. The menu goes too, and the keyboard is not lost.
{ const home = gSennit.home; BrowserCommands.home(); await wait(300); if (!home.editing) home.edit(true); await wait(300); const opener = document.querySelector("#sennit-home .card [data-icon=adjustments]").closest("button"); opener.click(); await until("the menu of a card opens", () => home.menu?.matches(":popover-open"));
  home.edit(false); await wait(400); is("the menu closes with the editing", [!!document.querySelector("#sennit-home .menu"), document.activeElement == home.editButton], [false, true]); }
