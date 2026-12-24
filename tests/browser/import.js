// CUS-10: every way to bring data from another browser opens the same window, over the section it belongs to.
const { MigrationUtils } = ChromeUtils.importESModule("resource:///modules/MigrationUtils.sys.mjs");
await layout({ bookmarks: true }, 1280, 800);
is("the test sees no browser of this computer", Services.dirsvc.get("Home", Ci.nsIFile).path.endsWith("-home"), true);
const page = () => gBrowser.contentDocument, dialog = () => page()?.getElementById("migrationWizardDialog");
const look = async from => {
  await until(`${from}: Settings opens`, () => gBrowser.currentURI.spec.startsWith("about:preferences") && page()?.querySelector(".sennit-pane"));
  await until(`${from}: the import opens`, () => dialog()?.open); await wait(600);
  const r = dialog().getBoundingClientRect(), own = gBrowser.contentWindow;
  is(`${from}: over Your data`, [...page().querySelectorAll(".sennit-pane")].filter(p => !p.hidden).map(p => p.querySelector("h1").textContent), ["Your data"]);
  is(`${from}: whole and in the middle`, [r.width > 300 && r.height > 150, Math.abs(r.left + r.right - own.innerWidth) <= 20], [true, true]); await picture(`import-${from}`);
  dialog().close(); await wait(200);
};
MigrationUtils.showMigrationWizard(window, { entrypoint: MigrationUtils.MIGRATION_ENTRYPOINTS.BOOKMARKS_TOOLBAR }); await look("bar");
[...page().querySelectorAll("button, moz-button")].find(b => b.textContent == "Import from another browser").click(); await look("settings");

// Without a key for Google's list there are no warnings, so no switch may promise them.
openPreferences("privacy"); const said = await until("Settings says what is missing", () => page().querySelector("#sennitNoWarnings")); await wait(600);
is("in plain words", [said.message, said.checkVisibility(), !!page().querySelector("#enableSafeBrowsing, #blockDownloads")], ["Sennit does not warn about dangerous websites and downloads yet. Check the address before you enter a password.", true, false]);
const group = said.closest("moz-fieldset");
is("and nothing beside it says otherwise", [group.label, group.description || ""], ["Dangerous websites and downloads", ""]);
is("no card about Firefox's updates", !!page().querySelector("security-privacy-card"), false);
said.scrollIntoView({ block: "center" }); await wait(300); await picture("no-warnings");

// Commands that lead to a section of Firefox's that Sennit took out show the first section and never an empty page.
const at = () => [...page().querySelectorAll(".sennit-pane")].filter(p => !p.hidden).map(p => p.querySelector("h1").textContent).join();
for (const name of ["sync", "general", "paneSync", "ai", "appearance", "no-such-section"]) {
  gBrowser.removeTab(gBrowser.selectedTab); openPreferences(name); await until(`${name}: Settings opens`, () => gBrowser.currentURI.spec.startsWith("about:preferences") && page()?.querySelector(".sennit-pane")); await wait(500); is(`${name} opens Look`, at(), "Look");
  if (name == "sync") { openPreferences("search"); await wait(500); is("Firefox's own sections still open", at(), ""); openPreferences("sync"); await wait(500); is("also from another section", at(), "Look"); }
}
