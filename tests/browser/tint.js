// The owner's rule of 25 December 2026: the window is one piece. Tab column, bars, Home and Sennit's screens share one ground,
// the color mixed into white or near-black. The open tab, cards, fields and menus are lifted from it. Only web pages stay out.
const { rgb, ratio } = ChromeUtils.importESModule("resource:///modules/sennit/Color.sys.mjs");
const { BLENDS } = ChromeUtils.importESModule("resource:///modules/sennit/Paint.sys.mjs");
const by = id => document.getElementById(id), style = e => getComputedStyle(e);
const color = (e, what = "backgroundColor") => style(e)[what].match(/[\d.]+/g).slice(0, 3).map(Number);
const ground = e => { const s = style(e); return [s.backgroundColor, s.backgroundImage, s.backgroundSize, s.backgroundAttachment]; };
const theme = change => { Spaces.change(data => { Object.assign(data.spaces.find(s => s.id == S.now.id), change); }); return wait(300); };
const probe = document.createElement("i"); document.documentElement.append(probe);
const token = name => { probe.style.color = `var(--sennit-color-${name})`; return color(probe, "color"); };
const menuBar = by("toolbar-menubar"); is("the menu bar is hidden at first", menuBar.hasAttribute("autohide"), true);
const tab = await open("One"); gBrowser.selectedTab = tab;
const inner = () => { const page = by("tabbrowser-tabpanels").getBoundingClientRect(), b = gBrowser.selectedBrowser.getBoundingClientRect(); return [b.left - page.left, b.top - page.top, page.right - b.right, page.bottom - b.bottom]; };
const LAYOUTS = { top: { edge: "top" }, bottom: { edge: "bottom" }, left: { edge: "left" }, right: { edge: "right" }, column: { edge: "left", address: "column" } };
const THEMES = { blue: { color: "blue", theme: {} }, none: { theme: { strength: 0 } }, strong: { theme: { colors: ["#b3261e"], strength: 88 } }, blend: { theme: { colors: BLENDS.Dawn, strength: 60, pattern: "dots" } } };
/** The same styles can still be drawn from another corner. So this looks at the pixels on both sides of every edge. */
const seams = async (name, pairs) => {
  const canvas = await capture.canvas(window, window.browsingContext, 0, 0, innerWidth, innerHeight), draw = canvas.getContext("2d");
  const at = ([x, y]) => [...draw.getImageData(Math.round(x * devicePixelRatio), Math.round(y * devicePixelRatio), 1, 1).data].slice(0, 3);
  for (const [what, a, b] of pairs) { const [p, q] = [at(a), at(b)]; const step = ratio(p, q); if (step > 1.2) bad.push(`${name}: more than a slight step at ${what}, ${p} beside ${q}`); }
};
for (const [edge, saved] of Object.entries(LAYOUTS)) for (const dark of [0, 1]) {
  Services.prefs.setIntPref("ui.systemUsesDarkTheme", dark); await layout(saved, 1280, 800); await wait(400);
  for (const [name, change] of Object.entries(THEMES)) {
    await theme(change); const at = `${edge} ${dark ? "dark" : "light"} ${name}`;
    menuBar.removeAttribute("inactive"); await wait(80);
    const parts = ["toolbar-menubar", "nav-bar", "tabbrowser-tabbox", ["top", "bottom"].includes(edge) ? "TabsToolbar" : "sidebar-container"];
    const first = ground(by("nav-bar"));
    for (const part of parts) { is(`${at}: ${part} is a part of the one ground`, ground(by(part)), first); }
    menuBar.setAttribute("inactive", "true");
    is(`${at}: no line between the bar and the page`, style(by("nav-bar")).borderBlockEndWidth == "0px" || /, 0\)/.test(style(by("nav-bar")).borderBlockEndColor), true);
    is(`${at}: the page fills its card`, inner(), [0, 0, 0, 0]);
    const frame = token("frame"), raised = token("surface"), back = tab.querySelector(".tab-background");
    is(`${at}: the open tab is lifted`, [color(back), ratio(raised, frame) >= 1.1], [raised, true]);
    for (const text of ["text", "text-muted", "danger", "warning"]) for (const on of ["frame", "surface", "hover", "frame-hover"]) {
      if (ratio(token(text), token(on)) < 4.5) bad.push(`${at}: ${text} on ${on} has ${ratio(token(text), token(on)).toFixed(2)}`);
    }
    for (const line of ["control-border", "focus-ring", "action"]) for (const on of ["frame", "surface"]) if (ratio(token(line), token(on)) < 3) bad.push(`${at}: ${line} on ${on} has ${ratio(token(line), token(on)).toFixed(2)}`);
    is(`${at}: words on the main button`, ratio(token("on-action"), token("action")) >= 4.5, true);
    if (name == "none") is(`${at}: without color it is white or near-black`, dark ? Math.max(...frame) < 40 : Math.min(...frame) == 255, true);
    if (["blue", "blend"].includes(name)) await wait(300), await picture(`tint-${edge}-${dark ? "dark" : "light"}-${name}`);
  }
}
await layout({ edge: "left" }, 1280, 800); Services.prefs.setIntPref("ui.systemUsesDarkTheme", 0); await theme(THEMES.blend); BrowserCommands.home(); await wait(700);
is("Home is the same ground", ground(by("sennit-home")), ground(by("nav-bar")));
is("its cards are lifted", color(document.querySelector("#sennit-home .card.in-solid")), token("surface")); await picture("tint-home");
await theme({ theme: { colors: BLENDS.Tide, strength: 88 } });
for (const [edge, saved] of Object.entries({ left: LAYOUTS.left, right: LAYOUTS.right, column: LAYOUTS.column })) {
  await layout(saved, 1280, 800); await wait(400);
  const c = by("sidebar-container").getBoundingClientRect(), h = by("sennit-home").getBoundingClientRect(), x = edge == "right" ? c.left : c.right;
  await seams(edge, [["the column, in the middle", [x - 4, 400], [x + 4, 400]], ["the column, below", [x - 4, 760], [x + 4, 760]], ["the bar", [700, h.top - 3], [700, h.top + 3]]]);
}
await layout({ edge: "left" }, 1280, 800); await theme(THEMES.blend); await wait(300);
gSennit.customize.open(); await wait(500); is("Customize is lifted from it", color(by("sennit-customize")), token("surface")); await picture("tint-customize"); gSennit.customize.close();
// Owner decision, 25 December 2026: tab column and top bar look the same, only Home differs, and only a little.
for (const edge of ["left", "right", "top"]) for (const dark of [0, 1]) {
  Services.prefs.setIntPref("ui.systemUsesDarkTheme", dark); await layout({ edge }, 1280, 800); await theme(THEMES.blue); if (by("sennit-home").hidden) BrowserCommands.home(); await wait(700);
  const canvas = await capture.canvas(window, window.browsingContext, 0, 0, innerWidth, innerHeight), draw = canvas.getContext("2d"), pixel = (x, y) => [...draw.getImageData(Math.round(x * devicePixelRatio), Math.round(y * devicePixelRatio), 1, 1).data].slice(0, 3);
  const h = by("sennit-home").getBoundingClientRect(), bar = pixel(h.left + h.width / 2, by("nav-bar").getBoundingClientRect().top + 2), tabs = edge == "top" ? pixel(h.right - 100, 2) : pixel(edge == "left" ? h.left / 2 : (h.right + innerWidth) / 2, 600), page = pixel(h.left + 12, 600), step = ratio(page, bar);
  is(`${edge} ${dark}: tabs and top bar are the same`, tabs, bar); is(`${edge} ${dark}: Home differs a little`, step > 1.04 && step < 1.2, true); await picture(`parts-${edge}-${dark}`);
}
Services.prefs.setIntPref("ui.systemUsesDarkTheme", 0); await layout({ edge: "left" }, 1280, 800); await theme(THEMES.blend); await wait(300);
S.openForm(); await wait(400); is("and the form of a Space", ground(by("sennit-sheet")), ground(by("nav-bar"))); await picture("tint-form"); S.closeForm();
await PanelUI.show(); await wait(500); is("the main menu is lifted", color(by("appMenu-popup").shadowRoot.querySelector("[part=content]")), token("surface")); PanelUI.hide();
openPreferences(); const settings = await until("settings open", () => gBrowser.currentURI.spec.startsWith("about:preferences") && gBrowser.selectedTab); const inside = settings.linkedBrowser.contentWindow;
await until("settings have the color of the window", () => inside.document.body && (inside.getComputedStyle(inside.document.body).backgroundColor.match(/[\d.]+/g)?.slice(0, 3).join() == token("frame").join() || inside.getComputedStyle(inside.document.documentElement).backgroundColor.match(/[\d.]+/g)?.slice(0, 3).join() == token("frame").join())); await wait(1200); await picture("tint-settings");
gBrowser.removeTab(settings); gBrowser.selectedTab = tab; await wait(300);
const spy = gBrowser.addTrustedTab(`${url("Spy")}#${encodeURIComponent("document.title = 'sees:' + getComputedStyle(document.documentElement).getPropertyValue('--sennit-color-frame')")}`);
await until("the page has looked", () => spy.label.startsWith("sees:")); is("a website sees nothing of it", spy.label, "sees:"); gBrowser.removeTab(spy);
await theme(THEMES.blue); probe.remove();

// A Windows contrast theme owns every color
window.browsingContext.forcedColorsOverride = "active"; await wait(700);
const chosen = gBrowser.selectedTab; gBrowser.selectedTab = gBrowser.tabs[0]; await wait(500);
const system = name => { const e = document.createElement("i"); e.style.cssText = `color: ${name}; forced-color-adjust: none`; document.documentElement.append(e); const c = getComputedStyle(e).color; e.remove(); return c; };
is("no color of the Space is left", [document.documentElement.hasAttribute("sennit-tint"), getComputedStyle(document.getElementById("sidebar-container")).backgroundImage], [false, "none"]);
is("the selected tab has the system's pair of colors", ["--sennit-color-selected", "--tab-selected-textcolor"].map(v => getComputedStyle(gBrowser.selectedTab).getPropertyValue(v).trim()), ["Highlight", "HighlightText"]);
document.getElementById("home-button").click(); await until("Home is over the page", () => document.getElementById("home-button").getAttribute("aria-pressed") == "true"); await wait(400);
const homeIcon = getComputedStyle(document.querySelector("#home-button > .toolbarbutton-icon"));
is("the pressed Home button too", [homeIcon.backgroundColor, homeIcon.color], ["Highlight", "HighlightText"].map(system));
await picture("contrast"); window.browsingContext.forcedColorsOverride = "none"; gBrowser.selectedTab = chosen;
