// BKM-01, HOM-09, PUH-01: what is kept of the page in a tab, whichever command saves it.
const { Bookmarks: B } = ChromeUtils.importESModule("resource:///modules/sennit/Bookmarks.sys.mjs");
const { PickUp } = ChromeUtils.importESModule("resource:///modules/sennit/PickUp.sys.mjs");
const iconOf = url => PlacesUtils.favicons.getFaviconForPage(Services.io.newURI(url)).then(icon => !!icon);
const at = tab => tab.linkedBrowser.currentURI.spec;
await PlacesUtils.bookmarks.eraseEverything(); await layout({ edge: "left", address: "column" }, 1280, 800);

// A page that changes its own address keeps its icon, though Firefox stores one that arrives after that under the first address only.
const ways = { "Ctrl+D": tab => { gBrowser.selectedTab = tab; return gSennit.bookmarks.savePage(); }, "all tabs": tab => gSennit.bookmarks.saveTabs([tab]), "a shortcut on Home": tab => gSennit.home.addShortcut(tab), "Pick up here": tab => PickUp.save({ text: "Read on", pages: [gSennit.pickUp.pageOf(tab)], space: S.now.id }) };
for (const [n, [way, act]] of Object.entries(ways).entries()) {
  const script = `setTimeout(() => history.replaceState(null, "", "/moved-${n}"), 0)`, tab = gBrowser.addTrustedTab(`${url(`Allotment ${n}`, "late")}#${encodeURIComponent(script)}`);
  await until(`the address of ${way} changed and its icon is there`, () => at(tab).endsWith(`/moved-${n}`) && /svg/.test(gBrowser.getIcon(tab))); await wait(400);
  is("a control: no icon for an unknown page", await iconOf("http://127.0.0.1:8765/never"), false); is(`${way}: Firefox does not know the icon of that address`, await iconOf(at(tab)), false);
  await act(tab); await wait(400);
  is(`${way}: the page is saved with its icon`, [!!(await B.find(at(tab))), await iconOf(at(tab))], [true, true]);
}

// A name and password in an address are never kept.
const secret = await open("Seed list"); secret.linkedBrowser.fixupAndLoadURIString(at(secret).replace("://", "://ines:tulip@"), { triggeringPrincipal: Services.scriptSecurityManager.getSystemPrincipal() });
await until("the page with a name in its address", () => at(secret).includes("ines") && !secret.hasAttribute("busy")); await wait(300);
await gSennit.home.addShortcut(secret); await wait(400);
is("no saved address has a name or password", (await B.list()).filter(b => /ines|tulip/.test(b.url)).length, 0);
is("and the page is there", (await B.list()).filter(b => /Seed/.test(b.title)).map(b => b.url), [url("Seed list")]);
