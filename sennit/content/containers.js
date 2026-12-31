/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/* The list of containers, with a form for one and what depends on it before it is deleted. */

"use strict";

{
  const { Containers } = ChromeUtils.importESModule("resource:///modules/sennit/Containers.sys.mjs");
  const { Bookmarks } = ChromeUtils.importESModule("resource:///modules/sennit/Bookmarks.sys.mjs");
  const { h, tile, button, row } = gSennit;

  const some = names => names.slice(0, 5).join(", ") + (names.length > 5 ? ` and ${names.length - 5} more` : "");

  Object.assign(gSennit.spaces, {
    /** @param {string} focus the label of the button to start on, after coming back from the form */
    openContainers(focus = "") {
      const all = Containers.all;
      const list = h(
        "ul",
        { class: "sennit-list" },
        !all.length && row("key", "No containers yet", "Make one to use a second account on the same site."),
        ...all.map(one => {
          const { spaces } = Containers.dependents(one.id);
          return row(
            tile(one, true),
            one.name,
            spaces.length ? `Used by ${some(spaces)}` : "Not used by a Space",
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
          list,
          h("div", { class: "sennit-row" }, h("button", { type: "button", class: "sennit-button main", onclick: () => this.openContainer() }, "New container"), done),
        ],
        [...list.querySelectorAll("button")].find(b => b.getAttribute("aria-label") == focus) ?? done
      );
    },

    openContainer(one = null) {
      const form = one ? { ...one } : { name: "", icon: "user", color: "blue" };
      const name = this.nameField(form, "container", 40);
      const save = event => {
        event.preventDefault();
        if (!name.read()) {
          return;
        }
        const now = Containers.all.find(c => c.id == one?.id);
        if (one && !now) {
          this.openContainers();
          gSennit.say(`${one.name} was deleted meanwhile`);
          return;
        }
        Containers.save(one?.id, one ? { ...now, ...this.changedIn(form, one) } : form);
        this.openContainers(`Edit ${form.name}`);
      };
      this.openSheet(
        [
          h("h1", {}, one ? "Edit container" : "New container"),
          name.part,
          this.lookField(form),
          h(
            "div",
            { class: "sennit-row" },
            h("button", { class: "sennit-button main" }, one ? "Save changes" : "Create container"),
            button("Cancel", () => this.openContainers(one && `Edit ${one.name}`))
          ),
        ],
        name.input,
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

    /**
     * Where saved pages open whose container was deleted. Another container means another account, so the person says it, once for each page.
     *
     * @param {object[]} lost bookmarks, or tasks as { url, title, record, container }
     * @param {function(object[])} go gets the bookmarks with the chosen container
     */
    askWhere(lost, go) {
      const own = this.now.container;
      const all = [...Containers.all, { id: 0, name: "No container" }].sort((a, b) => (b.id == own) - (a.id == own));
      const choose = async id => {
        this.closeForm();
        const saved = await gSennit.library.tried(Promise.all(lost.map(page => (page.guid ? Bookmarks : gSennit.library.store).change(page.guid ? page : page.record, { container: id }))));
        if (saved) {
          go(lost.map((page, i) => saved[i].bookmark ?? { ...page, record: saved[i].record, container: id }));
        }
      };
      const cancel = button("Cancel", () => this.closeForm());
      this.openSheet(
        [
          h("h1", {}, lost.length == 1 ? "Where should this page open?" : "Where should these pages open?"),
          h(
            "p",
            { dir: "auto" },
            lost.length == 1 ? `“${lost[0].title || lost[0].url}” was saved in a container that was deleted.` : `${lost.length} pages were saved in a container that was deleted.`,
            " Another container means other logins."
          ),
          h(
            "ul",
            { class: "sennit-list" },
            ...all.map(one => {
              const { spaces } = one.id ? Containers.dependents(one.id) : { spaces: [] };
              return row(one.id ? tile(one, true) : "world", one.name, spaces.length ? `Used by ${some(spaces)}` : "", button("Open", () => choose(one.id), { "aria-label": `Open in ${one.name}` }));
            })
          ),
          h("div", { class: "sennit-row" }, cancel),
        ],
        cancel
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
