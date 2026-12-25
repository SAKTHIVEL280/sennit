// The list of downloads looks as the Downloads page does: Sennit's colors, corners and text, at every state of a file.
const { Downloads } = ChromeUtils.importESModule("resource://gre/modules/Downloads.sys.mjs"); const list = await Downloads.getList(Downloads.PUBLIC);
const folder = await IOUtils.createUniqueDirectory(PathUtils.tempDir, "sennit-files"), made = [];
const add = async (source, name) => { const d = await Downloads.createDownload({ source, target: PathUtils.join(folder, name) }); await list.add(d); made.push(d); return d; };
const token = (name, property = "color") => { const e = document.createElement("i"); e.style[property] = `var(${name})`; document.body.append(e); const v = getComputedStyle(e)[property]; e.remove(); return v; };
const panel = () => document.getElementById("downloadsPanel"), css = (q, part) => getComputedStyle(panel().querySelector(q), part);
try {
  await layout({ edge: "left", address: "bar", width: 240, compact: false }, 1280, 800); const tab = await open("Reading"); gBrowser.selectedTab = tab;
  for (const n of ["Trial notes.txt", "Quarterly harvest report of the northern fields, final version with corrections.pdf"]) await (await add(url("Reading"), n)).start();
  const slow = await add("http://127.0.0.1:8765/slow", "Large film.mp4"); slow.start().catch(() => {}); await (await add("http://127.0.0.1:1/x", "Broken.pdf")).start().catch(() => {});
  DownloadsPanel.showPanel(); await until("the list opens", () => panel().state == "open"); await until("four rows", () => panel().querySelectorAll("richlistitem").length == 4); await wait(500);
  const bar = [...panel().querySelectorAll(".downloadProgress")].find(e => e.checkVisibility()); is("a file on its way has a bar", !!bar, true);
  const filled = getComputedStyle(bar, "::-moz-progress-bar"); is("in the Space's color", filled.backgroundColor, token("--sennit-color-action"));
  is("the picture in the bar too", token("--toolbarbutton-icon-fill-attention"), token("--sennit-color-action"));
  is("quiet words are as quiet as everywhere", [css(".downloadDetails").color, css(".downloadDetails").opacity, css(".downloadDetails").fontSize], [token("--sennit-color-text-muted"), "1", token("--sennit-text-body", "fontSize")]);
  const radius = token("--sennit-radius-control", "borderTopLeftRadius"); is("round corners as every control", ["richlistitem", ".downloadMainArea", ".downloadButton", ".downloadsPanelFooterButton"].map(q => css(q).borderTopLeftRadius), Array(4).fill(radius));
  const right = e => Math.round(e.getBoundingClientRect().right), rows = [...panel().querySelectorAll("richlistitem")]; is("the buttons stand under each other", new Set(rows.map(r => right(r.querySelector(".downloadButton")))).size, 1);
  const left = e => Math.round(e.getBoundingClientRect().left); is("the words below begin where the pictures do", left(panel().querySelector(".downloadsPanelFooterButton .toolbarbutton-text, .downloadsPanelFooterButton")) >= left(rows[0]), true);
  const page = gBrowser.addTrustedTab("about:downloads"); gBrowser.selectedTab = page; await wait(1200); const far = page.linkedBrowser.contentDocument, onPage = [...far.querySelectorAll(".downloadProgress")].find(e => e.checkVisibility());
  const moves = () => [getComputedStyle(bar, "::-moz-progress-bar").animationName, onPage && far.defaultView.getComputedStyle(onPage, "::-moz-progress-bar").animationName];
  Services.prefs.setIntPref("ui.prefersReducedMotion", 0); await wait(500); is("a bar without an end moves", moves(), ["downloadProgressSlideX", "downloadProgressSlideX"]); Services.prefs.setIntPref("ui.prefersReducedMotion", 1); await wait(500);
  is("and stands still with less motion", moves(), ["none", "none"]); Services.prefs.clearUserPref("ui.prefersReducedMotion"); gBrowser.removeTab(page); gBrowser.selectedTab = tab; DownloadsPanel.showPanel(); await until("it opens again", () => panel().state == "open");
  await until("the list wakes up", () => !document.getElementById("downloadsListBox").hasAttribute("disabled")); await tidyPicture("downloads-list");
  Services.prefs.setIntPref("ui.systemUsesDarkTheme", 1); await wait(800); await tidyPicture("downloads-list-dark"); Services.prefs.clearUserPref("ui.systemUsesDarkTheme");
} finally { panel()?.hidePopup(); for (const d of made) { await list.remove(d); await d.finalize(true).catch(() => {}); } await IOUtils.remove(folder, { recursive: true, ignoreAbsent: true }); }
/** Pictures of a window leave popups out, so for one the list stands in the page, in a box with the name of its panel. */
async function tidyPicture(name) { const real = panel(), main = document.getElementById("downloadsPanel-mainView"), shape = main.getBoundingClientRect(), back = main.parentNode, box = document.createXULElement("vbox"); for (const { name: n, value } of real.attributes) if (n.startsWith("has")) box.setAttribute(n, value); box.style.cssText = `position:fixed;z-index:99999;left:300px;top:80px;width:${shape.width}px;height:${shape.height}px;background:var(--sennit-color-surface);border-radius:var(--sennit-radius-card);box-shadow:var(--sennit-shadow-raised)`; real.id = "zz"; box.id = "downloadsPanel"; real.after(box); box.append(main); await wait(300); await picture(name); back.append(main); box.remove(); real.id = "downloadsPanel"; }
