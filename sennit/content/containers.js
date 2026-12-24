/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/* The list of containers, with a form for one and what depends on it before it is deleted. */

"use strict";

{
  const { Containers } = ChromeUtils.importESModule("resource:///modules/sennit/Containers.sys.mjs");
  const { h, tile } = gSennit;

  const some = names => names.slice(0, 5).join(", ") + (names.length > 5 ? ` and ${names.length - 5} more` : "");
  const button = (text, onclick, more = {}) => h("button", { type: "button", class: "sennit-button", onclick, ...more }, text);

  Object.assign(gSennit.spaces, {
    /** @param {string} focus the label of the button to start on, after coming back from the form */
    openContainers(focus = "") {
      const all = Containers.all;
      const list = h(
        "ul",
        { class: "sennit-list" },
        ...all.map(one => {
          const { spaces } = Containers.dependents(one.id);
          return h(
            "li",
            {},
            tile(one, true),
            h(
              "span",
              { class: "text" },
              h("span", { dir: "auto" }, one.name),
              h("span", { class: "note", dir: "auto" }, spaces.length ? `Used by ${some(spaces)}` : "Not used by a Space")
            ),
            button("Edit", () => this.openContainer(one), { "aria-label": `Edit ${one.name}` }),
            button("Delete", () => this.askToDelete(one), { "aria-label": `Delete ${one.name}` })
          );
        })
      );
      const done = button("Done", () => this.closeForm());
      this.openSheet(
        [
          h("h1", {}, "Containers"),
          h("p", {}, "Each container keeps its own logins, so one site can be open with two accounts."),
          all.length ? list : h("p", { class: "note" }, "No containers yet."),
          h("div", { class: "sennit-row" }, h("button", { type: "button", class: "sennit-button main", onclick: () => this.openContainer() }, "New container"), done),
        ],
        [...list.querySelectorAll("button")].find(b => b.getAttribute("aria-label") == focus) ?? done
      );
    },

    openContainer(one = null) {
      const form = one ? { ...one } : { name: "", icon: "user", color: "blue" };
      const name = h("input", { class: "sennit-field", id: "sennit-name", maxlength: 40, dir: "auto", value: form.name });
      const wrong = h("p", { class: "sennit-wrong", role: "alert", hidden: true }, "Give the container a name.");
      const save = event => {
        event.preventDefault();
        form.name = name.value.trim();
        wrong.hidden = !!form.name;
        name.toggleAttribute("aria-invalid", !form.name);
        if (!form.name) {
          name.focus();
          return;
        }
        Containers.save(one?.id, form);
        this.openContainers(`Edit ${form.name}`);
      };
      this.openSheet(
        [
          h("h1", {}, one ? "Edit container" : "New container"),
          h("div", {}, h("label", { class: "name", for: "sennit-name" }, "Name"), name, wrong),
          this.lookField(form),
          h(
            "div",
            { class: "sennit-row" },
            h("button", { class: "sennit-button main" }, one ? "Save changes" : "Create container"),
            button("Cancel", () => this.openContainers(one && `Edit ${one.name}`))
          ),
        ],
        name,
        save
      );
    },

    askToDelete(one) {
      const { essentials, tabs, spaces } = Containers.dependents(one.id);
      const row = (title, names) => names.length && h("div", {}, h("dt", {}, title), h("dd", { dir: "auto" }, some(names)));
      const keep = button("Keep it", () => this.openContainers(`Delete ${one.name}`));
      const remove = button("Delete container", async () => {
        remove.disabled = keep.disabled = true;
        await Containers.delete(one.id);
        this.openContainers();
        gSennit.say(`Deleted ${one.name}`);
      });
      remove.classList.add("danger");
      this.openSheet(
        [
          h("h1", { dir: "auto" }, `Delete ${one.name}?`),
          h("p", {}, "Its logins, cookies and site data are deleted from this computer. This cannot be undone. The websites may still count you as signed in."),
          h(
            "dl",
            { class: "sennit-facts" },
            ...[
              row("Essentials that go", essentials),
              row(`Open tabs that close (${tabs.length})`, tabs),
              row("Spaces that go on without a container", spaces),
            ].filter(Boolean)
          ),
          h("div", { class: "sennit-row" }, remove, keep),
        ],
        keep
      );
    },

    /** Firefox's menus open its own settings page with this command. */
    replaceSettings() {
      document.getElementById("Browser:OpenAboutContainers").addEventListener("command", event => {
        event.stopPropagation();
        this.openContainers();
      });
    },
  });
}
