// BKM-01, PUH-01: a page in reader view is still that page. Its star, "Save this page" and "Pick up here" know it.
const by = id => document.getElementById(id), { Bookmarks: B } = ChromeUtils.importESModule("resource:///modules/sennit/Bookmarks.sys.mjs");
const ash = await open("Ash"); gBrowser.selectedTab = ash; const { spec } = gBrowser.currentURI;
await gSennit.bookmarks.savePage(); await until("the page is saved", () => by("star-button-box").hasAttribute("starred") || by("star-button").hasAttribute("starred"));
const mine = async () => (await B.list()).map(b => b.url).filter(u => u.startsWith("http://127"));
const starred = () => by("star-button-box").hasAttribute("starred") || by("star-button").hasAttribute("starred");
const read = async address => { gBrowser.selectedBrowser.loadURI(Services.io.newURI(`about:reader?url=${encodeURIComponent(address)}`), { triggeringPrincipal: Services.scriptSecurityManager.getSystemPrincipal() }); await until("reader view opens", () => gBrowser.currentURI.spec.startsWith("about:reader")); await wait(800); };
await read(spec);
is("the star of a saved page stays full", starred(), true);
is("it is the same page for every command", gSennit.pickUp.pageOf(ash)?.url, spec);
is("Pick up here is there", by("sennit-pick-up").disabled || by("sennit-pick-up").hasAttribute("disabled"), false);
await gSennit.bookmarks.savePage(); await wait(500);
is("saving again makes no second bookmark", (await mine()), [spec]);

const beech = await open("Beech"); gBrowser.selectedTab = beech; const second = gBrowser.currentURI.spec; await read(second);
is("the star of another page is empty", starred(), false);
await gSennit.bookmarks.savePage(); await until("saving it there fills its star", starred);
is("the bookmark opens the page itself", (await mine()).sort(), [spec, second].sort());
await read("javascript:alert(1)"); is("only a web page counts", gSennit.pickUp.pageOf(beech), null);
