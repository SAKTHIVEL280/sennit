// Runs after spaces.js up to "Moving keeps the login" and a restart, with Thesis as the current Space.
window.wait = t => new Promise(r => setTimeout(r, t));
const bad = [];
const is = (what, got, want) => (window.sennitStep = what, JSON.stringify(got) == JSON.stringify(want) || bad.push(`${what}: got ${JSON.stringify(got)}, wanted ${JSON.stringify(want)}`));
const S = gSennit.spaces;
const { Spaces } = ChromeUtils.importESModule("resource:///modules/sennit/Spaces.sys.mjs");
const url = name => `http://127.0.0.1:8765/${name}`;
const open = async name => {
  const tab = gBrowser.addTrustedTab(url(name));
  for (let i = 0; i < 50 && tab.label != name; i++) await wait(50);
  return tab;
};
const shown = () => gBrowser.visibleTabs.map(t => t.label);
const close = () => BrowserCommands.closeTabOrWindow({ ctrlKey: true });
for (let i = 0; i < 40 && !S.row; i++) await wait(100);

await wait(800);
is("both Spaces are back", Spaces.all.map(s => s.name), ["Personal", "Thesis"]);
is("the window opens the last Space", S.now.name, "Thesis");
is("with its own tab only", shown(), ["Journal"]);
is("and its login", gBrowser.visibleTabs[0].userContextId, S.now.container);
S.switchTo(Spaces.all[0]); await wait(600);
is("the other Space has its tabs in order", shown(), ["Mail", "Calendar", "Draft", "Start"]);
const asked = await (await fetch(url("seen-requests"))).json();
is("no Essential or pin was loaded by the restart", asked.filter(p => /Mail|Calendar|Draft/.test(p)), []);
is("the open tab was", asked.includes("/Start"), true);
is("no icon came twice", gBrowser.tabs.filter(t => t.label == "Mail").length, 1);

// A second window has the same Essentials and pins, and tabs of its own.
const other = OpenBrowserWindow(); await wait(2500);
const O = other.gSennit.spaces;
is("a second window knows the Spaces", [O.on, O.now?.name], [true, "Personal"]);
is("and shows the same icons", other.gBrowser.visibleTabs.map(t => t.label).slice(0, 3), ["Mail", "Calendar", "Draft"]);
S.edit(Spaces.all[1], { name: "Dissertation" }); await wait(200);
is("a new name shows in both", other.document.querySelectorAll(".sennit-space")[1]?.title, "Dissertation");
other.close(); await wait(300);

// A private window has none of it.
const secret = OpenBrowserWindow({ private: true }); await wait(2500);
is("a private window has no Spaces", [secret.gSennit.spaces.on, !!secret.document.getElementById("sennit-spaces"), secret.gBrowser.pinnedTabCount], [false, false, 0]);
secret.BrowserCommands.closeTabOrWindow({ ctrlKey: true }); await wait(400);
is("closing its last tab keeps the window open", [secret.closed, secret.gBrowser.tabs.length], [false, 1]);
secret.close();
is("Firefox's sidebar button stays away", !!document.getElementById("sidebar-button")?.isConnected, false);
return bad.length ? bad : "PASS";
