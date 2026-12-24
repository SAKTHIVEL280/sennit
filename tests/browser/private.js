// SPC-10: nothing personal is shown in a private window or saved from it.
const WORD = "Marigold"; // stands in everything a normal window keeps
const kept = await open(`${WORD} tab`); gBrowser.selectedTab = kept;
S.create({ name: `${WORD} Space`, icon: "book", color: "teal" }); await wait(300);
S.switchTo(Spaces.all[0]);
const mail = await open(`${WORD} mail`); gBrowser.pinTab(mail);
const pin = await open(`${WORD} pin`); S.pin(pin);
await PlacesUtils.bookmarks.insert({ parentGuid: PlacesUtils.bookmarks.toolbarGuid, url: url(`${WORD} bookmark`), title: `${WORD} bookmark` });
await PlacesUtils.history.insert({ url: url(`${WORD} visit`), title: `${WORD} visit`, visits: [{ date: new Date() }] });
gBrowser.removeTab(await open(`${WORD} closed`)); await wait(300);
const { FormHistory } = ChromeUtils.importESModule("resource://gre/modules/FormHistory.sys.mjs");
await FormHistory.update({ op: "bump", source: (await (ChromeUtils.importESModule("moz-src:///toolkit/components/search/SearchService.sys.mjs").SearchService).getDefault()).name, fieldname: "searchbar-history", value: `${WORD} search` });
Services.prefs.setStringPref("sennit.layout", JSON.stringify({ edge: "left", bookmarks: true }));

const secret = OpenBrowserWindow({ private: true }); await wait(3000);
const text = () => {
  const found = [];
  const walk = node => {
    if (node.checkVisibility && node != secret.document.documentElement && !node.checkVisibility()) {
      return;
    }
    if (node.nodeType == Node.TEXT_NODE && node.data.includes(WORD)) {
      found.push(`${node.parentElement?.localName ?? "shadow"}#${node.parentElement?.id}: ${node.data}`);
    }
    for (const { name, value } of node.attributes ?? []) {
      if (value.includes(WORD)) {
        found.push(`${node.localName}#${node.id} ${name}: ${value}`);
      }
    }
    node.shadowRoot && walk(node.shadowRoot);
    node.childNodes.forEach(walk);
  };
  walk(secret.document.documentElement);
  return found;
};
is("the window shows nothing of the profile", text(), []);
for (const words of [WORD, "marigold s", `* ${WORD}`, `^ ${WORD}`, `% ${WORD}`]) {
  secret.gURLBar.search(words); await wait(1200);
  const rows = [...secret.document.querySelectorAll(".urlbarView-row")].filter(r => r.checkVisibility()).map(r => r.textContent + JSON.stringify(r.result?.payload ?? ""));
  is(`nor does its address bar for ${words}`, rows.filter(u => /Marigold (tab|mail|pin|bookmark|visit|closed|search)/i.test(u)), []);
  secret.gURLBar.handleRevert(); secret.gURLBar.view.close();
}
secret.openLocation(); await wait(800);
is("nor before typing", text(), []);

// Saving
const here = "http://127.0.0.1:8765/Secret?teal";
const tab = secret.gBrowser.addTrustedTab(here); secret.gBrowser.selectedTab = tab;
await until("the page opens", () => tab.label == "Secret"); await wait(500);
secret.document.getElementById("Browser:AddBookmarkAs").doCommand(); await wait(1200);
is("Ctrl+D saves nothing", (await PlacesUtils.bookmarks.search({ url: here })).length, 0);
is("and says why", secret.document.querySelector("#sennit-message span")?.textContent, "Nothing is saved from a private window");
is("there is no star", !!secret.document.getElementById("star-button-box")?.checkVisibility(), false);
secret.gBrowser.removeTab(tab); await wait(300);
const closed = SessionStore.getClosedWindowCount();
is("the normal window keeps its bookmarks bar", [document.documentElement.hasAttribute("sennit-bookmarks"), document.getElementById("PersonalToolbar").checkVisibility()], [true, true]);
gURLBar.search(WORD); await wait(1200);
is("and its suggestions", [...document.querySelectorAll(".urlbarView-row")].filter(row => row.textContent.includes(WORD)).length > 3, true);
gURLBar.search("marigold s"); await wait(1200);
is("also the old search", [...document.querySelectorAll(".urlbarView-row")].some(row => row.textContent.includes(`${WORD} search`)), true);
gURLBar.handleRevert(); gURLBar.view.close();
secret.close(); await wait(800);
is("closing it leaves nothing", [SessionStore.getClosedWindowCount(), !!(await PlacesUtils.history.fetch(here)), SessionStore.getClosedTabData().some(t => t.title == "Secret")], [closed, false, false]);
// Firefox opens the side panel of the window that a new one is made from.
await SidebarController.show("viewHistorySidebar"); await wait(1000); is("a normal window shows its history", SidebarController.isOpen, true); await picture("history"); { const inside = SidebarController.browser.contentWindow, probe = getComputedStyle(inside.document.documentElement); is("in Sennit's colors", probe.getPropertyValue("--focus-outline-color").trim(), probe.getPropertyValue("--sennit-color-focus-ring").trim()); }
const next = OpenBrowserWindow({ private: true }); await wait(3000); const its = next.SidebarController;
is("a private window made from it does not", [its.isOpen, next.document.getElementById("sidebar-box").checkVisibility(), its.browser.currentURI?.spec ?? ""], [false, false, "about:blank"]);
await its.show("viewHistorySidebar"); await its.toggle("viewBookmarksSidebar"); await wait(500); is("nor when asked", [its.isOpen, next.document.getElementById("sidebar-box").checkVisibility()], [false, false]);
next.close(); await wait(500); is("the normal window keeps it", SidebarController.isOpen, true); SidebarController.hide();
