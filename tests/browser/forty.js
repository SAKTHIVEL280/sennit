// SPC-12: with 40 Spaces every one is reachable by pointer and keyboard, and names appear on hover and focus
await until("Spaces are ready", () => S.row);
for (let i = 1; i < 40; i++) S.create({ name: `Client ${i}`, icon: "home", color: "blue" });
document.getElementById("sennit-message")?.remove(); S.switchTo(Spaces.all[0]); await wait(400);
const key = name => document.activeElement.dispatchEvent(new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true }));
const named = b => b.getAttribute("aria-label") || b.title || b.textContent;
for (const [edge, forward] of [["left", "ArrowRight"], ["right", "ArrowRight"]]) {
  await layout({ edge, width: 240 }, 1000, 700); const icons = () => [...S.dock.querySelectorAll(".sennit-space")]; is(`${edge}: all are there`, icons().length, 40);
  icons()[0].focus(); const met = [], unseen = [];
  for (let i = 0; i < 40; i++) { await wait(30); const at = document.activeElement, a = at.getBoundingClientRect(), b = S.dock.getBoundingClientRect(); met.push(named(at)); if (a.left < b.left - 1 || a.right > b.right + 1) unseen.push(named(at)); key(forward); }
  is(`${edge}: the arrow key meets each one once`, new Set(met).size, 40); is(`${edge}: and each is in view`, unseen, []); is(`${edge}: each has its name`, met.filter(n => !/^(Personal|Client \d+)/.test(n)), []);
}
icons40: { const icons = [...S.dock.querySelectorAll(".sennit-space")]; icons[37].focus(); await wait(100); await picture("forty"); icons[37].click(); await wait(500); is("a press opens it", S.now.name, "Client 37"); }
// The row keeps its place when it is drawn anew, so the icon someone pressed stays under the pointer.
{ await layout({ edge: "left", width: 256 }, 1000, 700); const icon = n => S.dock.querySelectorAll(".sennit-space")[n], x = n => Math.round(icon(n).getBoundingClientRect().left);
  for (const place of ["middle", "end"]) {
    S.switchTo(Spaces.all[place == "end" ? 39 : 0]); S.dock.scrollLeft = place == "end" ? 9999 : 20 * 24; await wait(300);
    const box = S.dock.getBoundingClientRect(), at = [...S.dock.children].findIndex(b => b.getBoundingClientRect().left >= box.left) + 1, before = x(at); icon(at).click(); await wait(500);
    is(`${place}: the pressed icon is the Space`, S.now.name, `Client ${at}`); is(`${place}: and stays where it is`, x(at), before);
  }
  S.dock.scrollLeft = 0;
  const box = S.dock.getBoundingClientRect(), left = S.dock.scrollLeft; window.windowUtils.sendWheelEvent(box.left + 40, box.top + 10, 0, 3, 0, WheelEvent.DOM_DELTA_LINE, 0, 0, 3, 0); await wait(600);
  is("the wheel moves the row", S.dock.scrollLeft > left, true); }
// The current Space among many: its fill fills its place exactly, and the ring of the keyboard shows on it.
{ S.switchTo(Spaces.all[3]); await wait(400); const on = S.dock.querySelector(".on"), a = on.getBoundingClientRect(), b = on.querySelector(".sennit-tile").getBoundingClientRect();
  is("the fill stands in the middle of its place", [b.left - a.left, a.right - b.right].map(v => Math.round(v * 2) / 2), [0, 0]);
  const calm = getComputedStyle(on.querySelector(".sennit-tile")).boxShadow; Services.focus.setFocus(on, Services.focus.FLAG_BYKEY); await wait(300); await picture("ring");
  is("the ring can be told from the fill", getComputedStyle(on.querySelector(".sennit-tile")).boxShadow != calm, true); }
// The name shows for the keyboard too, not only under the mouse. It goes when the keyboard leaves.
{ const tip = () => document.getElementById("sennit-space-tip"), shows = () => (tip()?.state == "open" ? tip().label : ""), icons = [...S.dock.querySelectorAll(".sennit-space")];
  Services.focus.setFocus(icons[5], Services.focus.FLAG_BYKEY); await wait(500); is("the name of the icon with the keyboard shows", shows(), icons[5].title); await picture("name");
  key("ArrowRight"); await wait(500); is("and follows the arrow keys", shows(), icons[6].title);
  gBrowser.selectedBrowser.focus(); await wait(500); is("and goes with the keyboard", shows(), "");
  Services.focus.setFocus(icons[5], Services.focus.FLAG_BYMOUSE); await wait(500); is("a click shows none", shows(), ""); gBrowser.selectedBrowser.focus(); await wait(200); }
