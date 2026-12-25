// The owner's rule: the top bar matches the theme. Toolbar, selected tab and Home share one color of the Space.
const { rgb, ratio } = ChromeUtils.importESModule("resource:///modules/sennit/Color.sys.mjs");
const color = (e, what = "backgroundColor") => getComputedStyle(e)[what].match(/[\d.]+/g).slice(0, 3).map(Number);
const colorful = c => Math.max(...c) - Math.min(...c);
const menuBar = document.getElementById("toolbar-menubar"); is("the menu bar is hidden at first", menuBar.hasAttribute("autohide"), true);
const tab = await open("One"); gBrowser.selectedTab = tab;
for (const edge of ["top", "left"]) for (const dark of [0, 1]) {
  Services.prefs.setIntPref("ui.systemUsesDarkTheme", dark); await layout({ edge }); await wait(500);
  for (const mark of ["blue", "violet", "leaf", "rose"]) {
    Spaces.change(data => { data.spaces.find(s => s.id == S.now.id).color = mark; }); await wait(250);
    const name = `${edge} ${dark ? "dark" : "light"} ${mark}`, bar = document.getElementById("nav-bar"), back = tab.querySelector(".tab-background");
    is(`${name}: the bar has the Space's color`, colorful(color(bar)) > 6 || color(bar), true);
    is(`${name}: the tab is one piece with it`, color(back), color(bar));
    if (dark) is(`${name}: the open tab stands out`, ratio(color(bar), color(document.getElementById(edge == "top" ? "TabsToolbar" : "sidebar-container"))) >= 1.25, true);
    is(`${name}: text can be read`, [ratio(color(bar, "color"), color(bar)) >= 4.5, ratio(color(tab.querySelector(".tab-label"), "color"), color(back)) >= 4.5], [true, true]);
    menuBar.removeAttribute("inactive"); await wait(100);
    const strip = document.getElementById(edge == "top" ? "TabsToolbar" : "sidebar-container"), look = e => { const s = getComputedStyle(e); return [s.backgroundColor, s.backgroundImage, s.color]; };
    is(`${name}: the menu bar after Alt is a part of the strip`, look(menuBar), look(strip));
    if (mark == "violet") await picture(`tint-menu-${edge}-${dark ? "dark" : "light"}`);
    menuBar.setAttribute("inactive", "true"); await wait(50);
    if (mark == "violet") await picture(`tint-${edge}-${dark ? "dark" : "light"}`);
  }
}
BrowserCommands.openTab(); await wait(700);
is("Home too", color(document.getElementById("sennit-home")), color(document.getElementById("nav-bar")));
await picture("tint-home");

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
