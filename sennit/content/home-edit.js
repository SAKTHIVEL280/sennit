/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/* Edit Home: the buttons on a card, its menu, dragging, and the panel with the look of Home.
   Everything goes through home.change(), so everything can be undone. */

"use strict";

{
  const { HomePictures } = ChromeUtils.importESModule("resource:///modules/sennit/HomePictures.sys.mjs");
  const { HomeRules } = ChromeUtils.importESModule("resource:///modules/sennit/HomeRules.sys.mjs");
  const { PATTERNS } = ChromeUtils.importESModule("resource:///modules/sennit/Paint.sys.mjs");
  const { Spaces } = ChromeUtils.importESModule("resource:///modules/sennit/Spaces.sys.mjs");
  const { h, icon, spaces } = gSennit;
  const { button, choice, colorControls, drops, pairs, redraw, slider, swatches, tick } = gSennit.controls;
  const { CARDS, FRAMES, WIDE } = HomeRules;

  const clamp = (value, least, most) => Math.max(least, Math.min(most, value));
  const byMouse = event => event?.detail > 0;
  const isRtl = element => getComputedStyle(element).direction == "rtl";
  Object.assign(gSennit.home, {
    /** The id of the Space whose Home is being edited, or an empty text. */
    editing: "",
    undos: [],
    dragging: null,

    /** @param {Event} [event] what asked for it. Only the pointer gets an animation. */
    edit(on, event) {
      this.editing = on ? spaces.now.id : "";
      this.element.toggleAttribute("editing", on);
      this.drawEditButton();
      for (const box of this.boxes.values()) {
        box.inside.inert = on;
      }
      const focused = this.panel?.contains(document.activeElement);
      this.panel?.remove();
      this.panel = null;
      if (!on) {
        if (focused) {
          this.editButton.focus();
        }
        return;
      }
      this.undos = [];
      this.slot = 0;
      this.panelBody = h("div", { class: "body" });
      this.undoButton = button("undo", "Undo", () => this.undoLast());
      this.panel = h(
        "aside",
        { "aria-label": "Edit Home" },
        h(
          "header",
          {},
          h("h2", {}, "Customize"),
          this.undoButton,
          h("button", { class: "plain tool close", title: "Close", "aria-label": "Close Edit Home", onclick: () => this.edit(false) })
        ),
        gSennit.customizeTabs("home"),
        this.panelBody
      );
      this.element.append(this.panel);
      this.drawPanel(true);
      this.panelBody.querySelector("input:checked").focus({ preventScroll: true });
      if (byMouse(event)) {
        const away = isRtl(this.element) ? "-100%" : "100%";
        gSennit.animate(this.panel, [{ transform: `translateX(${away})` }, { transform: "none" }], "moderate", "out");
      }
    },

    drawEditButton() {
      this.editButton.className = this.editing ? "sennit-button" : "plain";
      this.editButton.title = this.editing ? "" : "Edit Home";
      this.editButton.replaceChildren(...(this.editing ? ["Finish editing"] : [icon("adjustments"), h("span", {}, "Edit Home")]));
    },

    /** Changes Home and remembers the way back. With a text, a message offers Undo as well. */
    alter(change, text) {
      const undo = this.change(change);
      this.undos.push(undo);
      if (text) {
        gSennit.say(text, () => this.takeBack(undo));
      } else {
        document.getElementById("sennit-message")?.remove(); // Its Undo was for the change before this one.
      }
      this.drawPanel();
    },

    undoLast() {
      if (this.undos.length) {
        this.takeBack(this.undos.at(-1));
      }
    },

    /** One change, also when it was made before Home was opened for editing again. */
    takeBack(undo) {
      this.undos = this.undos.filter(other => other != undo);
      if (!undo()) {
        gSennit.say("Home was changed since, so this stays as it is");
      }
      this.drawPanel();
    },

    /** Changes one card. */
    alterCard(id, change, text) {
      this.alter(saved => {
        const card = saved.cards.find(c => c.id == id);
        if (card) {
          change(card, saved.cards);
        }
      }, text);
    },

    /** Shows a change that is not saved yet, while something is being dragged. */
    preview(change) {
      this.draft ??= structuredClone(this.saved);
      change(this.draft);
      this.drawCards();
    },

    /** Saves what preview() showed as one step. */
    keep(text) {
      const { draft } = this;
      this.draft = null;
      if (draft && JSON.stringify(draft) != JSON.stringify(this.saved)) {
        this.alter(saved => Object.assign(saved, draft), text);
      }
    },

    resizeTo(id, w, height) {
      this.preview(({ cards }) => {
        const card = cards.find(c => c.id == id);
        const [least, low] = HomeRules.least(card.kind);
        card.w = clamp(w, least, WIDE);
        card.h = clamp(height, low, WIDE);
      });
    },

    move(id, by) {
      const { name } = this.boxes.get(id);
      this.alterCard(
        id,
        (card, cards) => {
          // Cards that are not on the page right now, such as one without anything to show, are stepped over.
          const at = cards.indexOf(card);
          let to = at + by;
          while (cards[to] && !this.boxes.has(cards[to].id)) {
            to += by;
          }
          if (cards[to]) {
            cards.splice(to, 0, ...cards.splice(at, 1));
          }
        },
        `Moved ${name}`
      );
    },

    remove(id) {
      const { name, element } = this.boxes.get(id);
      const near = (element.nextElementSibling ?? element.previousElementSibling)?.querySelector("[data-key^=remove]");
      this.alterCard(id, (card, cards) => cards.splice(cards.indexOf(card), 1), `Removed ${name}. Nothing in it was deleted`);
      (this.editing ? (near ?? this.undoButton) : this.editButton).focus();
    },

    duplicate(id) {
      const { name } = this.boxes.get(id);
      this.alterCard(id, (card, cards) => cards.splice(cards.indexOf(card) + 1, 0, { ...card, id: "" }), `Duplicated ${name}`);
    },

    add(kind) {
      const { name } = CARDS[kind];
      this.alter(saved => saved.cards.push(HomeRules.makeCard(kind)), `Added ${name}`);
      this.grid.lastElementChild?.scrollIntoView({ block: "nearest" });
    },

    // The buttons on a card

    addTools(box) {
      const { card, name, element, inside } = box;
      const { id } = card;
      const tool = (key, look, label, act) =>
        h("button", { class: `plain tool ${look}`, "data-key": `${key}-${id}`, title: label, "aria-label": label, onclick: act });
      const step = by => event => event.currentTarget.ariaDisabled != "true" && this.move(id, by);
      box.earlier = tool("earlier", "back", `Move ${name} earlier`, step(-1));
      box.later = tool("later", "on", `Move ${name} later`, step(1));
      const options = tool("change", "", `Change ${name}`, event => this.openMenu(id, event.currentTarget));
      options.setAttribute("aria-haspopup", "dialog");
      options.append(icon("adjustments"));
      element.querySelector("header").append(box.earlier, box.later, options, tool("remove", "close", `Remove ${name}`, () => this.remove(id)));
      box.sizer = h("button", { class: "plain size", "data-key": `size-${id}`, title: "Drag to resize" });
      element.append(box.sizer);
      inside.inert = !!this.editing;
      element.addEventListener("contextmenu", event => {
        if (this.editing && !event.target.closest("input, textarea")) {
          event.preventDefault();
          this.openMenu(id, box.sizer, event);
        }
      });
      return box;
    },

    drawTools({ card, name, earlier, later, sizer }, at, count) {
      earlier.ariaDisabled = String(at == 0);
      later.ariaDisabled = String(at == count - 1);
      sizer.setAttribute("aria-label", `Resize ${name}, now ${card.w} wide and ${card.h} high. Use the arrow keys.`);
    },

    // Dragging a card by its heading, or its corner

    watchPointer() {
      const { grid } = this;
      const boxOf = element => [...this.boxes.values()].find(box => box.element == element.closest(".card"));
      grid.addEventListener("pointerdown", event => {
        const corner = event.target.closest(".size"); // Only there while Home is edited.
        const heading = this.editing && !event.target.closest("button") && event.target.closest(".card > header");
        if (event.button || this.dragging || (!corner && !heading)) {
          return;
        }
        event.preventDefault();
        corner?.focus({ preventScroll: true });
        this.drag(event, boxOf(event.target), corner ? this.resizer(event, boxOf(corner)) : this.mover(boxOf(heading)));
      });
      // Arrow keys on the corner. A held key is one step to undo.
      const steps = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] };
      grid.addEventListener("keydown", event => {
        const step = event.target.matches(".size") && steps[event.key];
        if (!step) {
          return;
        }
        event.preventDefault();
        const { id } = boxOf(event.target).card;
        const card = this.saved.cards.find(c => c.id == id);
        this.resizeTo(id, card.w + step[0] * (isRtl(grid) ? -1 : 1), card.h + step[1]);
      });
      const done = event => event.target.matches(".size") && !this.dragging && this.keep(`Resized ${boxOf(event.target).name}`);
      grid.addEventListener("keyup", done);
      grid.addEventListener("focusout", done);
    },

    /** Follows the pointer until it lets go. The grid keeps the pointer, because a card may move meanwhile. */
    drag({ pointerId, clientX, clientY }, box, { follow, text }) {
      const { grid } = this;
      let started = false;
      const move = event => {
        if (event.pointerId != pointerId || (!started && Math.hypot(event.clientX - clientX, event.clientY - clientY) < 6)) {
          return;
        }
        started = true;
        box.element.classList.add("held");
        follow(event);
      };
      const stop = keep => {
        this.dragging = null;
        box.element.classList.remove("held");
        grid.releasePointerCapture(pointerId);
        for (const [type, act] of acts) {
          grid.removeEventListener(type, act);
        }
        if (keep && started) {
          this.keep(text);
        } else {
          this.draft = null;
          this.drawCards();
        }
      };
      const acts = [
        ["pointermove", move],
        ["pointerup", event => event.pointerId == pointerId && stop(true)],
        ["pointercancel", event => event.pointerId == pointerId && stop(false)],
      ];
      this.dragging = { stop };
      grid.setPointerCapture(pointerId);
      for (const [type, act] of acts) {
        grid.addEventListener(type, act);
      }
    },

    resizer({ clientX, clientY }, { card, name, element }) {
      const { width, height } = element.getBoundingClientRect();
      const gap = parseFloat(this.grid.style.gap);
      const [high, wide] = element.style.gridArea.match(/span \d+/g).map(span => Number(span.slice(5)));
      const way = isRtl(this.grid) ? -1 : 1;
      return {
        text: `Resized ${name}`,
        follow: event => {
          const w = wide + Math.round((way * (event.clientX - clientX)) / ((width + gap) / wide));
          const down = high + Math.round((event.clientY - clientY) / ((height + gap) / high));
          this.slide(element, () => this.resizeTo(card.id, w, down));
        },
      };
    },

    mover({ card, name, element }) {
      let last = element;
      return {
        text: `Moved ${name}`,
        follow: event => {
          const over = document.elementFromPoint(event.clientX, event.clientY)?.closest("#sennit-home .card") ?? element;
          // Once is enough: the card that made room may still be under the pointer.
          if (over == last || over == element) {
            last = over;
            return;
          }
          last = over;
          const target = [...this.boxes.values()].find(box => box.element == over).card.id;
          this.slide(null, () =>
            this.preview(({ cards }) => {
              const [from, to] = [card.id, target].map(id => cards.findIndex(c => c.id == id));
              cards.splice(to, 0, ...cards.splice(from, 1));
            })
          );
        },
      };
    },

    /** The other cards slide to their new places, from wherever they are at this moment. */
    slide(held, act) {
      const all = [...this.boxes.values()].map(({ element }) => element).filter(element => element != held);
      const from = all.map(element => element.getBoundingClientRect());
      act();
      for (const element of all) {
        element.getAnimations().forEach(animation => animation.cancel());
      }
      const to = all.map(element => element.getBoundingClientRect());
      for (const [i, element] of all.entries()) {
        const [x, y] = [from[i].x - to[i].x, from[i].y - to[i].y];
        if (x || y) {
          gSennit.animate(element, [{ transform: `translate(${x}px, ${y}px)` }, { transform: "none" }], "base", "in-out");
        }
      }
    },

    /**
     * Opens a small window over Home, one at a time. Escape and a click beside it close it.
     *
     * @param {string} label
     * @param {Element} opener where the keyboard goes afterwards, also when the card was drawn again meanwhile
     * @param {Function} draw fills the window it gets, and may take a moment
     * @param {MouseEvent} [at] opens it at the pointer instead of below the opener
     */
    async popup(label, opener, draw, at) {
      this.menu?.remove();
      const menu = h("div", { class: "menu", popover: "auto", role: "dialog", "aria-label": label });
      this.menu = menu;
      const { key } = opener.dataset;
      const box = [...this.boxes.values()].find(({ element }) => element.contains(opener));
      menu.addEventListener("toggle", event => {
        if (event.newState == "closed") {
          this.draft = null;
          this.drawCards();
          menu.remove();
          if (document.activeElement?.matches(":root, body")) {
            box?.element.querySelector(`[data-key="${CSS.escape(key)}"]`)?.focus();
          }
        }
      });
      this.element.append(menu);
      await draw(menu);
      if (!menu.isConnected) {
        return;
      }
      opener.focus({ preventScroll: true });
      menu.showPopover();
      const home = this.element.getBoundingClientRect();
      const { width, height } = menu.getBoundingClientRect();
      const from = opener.getBoundingClientRect();
      const [x, y] = at?.clientX || at?.clientY ? [at.clientX, at.clientY] : [from.x, from.bottom];
      menu.style.left = `${clamp(x, home.left + 8, Math.max(home.left + 8, home.right - width - 8))}px`;
      menu.style.top = `${clamp(y, home.top + 8, Math.max(home.top + 8, home.bottom - height - 8))}px`;
      menu.querySelector("input, button").focus({ preventScroll: true });
    },

    /** The menu of one card. */
    openMenu(id, opener, at) {
      this.popup(`Change ${this.boxes.get(id).name}`, opener, menu => this.drawMenu(menu, id), at);
    },

    drawMenu(menu, id) {
      const card = this.saved.cards.find(c => c.id == id);
      if (!card) {
        menu.hidePopover();
        return;
      }
      const { name, styles } = CARDS[card.kind];
      const set = (key, value) => {
        this.alterCard(id, saved => (saved[key] = value));
        redraw(menu, () => this.drawMenu(menu, id));
      };
      const [least, low] = HomeRules.least(card.kind);
      const ordered = [...this.boxes.keys()];
      const now = () => this.saved.cards.find(c => c.id == id);
      const leave = act => () => {
        menu.hidePopover();
        act();
      };
      menu.style.setProperty("--tint", `var(--sennit-mark-${spaces.now.color})`);
      menu.replaceChildren(
        ...[
          h("h2", {}, name),
          Object.keys(styles).length > 1 && choice("style", "Style", pairs(styles), card.style, value => set("style", value)),
          ...(this.extras[card.kind]?.call(this, card, set) ?? []),
          slider("width", "Width", { min: least, max: WIDE }, card.w, w => this.resizeTo(id, w, now().h), () => this.keep()),
          slider("height", "Height", { min: low, max: WIDE }, card.h, high => this.resizeTo(id, now().w, high), () => this.keep()),
          h("p", { class: "small muted" }, "You can also drag the corner of the card."),
          choice("frame", "Background", pairs(FRAMES), card.frame, value => set("frame", value)),
          card.frame == "color" && swatches("tint", "Color of this card", card.tint, value => set("tint", value), ["", "Color of the Space"]),
          h(
            "div",
            { class: "sennit-row" },
            button("earlier", "Move earlier", leave(() => this.move(id, -1)), { disabled: ordered[0] == id }),
            button("later", "Move later", leave(() => this.move(id, 1)), { disabled: ordered.at(-1) == id }),
            button("duplicate", "Duplicate", leave(() => this.duplicate(id))),
            button("remove", "Remove", leave(() => this.remove(id)))
          ),
        ].filter(Boolean)
      );
    },

    /** What only one kind of card can be asked. */
    extras: {
      clock(card, set) {
        const hours = choice("hours", "Hours", [[0, "Like Windows"], [12, "12 hours"], [24, "24 hours"]], card.hours, value => set("hours", value));
        return card.style == "digits" ? [hours, tick("seconds", "Seconds", card.seconds, on => set("seconds", on))] : [];
      },

      zones(card, set) {
        const all = Intl.supportedValuesOf("timeZone").filter(zone => zone.includes("/"));
        const found = h("div", { class: "found" });
        const search = () => {
          const words = find.value.trim().toLowerCase();
          const hits = words ? all.filter(zone => zone.replaceAll("_", " ").toLowerCase().includes(words) && !card.zones.includes(zone)) : [];
          found.replaceChildren(
            ...hits.slice(0, 5).map(zone => button(`city-${zone}`, gSennit.cityOf(zone), () => set("zones", [...card.zones, zone]), { title: zone })),
            ...(words && !hits.length ? [h("p", { class: "muted" }, "No city has that name. Try a larger one nearby.")] : [])
          );
        };
        const full = card.zones.length >= 6;
        const find = h("input", {
          class: "sennit-field",
          "data-key": "find",
          "aria-label": "Add a city",
          placeholder: full ? "Six cities are the most" : "Add a city",
          disabled: full,
          oninput: search,
        });
        return [
          drops(
            "Cities",
            card.zones.map(zone => [zone, gSennit.cityOf(zone), () => set("zones", card.zones.filter(z => z != zone))]),
            find,
            found
          ),
        ];
      },
    },

    // The panel

    drawPanel(first = false) {
      if (!this.panel) {
        return;
      }
      this.undoButton.ariaDisabled = String(!this.undos.length);
      const { look, cards } = this.saved;
      const now = JSON.stringify([look, cards.map(c => c.frame), this.slot]);
      if (this.draft || (now == this.panelShows && !first)) {
        return; // While a slider moves, the panel under it stays as it is.
      }
      this.panelShows = now;
      redraw(this.panelBody, () => this.panelBody.replaceChildren(...this.lookControls(look, cards)));
      if (this.weaker) {
        this.panelBody.querySelector(".weaker")?.append("Drawn a little weaker, so text stays readable.");
      }
    },

    lookControls(look, cards) {
      const set = change => this.alter(saved => Object.assign(saved.look, change));
      const one = (key, legend, options) => choice(key, legend, options, look[key], value => set({ [key]: value }));
      const frames = new Set(cards.map(c => c.frame));
      const all = Object.keys(CARDS).filter(kind => gSennit.cards[kind]);
      const reset = () =>
        this.alter(saved => (saved.look = HomeRules.cleanLook()), "Home looks as it did at first. Your cards are the same");
      return [
        h("p", { class: "muted" }, spaces.now.home ? `Changes stay in ${spaces.now.name}.` : "Spaces that share this Home change together."),
        one("mode", "Background", [["plain", "Plain"], ["space", "Like the Space"], ["own", "Its own colors"], ["picture", "A picture"]]),
        ...(look.mode == "own" ? colorControls(look, { set, preview: change => this.preview(draft => Object.assign(draft.look, change)), keep: () => this.keep() }) : []),
        ...(look.mode == "picture" ? this.pictureControls(set) : []),
        ...(look.mode == "own" || look.mode == "plain" ? [one("pattern", "Pattern", pairs(PATTERNS))] : []),
        ...(look.pattern && (look.mode == "own" || look.mode == "plain") ? [one("ink", "Pattern shows", [[5, "Faint"], [9, "Clear"], [16, "Strong"]])] : []),
        one("face", "Lettering of large text", [["", "Hanken Grotesk"], ["ui", "Segoe UI"], ["serif", "Serif"], ["mono", "Typewriter"]]),
        one("scale", "Size of large text", [[1, "Normal"], [1.25, "Large"], [1.5, "Extra large"]]),
        one("gap", "Space between cards", [["little", "Little"], ["", "Normal"], ["much", "Much"]]),
        one("width", "Width", [["", "Whole page"], ["narrow", "Centered column"]]),
        one("fill", "Empty places", [["", "Cards keep their size"], ["grow", "Cards grow to fill them"]]),
        choice("frames", "Background of every card", pairs(FRAMES), frames.size == 1 ? [...frames][0] : null, frame =>
          this.alter(saved => saved.cards.forEach(card => (card.frame = frame)))
        ),
        tick("names", "Show the names of cards", look.names, names => set({ names })),
        button("reset", "Reset the look of Home", reset),
        h("h3", {}, "Add a card"),
        h(
          "ul",
          {},
          ...all.map(kind => {
            const { name, about, styles } = CARDS[kind];
            const count = Object.keys(styles).length;
            return h(
              "li",
              {},
              icon(gSennit.cards[kind].icon),
              h("span", {}, h("span", {}, name), h("span", { class: "small muted" }, `${about}. ${count > 1 ? `${count} styles.` : ""}`)),
              button(`add-${kind}`, "Add", () => this.add(kind), { "aria-label": `Add ${name}` })
            );
          })
        ),
      ];
    },

    pictureControls(set) {
      const choosePicture = async event => {
        const [file] = event.target.files;
        const name = file && (await this.savePicture(file));
        if (name) {
          set({ picture: name });
        } else if (file) {
          gSennit.say("This file is not a picture Sennit can show");
        }
      };
      return [
        h(
          "div",
          {},
          h(
            "label",
            { class: "sennit-button file" },
            "Choose a picture",
            h("input", { type: "file", accept: "image/png,image/jpeg,image/webp,image/avif,image/gif", "data-key": "picture", onchange: choosePicture })
          ),
          h("p", { class: "small muted" }, "It stays on this computer. Cards get a solid background, so they stay readable.")
        ),
      ];
    },

    /** Copies a picture into Sennit's own folder. Returns its new name, or an empty text for a file that is no picture. */
    async savePicture(file) {
      const [, type] = /^image\/(png|jpeg|webp|avif|gif)$/.exec(file.type) ?? [];
      try {
        (await createImageBitmap(file)).close();
      } catch {
        return "";
      }
      if (!type) {
        return "";
      }
      return HomePictures.save(new Uint8Array(await file.arrayBuffer()), type);
    },
  });
}
