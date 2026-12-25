// "Sleeping tabs" in docs/product.md: an unused tab gives its memory back, a busy one never does.
const { Sleep } = ChromeUtils.importESModule("resource:///modules/sennit/Sleep.sys.mjs");
const HOUR = 60 * 60 * 1000;
const later = Date.now() + 3 * HOUR;
const asleep = tab => !tab.linkedPanel;
const doing = async (name, code) => {
  const tab = gBrowser.addTrustedTab(`${url(name)}#${encodeURIComponent(code)}`);
  await until(`${name} opens`, () => tab.label == name);
  return tab;
};

const plain = await open("Plain");
gBrowser.selectedTab = plain;
gBrowser.removeTab(gBrowser.tabs[0]);
const other = await open("Other");
const muted = await open("Kept by the person");
const busy = {};
for (const [name, code] of Object.entries({
  "typed text": "document.body.append(Object.assign(document.createElement('textarea'), { value: 'My essay' }))",
  "typed text in a component":
    "const at = document.createElement('div'); document.body.append(at); at.attachShadow({ mode: 'closed' }).append(Object.assign(document.createElement('input'), { value: 'Oak' }))",
  "a rich text editor": "document.body.innerHTML = '<div contenteditable>My essay</div>'",
  "a leave warning": "addEventListener('beforeunload', e => e.preventDefault())",
  "an upload": "fetch('/slow', { method: 'POST', body: 'x'.repeat(9999) })",
  "a live connection": "new EventSource('/slow')",
  "a worker": "window.w = new Worker(URL.createObjectURL(new Blob(['setInterval(() => {}, 1000)'])))",
  "a call": "window.p = new RTCPeerConnection(); p.createDataChannel('x'); p.createOffer().then(o => p.setLocalDescription(o))",
  "typed text in a frame":
    "document.body.append(Object.assign(document.createElement('iframe'), { src: 'http://localhost:8765/Frame?teal#' + encodeURIComponent(`document.body.append(Object.assign(document.createElement('input'), { value: 'Oak' }))`) }))",
})) {
  busy[name] = await doing(name, code);
}
busy.location = await open("location");
gBrowser.updateBrowserSharing(busy.location.linkedBrowser, { geo: true });
const used = await open("In use");
gBrowser.selectedTab = used;
await wait(1500); // the pages finish loading

await Sleep.check(Date.now());
is("nothing sleeps early", gBrowser.tabs.filter(asleep).map(t => t.label), []);

Services.prefs.setIntPref("sennit.sleep.minutes", 0);
await Sleep.check(later);
is("nothing sleeps when it is turned off", gBrowser.tabs.filter(asleep).map(t => t.label), []);
Services.prefs.clearUserPref("sennit.sleep.minutes");

const menu = document.getElementById("tabContextMenu");
const awake = document.getElementById("sennit-keep-awake");
const openMenu = async tab => {
  tab.scrollIntoView({ block: "center", behavior: "instant" });
  const box = tab.getBoundingClientRect();
  for (const type of ["mousedown", "contextmenu"]) {
    window.synthesizeMouseEvent(type, box.x + 60, box.y + box.height / 2, { button: 2, clickCount: 1, inputSource: MouseEvent.MOZ_SOURCE_MOUSE }, { isDOMEventSynthesized: false });
  }
  await until("the menu opens", () => menu.state == "open");
  is("the menu belongs to the tab", TabContextMenu.contextTab == tab, true);
};
await openMenu(muted);
is("a site can be kept awake", [awake.hidden, awake.hasAttribute("checked")], [false, false]);
menu.activateItem(awake);
await until("the menu closes", () => menu.state == "closed");
await Sleep.check(later);
is("then nothing of it sleeps", gBrowser.tabs.filter(asleep).map(t => t.label), []);
await openMenu(muted);
is("the menu says so", awake.hasAttribute("checked"), true);
menu.activateItem(awake);
await until("the menu closes", () => menu.state == "closed");

const fresh = await open("Fresh");
Object.defineProperty(fresh, "lastAccessed", { value: later }); // used just now
await Sleep.check(later);
for (const [name, tab] of Object.entries(busy)) {
  is(`${name} keeps a tab awake`, asleep(tab), false);
}
is("the tab in use and a fresh one stay awake", [asleep(used), asleep(fresh)], [false, false]);
is("unused tabs sleep", [plain, other, muted].map(asleep), [true, true, true]);
// After a restart Firefox has only the address of a tab that was not opened yet.
const unopened = gBrowser.addTrustedTab(url("Unopened"), { createLazyBrowser: true, title: "Unopened" });
const own = [...menu.querySelectorAll(":scope > [id^=sennit-]")];
own.filter(e => ["sennit-pin-tab", "sennit-account"].includes(e.id)).forEach(e => e.setAttribute("label", "")); // as after a start
await openMenu(unopened);
is("every command in the menu of a tab that was not opened yet has its name", own.filter(e => e.getBoundingClientRect().height && !e.getAttribute("label")).map(e => e.id), []);
is("its site can be kept awake too", [awake.hidden, awake.hasAttribute("checked")], [false, false]);
menu.activateItem(awake);
await until("the menu closes", () => menu.state == "closed");
is("the choice is kept, and the tab still sleeps", [Sleep.isKept(unopened), asleep(unopened)], [true, true]);
Sleep.keep(unopened, false);
gBrowser.removeTab(unopened);
is("with title, icon and place", [plain.label, !!plain.getAttribute("image"), gBrowser.visibleTabs.includes(plain)], ["Plain", true, true]);
is("and still count as open", S.describe(plain).live, true);
is("a screen reader hears it", [plain, used].map(t => t.getAttribute("aria-description")), ["Sleeping", null]);
await picture("sleep");
await layout({ edge: "left", hide: "titles", compact: true });
await picture("sleep-rail");
await layout({ edge: "top" });
await picture("sleep-top");
await layout({});

gBrowser.selectedTab = plain;
await until("opening it loads the page again", () => gBrowser.contentTitle == "Plain" && !plain.hasAttribute("busy"));
is("and the mark goes", [plain.hasAttribute("sennit-asleep"), plain.hasAttribute("aria-description")], [false, false]);

// Waking without a connection
Services.prefs.setBoolPref("network.disable-localhost-when-offline", true);
Services.io.offline = true;
gBrowser.selectedTab = other;
await until("an error page with a retry", () => gBrowser.selectedBrowser.browsingContext.currentWindowGlobal.documentURI.spec.startsWith("about:neterror"));
is("the address stays", gBrowser.currentURI.spec, url("Other"));
Services.io.offline = false;

// Windows is short of memory: Firefox's own unloader follows the same rules.
const { TabUnloader } = ChromeUtils.importESModule("moz-src:///browser/components/tabbrowser/TabUnloader.sys.mjs");
await wait(500);
while (await TabUnloader.unloadLeastRecentlyUsedTab(null)) {
  // one tab at a time, until it finds none
}
is("short of memory, the fresh tab sleeps", asleep(fresh), true);
is("and busy ones still do not", Object.values(busy).filter(asleep).length, 0);
