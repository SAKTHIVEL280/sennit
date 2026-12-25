// Firefox's own popups and its find bar have Sennit's quiet buttons and corners, as the settings have.
await layout({ edge: "left", address: "bar", width: 240, compact: false }, 1280, 900); const tab = await open("Reading"); gBrowser.selectedTab = tab; await wait(500);
const token = (name, property = "color") => { const e = document.createElement("i"); e.style[property] = `var(--sennit-${name})`; document.body.append(e); const v = getComputedStyle(e)[property]; e.remove(); return v; };
const inner = (host, q) => host.shadowRoot?.querySelector(q) ?? host.openOrClosedShadowRoot?.querySelector(q) ?? host.querySelector(q);
const ground = e => getComputedStyle(e).backgroundColor;
for (const dark of [0, 1]) {
  Services.prefs.setIntPref("ui.systemUsesDarkTheme", dark); await wait(700); const mode = dark ? "dark" : "light";
  const asks = PopupNotifications.show(gBrowser.selectedBrowser, "geolocation", "127.0.0.1 wants to know where you are", "geo-notification-icon", { label: "Allow", accessKey: "A", callback() {} }, [{ label: "Block", accessKey: "B", callback() {} }], { persistent: true });
  await until("a question opens", () => PopupNotifications.panel.state == "open"); await wait(400);
  const block = PopupNotifications.panel.querySelector(".popup-notification-secondary-button"), face = inner(block, ".button-background") ?? block;
  is(`${mode}: the second button of a question`, [ground(face), getComputedStyle(face).color], [token("color-sink"), token("color-text")]); asks.remove(); await wait(400);
  PanelUI.show(); await until("the menu opens", () => PanelUI.panel.state == "open"); await wait(400);
  const sign = id => document.getElementById(id).querySelector(".toolbarbutton-icon"), icon = id => ground(sign(id)), ring = id => getComputedStyle(sign(id)).stroke; is(`${mode}: the signs for the size of the page`, [ring("appMenu-zoomReduce-button2"), ring("appMenu-zoomEnlarge-button2")], [token("color-sink"), token("color-sink")]);
  is(`${mode}: no square behind the sign for the whole screen`, icon("appMenu-fullscreen-button2"), "rgba(0, 0, 0, 0)"); PanelUI.hide(); await wait(400);
}
Services.prefs.clearUserPref("ui.systemUsesDarkTheme");
const find = await gFindBarPromise; find.open(); await wait(400); is("the field to find words", getComputedStyle(find._findField).borderTopLeftRadius, token("radius-control", "borderTopLeftRadius")); await picture("find"); find.close();
