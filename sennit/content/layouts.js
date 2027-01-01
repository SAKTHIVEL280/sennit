/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/* Saved layouts: the list in the section "Look" of Sennit Settings, and the preview of a file, which stands over the page
   in the browser window. Both load this file, after edit-buttons.js. What a layout holds is in Layouts.sys.mjs. */

"use strict";

{
  const { Layouts } = ChromeUtils.importESModule("resource:///modules/sennit/Layouts.sys.mjs");
  const { h, button, choices, icon } = gSennit;
  const FILES = "*.json";

  choices.prefs.push(Layouts.PREF);

  /** A small drawing of where tabs and address stand, never a picture of a real page */
  const drawing = ({ tabs: { edge = "top" } = {}, address: { address } = {} }) =>
    h("span", { class: "sennit-drawing", "data-picture": address == "column" && /left|right/.test(edge) ? `address-column-${edge}` : `edge-${edge}`, "aria-hidden": "true" }, h("i"), h("i"), h("i"));

  const paints = colors => h("span", { class: "sennit-paints", "aria-hidden": "true" }, ...colors.map(color => h("i", { style: `--mark: ${color}` })));

  const tool = (drawn, name, one, key, act) => h("button", { type: "button", class: "sennit-button icon", title: name, "aria-label": `${name} ${one.name}`, "data-key": key, onclick: act }, icon(drawn, 18));

  const keep = one => {
    const before = Layouts.list();
    Layouts.save([...before, one]);
    return () => Layouts.save(before);
  };

  choices.layouts = win => {
    const saved = Layouts.list();
    const field = h("input", { class: "sennit-field", "data-key": "layout-name", placeholder: "Name", "aria-label": "Name of the layout", maxlength: 40, value: "", disabled: Layouts.isFull, onkeydown: event => event.key == "Enter" && !event.repeat && save() });
    const save = () => choices.act(keep(Layouts.take(win, field.value)));
    const file = one => {
      const text = `Sennit layout ${one.name.replace(/[^\p{L}\p{N} ._-]/gu, "").trim()}`.trim();
      return win.gSennit.library.pickFile("Export a layout", "Sennit layout", FILES, `${text}.json`).then(path => path && win.gSennit.layouts.write(one, path));
    };
    return [
      h("h3", {}, "Saved layouts"),
      h(
        "div",
        { class: "group sennit-layouts" },
        ...saved.map(one =>
          h(
            "div",
            { class: "line" },
            drawing(one),
            h("span", {}, h("span", { dir: "auto", class: "name" }, one.name), h("span", { class: "small muted" }, Layouts.about(one))),
            h(
              "span",
              { class: "sennit-row" },
              button("Use", () => choices.act(Layouts.use(win, one)), { "data-key": `layout-use-${one.id}`, "aria-label": `Use ${one.name}` }),
              tool("file-text", "Export", one, `layout-file-${one.id}`, () => file(one)),
              tool("x", "Delete", one, `layout-drop-${one.id}`, gSennit.once(() => (Layouts.save(Layouts.list().filter(({ id }) => id != one.id)), choices.act(() => Layouts.save(saved)))))
            )
          )
        ),
        h(
          "div",
          { class: "line" },
          h("span", {}, field),
          h("span", { class: "sennit-row" }, button("Save this layout", save, { "data-key": "layout-save", disabled: Layouts.isFull }))
        ),
        h("p", { class: "small muted" }, "It keeps where tabs, address and buttons stand, corners, spacing, letters and the colors of this Space.")
      ),
      h("div", { class: "sennit-row" }, button("Open a layout file", () => win.gSennit.layouts.pick(), { "data-key": "layout-open" })),
    ];
  };

  /** The browser window has these, because the preview stands over its page. */
  gSennit.layouts = {
    async pick() {
      const path = await gSennit.library.pickFile("Open a layout file", "Sennit layout", FILES);
      path && this.open(path);
    },

    async write(one, path) {
      try {
        await Layouts.write(one, path);
        gSennit.say("Exported the layout, without extensions and pictures");
      } catch (error) {
        console.error(error);
        gSennit.say("The layout could not be written");
      }
    },

    /** Shows what a file would change. Nothing changes before a person says so. */
    async open(path) {
      let read;
      try {
        read = await Layouts.read(path);
      } catch (error) {
        gSennit.say(error.message);
        return;
      }
      const { layout, left } = read;
      const { spaces } = gSennit;
      const missing = Layouts.missing(window, layout);
      const changes = Layouts.changes(window, layout);
      const chosen = new Set(changes.map(({ part }) => part));
      const now = Layouts.take(window, "Now");
      const then = { tabs: { ...now.tabs, ...layout.tabs }, address: { ...now.address, ...layout.address } };
      const take = button(
        "Use it",
        () => {
          spaces.closeForm();
          gSennit.say(`The layout ${layout.name} is used`, Layouts.use(window, layout, [...chosen]));
        },
        { class: "sennit-button main", "data-key": "layout-take" }
      );
      const save = button("Only save it", () => {
        spaces.closeForm();
        gSennit.say(`Saved ${layout.name}`, keep(layout));
      }, { "data-key": "layout-keep", disabled: Layouts.isFull });
      const cancel = button("Cancel", () => spaces.closeForm());
      const tell = part => event => {
        event.target.checked ? chosen.add(part) : chosen.delete(part);
        take.disabled = !chosen.size;
      };
      const out = [...left, ...missing.map(id => `${id}, a button this browser does not have`)];
      spaces.openSheet(
        [
          h("h1", { dir: "auto" }, layout.name),
          h("p", {}, changes.length ? "A layout from a file. Take out what you do not want. Nothing has changed yet." : "A layout from a file. Your window looks like this already."),
          changes.length && h("div", { class: "sennit-compare choices" }, h("figure", {}, drawing(now), h("figcaption", {}, "Now")), h("figure", {}, drawing(then), h("figcaption", {}, "With this layout"))),
          changes.length &&
            h(
              "div",
              { class: "sennit-changes" },
              ...changes.map(({ part, name, lines }) =>
                h(
                  "label",
                  { class: "sennit-choice" },
                  h("input", { type: "checkbox", checked: true, "data-key": `part-${part}`, onchange: tell(part) }),
                  h("span", {}, h("span", {}, name), ...lines.map(([what, from, to, had, has]) => h("span", { class: "note" }, `${what}: `, had && paints(had), from && `${from} → `, has && paints(has), to)))
                )
              )
            ),
          out.length && h("p", { class: "note left" }, `Left out: ${out.slice(0, 12).join("; ")}${out.length > 12 ? ` and ${out.length - 12} more` : ""}.`),
          h("div", { class: "sennit-row" }, changes.length && take, save, cancel),
        ].filter(Boolean),
        changes.length ? take : cancel
      );
    },
  };
}
