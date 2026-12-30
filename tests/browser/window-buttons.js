// LAY-09, LAY-10: while the window buttons are away, Windows no longer looks for them on the page. That it takes the stand-ins is
// measured in Windows only (tests/windows/window-buttons.ps1).
// Firefox for Linux draws no window buttons, so they get the size they have on Windows (browser/themes/windows/browser.css).
const style = document.createElementNS("http://www.w3.org/1999/xhtml", "style");
style.textContent = `.titlebar-buttonbox { display: flex !important; appearance: none !important; }
  .titlebar-button { display: flex !important; appearance: none !important; box-sizing: border-box; width: 46px !important; min-width: 46px !important; margin: 0 !important; border-radius: 0 !important; }
  .titlebar-button.titlebar-restore { display: none !important; }`;
if (AppConstants.platform == "linux") document.documentElement.append(style); document.documentElement.setAttribute("customtitlebar", "true"); document.getElementById("remote-control-box").style.display = "none"; // only there in tests
const point = (x, y) => window.synthesizeMouseEvent("mousemove", x, y, { inputSource: MouseEvent.MOZ_SOURCE_MOUSE }, { isDOMEventSynthesized: false });
const box = e => e.getBoundingClientRect(), W = () => innerWidth;
const away = () => { gBrowser.selectedBrowser.focus(); point(500, 400); return wait(700); };
gBrowser.selectedTab = await open("Reading"); const column = { edge: "left", address: "column" };
// Windows keeps the last place of each window button. While they are away, stand-ins of one pixel have it (theme.css).
const standIns = () => [...document.querySelectorAll("#sennit-away > i")].filter(e => e.checkVisibility()).map(e => { const r = box(e); return [W() - r.right, r.top, r.width, r.height]; });
const three = [[0, 0, 1, 1], [0, 0, 1, 1], [0, 0, 1, 1]];
const real = () => [...document.querySelectorAll(".titlebar-close:not(#toolbar-menubar *)")].filter(e => e.checkVisibility({ visibilityProperty: true }) && box(e).height).length;
for (const [name, how, spot] of [["corner", column, [W() - 1, 0]], ["compact column", { ...column, buttons: "strip", compact: true }, [640, 0]], ["compact bar", { edge: "left", compact: true }, [640, 0]], ["compact top", { edge: "top", compact: true }, [640, 0]], ["compact top, tabs", { edge: "top", compact: true, hide: "tabs" }, [640, 0]], ["compact bottom", { edge: "bottom", compact: true }, [640, 0]]]) {
  await layout(how, 1280, 800); await away(); await wait(1200); is(`${name}: stand-ins while they are away`, [standIns(), real()], [three, 0]);
  point(...spot); await wait(600); is(`${name}: the real ones when they are there`, [standIns(), real()], [[], 1]);
}
for (const how of [{ edge: "left" }, { edge: "top" }, { ...column, buttons: "strip" }, { ...column, spacing: "touch" }]) { await layout(how, 1280, 800); await away(); is(`${JSON.stringify(how)}: no stand-ins`, [standIns(), real()], [[], 1]); }

