// In a Windows contrast theme a pressed button keeps its icon: what stands on the ground never has the color of the ground.
await until("Spaces are ready", () => S.row);
document.getElementById("downloads-button").hidden = false; window.browsingContext.forcedColorsOverride = "active"; await wait(500);
const seen = [];
for (const b of document.querySelectorAll("#nav-bar .toolbarbutton-1")) {
  const box = b.querySelector(":scope > .toolbarbutton-badge-stack") ?? b.querySelector(":scope > .toolbarbutton-icon");
  if (!box?.checkVisibility() || b.disabled) continue;
  const was = b.getAttribute("open"); b.setAttribute("open", "true"); await wait(150);
  const icon = [...b.querySelectorAll("#downloads-indicator-icon, .toolbarbutton-icon")].find(e => e.checkVisibility()), ground = getComputedStyle(box).backgroundColor;
  seen.push(b.id); is(`${b.id} keeps its icon`, getComputedStyle(icon).fill != ground, true); is(`${b.id} shows that it is open`, ground != getComputedStyle(document.getElementById("nav-bar")).backgroundColor && ground != "rgba(0, 0, 0, 0)", true);
  if (["downloads-button", "PanelUI-menu-button"].includes(b.id)) await picture(`contrast-${b.id}`);
  was === null ? b.removeAttribute("open") : b.setAttribute("open", was);
}
is("the main ones were looked at", ["downloads-button", "PanelUI-menu-button", "unified-extensions-button"].filter(id => !seen.includes(id)), []);
const home = document.querySelector("#home-button > .toolbarbutton-icon"); is("the open Home too", [document.getElementById("home-button").getAttribute("aria-pressed"), getComputedStyle(home).fill != getComputedStyle(document.querySelector("#PanelUI-menu-button .toolbarbutton-icon")).fill], ["true", true]);
// The shelf of bookmarks: a tile under the pointer keeps its name
await PlacesUtils.bookmarks.insert({ parentGuid: PlacesUtils.bookmarks.unfiledGuid, url: url("Ash"), title: "Ash" }); [...document.querySelectorAll(".sennit-ribbon")].find(b => b.checkVisibility()).click(); const tile = await until("a tile", () => document.querySelector("#sennit-shelf .tiles > button")); await wait(500); InspectorUtils.addPseudoClassLock(tile, ":hover"); is("a tile keeps its name", [getComputedStyle(tile).backgroundColor == getComputedStyle(tile).color, getComputedStyle(tile).outlineStyle], [false, "solid"]);
window.browsingContext.forcedColorsOverride = "none";
