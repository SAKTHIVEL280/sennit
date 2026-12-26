// The questions of a page, "Clear history" and the small windows of the settings have Sennit's colors, light and dark.
await layout({ edge: "left", address: "bar", width: 240, compact: false }, 1280, 800);
const token = (name, property = "color") => { const e = document.createElement("i"); e.style[property] = `var(--sennit-${name})`; document.body.append(e); const v = getComputedStyle(e)[property]; e.remove(); return v; };
const page = (name, script) => `${url(name)}#${encodeURIComponent(`setTimeout(() => { ${script} }, 300)`)}`;
const frames = () => [...document.querySelectorAll(".dialogFrame"), ...(gBrowser.selectedBrowser.contentDocument?.querySelectorAll(".dialogFrame") ?? [])].filter(f => f.contentDocument?.querySelector("dialog") && f.checkVisibility());
const check = async (what, close = true) => {
  const frame = await until(`${what} opens`, () => frames()[0]); if (!frame) return; await wait(900);
  const d = frame.contentDocument, v = d.defaultView, main = d.querySelector("dialog").getButton("accept"), other = d.querySelector("dialog").getButton("cancel"), box = frame.closest(".dialogBox"), css = e => (e.ownerDocument.defaultView).getComputedStyle(e);
  is(`${what}: ground and words`, [css(d.documentElement).backgroundColor, css(d.documentElement).color], [token("color-surface"), token("color-text")]);
  is(`${what}: the main button`, [css(main).backgroundColor, css(main).color], [token("color-action"), token("color-on-action")]);
  if (other && !other.hidden) is(`${what}: the other button`, css(other).backgroundColor, token("color-sink"));
  is(`${what}: corners of a card`, css(box).borderTopLeftRadius, token("radius-card", "borderTopLeftRadius"));
  const icon = d.querySelector(".titleIcon"); if (icon) is(`${what}: no square behind the sign`, css(icon).backgroundColor, "rgba(0, 0, 0, 0)");
  const field = [...d.querySelectorAll("input:is([type=text], [type=password])")].find(e => e.checkVisibility()); if (field) is(`${what}: a field like Sennit's own`, [css(field).backgroundColor, css(field).borderTopColor, Math.round(field.getBoundingClientRect().height)], [token("color-sink"), "rgba(0, 0, 0, 0)", 32]);
  const said = d.getElementById("infoBody"); if (said) is(`${what}: every word can be read`, [said.clientHeight >= 16, said.scrollHeight <= said.clientHeight], [true, true]);
  await picture(`dialog-${what.replaceAll(" ", "-")}`); if (close) { d.querySelector("dialog").cancelDialog(); await wait(700); }
};
for (const dark of [0, 1]) {
  Services.prefs.setIntPref("ui.systemUsesDarkTheme", dark); await wait(900); const mode = dark ? "dark" : "light";
  for (const [name, script] of Object.entries({ alert: `alert("The table was saved. You can close this page now.")`, confirm: `confirm("Remove plot 7 from the list?")`, lines: `confirm("Plot 7 has 48 samples.\\nPlot 8 has 51.\\n\\nRemove both? This cannot be undone.")`, prompt: `prompt("What is the name of the new plot?", "Plot 8")` })) {
    const tab = gBrowser.addTrustedTab(page(name, script)); gBrowser.selectedTab = tab; await check(`${mode} ${name}`); gBrowser.removeTab(tab); }
  { const site = gBrowser.addTrustedTab(page("signin", "")); gBrowser.selectedTab = site; await wait(700); Services.prompt.asyncPromptUsernameAndPassword(site.linkedBrowser.browsingContext, Services.prompt.MODAL_TYPE_CONTENT, "127.0.0.1", "This site is asking you to sign in.", "", "", null, false); await check(`${mode} sign in`); gBrowser.removeTab(site); }
  Services.obs.notifyObservers(null, "nothing"); Sanitizer.showUI(window); await check(`${mode} clear history`);
  const settings = gBrowser.addTrustedTab("about:preferences#privacy"); gBrowser.selectedTab = settings; await wait(1800); settings.linkedBrowser.contentWindow.gSubDialog.open("chrome://browser/content/preferences/dialogs/languages.xhtml"); await check(`${mode} settings`); gBrowser.removeTab(settings);
}
Services.prefs.clearUserPref("ui.systemUsesDarkTheme");
// A message never lies on the find bar, whichever came first
{ const tab = await open("Plot 9"); gBrowser.selectedTab = tab; const free = () => { const bar = gBrowser.getCachedFindBar(tab).getBoundingClientRect(), said = document.getElementById("sennit-message").getBoundingClientRect(); return [bar.height > 0, said.height > 0, said.bottom <= bar.top]; };
  gSennit.say("The table was saved."); await gLazyFindCommand("onFindCommand"); await wait(600); is("the find bar opens under a message", free(), [true, true, true]); await picture("dialog-find"); gSennit.say("Plot 9 was removed."); await wait(300); is("and a message stands above it", free(), [true, true, true]); gBrowser.getCachedFindBar(tab).close(true); await wait(400); }
