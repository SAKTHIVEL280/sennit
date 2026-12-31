// SPC-10: a private window has no Space. Its Settings work, and show nothing that belongs to one.
const heard = []; Services.console.registerListener({ observe: m => m instanceof Ci.nsIScriptError && !(m.flags & 1) && /sennit/.test(m.sourceName) && heard.push(`${m.errorMessage} ${m.sourceName}:${m.lineNumber}`) });
S.edit(S.now, { name: "Marigold" });
const secret = OpenBrowserWindow({ private: true }); await until("a private window", () => secret.gBrowserInit?.delayedStartupFinished && secret.gSennit); await wait(800);
for (const [pane, there, gone] of [["Look", "motion", "light"], ["Tabs", "edge", null], ["Address", "floating", null], ["Home", null, "edit-home"], ["Links", "links", null], ["Keys", "key_newNavigatorTab", null], ["Spaces", null, "folder"], ["Data", null, "written"]]) {
  await secret.openPreferences(`paneSennit${pane}`); const doc = await until(`${pane} opens`, () => { const d = secret.gBrowser.selectedBrowser.contentDocument; return d?.querySelector(".sennit-map .chips") && d; }); await wait(700);
  const body = doc.querySelector(`.sennit-pane[data-category="paneSennit${pane}"]`), has = key => !!body.querySelector(`[data-key="${key}"], [data-key^="${key}-"]`);
  is(`${pane}: what belongs to the browser is there`, [body.textContent.trim().length > 20, !there || has(there), !!gone && has(gone)], [true, true, false]);
  is(`${pane}: nothing of a Space`, [doc.documentElement.textContent.includes("Marigold"), !!doc.querySelector(".stage")], [false, false]);
}
secret.gSennit.customize.open(); await wait(500); const panel = secret.document.getElementById("sennit-customize");
is("Customize too", [!!panel.querySelector('[data-key^="edge"]'), !!panel.querySelector(".pad"), !!panel.querySelector('[data-key="edit-home"]')], [true, false, false]);
is("without errors", heard, []);
