// A click on a link of a page downloads a file, and the list opens under its button, also in the column and in compact mode.
const { Downloads } = ChromeUtils.importESModule("resource://gre/modules/Downloads.sys.mjs");
const folder = await IOUtils.createUniqueDirectory(PathUtils.tempDir, "sennit-files");
Services.prefs.setIntPref("browser.download.folderList", 2); Services.prefs.setStringPref("browser.download.dir", folder); Services.prefs.setBoolPref("browser.download.useDownloadDir", true);
const make = name => `${url(name)}#${encodeURIComponent(`document.body.innerHTML = '<a id="a" style="position:fixed;inset:0;font-size:40px" download="${name}.txt">Get it</a>'; a.href = URL.createObjectURL(new Blob(["Invented notes"], { type: "text/plain" }))`)}`;
const clickPage = win => { const r = win.gBrowser.selectedBrowser.getBoundingClientRect(); for (const type of ["mousemove", "mousedown", "mouseup"]) win.synthesizeMouseEvent(type, r.x + r.width / 2, r.y + r.height / 2, { button: 0, clickCount: 1, inputSource: MouseEvent.MOZ_SOURCE_MOUSE }, { isDOMEventSynthesized: false }); };
const get = async (win, name, kind) => {
  const doc = win.document, panel = () => doc.getElementById("downloadsPanel");
  const tab = win.gBrowser.addTrustedTab(make(name)); win.gBrowser.selectedTab = tab; await until(`${name} loads`, () => tab.label == name); await wait(600);
  clickPage(win); const list = await Downloads.getList(kind);
  await until(`${name}: the file arrives`, async () => (await list.getAll()).some(d => d.succeeded && d.target.path.endsWith(`${name}.txt`)));
  is(`${name}: whole`, await IOUtils.readUTF8(PathUtils.join(folder, `${name}.txt`)), "Invented notes");
  await until(`${name}: the list opens by itself`, () => panel()?.state == "open"); await wait(500);
  is(`${name}: and names the file`, doc.getElementById("downloadsListBox").textContent.includes(name) || [...doc.querySelectorAll("#downloadsListBox .downloadTarget")].map(e => e.value).join().includes(name), true);
  const button = doc.getElementById("downloads-button"), from = button.checkVisibility() ? button : doc.getElementById("nav-bar-overflow-button"), a = from.getBoundingClientRect(), p = panel().getOuterScreenRect(), x = win.mozInnerScreenX + a.left + a.width / 2;
  is(`${name}: under its button`, [a.left >= 0 && a.right <= win.innerWidth, p.left <= x && p.right >= x], [true, true]);
  if (win == window) await picture(`file-${name.split(" ")[0]}`); panel().hidePopup(); await wait(500);
};
try {
  for (const [name, how] of Object.entries({ "Bar notes": { edge: "left", address: "bar", compact: false }, "Wide notes": { edge: "left", address: "column", width: 320, compact: false }, "Narrow notes": { edge: "left", address: "column", width: 200, compact: false }, "Hidden notes": { edge: "left", address: "column", width: 260, compact: true, hide: "both" } })) { await layout(how, 1280, 800); await get(window, name, Downloads.PUBLIC); }
  await wait(900); is("the hidden column goes away again", gSennit.isShown("tabs"), false);
  // A private window keeps its own list
  await layout({ edge: "left", address: "column", width: 320, compact: false }, 1280, 800);
  const secret = OpenBrowserWindow({ private: true }); await until("a private window", () => secret.gBrowserInit?.delayedStartupFinished && secret.gSennit); await wait(1200);
  await get(secret, "Quiet notes", Downloads.PRIVATE); is("it is not in the list of the others", (await (await Downloads.getList(Downloads.PUBLIC)).getAll()).some(d => d.target.path.includes("Quiet")), false);
  secret.close(); await wait(500);
} finally { for (const pref of ["folderList", "dir", "useDownloadDir"]) Services.prefs.clearUserPref(`browser.download.${pref}`); await IOUtils.remove(folder, { recursive: true }); }
