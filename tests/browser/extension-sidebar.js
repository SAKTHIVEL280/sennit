// The sidebar of an extension is a part of the window beside the page, not a card floating on it. Sennit's own side panel and it take turns.
const { AddonManager } = ChromeUtils.importESModule("resource://gre/modules/AddonManager.sys.mjs");
const folder = await IOUtils.createUniqueDirectory(PathUtils.tempDir, "sennit-sidebar"); await IOUtils.writeJSON(PathUtils.join(folder, "manifest.json"), { manifest_version: 2, name: "Trial sidebar", version: "1", browser_specific_settings: { gecko: { id: "sidebar@trial.invalid" } }, sidebar_action: { default_panel: "side.html", default_title: "Trial sidebar", open_at_install: false } }); await IOUtils.writeUTF8(PathUtils.join(folder, "side.html"), "<!doctype html><p>Beside the page"); const file = Cc["@mozilla.org/file/local;1"].createInstance(Ci.nsIFile); file.initWithPath(folder); const addon = await AddonManager.installTemporaryAddon(file);
await open("Oak"); const own = () => [...SidebarController.sidebars.keys()].find(id => id.startsWith("sidebar_trial")), box = e => e.getBoundingClientRect(); await until("it is known", own);
for (const saved of [{ edge: "left" }, { edge: "right" }, { edge: "top" }, { edge: "left", address: "column" }]) {
  const name = Object.values(saved).join(" ");
  await layout(saved, 1280, 800); await SidebarController.show(own()); await wait(700);
  const panel = document.getElementById("sidebar"), page = box(document.getElementById("tabbrowser-tabbox")), its = box(panel);
  const between = its.left < page.left ? [its.right, page.left] : [page.right, its.left];
  is(`${name}: no strip beside it, above or below`, [between[1] - between[0], its.top - page.top, its.bottom - page.bottom].map(n => Math.abs(n) <= 1), [true, true, true]);
  is(`${name}: square corners`, getComputedStyle(panel).borderRadius, "0px");
  is(`${name}: its edge can be dragged`, document.elementFromPoint((between[0] + between[1]) / 2 + 1, its.top + 200).id, "sidebar-splitter");
  await picture(`flat-${name}`); SidebarController.hide(); await wait(200);
}
const panel = () => document.getElementById("sennit-panel"); await SidebarController.show(own()); await wait(300); await gSennit.panel.open("notes"); await wait(400); is("Sennit's panel takes its place", [SidebarController.isOpen, !!panel()], [false, true]); await SidebarController.show(own()); await wait(400); is("and the other way round", [SidebarController.isOpen, panel()], [true, null]);
SidebarController.hide(); await addon.uninstall(); await IOUtils.remove(folder, { recursive: true });
