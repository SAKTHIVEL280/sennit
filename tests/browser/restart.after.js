// Runs after restart.js and a restart, with Thesis as the current Space.
const shown = () => gBrowser.visibleTabs.map(t => t.label);
await wait(800);
is("both Spaces are back", Spaces.all.map(s => s.name), ["Personal", "Thesis"]);
is("the window opens the last Space", S.now.name, "Thesis");
is("with its own tab only", shown(), ["Journal"]);
is("and its login", gBrowser.visibleTabs[0].userContextId, S.now.container);
S.switchTo(Spaces.all[0]); await wait(600);
is("the other Space has its tabs in order", shown(), ["Mail", "Calendar", "Draft", "Start"]);
is("and its group", gBrowser.tabGroups.map(g => [g.label, g.color, g.collapsed, g.tabs.map(t => t.label), g.hidden]), [["Trees", "green", true, ["Oak", "Elm"], false]]);
const asked = await (await fetch("http://127.0.0.1:8765/seen-requests")).json();
is("no Essential or pin was loaded by the restart", asked.filter(p => /Mail|Calendar|Draft/.test(p)), []);
is("the open tab was", asked.some(p => p.startsWith("/Start")), true);
is("every sleeping Essential has an icon", gBrowser.tabs.filter(t => t.pinned).map(t => [t.label, !!t.getAttribute("image")]), [["Mail", true], ["Calendar", true]]);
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

// An Essential that nobody opened since the restart. Firefox opens no menu in a window behind another one.
window.focus(); await until("this window is in front", () => Services.focus.activeWindow == window);
const mail = gBrowser.tabs.find(t => t.label == "Mail"), menu = document.getElementById("tabContextMenu"); is("it has no page yet", mail.hasAttribute("pending"), true);
let press; mail.addEventListener("contextmenu", e => { press = e; e.preventDefault(); e.stopPropagation(); }, { once: true, capture: true }); mail.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true }));
menu.openPopup(mail, { position: "after_start", isContextMenu: true, triggerEvent: press }); await until("the menu opens", () => menu.state == "open"); is("the menu is for it", TabContextMenu.contextTab == mail, true);
const awake = [...menu.children].find(e => e.label == "Keep this site awake"); is("its site can be kept awake", awake.hidden, false); menu.hidePopup(); await wait(200);
gBrowser.unpinTab(mail); await wait(400); is("removed it is a sleeping tab", [mail.pinned, mail.hasAttribute("sennit-asleep"), S.describe(mail).live], [false, true, true]);
gBrowser.selectedTab = mail; await until("it opens", () => !mail.hasAttribute("pending")); await wait(400); is("and awake once it is opened", mail.hasAttribute("sennit-asleep"), false);
