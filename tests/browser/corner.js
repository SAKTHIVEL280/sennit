// Owner's rule: flinging the pointer into the corner hits the X, and no button ever covers another one (docs/layouts.md).
// Firefox for Linux draws no window buttons, so they get the size they have on Windows (browser/themes/windows/browser.css).
const style = document.createElementNS("http://www.w3.org/1999/xhtml", "style");
style.textContent = `.titlebar-buttonbox { display: flex !important; appearance: none !important; }
  .titlebar-button { display: flex !important; appearance: none !important; box-sizing: border-box; width: 46px !important; min-width: 46px !important; margin: 0 !important; border-radius: 0 !important; background: rgb(200 0 0 / 0.3) !important; }
  .titlebar-button.titlebar-restore { display: none !important; }`;
if (AppConstants.platform == "linux") document.documentElement.append(style);
document.documentElement.setAttribute("customtitlebar", "true");
document.getElementById("remote-control-box").style.display = "none"; // only there in tests
const point = (x, y) => window.synthesizeMouseEvent("mousemove", x, y, { inputSource: MouseEvent.MOZ_SOURCE_MOUSE }, { isDOMEventSynthesized: false });
const rect = e => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map(Math.round); };
const inCorner = () => document.elementFromPoint(innerWidth - 1, 0)?.closest(".titlebar-close") != null;
const covered = () => {
  const all = [...document.querySelectorAll("#nav-bar :is(toolbarbutton, #urlbar-container, .titlebar-button), #TabsToolbar .titlebar-button")]
    .filter(e => e.checkVisibility({ visibilityProperty: true, opacityProperty: true }) && !e.closest("#urlbar, panel, menupopup") && !e.querySelector("toolbarbutton")).map(e => [e.id || e.className, rect(e)]).filter(([, [l, t, r, b]]) => r > l && b > t);
  const bar = rect(document.getElementById("nav-bar"));
  const hit = all.flatMap(([a, p], i) => all.slice(i + 1).filter(([, q]) => p[0] < q[2] - 1 && q[0] < p[2] - 1 && p[1] < q[3] - 1 && q[1] < p[3] - 1).map(([b]) => `${a} and ${b}`));
  return [...hit, ...all.filter(([a, r]) => r[0] < 0 || r[2] > innerWidth || (/-button$/.test(a) && (r[0] < bar[0] || r[2] > bar[2]))).map(([a]) => `${a} is cut`)];
};
/** With everything in the column the buttons come when the pointer goes into the corner. */
const go = async () => { if (gSennit.now.corner == "line") { point(640, 400); await wait(400); point(innerWidth - 1, 0); await wait(250); } };
gBrowser.selectedTab = await open("Reading");
const C = CustomizableUI, more = ["library-button", "bookmarks-menu-button", "history-panelmenu", "screenshot-button"];
const layouts = [];
for (const edge of ["left", "right", "top", "bottom"]) for (const address of ["left", "right"].includes(edge) ? ["bar", "column"] : ["bar"]) for (const bookmarks of [false, true]) layouts.push({ edge, address, bookmarks, ...(address == "column" && { buttons: bookmarks ? "strip" : "corner" }) });
const column = layouts.filter(l => l.address == "column");
const every = async (tag, some = layouts) => {
  for (const now of some) for (const width of now.address == "column" ? [200, 256] : [200]) for (const spacing of ["comfortable", "touch"]) {
    await layout({ ...now, width, spacing }, 1280, 800); await go();
    const name = `${tag}: ${Object.values(now).join(" ")} ${width} ${spacing}`;
    is(`${name}: the X is in the corner`, inCorner(), true);
    is(`${name}: nothing covers a button`, covered(), []);
    if (spacing == "comfortable" && width == 200) await picture(`corner-${tag}-${Object.values(now).join("-")}`);
  }
};
await every("first");
for (const id of more) C.addWidgetToArea(id, C.AREA_NAVBAR);
await wait(500); await every("pinned", column);
for (const id of more.slice(0, 2)) C.addWidgetToArea(id, C.AREA_FIXED_OVERFLOW_PANEL);
await wait(500); await every("in the menu", column);
for (const now of column) {
  await layout({ ...now, compact: true }, 1280, 800); gBrowser.selectedBrowser.focus(); point(640, 400); await wait(3500);
  const name = `compact: ${Object.values(now).join(" ")}`;
  is(`${name}: only the page is there`, inCorner(), false);
  point(gSennit.now.corner ? innerWidth - 1 : 640, 0); await wait(600);
  is(`${name}: the top edge brings the X`, inCorner(), true); await picture(`corner-compact-${Object.values(now).join("-")}`);
}
// Focus takes the tabs away, not the way to close the window. Seen in Windows on 26 December 2026.
for (const [now, wide] of [...layouts.filter(l => !l.bookmarks).map(l => [l, 1280]), [{ edge: "left", address: "bar" }, 620], [{ edge: "top", address: "bar" }, 620]]) {
  await layout(now, wide, 800); gSennit.focus.start({ text: "Write the methods section", what: "page", minutes: 0, sites: [] }); await wait(600); await go();
  const name = `focus: ${now.edge} ${now.address} ${wide}`;
  is(`${name}: the X is in the corner`, [inCorner(), [...document.querySelectorAll(".titlebar-close:not(#toolbar-menubar *)")].filter(e => e.checkVisibility({ visibilityProperty: true, opacityProperty: true }) && e.getBoundingClientRect().bottom > 0).length], [true, 1]);
  is(`${name}: nothing covers a button`, covered(), []); await picture(`corner-focus-${now.edge}-${now.address}-${wide}`);
  gSennit.focus.end(); await wait(300);
}
// A menu bar that is always open has the window buttons, and nobody else has them too.
const menus = document.getElementById("toolbar-menubar");
for (const now of layouts) {
  await layout(now, 1280, 800); menus.removeAttribute("autohide"); await wait(300);
  is(`menu bar: ${Object.values(now).join(" ")}: one X`, [...document.querySelectorAll(".titlebar-close")].filter(e => e.checkVisibility({ visibilityProperty: true, opacityProperty: true })).map(e => !!e.closest("#toolbar-menubar")), [true]);
  menus.setAttribute("autohide", "true"); menus.setAttribute("inactive", "true"); await wait(200);
}
