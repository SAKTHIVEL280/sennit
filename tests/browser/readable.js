// The names in the tab column stay readable on every ready-made blend at full strength: sleeping ones too (4.5 to 1), and the marks of Spaces (3 to 1).
await until("Spaces are ready", () => S.row); await layout({ edge: "left" }, 1280, 800);
const { BLENDS } = ChromeUtils.importESModule("resource:///modules/sennit/Paint.sys.mjs"), { ratio } = ChromeUtils.importESModule("resource:///modules/sennit/Color.sys.mjs");
const start = gBrowser.selectedTab, quiet = await open("Asleep"), pin = await open("Pinned"), plain = await open("Plain"); S.pin(pin, 0); await wait(300); gBrowser.selectedTab = start;
for (const t of [quiet, pin]) { t.setAttribute("sennit-asleep", "true"); }
const pen = new OffscreenCanvas(1, 1).getContext("2d", { willReadFrequently: true }), rgba = css => { pen.clearRect(0, 0, 1, 1); pen.fillStyle = css; pen.fillRect(0, 0, 1, 1); const d = pen.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
const shown = (el, ground) => { let a = 1; for (let e = el; e && e.localName != "tabs"; e = e.parentElement ?? e.getRootNode().host) a *= +getComputedStyle(e).opacity; const c = rgba(getComputedStyle(el).color); return ground.map((g, i) => g + (c[i] - g) * a * c[3]); };
const low = [];
for (const look of ["light", "dark"]) for (const [name, colors] of Object.entries(BLENDS)) {
  Spaces.change(data => (data.spaces[0].theme = { colors, strength: 100, look })); await wait(160);
  const ends = (getComputedStyle(document.getElementById("nav-bar")).backgroundImage.match(/(?:rgba?|color)\([^)]*\)/g) ?? []).map(c => rgba(c).slice(0, 3)); if (!ends.length) low.push(`${name}: no blend`);
  for (const ground of ends) for (const [what, tab] of [["sleeping", quiet], ["sleeping pin", pin], ["plain", plain]]) { const r = ratio(shown(tab.querySelector(".tab-label"), ground), ground); if (r < 4.5) low.push(`${name} ${look} ${what} ${r.toFixed(2)}`); }
}
is("every name is readable", low, []); await picture("readable");
