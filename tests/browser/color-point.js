// A color point that is pressed and let go again stays where it is, also when the mouse goes on over the field. (CUS-09)
await until("Spaces are ready", () => S.row);
await layout({ edge: "left" }, 1400, 900);
gSennit.customize.open();
const point = () => document.querySelector("#sennit-customize .pad button");
await until("the field of colors is there", point);
await wait(400);
const colors = () => JSON.stringify(S.now.theme);
const send = (type, x, y, more = {}) => window.synthesizeMouseEvent(type, x, y, { button: 0, inputSource: MouseEvent.MOZ_SOURCE_MOUSE, ...more }, { isDOMEventSynthesized: false });
const at = () => { const r = point().getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
const before = colors();
const [x, y] = at();
send("mousemove", x, y);
send("mousedown", x, y, { clickCount: 1 }); await wait(60);
send("mouseup", x, y, { clickCount: 1 }); await wait(200);
for (const step of [10, 25, 40]) { send("mousemove", x + step, y - step); await wait(30); }
await wait(300);
is("the color stays after the mouse was let go", colors(), before);

// Held, it follows.
const [x2, y2] = at();
send("mousemove", x2, y2);
send("mousedown", x2, y2, { clickCount: 1, buttons: 1 });
for (const step of [10, 25, 40]) { send("mousemove", x2 + step, y2 - step, { buttons: 1 }); await wait(30); }
send("mouseup", x2 + 40, y2 - 40, { clickCount: 1 });
await wait(300);
is("held, it follows the mouse", colors() != before, true);
const after = colors();
for (const step of [60, 80]) { send("mousemove", x2 + step, y2); await wait(30); }
await wait(200);
is("and stops with the button", colors(), after);
