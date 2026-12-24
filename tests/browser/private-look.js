// DSN-01: a private window is dark in Sennit's own colors, also in its menus and with the address open.
const secret = OpenBrowserWindow({ private: true }); await until("a private window", () => secret.gBrowserInit?.delayedStartupFinished); await wait(1500);
const d = secret.document, css = (e, name) => secret.getComputedStyle(e)[name];
const probe = d.createElement("div"); d.body.append(probe); const token = name => { probe.style.color = `var(--sennit-color-${name})`; return css(probe, "color"); };
secret.gURLBar.focus(); await wait(400); const field = d.querySelector("#urlbar > .urlbar-background");
is("the address with focus", css(field, "backgroundColor"), token("surface"));
const names = { "--toolbar-background-color": "surface", "--panel-background-color": "surface", "--panel-text-color": "text", "--toolbar-field-text-color": "text", "--link-color": "accent", "--sidebar-background-color": "surface" };
for (const [name, wanted] of Object.entries(names)) { probe.style.color = `var(${name})`; is(name, css(probe, "color"), token(wanted)); }
await secret.PanelUI.show(); await wait(500); const menu = d.getElementById("appMenu-popup"), box = menu.shadowRoot.querySelector("[part=content]"); is("the main menu", css(box, "backgroundColor"), token("surface")); secret.PanelUI.hide();
const mask = d.querySelector("#TabsToolbar .private-browsing-indicator-icon"); is("the mask has no color of its own", [css(mask, "listStyleImage").includes("indicator-private-browsing"), css(mask, "fill")], [false, token("text")]);
probe.remove(); secret.close();

// The rows under the address, in a light and a dark Space
await layout({}, 1280, 800);
for (const look of ["light", "dark"]) {
  Spaces.change(data => { data.spaces[0].theme = { ...data.spaces[0].theme, look }; }); await wait(400);
  gURLBar.focus(); gURLBar.value = "about"; gURLBar.startQuery({ searchString: "about" }); const row = () => document.querySelector(".urlbarView-row[selected]"); await until("a row is chosen", row); await wait(500);
  const dot = document.createElement("div"); dot.style.color = "var(--sennit-color-hover)"; document.body.append(dot);
  is(`${look}: the chosen row`, getComputedStyle(row()).backgroundColor, getComputedStyle(dot).color); await picture(`rows-${look}`); dot.remove(); gURLBar.view.close(); gURLBar.handleRevert();
}
