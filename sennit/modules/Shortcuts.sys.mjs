/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/**
 * What can be done with keys and with a move of the mouse (docs/customization.md, "Keys, mouse and gestures").
 *
 *   Shortcuts.all                          every command: { name, group, ids, run }
 *   Shortcuts.of(win)                      those that this system has
 *   Shortcuts.text(win, id)                its key, such as "Ctrl+T", or ""
 *   Shortcuts.read(event)                  the keys of a keydown: { text, problem, part } or with modifiers, key and keycode
 *   Shortcuts.holder(win, command, keys)   who has these keys now: { name, ids, fixed } or null
 *   Shortcuts.set(command, keys)           null for no key
 *   Shortcuts.reset(command)
 *   Shortcuts.snapshot()                   gives a function that brings all keys back
 *   Shortcuts.gestures, setGesture(way, command id), run(win, command id)
 *
 * Firefox keeps the changed keys (customKeys.json in the profile) and puts them on every window. Its own page for them,
 * about:keyboard, reads the same store.
 */

import { CustomKeys } from "moz-src:///browser/components/customkeys/CustomKeys.sys.mjs";
import { ShortcutUtils } from "resource://gre/modules/ShortcutUtils.sys.mjs";

const lazy = {};
ChromeUtils.defineESModuleGetters(lazy, {
  Layout: "resource:///modules/sennit/Layout.sys.mjs",
  Spaces: "resource:///modules/sennit/Spaces.sys.mjs",
});

const OWN = "sennit-key-";
const GESTURES = "sennit.gestures.actions";

const space = by => win => {
  const { all } = lazy.Spaces;
  const { spaces } = win.gSennit;
  if (spaces.on && all.length > 1) {
    spaces.switchTo(all.at((all.findIndex(one => one.id == spaces.now.id) + by) % all.length));
  }
};
const command = id => win => win.document.getElementById(id).doCommand();
const tab = by => win => win.gBrowser.tabContainer.advanceSelectedTab(by, true);
const scroll = what => win => win.goDoCommand(what);

/** Sennit's own commands, by the end of their ID. They have no key until someone wants one, so they take none away. */
const SENNIT = {
  "next-space": ["Next Space", space(1)],
  "last-space": ["Previous Space", space(-1)],
  "new-space": ["New Space", win => win.gSennit.spaces.openForm()],
  focus: ["Focus", win => win.gSennit.focus.toggle()],
  "pick-up": ["Pick up here", win => win.gSennit.pickUp.toggle()],
  panel: ["Side panel", win => win.gSennit.panel.toggle()],
  reading: ["Reading list in the side panel", win => win.gSennit.panel.toggle("reading")],
  notes: ["Notes in the side panel", win => win.gSennit.panel.toggle("notes")],
  compact: ["Compact mode", ({ gSennit: { Layout } }) => Layout.set({ compact: !Layout.get().compact })],
  split: ["Split view with the tab before", win => win.gSennit.split.toggle()],
  "find-tab": ["Search all tabs", win => win.gURLBar.search("% ", { searchModeEntry: "tabmenu" })],
  customize: ["Customize", win => win.gSennit.customize.open()],
  settings: ["Sennit Settings", win => win.openPreferences("sennitLook")],
};

/** What a private window has not. */
const NOT_PRIVATE = new Set(["next-space", "last-space", "new-space", "focus", "pick-up", "panel", "reading", "notes"]);
const inNormal = (id, run) => win => (NOT_PRIVATE.has(id) && win.gSennit.private.isOn ? win.gSennit.say("Not in a private window") : run(win));

/** Firefox's, as [ID or IDs of its keys, name, what a gesture does]. */
const FIREFOX = {
  Tabs: [
    ["key_newNavigatorTab", "New tab", win => win.BrowserCommands.openTab()],
    ["key_close", "Close the tab", win => win.BrowserCommands.closeTabOrWindow()],
    ["key_restoreLastClosedTabOrWindowOrSession", "Open the closed tab again", command("History:RestoreLastClosedTabOrWindowOrSession")],
    ["key_duplicateTab", "Duplicate the tab", command("Browser:DuplicateTab")],
    ["key_toggleMute", "Sound of the tab on or off"],
    ["key_selectTab1", "Tab 1"],
    ["key_selectTab2", "Tab 2"],
    ["key_selectTab3", "Tab 3"],
    ["key_selectTab4", "Tab 4"],
    ["key_selectTab5", "Tab 5"],
    ["key_selectTab6", "Tab 6"],
    ["key_selectTab7", "Tab 7"],
    ["key_selectTab8", "Tab 8"],
    ["key_selectLastTab", "Last tab"],
  ],
  "The page": [
    ["goBackKb", "Back", command("Browser:Back")],
    ["goBackKb2", "Back, second key"],
    ["goForwardKb", "Forward", command("Browser:Forward")],
    ["goForwardKb2", "Forward, second key"],
    ["goHome", "Home", win => win.BrowserCommands.home()],
    ["key_reload", "Reload", command("Browser:Reload")],
    ["key_reload2", "Reload, second key"],
    ["key_reload_skip_cache", "Reload everything anew"],
    ["key_reload_skip_cache2", "Reload everything anew, second key"],
    ["key_toggleReaderMode", "Reader view"],
    ["key_togglePictureInPicture", "Video in a window of its own"],
    ["key_fullZoomEnlarge", "Larger"],
    ["key_fullZoomReduce", "Smaller"],
    ["key_fullZoomReset", "Normal size"],
    ["key_screenshot", "Screenshot"],
    ["printKb", "Print"],
    ["key_savePage", "Save the page as a file"],
    ["openFileKb", "Open a file"],
  ],
  "Find and look up": [
    ["focusURLBar", "Go to the address"],
    ["focusURLBar2", "Go to the address, second key"],
    ["key_search", "Search the web"],
    ["key_search2", "Search the web, second key"],
    ["key_find", "Find in the page"],
    ["key_findAgain", "Find the next one"],
    ["key_findAgain2", "Find the next one, second key"],
    ["key_findPrevious", "Find the one before"],
    ["key_findPrevious2", "Find the one before, second key"],
  ],
  "Bookmarks and history": [
    ["addBookmarkAsKb", "Save the page as a bookmark"],
    ["bookmarkAllTabsKb", "Save all tabs as bookmarks"],
    ["viewBookmarksToolbarKb", "The bookmark shelf"],
    ["viewBookmarksSidebarKb", "Bookmarks in the side panel"],
    ["manBookmarkKb", "All bookmarks"],
    ["key_gotoHistory", "History in the side panel"],
    ["showAllHistoryKb", "History, second key"],
    ["key_openDownloads", "Downloads"],
    ["key_sanitize", "Clear history"],
  ],
  "Windows and more": [
    ["key_newNavigator", "New window"],
    ["key_privatebrowsing", "New private window"],
    ["key_closeWindow", "Close the window"],
    ["key_undoCloseWindow", "Open the closed window again"],
    [["key_enterFullScreen", "key_exitFullScreen"], "Full screen"],
    ["key_openAddons", "Extensions"],
    ["key_quitApplication", "Close Sennit"],
    ["key_viewInfo", "About this page"],
    ["key_aboutProcesses", "Process manager"],
    ["key_switchTextDirection", "Direction of writing"],
    ["key_viewSource", "Source of the page"],
    ["key_toggleToolboxF12", "Developer tools"],
  ],
};

const all = [
  ...Object.entries(SENNIT).map(([id, [name, run]]) => ({ name, group: "Sennit", ids: [OWN + id], run: inNormal(id, run) })),
  ...Object.entries(FIREFOX).flatMap(([group, commands]) => commands.map(([ids, name, run]) => ({ name, group, ids: [ids].flat(), run }))),
];
const byKey = new Map(all.flatMap(one => one.ids.map(id => [id, one])));

/** What only a gesture does, because the keyboard has its own keys for it. */
const MOVES = {
  "next-tab": ["Next tab", tab(1)],
  "last-tab": ["Previous tab", tab(-1)],
  top: ["Top of the page", scroll("cmd_scrollTop")],
  bottom: ["Bottom of the page", scroll("cmd_scrollBottom")],
};
/** Every command a gesture can have, by a short ID. */
const moves = {
  ...Object.fromEntries(all.filter(one => one.run).map(one => [one.ids[0].replace(OWN, ""), one])),
  ...Object.fromEntries(Object.entries(MOVES).map(([id, [name, run]]) => [id, { name, run }])),
};
const FIRST = { left: "goBackKb", right: "goForwardKb", up: "key_newNavigatorTab", down: "key_close" };

/** Nobody can work without them. Firefox's edit keys are here too, so no command takes one. */
const WRITING = new Set(["C", "X", "V", "A", "Z", "Y"].map(key => `accel ${key}`).concat("accel,shift Z", "accel,shift V"));
const WINDOWS = new Set(["alt VK_F4", "alt VK_TAB", "alt,shift VK_TAB", "alt VK_ESCAPE", "accel VK_ESCAPE", "accel,shift VK_ESCAPE", "alt VK_SPACE", "alt  "]);
const TABS = new Set(["accel VK_TAB", "accel,shift VK_TAB", "accel VK_PAGE_UP", "accel VK_PAGE_DOWN"]);
/** Keys of Firefox's that do nothing in Sennit. They give way without a word. */
const UNUSED = new Set(["viewGenaiChatSidebarKb", "viewOpenTabsSidebarKb", "toggleSidebarKb", "key_addTabSplitView", "key_separateTabSplitView", "key_wrCaptureCmd", "key_wrToggleCaptureSequenceCmd"]);

const order = ["accel", "alt", "shift"];
const partsOf = modifiers => (modifiers ?? "").split(/[\s,]+/).filter(Boolean).map(one => (one == "control" ? "accel" : one)).sort((a, b) => order.indexOf(a) - order.indexOf(b));
const print = ({ modifiers, key, keycode }) => (key || keycode ? `${partsOf(modifiers)} ${keycode || key.toUpperCase()}` : "");
/** Shift only makes the sign, unless it is a letter: Ctrl and + need it on some keyboards and not on others. */
const same = (a, b) => {
  const loose = keys => (keys.key && !/^\p{L}$/u.test(keys.key) ? { ...keys, modifiers: partsOf(keys.modifiers).filter(one => one != "shift").join() } : keys);
  return !!print(a) && print(loose(a)) == print(loose(b));
};
const NAMES = { VK_LEFT: "Left", VK_RIGHT: "Right", VK_UP: "Up", VK_DOWN: "Down", VK_PAGE_UP: "Page up", VK_PAGE_DOWN: "Page down", VK_DELETE: "Delete", VK_ESCAPE: "Esc" };
const spell = ({ modifiers, key, keycode }) =>
  key || keycode
    ? [...partsOf(modifiers).map(one => ({ accel: "Ctrl", alt: "Alt", shift: "Shift" })[one]), NAMES[keycode] ?? (key == " " ? "Space bar" : ShortcutUtils.getKeyString(keycode, key?.toUpperCase()))].join("+")
    : "";
const keysOf = element => ({ modifiers: element.getAttribute("modifiers"), key: element.getAttribute("key"), keycode: element.getAttribute("keycode") });

const listeners = new Set();
const tell = () => listeners.forEach(listener => listener());

export const Shortcuts = {
  all,
  moves,

  /** Puts Sennit's own keys into a new window. */
  addTo(win) {
    const { document } = win;
    const set = document.createXULElement("keyset");
    set.id = "sennit-keys";
    for (const { ids, run } of all.filter(one => one.group == "Sennit")) {
      const key = document.createXULElement("key");
      key.id = ids[0];
      key.addEventListener("command", () => run(win));
      set.append(key);
    }
    document.getElementById("mainKeyset").after(set);
  },

  /** The commands of this window. Some keys of Firefox's exist on one system only. */
  of: win => all.filter(one => one.ids.every(id => win.document.getElementById(id))),

  listen(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },

  text(win, id) {
    const key = win.document.getElementById(id);
    return key ? spell(keysOf(key)) : "";
  },

  spell,

  isChanged: one => one.ids.some(id => CustomKeys.getDefaultKey(id)),

  /** @returns {object} the keys, `part` while only Ctrl, Alt or Shift are held, or a `problem` in words */
  read(event) {
    const { key } = event;
    const modifiers = [event.ctrlKey && "accel", event.altKey && "alt", event.shiftKey && "shift"].filter(Boolean).join();
    if (["Alt", "AltGraph", "Control", "Meta", "OS", "Shift"].includes(key)) {
      return { part: true, text: partsOf(modifiers).map(one => ({ accel: "Ctrl+", alt: "Alt+", shift: "Shift+" })[one]).join("") };
    }
    const isSign = key.length == 1;
    const keys = { modifiers, ...(isSign ? { key: key.toUpperCase() } : { keycode: { ArrowDown: "VK_DOWN", ArrowLeft: "VK_LEFT", ArrowRight: "VK_RIGHT", ArrowUp: "VK_UP" }[key] ?? ShortcutUtils.getKeycodeAttribute(key) }) };
    const text = spell(keys);
    const made = print(keys);
    const isFree = event.ctrlKey || event.altKey || /^F\d+$/.test(key);
    const problem =
      ["Dead", "Process", "Unidentified"].includes(key)
        ? "This key cannot be used."
        : event.metaKey
          ? "Windows needs its own key."
          : event.getModifierState("AltGraph")
            ? "Alt Gr is needed for writing."
            : WINDOWS.has(made)
              ? `Windows needs ${text}.`
              : TABS.has(made)
                ? `${text} always goes through the tabs.`
                : WRITING.has(made)
                  ? `${text} is needed for writing.`
                  : !isFree
                    ? "Add Ctrl or Alt to it."
                    : "";
    return { ...keys, text, problem };
  },

  /** @returns {object|null} `fixed` says in words why it cannot give them up */
  holder(win, one, keys) {
    for (const element of win.document.querySelectorAll("key")) {
      const { id } = element;
      if (one.ids.includes(id) || UNUSED.has(id) || !same(keysOf(element), keys)) {
        continue;
      }
      const other = byKey.get(id);
      if (other) {
        return other;
      }
      const isExtension = element.closest("keyset").id.startsWith("ext-keyset");
      return { name: isExtension ? "an extension" : "a developer tool", fixed: isExtension ? "An extension uses these keys. Change them under Extensions first." : id ? "" : "These keys belong to the size of the page.", ids: [id] };
    }
    return null;
  },

  /** The keys that a reset would bring back. */
  first: one => CustomKeys.getDefaultKey(one.ids[0]),

  /** Gives the command these keys, or none, and takes them from everyone else. */
  set(win, one, keys) {
    if (keys) {
      for (const element of win.document.querySelectorAll("key[id]")) {
        if (!one.ids.includes(element.id) && same(keysOf(element), keys)) {
          CustomKeys.clearKey(element.id);
        }
      }
    }
    for (const id of one.ids) {
      const { modifiers, key, keycode } = keys ?? {};
      CustomKeys.changeKey(id, { modifiers: modifiers || undefined, key, keycode });
    }
    tell();
  },

  reset(win, one) {
    const keys = this.first(one);
    if (keys && print(keys)) {
      this.set(win, one, keys);
    }
    one.ids.forEach(id => CustomKeys.resetKey(id));
    tell();
  },

  resetAll() {
    CustomKeys.resetAll();
    tell();
  },

  /** @returns {Function} brings the keys of now back */
  snapshot(win) {
    const now = [...win.document.querySelectorAll("key[id]")].filter(element => CustomKeys.getDefaultKey(element.id)).map(element => [element.id, keysOf(element)]);
    return () => {
      CustomKeys.resetAll();
      for (const [id, { modifiers, key, keycode }] of now) {
        CustomKeys.changeKey(id, { modifiers: modifiers ?? undefined, key: key ?? undefined, keycode: keycode ?? undefined });
      }
      tell();
    };
  },

  /** What each direction does. An empty one does nothing. */
  get gestures() {
    let saved = {};
    try {
      saved = JSON.parse(Services.prefs.getStringPref(GESTURES, "{}")) ?? {};
    } catch {} // Someone changed it by hand.
    return Object.fromEntries(Object.entries(FIRST).map(([way, first]) => [way, saved[way] === "" || Object.hasOwn(moves, saved[way]) ? saved[way] : first]));
  },

  /** @returns {Function} brings the directions of now back */
  snapshotGestures() {
    const now = Services.prefs.getStringPref(GESTURES, "");
    return () => (now ? Services.prefs.setStringPref(GESTURES, now) : Services.prefs.clearUserPref(GESTURES));
  },

  setGesture(way, id) {
    Services.prefs.setStringPref(GESTURES, JSON.stringify({ ...this.gestures, [way]: id }));
  },
};
