// DLY-10: what a person sees of updates: one line after an update, a sign and a question when one is ready, and the ways to GitHub in Settings.
const P = Services.prefs, SEEN = "sennit.version.seen", real = P.getStringPref("sennit.version", ""), said = () => document.getElementById("sennit-message")?.querySelector("span")?.textContent ?? "", version = text => P.setStringPref("sennit.version", text);
await until("Spaces are ready", () => S.row); document.getElementById("sennit-message")?.remove(); const NEWS = "app.update.url.details", news = P.getStringPref(NEWS, ""); P.setStringPref(NEWS, "http://127.0.0.1:8765/News?teal");
P.clearUserPref(SEEN); version("0.1.0 alpha 12 (abcdef0)"); gSennit.sayNew(); is("a new person hears nothing", [said(), P.getStringPref(SEEN)], ["", "0.1.0 alpha 12"]);
version("0.1.0 alpha 12 (1234567)"); gSennit.sayNew(); is("nor about the same version", said(), "");
version("0.1.0 alpha 13 (abcdef1)"); gSennit.sayNew(); is("after an update", said(), "This is Sennit 0.1.0 alpha 13"); await picture("updates-said"); const tabs = gBrowser.tabs.length;
[...document.querySelectorAll("#sennit-message button")].find(b => b.textContent == "What’s new").click(); await until("the page about it", () => gBrowser.selectedBrowser.currentURI.spec.endsWith("/News?teal")); is("in a tab of its own", gBrowser.tabs.length, tabs + 1);
document.getElementById("sennit-message")?.remove(); gSennit.sayNew(); is("once", said(), ""); version(""); gSennit.sayNew(); is("no version, no word", said(), "");
real ? version(real) : P.clearUserPref("sennit.version"); P.clearUserPref(SEEN); news ? P.setStringPref(NEWS, news) : P.clearUserPref(NEWS);

// An update that is ready: the sign on the menu, then Firefox's question. Also with everything hidden.
const { AppMenuNotifications } = ChromeUtils.importESModule("resource://gre/modules/AppMenuNotifications.sys.mjs"), menu = document.getElementById("PanelUI-menu-button"), panel = () => document.getElementById("appMenu-notification-popup");
for (const [name, look] of [["top", { edge: "top", address: "bar", compact: false }], ["column", { edge: "left", address: "column", compact: false }], ["hidden", { edge: "left", address: "bar", compact: true, hide: "both" }]]) {
  await layout(look, 1280, 800); let later = 0;
  AppMenuNotifications.showBadgeOnlyNotification("update-restart"); await wait(300); is(`${name}: a sign on the menu`, menu.getAttribute("badge-status"), "update-restart"); await picture(`updates-sign-${name}`);
  AppMenuNotifications.removeNotification(/.*/); AppMenuNotifications.showNotification("update-restart", { callback() {} }, { callback: () => later++, dismiss: true }); await until(`${name}: the question`, () => panel()?.state == "open"); await wait(500); await picture(`updates-ask-${name}`);
  const r = panel().getBoundingClientRect(); is(`${name}: it can be read`, [r.width > 200, /Sennit|Firefox|Nightly/.test(panel().textContent) || !!panel().querySelector("[label]")], [true, true]); panel().querySelector(".popup-notification-secondary-button").click(); await wait(300); is(`${name}: Not now`, [later, panel().state], [1, "closed"]); AppMenuNotifications.removeNotification(/.*/);
}
await layout({ edge: "left", address: "bar", compact: false }, 1280, 800);

P.setBoolPref("app.update.disabledForTesting", false); await openPreferences("paneAbout"); await wait(2500); P.setBoolPref("app.update.disabledForTesting", true); const page = gBrowser.selectedBrowser.contentDocument, links = [...page.querySelectorAll("moz-box-link")].filter(a => a.checkVisibility()).map(a => [a.label, a.href]);
is("the ways to GitHub", links, [["What’s new", "https://github.com/SAKTHIVEL280/sennit/releases"], ["Report a problem", "https://github.com/SAKTHIVEL280/sennit/issues"], ["Source code", "https://github.com/SAKTHIVEL280/sennit"], ["Support Sennit", "https://github.com/sponsors/SAKTHIVEL280"]]); await picture("updates-settings");
if (Services.appinfo.name == "Sennit") is("Settings name the version of Sennit", page.querySelector("update-information").version.startsWith(`${real}, built on Firefox`), true);
