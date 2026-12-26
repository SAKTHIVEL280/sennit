// Firefox's reader, zoom and PDF viewer work in every layout (DLY-05), and their buttons never push the site out of the address field.
const LOOKS = { left: { edge: "left", address: "bar" }, right: { edge: "right", address: "bar" }, column: { edge: "left", address: "column" }, top: { edge: "top", address: "bar" }, bottom: { edge: "bottom", address: "bar" }, hidden: { edge: "left", address: "bar", compact: true } };
const LONG = "Sixteen plots of four square meters lie along the slope, and each of them is counted in the first and in the last week of the month by two people who do not see each other’s numbers. ".repeat(4);
const page = `document.body.innerHTML = "<article><h1>Counting plots</h1>" + ("<p>" + ${JSON.stringify(LONG)} + "</p>").repeat(6) + "</article>"; document.title = "Counting plots"; onclick = () => document.title = "Wide " + Math.round(innerWidth * devicePixelRatio)`;
const file = PathUtils.join(PathUtils.tempDir, "sennit-plots.pdf"); await IOUtils.writeUTF8(file, "%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 400 300]>>endobj\ntrailer<</Root 1 0 R>>");
const by = id => document.getElementById(id), box = e => e.getBoundingClientRect(), field = () => box(by("urlbar"));
const mouse = async (types, x, y) => { for (const type of types) window.synthesizeMouseEvent(type, x, y, { button: 0, clickCount: type == "mousemove" ? 0 : 1, inputSource: MouseEvent.MOZ_SOURCE_MOUSE }, { isDOMEventSynthesized: false }); await wait(400); };
const point = () => mouse(["mousemove"], field().left + 60, field().top + field().height / 2), click = (x, y) => mouse(["mousemove", "mousedown", "mouseup"], x, y);
/** Whole inside the field, and nothing lies over it. */
const free = id => { const e = by(id), r = box(e), f = field(); return !!r.width && r.left >= f.left && r.right <= f.right && e.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)); };
const article = async () => { const tab = gBrowser.addTrustedTab(`${url("article")}#${encodeURIComponent(page)}`); gBrowser.selectedTab = tab; await until("the page can be read in the reader", () => tab.linkedBrowser.isArticle); tab.linkedBrowser.focus(); await wait(500); return tab; };
by("remote-control-box").style.display = "none"; // Only a browser under test has this robot.
for (const [name, change] of Object.entries(LOOKS)) {
  await layout({ compact: false, width: 256, ...change }, 1280, 800); const tab = await article(), show = async () => { if (name == "hidden") { gURLBar.focus(); await wait(700); } await point(); };
  FullZoom.enlarge(); await wait(300); FullZoom.enlarge(); await until(`${name}: zoomed`, () => Math.round(ZoomManager.zoom * 100) == 120); await wait(500); const b = box(tab.linkedBrowser);
  await click(b.right - 40, b.bottom - 40); await until(`${name}: the zoomed page fills its frame`, () => Math.abs(+tab.label.split(" ")[1] - b.width * window.devicePixelRatio) <= 2);
  await show(); is(`${name}: the zoom stands in the field`, [free("urlbar-zoom-button"), by("urlbar-zoom-button").getAttribute("label")], [true, "120%"]); const z = box(by("urlbar-zoom-button"));
  await click(z.left + z.width / 2, z.top + z.height / 2); await until(`${name}: a click on it takes the zoom back`, () => ZoomManager.zoom == 1); await wait(500);
  await show(); is(`${name}: the reader stands in the field`, free("reader-mode-button"), true); const r = box(by("reader-mode-button"));
  await click(r.left + r.width / 2, r.top + r.height / 2); await until(`${name}: a click opens the reader`, () => gBrowser.currentURI.spec.startsWith("about:reader")); await wait(600); await picture(`tools-${name}-reader`);
  const pdf = gBrowser.addTrustedTab(PathUtils.toFileURI(file)); gBrowser.selectedTab = pdf; await until(`${name}: a PDF opens in the viewer`, () => pdf.linkedBrowser.contentPrincipal?.originNoSuffix == "resource://pdf.js"); gBrowser.removeTab(pdf); gBrowser.removeTab(tab); await wait(300);
}
for (const width of [200, 228, 256, 360]) {
  await layout({ edge: "left", address: "column", compact: false, width }, 1280, 800); const tab = await article(); FullZoom.enlarge(); await wait(600); by("picture-in-picture-button").hidden = false; await point(); await wait(300);
  const words = Math.round(box(gURLBar.inputField).width); is(`${width}: the site keeps its room`, words >= 72, true); is(`${width}: nothing lies outside the field`, [...by("page-action-buttons").children].filter(e => { const r = box(e), f = field(); return r.width && r.top < f.bottom && r.bottom > f.top && (r.left < f.left || r.right > f.right); }).map(e => e.id), []);
  if (width == 200) { const star = by("star-button-box"); star.setAttribute("tabindex", "-1"); star.focus(); await wait(300); is("200: the star waits, and the keyboard brings it", free("star-button-box"), true); await picture("tools-column-star"); star.removeAttribute("tabindex"); tab.linkedBrowser.focus(); await mouse(["mousemove"], 700, 500); await point(); is("200: later the reader is back", free("reader-mode-button"), true); }
  if (width == 360) is("360: with room, all of them are there", ["reader-mode-button", "picture-in-picture-button", "urlbar-zoom-button", "sennit-copy-address", "star-button-box"].filter(id => !free(id)), []);
  await picture(`tools-column-${width}`); by("picture-in-picture-button").hidden = true; await FullZoom.reset(); gBrowser.removeTab(tab); await wait(300);
}
await IOUtils.remove(file);
