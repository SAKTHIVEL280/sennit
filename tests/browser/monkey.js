// Random actions in a random order, always the same ones for a seed. After each one the window must still make sense.
// More of them: python3 tests/browser/monkeys.py 40
const SEED = 1, STEPS = 130;
let state = SEED * 7919;
const chance = most => ((state = (state * 48271) % 2147483647), state % most), one = list => list[chance(list.length)];
const { SpaceRules } = ChromeUtils.importESModule("resource:///modules/sennit/SpaceRules.sys.mjs"), { SessionStore } = ChromeUtils.importESModule("resource:///modules/sessionstore/SessionStore.sys.mjs");
const point = (x, y) => window.synthesizeMouseEvent("mousemove", x, y, { inputSource: MouseEvent.MOZ_SOURCE_MOUSE }, { isDOMEventSynthesized: false });
const plain = () => gBrowser.tabs.filter(tab => !tab.closing && !tab.pinned && !tab.hidden), shown = () => gBrowser.tabs.filter(tab => !tab.closing && !tab.hidden);
const key = (name, more = {}) => EventUtils.synthesizeKey(name, more, window);
const EventUtils = { window, parent: window, _EU_Ci: Ci, _EU_Cc: Cc }; Services.scriptloader.loadSubScript("chrome://remote/content/external/EventUtils.js", EventUtils);
let made = 0;
/** The pages of a Space, with what they stand beside and in which group. The order among the others may change. */
const picture1 = id => gBrowser.tabs.filter(t => !t.closing && !t.pinned && !S.isEmptyPage(t) && !gSennit.peek.under(t) && S.describe(t).space == id).map(t => `${S.addressOf(t)} ${S.describe(t).pin ? "pin" : ""} beside [${t.splitview ? gSennit.split.pages(t.splitview).map(o => S.addressOf(o)).join(" ") : ""}] in ${t.group?.label ?? "no group"}`).sort().join("\n");
const undoNow = () => [...document.querySelectorAll("#sennit-message button")].find(b => b.textContent.trim() == "Undo")?.click();
const same = async (before, id, what) => { for (let i = 0; i < 20 && picture1(id) != before; i++) { await wait(100); } const now = picture1(id); if (now != before) throw new Error(`Undo after ${what} gave back something else: ${JSON.stringify(before)} became ${JSON.stringify(now)}`); };
const DO = {
  open: () => { gBrowser.selectedTab = gBrowser.addTrustedTab(url(`Page ${++made}`, one(["teal", "crimson", "gold"]))); },
  openBehind: () => gBrowser.addTrustedTab(url(`Page ${++made}`)),
  close: () => { const tab = one(shown()); tab && gBrowser.removeTab(tab); },
  closeKey: () => document.getElementById("cmd_close").doCommand(),
  back: () => gBrowser.tabs.length < 40 && SessionStore.getClosedTabCount(window) && SessionWindowUI.undoCloseTab(window),
  pick: () => { const tab = one(shown()); if (tab) gBrowser.selectedTab = tab; },
  next: () => gBrowser.tabContainer.advanceSelectedTab(one([1, -1]), true),
  move: () => { const tab = one(plain()); tab && gBrowser.moveTabTo(tab, { tabIndex: chance(gBrowser.tabs.length) }); },
  pin: () => { const tab = one(plain()); return tab && SpaceRules.canKeep(tab.linkedBrowser.currentURI.spec) && S.pin(tab); },
  unpin: () => { const tab = one(gBrowser.tabs.filter(t => S.describe(t).pin)); return tab && S.unpin(tab); },
  group: () => { const tabs = plain().slice(0, 1 + chance(3)).filter(t => !t.group && !t.splitview); tabs.length && gBrowser.addTabGroup(tabs, { label: `G${++made}` }); },
  ungroup: () => one(gBrowser.tabGroups)?.ungroupTabs(),
  fold: () => { const group = one(gBrowser.tabGroups); if (group) group.collapsed = !group.collapsed; },
  split: () => { const [a, b] = plain().filter(t => !t.splitview && !t.group); return b && gSennit.split.join([b], a); },
  unsplit: () => gBrowser.tabs.find(t => t.splitview)?.splitview.unsplitTabs(),
  space: () => S.switchTo(one(Spaces.all)),
  newSpace: () => Spaces.all.length < 6 && S.create({ name: `Space ${++made}`, icon: "school", color: one(SpaceRules.COLORS), container: 0, home: chance(2) ? null : undefined }),
  dropSpace: () => Spaces.all.length > 1 && S.delete(one(Spaces.all)),
  home: () => BrowserCommands.home(),
  homeBack: () => gSennit.home.goBack?.(),
  notes: () => gSennit.panel.toggle(one(["notes", "bookmarks", "history"])),
  pickUp: () => gSennit.pickUp.open(),
  pickUpEnd: () => gSennit.pickUp.close(),
  form: () => S.openForm(chance(2) ? S.now : undefined),
  formEnd: () => S.closeForm(),
  look: () => gSennit.Layout.set({ [one(["edge"])]: one(["top", "bottom", "left", "right"]) }),
  look2: () => gSennit.Layout.set({ address: one(["bar", "column"]), buttons: one(["corner", "strip"]), spacing: one(["comfortable", "dense", "touch"]) }),
  compact: () => gSennit.Layout.set({ compact: !!chance(2), hide: one(["both", "tabs", "bar", "titles"]) }),
  undoLook: () => gSennit.Layout.undo(),
  size: () => window.resizeTo(one([560, 700, 900, 1280]), one([500, 700, 800])),
  edge: () => point(...one([[0, 300], [innerWidth - 1, 300], [300, 0], [300, innerHeight - 1], [innerWidth / 2, innerHeight / 2], [100, 0]])),
  sleep: () => { const tab = one(gBrowser.tabs.filter(t => !t.selected && t.linkedPanel && !t.splitview)); tab && gBrowser.discardBrowser(tab, true); },
  address: () => { gURLBar.focus(); gURLBar.select(); },
  escape: () => key("KEY_Escape"),
  page: () => gBrowser.selectedBrowser.focus(),
  full: () => (window.fullScreen = !window.fullScreen),
  focusOn: () => !gSennit.focus?.now && gSennit.focus?.start({ text: "Write", what: one(["page", "space"]), minutes: 0, sites: [] }),
  focusTwo: () => { const second = !gSennit.focus?.now && !S.isEmptyPage(S.front) && !gSennit.home.isOver && !S.front.splitview && gSennit.focus.seconds()[0]; second && gSennit.focus.start({ text: "Compare", what: "two", second, minutes: 0, sites: [] }); },
  dropUndo: async () => { if (Spaces.all.length < 2 || gSennit.peek.shown || gSennit.focus?.now) { return; } await S.flush(gBrowser.tabs); const space = one(Spaces.all), before = picture1(space.id); await S.delete(space); await wait(150); if (Spaces.all.some(s => s.id == space.id)) { return; } undoNow(); await same(before, space.id, "deleting a Space"); },
  moveUndo: async () => { const tab = !gSennit.peek.shown && !gSennit.focus?.now && one(plain().filter(t => !S.isEmptyPage(t) && !S.describe(t).pin)); const to = one(Spaces.all); if (!tab || to.id == S.now.id) { return; } const here = S.now.id, before = picture1(here); S.moveTo(tab, to); await wait(150); undoNow(); await same(before, here, "moving to another Space"); },
  focusOff: () => gSennit.focus?.now && gSennit.focus.end(),
  peek: () => { const tab = gBrowser.selectedTab; if (/^http/.test(tab.linkedBrowser.currentURI.spec) && !gSennit.home.isOver && !tab.closing) { gSennit.peek.next = tab; gBrowser.addTrustedTab(url(`Peek ${++made}`)); } },
  essential: () => { const tab = one(plain().filter(t => !S.isEmptyPage(t) && !t.splitview && /^http/.test(t.linkedBrowser.currentURI.spec))); tab && gBrowser.pinTab(tab); },
  common: () => { const tab = one(gBrowser.tabs.filter(t => t.pinned)); tab && gBrowser.unpinTab(tab); },
  toSpace: () => { const tab = one(plain().filter(t => !S.isEmptyPage(t))); return tab && S.moveTo(tab, one(Spaces.all)); },
  groupToSpace: () => { const group = one(gBrowser.tabGroups.filter(g => !g.hidden)); return group && S.moveGroupTo(group, one(Spaces.all)); },
  choose: () => plain().filter(t => !S.isEmptyPage(t) && !t.hidden && !chance(3)).forEach(t => gBrowser.addToMultiSelectedTabs(t)),
  pinChosen: () => { const tab = one(plain().filter(t => !S.isEmptyPage(t))); return tab && S.pinChosen(tab); },
  closeChosen: () => gBrowser.multiSelectedTabsCount > 1 && gBrowser.multiSelectedTabsCount < 4 && gBrowser.removeMultiSelectedTabs(),
  spaceOrder: () => S.move(S.now, one([1, -1])),
  spaceLook: () => S.edit(S.now, { name: `Space ${++made}`, color: one(SpaceRules.COLORS) }),
  splitMore: () => { const view = gSennit.split.now, more = plain().filter(t => !t.splitview && !t.group && !S.isEmptyPage(t))[0]; return view && more && !gSennit.split.refuses([more], view.tabs[0]) && gSennit.split.join([more], view.tabs[0]); },
  splitWay: () => gSennit.split.now && gSennit.split.next(gSennit.split.now),
  splitSwap: () => gSennit.split.now && gSennit.split.swap(...gSennit.split.now.tabs.slice(0, 2)),
  splitLeave: () => { const tab = gSennit.split.now?.tabs[0]; tab && gSennit.split.leave(tab); },
  splitKey: () => gSennit.split.toggle(),
  peekTab: () => gSennit.peek.shown && gSennit.peek.toTab(),
  peekBeside: () => gSennit.peek.shown && !gSennit.split.refuses([gSennit.peek.shown], gSennit.peek.under(gSennit.peek.shown)) && gSennit.peek.toBeside(),
  undo: () => [...document.querySelectorAll("button")].find(b => b.textContent.trim() == "Undo" && b.checkVisibility())?.click(),
  settings: () => openPreferences(one(["paneSennitLook", "paneSennitTabs", "paneGeneral"])),
  shelf: () => gSennit.bookmarks.toggleShelf(),
  homeEdit: () => gSennit.home.isOver && gSennit.home.edit(!gSennit.home.editing),
  homeAdd: () => gSennit.home.editing && gSennit.home.add(one(Object.keys(gSennit.cards))),
  homeCard: () => { const id = gSennit.home.editing && one([...gSennit.home.boxes.keys()]); id && (chance(2) ? gSennit.home.duplicate(id) : gSennit.home.remove(id)); },
  otherWindow: async () => {
    const tab = one(plain().filter(t => !S.isEmptyPage(t) && !t.splitview && !t.group)); if (!tab || plain().length < 3) { return; }
    const there = gBrowser.replaceTabWithWindow(tab); for (let i = 0; i < 30 && !(there.gBrowserInit?.delayedStartupFinished && there.gSennit?.spaces?.on); i++) { await wait(100); }
    await wait(300); const back = there.gBrowser.selectedTab; if (chance(2) && !there.gSennit.spaces.isEmptyPage(back)) { gBrowser.adoptTab(back, { tabIndex: chance(gBrowser.tabs.length), selectTab: !!chance(2) }); await wait(300); } there.closed || there.close(); window.focus();
  },
  peekEnd: () => gSennit.peek.shown && gSennit.peek.close(),
};
const said = [], hear = { observe: message => { if (message instanceof Ci.nsIScriptError && !(message.flags & Ci.nsIScriptError.warningFlag) && /sennit/.test(`${message.sourceName} ${message.errorMessage}`)) said.push(`${message.errorMessage} ${message.sourceName.split("/").at(-1)}:${message.lineNumber}`); } };
Services.console.registerListener(hear);
const { ConsoleAPIStorage } = Cc["@mozilla.org/consoleAPI-storage;1"] ? { ConsoleAPIStorage: Cc["@mozilla.org/consoleAPI-storage;1"].getService(Ci.nsIConsoleAPIStorage) } : {}, log = event => event.level == "error" && /sennit/.test(event.filename) && said.push(`console: ${event.arguments.map(a => a?.stack ? `${a} ${a.stack.split("\n")[0]}` : String(a)).join(" ")}`.slice(0, 300));
ConsoleAPIStorage?.addLogEventListener(log, Services.scriptSecurityManager.getSystemPrincipal());
/** What is wrong with the window now, in words */
const wrong = () => {
  if (gCustomizeMode._customizing) return [];
  const found = [], ids = new Set(Spaces.all.map(s => s.id)), tab = gBrowser.selectedTab, isHome = document.getElementById("sennit-home")?.checkVisibility() ?? false;
  for (const t of gBrowser.tabs.filter(t => !t.closing && !gSennit.peek.under(t))) { const { space, essential } = S.describe(t); if (!essential && !ids.has(space)) found.push(`a tab without a Space: ${t.label}`); if (!t.hidden && !essential && space != S.now.id) found.push(`a tab of another Space is shown: ${t.label}`); if (t.hidden && !essential && space == S.now.id && !gSennit.focus?.now && !S.isEmptyPage(t) && !gSennit.peek.under(t)) found.push(`a tab of this Space is hidden: ${t.label}`); }
  if (!ids.has(S.now.id)) found.push("the Space in front does not exist");
  let lost = 0; SpaceRules.clean(JSON.parse(JSON.stringify(Spaces.data)), Spaces.newId, () => lost++); if (lost) found.push("the file of Spaces has a part nobody can read");
  if (gSennit.root.hasAttribute("sennit-gliding")) found.push("something still glides");
  if (tab.closing || !tab.isConnected) found.push("the open tab is gone");
  if (gBrowser._printPreviewBrowsers.size && !gSennit.peek.shown) found.push("a page stays awake behind the one in front");
  if (S.front != tab && !gSennit.peek.shown) found.push("Peek is open and does not show");
  if (gBrowser.tabs.some(t => t.splitview && t.splitview.tabs.length < 2)) found.push("a split view of one page");
  if (!isHome && !gBrowser.selectedBrowser.checkVisibility()) found.push("neither a page nor Home is there");
  return found;
};
const past = [], names = [...Object.keys(DO), ...["open", "openBehind", "openBehind", "openBehind", "openBehind", "openBehind", "pin", "split", "group", "peek", "pick", "pick", "space"]];
for (let i = 0; i < 5; i++) { DO.openBehind(); }
await wait(1000);
for (let step = 0; step < STEPS && bad.length < 3; step++) {
  const name = one(names); past.push(name);
  const tell = what => bad.push(`seed ${SEED}, step ${step}: ${what}. Before: ${past.slice(-8).join(", ")}`);
  try { await Promise.race([DO[name](), wait(9000).then(() => { throw new Error("it took 9 seconds"); })]); } catch (error) { tell(`${name}: ${error} ${(error.stack ?? "").split("\n").slice(0, 3).join(" < ")}`); }
  await wait(chance(3) ? 60 : 450);
  let found = wrong(); for (let i = 0; found.length && i < 12; i++) { await wait(200); found = wrong(); } // It may still be on its way.
  found.length && tell([...new Set(found)].join("; ")); said.splice(0).forEach(tell);
}
Services.console.unregisterListener(hear); ConsoleAPIStorage?.removeLogEventListener(log); window.fullScreen = false;
