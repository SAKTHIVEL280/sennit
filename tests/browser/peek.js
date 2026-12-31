// The tables under "Peek" in docs/product.md.
const page = async (name, body) => {
  const tab = gBrowser.addTrustedTab(`${url(name)}#${encodeURIComponent(body)}`);
  await until(`${name} opens`, () => tab.label == name);
  gBrowser.selectedTab = tab; await wait(500);
  return tab;
};
const link = (name, more = "") => `<a style="display:block;font-size:30px;height:40px" href="${url(name)}" ${more}>${name}</a>`;
const links = [link("Asks", "target=_blank"), link("Plain"), `<button style="display:block;height:40px" onclick="window.open('${url("Script")}')">Script</button>`, `<a style="display:block;font-size:30px;height:40px" href="${url("Asks too")}" target="_blank" onclick="window.open('${url("From script")}'); return false">Both</a>`];
const body = `document.body.innerHTML = ${JSON.stringify(`<div style="position:absolute;top:0;left:300px;width:400px">${links.join("")}</div>`)}`;
const click = async (row, keys = {}, browser = gBrowser.selectedBrowser) => {
  const box = browser.getBoundingClientRect();
  const [x, y] = [box.x + 340, box.y + 20 + row * 40];
  for (const type of ["mousedown", "mouseup"]) {
    window.synthesizeMouseEvent(type, x, y, { button: keys.button ?? 0, clickCount: 1, modifiers: keys.shift ? 4 : keys.ctrl ? 2 : 0, inputSource: MouseEvent.MOZ_SOURCE_MOUSE }, { isDOMEventSynthesized: false });
  }
  await wait(1500);
};
const P = gSennit.peek, bar = () => document.getElementById("sennit-peek-bar");
const now = () => [P.shown?.label ?? null, gBrowser.visibleTabs.map(t => t.label)];
const message = () => document.querySelector("#sennit-message button");

const first = gBrowser.tabs[0];
let home = await page("Reading", body);
gBrowser.removeTab(first); await wait(200);

await click(0);
is("a link that asks for a new tab opens in Peek", now(), ["Asks", ["Reading"]]);
is("the address in its bar is that of the page", bar().querySelector(".sennit-peek-address").textContent, "127.0.0.1:8765/Asks?teal");
is("and so is the one on top", gBrowser.currentURI.spec, url("Asks"));
is("it does not count as an open tab", S.openCount(S.now), 1);
is("its tab looks selected", [home.getAttribute("aria-selected"), home.hasAttribute("visuallyselected")], ["true", true]);
is("the page under it is still drawn", home.linkedBrowser.docShellIsActive, true);
const reached = async () => { const tip = Cc["@mozilla.org/text-input-processor;1"].createInstance(Ci.nsITextInputProcessor), seen = new Set(); tip.beginInputTransactionForTests(window); gURLBar.focus(); for (let i = 0; i < 40; i++) { const e = new KeyboardEvent("", { key: "Tab", code: "Tab", keyCode: 9 }); tip.keydown(e); tip.keyup(e); await wait(40); seen.add(document.activeElement); } return seen.has(home.linkedBrowser); };
is("the page under it is out of reach of the keyboard and of a screen reader", [await reached(), gBrowser.getPanel(home.linkedBrowser).getAttribute("aria-hidden")], [false, "true"]); gBrowser.selectedBrowser.focus(); await wait(200);
const shade = getComputedStyle(document.getElementById("tabbrowser-tabpanels"), "::before");
is("and dark, all of it", [parseFloat(shade.width), parseFloat(shade.height)].map(Math.round), [document.getElementById("tabbrowser-tabpanels").clientWidth, document.getElementById("tabbrowser-tabpanels").clientHeight]);
await picture("peek");
await layout({}, 700, 700); await picture("peek-narrow"); await layout({}, 1280, 800);

// A genuine key: it goes to what has the focus, so a website gets it first.
const press = key => {
  const keys = Cc["@mozilla.org/text-input-processor;1"].createInstance(Ci.nsITextInputProcessor);
  keys.beginInputTransactionForTests(window, () => true);
  const event = new KeyboardEvent("", { key, code: key, keyCode: KeyboardEvent[`DOM_VK_${key.toUpperCase()}`] });
  keys.keydown(event); keys.keyup(event);
};
press("Escape"); await wait(600);
is("Escape closes it", now(), [null, ["Reading"]]);
is("and the page is as before", [gBrowser.selectedTab == home, gBrowser.getPanel(home.linkedBrowser).hasAttribute("aria-hidden"), home.linkedBrowser.docShellIsActive, await reached()], [true, false, true, true]);
message().click(); await until("Undo brings it back", () => P.shown?.label == "Asks"); await wait(500);
is("over the same page", now(), ["Asks", ["Reading"]]);

const other = await open("Other"); gBrowser.selectedTab = other; await wait(400);
is("it hides with its tab", [P.shown?.label ?? null, bar() == null, other.selected], [null, true, true]);
gBrowser.selectedTab = home; await wait(400);
is("and is there on return", [P.shown?.label, gBrowser.currentURI.spec], ["Asks", url("Asks")]);
S.edit(S.now, { name: "Reading room" }); await wait(300);
is("a change of the Spaces leaves it open", P.shown?.label, "Asks");

gBrowser.selectedTab = home; await wait(300);
is("choosing its tab again changes nothing", [P.shown?.label ?? null, gBrowser.currentURI.spec], ["Asks", url("Asks")]);

const loads = gBrowser.selectedBrowser.browsingContext.currentWindowGlobal.innerWindowId;
document.querySelector(".sennit-peek-tab").click(); await wait(500);
is("Open as a tab puts it beside its page", [P.shown?.label ?? null, gBrowser.visibleTabs.map(t => t.label), gBrowser.selectedTab.label], [null, ["Reading", "Asks", "Other"], "Asks"]);
is("without loading it again", gBrowser.selectedBrowser.browsingContext.currentWindowGlobal.innerWindowId, loads);
gBrowser.removeTab(gBrowser.selectedTab); gBrowser.selectedTab = home; await wait(400);

await click(1, { shift: true });
is("Shift+click opens any link in Peek", now(), ["Plain", ["Reading", "Other"]]);
gBrowser.removeCurrentTab(); await wait(500);
is("Ctrl+W closes Peek only", [P.shown?.label ?? null, gBrowser.selectedTab == home, gBrowser.visibleTabs.length], [null, true, 2]);

await click(2);
is("a window of a script is a real tab", [P.shown?.label ?? null, gBrowser.selectedTab.label], [null, "Script"]);
gBrowser.removeTab(gBrowser.selectedTab); gBrowser.selectedTab = home; await wait(400);
await click(3);
is("also when the script is on a link", [P.shown?.label ?? null, gBrowser.selectedTab.label], [null, "From script"]);
gBrowser.removeTab(gBrowser.selectedTab); gBrowser.selectedTab = home; await wait(400);
await click(0, { ctrl: true });
is("Ctrl+click opens a background tab", [P.shown?.label ?? null, gBrowser.selectedTab == home, gBrowser.visibleTabs.some(t => t.label == "Asks")], [null, true, true]);
gBrowser.removeTab(gBrowser.tabs.find(t => t.label == "Asks"));

Services.prefs.setBoolPref("sennit.peek.links", false);
await click(0);
is("turned off, the link opens a tab", [P.shown?.label ?? null, gBrowser.selectedTab.label], [null, "Asks"]);
gBrowser.removeTab(gBrowser.selectedTab); gBrowser.selectedTab = home; await wait(300);
await click(1, { shift: true });
is("and Shift+click still opens Peek", P.shown?.label, "Plain");
Services.prefs.clearUserPref("sennit.peek.links");

gBrowser.removeTab(home); await wait(700);
is("closing its tab closes it", [P.shown?.label ?? null, gBrowser.tabs.filter(t => !t.closing && !S.isEmptyPage(t)).map(t => t.label), !!document.querySelector("[sennit-under]")], [null, ["Other"], false]);

// A pin keeps its own site
home = await page("Pinned", `document.body.innerHTML = '<a style="display:block;font-size:30px;height:40px;margin-left:250px" href="http://localhost:8765/Elsewhere?teal">Elsewhere</a>'`);
S.pin(home); await wait(400);
await click(1); if (!P.shown) await click(0);
is("a link to another site in a pin opens in Peek", [P.shown?.label, home.label], ["Elsewhere", "Pinned"]);
const area = document.getElementById("tabbrowser-tabpanels").getBoundingClientRect();
for (const type of ["mousedown", "mouseup"]) {
  window.synthesizeMouseEvent(type, area.x + 8, area.y + area.height / 2, { button: 0, clickCount: 1, inputSource: MouseEvent.MOZ_SOURCE_MOUSE }, { isDOMEventSynthesized: false });
}
await wait(800);
is("a click outside closes it", [P.shown?.label ?? null, home.selected], [null, true]);

// Over an Essential, Escape goes back to it. Closing an ordinary tab never lands on one.
const essential = await page("Mail", body); gBrowser.pinTab(essential); gBrowser.selectedTab = essential; await wait(500);
await click(0); is("Peek opens over an Essential", P.under(P.shown) == essential, true);
press("Escape"); await wait(700);
is("Escape goes back to the Essential", [P.shown, gBrowser.selectedTab == essential, gSennit.home.isOver], [null, true, false]);
