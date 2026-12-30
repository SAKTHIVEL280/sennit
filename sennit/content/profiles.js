/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/* Separate profiles (docs/product.md): the name of the one a window belongs to stands on it, above the tabs or before
   them, once there are two. A click opens the small list. Without a name on the window, the main menu opens it.

   A profile knows the name, icon and color of the others and nothing else, so it can only change or delete itself. */

"use strict";

{
  const { Profiles } = ChromeUtils.importESModule("resource:///modules/sennit/Profiles.sys.mjs");
  const { Spaces } = ChromeUtils.importESModule("resource:///modules/sennit/Spaces.sys.mjs");
  const { Stored } = ChromeUtils.importESModule("resource:///modules/sennit/Stored.sys.mjs");
  const { SpaceRules } = ChromeUtils.importESModule("resource:///modules/sennit/SpaceRules.sys.mjs");
  const { h, icon, tile, spaces } = gSennit;
  const { button } = gSennit.controls;
  const byId = id => document.getElementById(id);

  /** The profile's icon on its color as a picture, for the taskbar of Windows. */
  const badge = async look => {
    const size = 48;
    const mark = tile(look, true);
    document.body.append(mark); // For its colors
    const { backgroundColor, color } = getComputedStyle(mark);
    mark.remove();
    const drawing = icon(look.icon, size);
    for (const [name, value] of Object.entries({ x: 8, y: 8, width: 32, height: 32, fill: "none", stroke: color, "stroke-width": 2.25, "stroke-linecap": "round", "stroke-linejoin": "round" })) {
      drawing.setAttribute(name, value);
    }
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><rect width="${size}" height="${size}" rx="12" fill="${backgroundColor}"/>${new XMLSerializer().serializeToString(drawing)}</svg>`;
    const picture = new Image(size, size);
    picture.src = `data:image/svg+xml,${encodeURIComponent(svg)}`;
    await picture.decode();
    const canvas = h("canvas", { width: size, height: size });
    canvas.getContext("2d").drawImage(picture, 0, 0);
    return new File([await new Promise(done => canvas.toBlob(done))], "profile.png", { type: "image/png" });
  };

  gSennit.profiles = {
    init() {
      if (gSennit.private.isOn) {
        return;
      }
      const item = document.createXULElement("toolbarbutton");
      item.id = "sennit-menu-profiles";
      item.className = "subviewbutton";
      item.setAttribute("label", "Profiles");
      item.addEventListener("command", () => this.toggle());
      item.hidden = !Profiles.canMake;
      PanelMultiView.getViewNode(document, "sennit-menu-customize").before(item);
      this.names = [0, 1].map(() => h("button", { class: "sennit-who", hidden: !Profiles.expected, "aria-haspopup": "dialog", "aria-expanded": "false", onclick: () => this.toggle() }));
      byId("sidebar-container").prepend(this.names[0]);
      gBrowser.tabContainer.prepend(this.names[1]);
      const stop = Profiles.listen(() => this.draw());
      window.addEventListener("unload", stop, { once: true });
      Profiles.load().then(() => this.draw(), console.error);
    },

    draw() {
      const { here, all } = Profiles;
      for (const name of this.names) {
        name.hidden = all.length < 2;
        if (here) {
          name.replaceChildren(tile(here, true), h("span", { dir: "auto" }, here.name), icon("chevron-down"));
          name.title = here.name;
          name.setAttribute("aria-label", `Profile: ${here.name}`);
        }
      }
      gBrowser.updateTitlebar(); // It ends with the name.
    },

    toggle() {
      this.pop ? this.close() : this.show(Profiles.all.length < 2 ? this.form() : this.list());
    },

    close() {
      const { pop } = this;
      if (!pop) {
        return;
      }
      const inside = pop.contains(document.activeElement);
      this.pop = null;
      pop.remove();
      this.names.forEach(name => name.setAttribute("aria-expanded", "false"));
      if (inside) {
        (this.names.find(name => name.checkVisibility()) ?? gBrowser.selectedBrowser).focus();
      }
      if (pop.typedIn) {
        gSennit.say("Your changes were not saved", null, [["Open them again", () => this.show(pop.parts)]]);
      }
    },

    /** @param {Array} parts the heading, then what stands under it */
    show(parts) {
      if (this.pop) {
        this.pop.typedIn = null; // One step leads to the next.
      }
      this.close();
      spaces.closeForm();
      spaces.leavePops(this);
      const [title, ...rest] = parts;
      const pop = h(
        "section",
        { id: "sennit-profiles", tabindex: -1, class: "sennit-pop", popover: "manual", role: "dialog", "aria-label": title },
        h("div", { class: "head" }, h("h2", { dir: "auto" }, title), h("button", { type: "button", class: "close", title: "Close", "aria-label": "Close", onclick: () => this.close() })),
        ...rest
      );
      pop.parts = parts;
      pop.addEventListener("input", event => (pop.typedIn = event.target));
      pop.addEventListener("keydown", event => {
        if (event.key == "Escape") {
          event.preventDefault();
          this.close();
        }
      });
      this.pop = pop;
      document.body.append(pop);
      pop.showPopover();
      const name = this.names.find(one => one.checkVisibility());
      name?.setAttribute("aria-expanded", "true");
      gSennit.remind.place(name?.getBoundingClientRect(), pop);
      gSennit.arrive(pop);
      (pop.querySelector(".first, input, li button") ?? pop.querySelector("button")).focus();
      gSennit.clickAway(pop, ".sennit-who, #sennit-message", () => this.close());
    },

    list() {
      const entry = profile => {
        const inside = [tile(profile, true), h("span", { class: "cut", dir: "auto", title: profile.name }, profile.name)];
        return h("li", {}, profile.here ? h("div", { "aria-current": "true" }, ...inside, h("span", { class: "note" }, "This window")) : h("button", { onclick: () => this.open(profile) }, ...inside));
      };
      return [
        "Profiles",
        h("ul", {}, ...Profiles.all.map(entry)),
        h("div", { class: "sennit-row" }, button("edit", "Edit this one", () => this.show(this.form(Profiles.here))), button("new", "New profile", () => this.show(this.form()))),
      ];
    },

    open(profile) {
      this.close();
      Profiles.open(profile.id).catch(error => {
        console.error(error);
        gSennit.say(`${profile.name} could not be opened`);
      });
    },

    /** For a new one, or for this one. The fields are those of a Space. */
    form(profile = null) {
      const color = SpaceRules.COLORS.find(one => !Profiles.all.some(other => other.color == one)) ?? SpaceRules.COLORS[0];
      const form = profile ? { ...profile } : { name: "", icon: "star", color };
      const taken = name => Profiles.all.some(other => other.id != form.id && other.name.toLowerCase() == name.toLowerCase());
      const name = spaces.nameField(form, "profile", 40, taken);
      const wrong = h("p", { class: "sennit-wrong", role: "alert" });
      const save = async event => {
        event.preventDefault();
        if (!name.read() || send.disabled) {
          return;
        }
        send.disabled = true;
        wrong.textContent = "";
        try {
          const look = { name: form.name, icon: form.icon, color: form.color, badge: await badge(form) };
          await (profile ? Profiles.change(look) : Profiles.create(look));
          if (this.pop?.contains(send)) {
            this.pop.typedIn = null;
            this.close();
          }
          gSennit.say(profile ? `Changed ${form.name}` : `${form.name} opens in its own window`);
        } catch (error) {
          console.error(error);
          wrong.textContent = profile ? "It could not be saved. Try again." : "It could not be made. Look whether the disk is full, then try again.";
        }
        send.disabled = false;
      };
      const send = h("button", { class: "sennit-button main" }, profile ? "Save changes" : "Create and open");
      return [
        profile ? "Edit this profile" : "New profile",
        h(
          "form",
          { novalidate: true, onsubmit: save },
          !profile && h("p", {}, "It has its own bookmarks, notes, passwords and Spaces."),
          name.part,
          spaces.lookField(form),
          wrong,
          h(
            "div",
            { class: "sennit-row" },
            send,
            button("cancel", "Cancel", () => {
              this.pop.typedIn = null;
              this.close();
            }),
            profile && button("delete", "Delete", () => this.askToDelete(), { class: "sennit-button danger" })
          )
        ),
      ];
    },

    async askToDelete() {
      const { here } = Profiles;
      const [{ bookmarks, passwords }, { records }] = await Promise.all([Profiles.counts(), Stored.list()]);
      const tabs = BrowserWindowTracker.orderedWindows.reduce((sum, win) => sum + win.gBrowser.openTabs.filter(tab => !spaces.isEmptyPage(tab)).length, 0);
      const written = Object.entries(records).reduce((sum, [kind, n]) => sum + (kind == "bookmark" ? 0 : n), 0);
      const number = new Services.intl.NumberFormat();
      const wrong = h("p", { class: "sennit-wrong", role: "alert" });
      const act = async event => {
        event.target.disabled = true;
        try {
          if (await Profiles.deleteThis()) {
            return;
          }
        } catch (error) {
          console.error(error);
          wrong.textContent = "It could not be deleted. Nothing was closed.";
        }
        event.target.disabled = false;
      };
      this.show([
        `Delete ${here.name}?`,
        h("p", {}, "This deletes it from this computer for good, also its history and settings. Undo cannot bring it back."),
        h(
          "dl",
          {},
          ...[["Spaces", Spaces.all.length], ["Open tabs", tabs], ["Bookmarks", bookmarks], ["Notes, tasks and more", written], ["Passwords", passwords]].map(([what, n]) =>
            h("div", {}, h("dt", {}, what), h("dd", {}, number.format(n)))
          )
        ),
        wrong,
        h("div", { class: "sennit-row" }, button("keep", "Keep it", () => this.close(), { class: "sennit-button main first" }), button("sure", "Delete profile", act, { class: "sennit-button danger" })),
      ]);
    },
  };
}
