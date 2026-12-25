// Owner's rule: tab column, top bar and Home differ a little and still belong together (docs/customization.md, "Colors").
const { rgb, ratio } = ChromeUtils.importESModule("resource:///modules/sennit/Color.sys.mjs"), looks = { plain: {}, dawn: { colors: ["#f2a97e", "#e58bb5", "#a99be0"], strength: 60 }, strong: { colors: ["#1d9a88"], strength: 80, pattern: "dots" }, gray: { colors: ["#6b7280"], strength: 4 } };
const page = document.createElement("canvas"), pen = page.getContext("2d", { willReadFrequently: true });
const at = async (x, y) => { const image = await browsingContext.currentWindowGlobal.drawSnapshot(new DOMRect(x, y, 1, 1), 1, "white"); page.width = page.height = 1; pen.drawImage(image, 0, 0); return [...pen.getImageData(0, 0, 1, 1).data.slice(0, 3)]; };
await open("Reading");
for (const [name, theme] of Object.entries(looks)) for (const look of ["light", "dark"]) {
  S.edit(S.now, { theme: { ...theme, look } }); await layout({ edge: "left", address: "bar" }, 1280, 800); if (!gSennit.home.isOpen) document.getElementById("home-button").click(); await wait(600);
  await picture(`zones-${name}-${look}`);
  { const card = [...document.querySelectorAll("#sennit-home .card")].find(c => /Notes/.test(c.textContent)); const r = card?.getBoundingClientRect() ?? { x: 700, y: 400, width: 100, height: 100 }; const inside = await at(r.x + r.width / 2, r.bottom - 40), beside = await at(r.right + 8, r.bottom - 40); is(`${name} ${look}: a card can be seen on Home (${ratio(inside, beside).toFixed(2)})`, ratio(inside, beside) > 1.08, true); }
  if (name == "plain" || name == "gray") { const [column, bar, home] = [await at(120, 500), await at(1150, 3), await at(700, 700)]; const [a, b] = [ratio(column, bar), ratio(column, home)]; is(`${name} ${look}: column and bar alike, Home a little different (${a.toFixed(3)}, ${b.toFixed(3)})`, a == 1 && b > 1.04 && b < 1.12, true); }
}
await layout({ edge: "left", address: "column" }, 1280, 800); await wait(400); await picture("zones-column"); await layout({ edge: "top" }, 1280, 800); await wait(400); await picture("zones-top");
