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
