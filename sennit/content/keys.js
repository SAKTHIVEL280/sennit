/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/* The section "Keys and mouse" of Sennit Settings (docs/customization.md). Loaded after customize.js. */

"use strict";

{
  const { Shortcuts } = ChromeUtils.importESModule("resource:///modules/sennit/Shortcuts.sys.mjs");
  const { h, button, icon, choices } = gSennit;
  const { choice, tick } = gSennit.controls;
  const { act, setPref } = choices;

  const GESTURES = "sennit.gestures";
  const WHEEL = "toolkit.tabbox.switchByScrolling";
  const DOUBLE = "browser.tabs.closeTabByDblclick";
  const WAYS = { left: "Move left", right: "Move right", up: "Move up", down: "Move down" };
  choices.prefs.push(GESTURES, `${GESTURES}.actions`, WHEEL, DOUBLE);

  let busy = null; // { command, held } while it listens, { command, keys, holder } while it asks, { command, problem } after a key that cannot be used
  const lines = new Map();

  const put = (command, change, focus = "key") => {
    const old = busy?.command;
    busy = change && { command, ...change };
    for (const one of new Set([old, command])) {
      const line = one && lines.get(one);
      if (line?.isConnected) {
        const now = draw(window.browsingContext.topChromeWindow, one);
        line.replaceWith(now);
        one == command && now.querySelector(`[data-does="${focus}"]`)?.focus();
      }
    }
  };

  /** Every key comes here while a line listens, also those of the window, such as Ctrl+W. */
  const listen = (win, command) => {
    const { windowRoot } = win;
    const stop = () => {
      windowRoot.removeEventListener("keydown", heard, true);
      windowRoot.removeEventListener("keyup", quiet, true);
      windowRoot.removeEventListener("mousedown", away, true);
      window.removeEventListener("blur", away);
      document.removeEventListener("visibilitychange", away);
      window.removeEventListener("pagehide", stop);
      stopNow = null;
    };
    const away = () => (stop(), put(command, null, ""));
    const quiet = event => {
      event.preventDefault(); // Alt alone would open the menu bar.
      event.stopImmediatePropagation();
    };
    const heard = event => {
      quiet(event);
      if (event.key == "Escape" && !event.ctrlKey && !event.altKey && !event.shiftKey) {
        away();
        lines.get(command).querySelector('[data-does="key"]').focus();
        return;
      }
      const keys = Shortcuts.read(event);
      if (keys.part) {
        put(command, { held: keys.text });
      } else if (keys.problem) {
        put(command, { held: "", problem: keys.problem });
      } else {
        stop();
        wish(win, command, keys);
      }
    };
    stopNow?.();
    stopNow = stop;
    windowRoot.addEventListener("keydown", heard, true);
    windowRoot.addEventListener("keyup", quiet, true);
    windowRoot.addEventListener("mousedown", away, true);
    window.addEventListener("blur", away);
    document.addEventListener("visibilitychange", away);
    window.addEventListener("pagehide", stop);
    put(command, { held: "" });
  };
  let stopNow = null;

  /** Takes the keys, or asks first when they do something else. */
  const wish = (win, command, keys, how = () => Shortcuts.set(win, command, keys)) => {
    const holder = Shortcuts.holder(win, command, keys);
    if (holder) {
      put(command, { keys, holder, how }, holder.fixed ? "key" : "yes");
      return;
    }
    busy = null;
    act(Shortcuts.snapshot(win));
    how();
    lines.get(command)?.querySelector('[data-does="key"]')?.focus();
  };

  const draw = (win, command) => {
    const { name, ids } = command;
    const now = busy?.command == command ? busy : {};
    const text = Shortcuts.text(win, ids[0]);
    const shown = now.held ?? (now.keys ? now.keys.text : text);
    const free = change => {
      act(Shortcuts.snapshot(win));
      change();
      lines.get(command)?.querySelector('[data-does="key"]')?.focus();
    };
    const tool = (drawing, label, does) => h("button", { type: "button", class: `sennit-button icon ${drawing}`, title: label, "aria-label": label, "data-key": `${ids[0]}-${drawing}`, onclick: does }, icon(drawing, 18));
    const { holder, problem } = now;
    const said = problem || (holder && (holder.fixed || `Already used for “${holder.name}”.`));
    const line = h(
      "div",
      { class: "line" },
      h("span", {}, h("span", { class: "name" }, name), h("span", { class: "small muted", role: "status" }, said || "")),
      h(
        "span",
        { class: "sennit-row" },
        ...(holder && !holder.fixed
          ? [
              h("kbd", { class: "key" }, shown),
              button("Use it here", () => ((busy = null), free(now.how)), { "data-does": "yes", "data-key": `${ids[0]}-yes`, class: "sennit-button main" }),
              button("Keep it as it is", () => put(command, null), { "data-key": `${ids[0]}-no` }),
            ]
          : [
              Shortcuts.isChanged(command) && tool("history", `Reset ${name}`, () => reset(win, command)),
              text && now.held == null && tool("x", `No key for ${name}`, () => free(() => Shortcuts.set(win, command, null))),
              h("button", { type: "button", class: "sennit-button key", "data-does": "key", "data-key": ids[0], "aria-label": now.held == null ? `${name}: ${text || "no key"}. Change` : "Press the keys", onclick: () => listen(win, command) }, now.held != null ? now.held || "Press the keys" : text || "None"),
            ])
      )
    );
    lines.set(command, line);
    return line;
  };

  const reset = (win, command) => {
    const keys = Shortcuts.first(command);
    const text = Shortcuts.spell(keys);
    const back = () => Shortcuts.reset(win, command);
    text ? wish(win, command, { ...keys, text }, back) : wish(win, command, {}, back);
  };

  choices.keys = win => {
    const on = Services.prefs.getBoolPref(GESTURES, false);
    const { gestures, moves } = Shortcuts;
    const groups = Map.groupBy(Shortcuts.of(win), one => one.group);
    return [
      h("h3", {}, "Mouse"),
      h(
        "div",
        { class: "group" },
        choice("wheel", "The wheel over the tabs", [[false, "Scrolls them"], [true, "Changes the tab"]], Services.prefs.getBoolPref(WHEEL), value => setPref(WHEEL, value)),
        choice("double", "A double click on a tab", [[false, "Does nothing"], [true, "Closes it"]], Services.prefs.getBoolPref(DOUBLE), value => setPref(DOUBLE, value)),
        tick("gestures", "Gestures", on, value => setPref(GESTURES, value), "Hold the right button on a page and move. A plain right click still opens the menu."),
        ...(on
          ? Object.entries(WAYS).map(([way, name]) =>
              h(
                "label",
                { class: "line" },
                h("span", {}, name),
                h(
                  "select",
                  { class: "sennit-field", "data-key": `gesture-${way}`, onchange: event => (act(Shortcuts.snapshotGestures()), Shortcuts.setGesture(way, event.target.value)) },
                  h("option", { value: "", selected: !gestures[way] }, "Nothing"),
                  ...Object.entries(moves).map(([id, one]) => h("option", { value: id, selected: gestures[way] == id }, one.name))
                )
              )
            )
          : [])
      ),
      ...[...groups].flatMap(([name, commands]) => [h("h3", {}, name), h("div", { class: "group sennit-keys" }, ...commands.map(one => draw(win, one)))]),
      h("div", { class: "sennit-row" }, button("Reset all shortcuts", () => (act(Shortcuts.snapshot(win)), (busy = null), Shortcuts.resetAll()), { "data-key": "reset-keys" })),
    ];
  };
}
