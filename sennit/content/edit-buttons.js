/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/* The buttons of the bar as lists, in the section "Address" of Sennit Settings (docs/layouts.md, "Edit Layout"). Firefox
   keeps their places. Loaded after customize.js. */

"use strict";

{
  const { CustomizableUI } = ChromeUtils.importESModule("moz-src:///browser/components/customizableui/CustomizableUI.sys.mjs");
  const { FindControl } = ChromeUtils.importESModule("resource:///modules/sennit/FindControl.sys.mjs");
  const { h, button, icon, choices } = gSennit;
  const { act } = choices;
  const BAR = CustomizableUI.AREA_NAVBAR;
  const MORE = CustomizableUI.AREA_FIXED_OVERFLOW_PANEL;
  const GAP = "spring";
  /** Parts of Firefox that Sennit never shows, or shows only when they are needed. */
  const HIDDEN = new Set(["vertical-spacer", "fxa-toolbar-menu-button", "reset-pbm-toolbar-button", "alltabs-button", "sidebar-button", "library-button", "bookmarks-menu-button", "new-tab-button", "search-container", "preferences-button", "firefox-view-button"]);
  const STAYS = { "urlbar-container": "Always there. It shows which site you are on and what it may do.", "unified-extensions-button": "Always there. It shows which extensions can read a page." };
  const NAMES = { "sennit-focus-button": "Focus", "urlbar-container": "Address", "characterencoding-button": "Repair text", "share-tab-button": "Share" };

  const isGap = id => CustomizableUI.isSpecialWidget(id);
  const nameOf = (win, id) =>
    NAMES[id] ??
    FindControl.all.find(one => one.id == id)?.name ??
    (isGap(id) ? "Gap" : CustomizableUI.getWidget(id)?.label || CustomizableUI.getWidget(id)?.forWindow(win).node?.getAttribute("label") || id);
  const shown = area => CustomizableUI.getWidgetIdsInArea(area).filter(id => !HIDDEN.has(id));

  /** Puts the buttons of each area in this order and takes out the rest, except those that `stays` names. */
  const put = (wanted, stays = () => false) => {
    const all = wanted.flatMap(([, ids]) => ids);
    for (const [area] of wanted) {
      CustomizableUI.getWidgetIdsInArea(area).filter(id => !all.includes(id) && CustomizableUI.isWidgetRemovable(id) && !stays(id)).forEach(id => CustomizableUI.removeWidgetFromArea(id));
    }
    for (const [area, ids] of wanted) {
      ids.forEach((id, at) => CustomizableUI.addWidgetToArea(isGap(id) && !CustomizableUI.getWidgetIdsInArea(area).includes(id) ? GAP : id, area, at));
    }
  };
  /** @returns {Function} the way back to the places of now */
  const places = () => {
    const before = [BAR, MORE].map(area => [area, CustomizableUI.getWidgetIdsInArea(area)]);
    return () => put(before);
  };
  /** For a saved layout: the same, with the way back. */
  choices.bar = {
    HIDDEN,
    nameOf,
    arrange(wanted, stays) {
      const back = places();
      put(wanted, id => HIDDEN.has(id) || stays(id));
      return back;
    },
  };
  const change = how => {
    act(places());
    how();
  };
  /** Before or after another one of the same list. */
  const beside = (id, other, after) => {
    const { area, position } = CustomizableUI.getPlacementOfWidget(other);
    CustomizableUI.addWidgetToArea(id, area, position + (after ? 1 : 0)); // Firefox allows for the gap it leaves in the same bar.
  };

  let held = null; // the button whose line is dragged

  const lines = (win, area) => {
    const ids = area ? shown(area) : CustomizableUI.getUnusedWidgets(win.gNavToolbox.palette).map(one => one.id).filter(id => !HIDDEN.has(id) && !isGap(id));
    return ids.map((id, n) => {
      const name = nameOf(win, id);
      const stays = !!area && !CustomizableUI.isWidgetRemovable(id);
      const tool = (drawing, label, does, more) => h("button", { type: "button", class: "sennit-button icon", title: label, "aria-label": `${label}: ${name}`, "data-key": `${id}-${label}`, onclick: () => change(does), ...more }, drawing);
      const up = icon("chevron-down", 18);
      up.style.rotate = "180deg";
      const line = h(
        "div",
        { class: "line" },
        h("span", {}, h("span", { class: "name" }, name), h("span", { class: "small muted" }, stays ? (STAYS[id] ?? "Always there") : "")),
        h(
          "span",
          { class: "sennit-row" },
          ...(area
            ? [
                tool(up, "Earlier", () => beside(id, ids[n - 1], false), { disabled: !n }),
                tool(icon("chevron-down", 18), "Later", () => beside(id, ids[n + 1], true), { disabled: n == ids.length - 1 }),
                !stays && !isGap(id) && (area == BAR ? tool("»", "Behind the »", () => CustomizableUI.addWidgetToArea(id, MORE)) : tool("«", "Into the bar", () => CustomizableUI.addWidgetToArea(id, BAR))),
                !stays && tool(icon("x", 18), "Take out", () => CustomizableUI.removeWidgetFromArea(id)),
              ]
            : [tool(icon("plus", 18), "Add", () => CustomizableUI.addWidgetToArea(id, BAR))])
        )
      );
      if (area) {
        const half = event => {
          const { top, height } = line.getBoundingClientRect();
          return event.clientY > top + height / 2;
        };
        const mark = side => (side ? line.setAttribute("drop", side) : line.removeAttribute("drop"));
        const fits = () => held && held != id && (area == BAR || (CustomizableUI.isWidgetRemovable(held) && !isGap(held)));
        line.draggable = true;
        line.addEventListener("dragstart", event => {
          held = id;
          event.dataTransfer.setData("text/x-sennit-button", id);
          event.dataTransfer.effectAllowed = "move";
        });
        line.addEventListener("dragover", event => {
          if (fits()) {
            event.preventDefault();
            mark(half(event) ? "after" : "before");
          }
        });
        line.addEventListener("dragleave", () => mark());
        line.addEventListener("dragend", () => (held = null));
        line.addEventListener("drop", event => {
          event.preventDefault();
          mark();
          if (fits()) {
            const moved = held;
            held = null;
            change(() => beside(moved, id, half(event)));
          }
        });
      }
      return line;
    });
  };

  choices.buttons = win => {
    const [bar, more, rest] = [BAR, MORE, null].map(area => lines(win, area));
    const list = (title, rows, empty) => [h("h3", {}, title), h("div", { class: "group sennit-buttons" }, ...(rows.length ? rows : [h("p", { class: "small muted" }, empty)]))];
    return [
      ...list("Buttons in the bar", bar),
      h("div", { class: "sennit-row" }, button("Add a gap", () => change(() => CustomizableUI.addWidgetToArea(GAP, BAR)), { "data-key": "add-gap" }), button("Drag them in the window", () => win.gCustomizeMode.enter(), { "data-key": "toolbar" })),
      ...list("Behind the »", more, "Nothing. What has no room in the bar goes there by itself."),
      ...list("More buttons", rest, "All of them are in use."),
    ];
  };
}
