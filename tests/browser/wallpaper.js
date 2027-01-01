// CUS-03: a picture behind the window. Whatever it shows, every word on it can be read, it lies still in all parts, and a contrast theme draws none.
const { rgb, ratio } = ChromeUtils.importESModule("resource:///modules/sennit/Color.sys.mjs"), { HomePictures } = ChromeUtils.importESModule("resource:///modules/sennit/HomePictures.sys.mjs");
await until("Spaces are ready", () => S.row); const by = id => document.getElementById(id), W = 1280, H = 800;
const file = async (draw, w = 1600, h = 900, type = "image/png") => { const c = new OffscreenCanvas(w, h); draw(c.getContext("2d"), w, h); return new File([await c.convertToBlob({ type })], "invented", { type }); };
const stripes = colors => (d, w, h) => colors.forEach((c, i) => { d.fillStyle = c; d.fillRect((i * w) / colors.length, 0, w / colors.length + 1, h); });
const PICTURES = { harsh: ["#000", "#fff", "#f00", "#0f0", "#00f", "#ff0"], night: ["#02040a", "#101c3a", "#2a3560"], snow: ["#fff", "#dfe8f0", "#b8c8d8"] };
const token = name => { const i = document.createElement("i"); document.documentElement.append(i); i.style.color = `var(--sennit-color-${name})`; const c = getComputedStyle(i).color.match(/[\d.]+/g).slice(0, 3).map(Number); i.remove(); return c; };
const pixels = async () => { const c = await capture.canvas(window, window.browsingContext, 0, 0, innerWidth, innerHeight), d = c.getContext("2d"), k = devicePixelRatio; return (x, y) => [...d.getImageData(Math.round(x * k), Math.round(y * k), 1, 1).data].slice(0, 3); };
const theme = change => { Spaces.change(data => { data.spaces.find(s => s.id == S.now.id).theme = change; }); return wait(500); };
const { keepPicture } = gSennit.controls; gBrowser.selectedTab = await open("Ash");
is("a file that is no picture is refused", await keepPicture(new File(["no"], "x.png", { type: "image/png" })), null);
const kept = {}; for (const [name, colors] of Object.entries(PICTURES)) kept[name] = await keepPicture(await file(stripes(colors)));
is("its darkest and lightest values are known", [kept.harsh.low, kept.harsh.high, kept.night.low, kept.night.high], ["#000000", "#ffffff", "#02040a", "#2a3560"]); is("and its shape", kept.harsh.wide.toFixed(2), "1.78");
const big = await keepPicture(await file(stripes(["#123456"]), 6000, 3000)), drawn = await createImageBitmap(await File.createFromFileName(HomePictures.path(big.picture))); is("a very large one is kept smaller", [drawn.width, drawn.height], [3840, 1920]);
const EDGES = { left: { edge: "left" }, right: { edge: "right" }, top: { edge: "top" }, bottom: { edge: "bottom" } };
for (const dark of [0, 1]) for (const [edge, saved] of Object.entries(EDGES)) {
  Services.prefs.setIntPref("ui.systemUsesDarkTheme", dark); await layout(saved, W, H);
  for (const [name, one] of Object.entries(kept)) for (const strength of [16, 100]) {
    if (strength == 100 && edge != "left") continue;
    await theme({ colors: ["#2560b0"], strength, ...one, show: 60 }); const at = `${edge} ${dark ? "dark" : "light"} ${name} ${strength}`; const read = await pixels();
    const bars = (edge == "left" || edge == "right" ? ["sidebar-container", "nav-bar"] : ["TabsToolbar", "nav-bar"]).map(id => by(id).getBoundingClientRect()); const seen = [];
    for (const b of bars) for (let i = 1; i < 60; i++) { const [x, y] = b.height > b.width ? [b.x + (b.width * i) / 60, b.y + b.height * 0.6] : [b.x + (b.width * i) / 60, b.y + 2]; seen.push(read(x, y)); }
    const worst = text => Math.min(...seen.map(p => ratio(token(text), p))); for (const text of ["text", "text-muted"]) if (worst(text) < 4.5) bad.push(`${at}: ${text} has ${worst(text).toFixed(2)}`);
    is(`${at}: the picture is seen`, new Set(seen.map(String)).size > 2, true);
    if (name == "harsh" && strength == 16) { // One picture through all parts: the stripe at a place is the same above and below an edge. Close to the address field it is up to 4 shades darker.
      const n = by("nav-bar").getBoundingClientRect(), t = by("tabbrowser-tabbox").getBoundingClientRect(), y1 = edge == "bottom" ? n.y + 2 : n.bottom - 3; for (const x of [t.x + 100, t.x + 400, t.right - 60]) { const [a, b] = [read(x, y1), read(x, t.bottom - 3)]; is(`${at}: whole at ${Math.round(x)}`, a.every((v, i) => Math.abs(v - b[i]) < 8), true); }
      await picture(`wall-${edge}-${dark ? "dark" : "light"}`);
    }
  }
}
Services.prefs.setIntPref("ui.systemUsesDarkTheme", 0); await layout({ edge: "left" }, W, H);
// Home, and the pages of the browser, which draw the color alone
await theme({ ...kept.snow, show: 30 }); BrowserCommands.home(); await wait(600); await picture("wall-home"); is("Home has the same ground", getComputedStyle(by("sennit-home")).backgroundImage, getComputedStyle(by("nav-bar")).backgroundImage);
// Chosen in the settings and in the form of a Space, taken out again, and Undo
openPreferences("sennitLook"); const page = await until("the settings", () => gBrowser.selectedBrowser.contentDocument?.querySelector('[data-key="wall-out"]')); const doc = page.ownerDocument; is("how much it shows is a choice", doc.querySelectorAll('[data-key^="show-"]').length, 3); await wait(600); doc.querySelector('[data-key="wall-out"]').scrollIntoView({ block: "center" }); await wait(300); is("its two buttons are equal", [...doc.querySelectorAll(".sennit-button.file, [data-key=wall-out]")].map(b => b.getBoundingClientRect().height), [32, 32]); await picture("wall-settings");
page.click(); await until("no picture", () => !S.now.theme.picture); is("nothing of it is left", ["low", "high", "wide", "show"].filter(n => n in S.now.theme), []); is("then only a picture can be chosen", [doc.querySelectorAll('[data-key^="show-"]').length, !!doc.querySelector('[data-key="wall"]')], [0, true]); doc.querySelector('[data-key="undo"]').click(); await until("back again", () => S.now.theme.picture == kept.snow.picture);
is("the pages keep the color and no file", /file:/.test(doc.defaultView.getComputedStyle(doc.documentElement).backgroundImage), false);
// A damaged file of Spaces
const { SpaceRules } = ChromeUtils.importESModule("resource:///modules/sennit/SpaceRules.sys.mjs"); const clean = t => SpaceRules.clean({ spaces: [{ id: "a", name: "A", icon: "user", color: "blue", theme: t }] }, () => "n").spaces[0].theme;
is("a path is no name", clean({ ...kept.snow, picture: "../../secret.png" }), {}); is("without its values it is not drawn, because nobody knows whether words can be read", clean({ picture: kept.snow.picture }), {}); is("a good one stays", clean({ ...kept.snow, show: 30 }), { ...kept.snow, show: 30 });
await layout({ edge: "left" }, W, H); window.browsingContext.forcedColorsOverride = "active"; await wait(500); is("a contrast theme draws none", /file:/.test(getComputedStyle(by("nav-bar")).backgroundImage), false);
