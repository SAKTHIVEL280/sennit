/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/* Edit Home: the buttons on a card, its menu, dragging, and the panel with the look of Home.
   Everything goes through home.change(), so everything can be undone. */

"use strict";

{
  const { HomePictures } = ChromeUtils.importESModule("resource:///modules/sennit/HomePictures.sys.mjs");
  const { HomeRules } = ChromeUtils.importESModule("resource:///modules/sennit/HomeRules.sys.mjs");
  const { Spaces } = ChromeUtils.importESModule("resource:///modules/sennit/Spaces.sys.mjs");
  const { h, icon, spaces } = gSennit;
  const { button, choice, colorControls, drops, homeDesign, pairs, patterns, pictures, redraw, slider, swatches, tick } = gSennit.controls;
  const { CARDS, FRAMES, WIDE } = HomeRules;

  const framed = pairs(FRAMES).map(([id, name]) => [id, name, null, [""]]);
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
      this.drawCards();
      this.drawEditButton();
      for (const box of this.boxes.values()) {
        box.inside.inert = on;
      }
      const focused = [this.panel, this.menu].some(part => part?.contains(document.activeElement));
      !on && this.menu?.hidePopover();
      gSennit.dismiss(this.panel, [{ transform: "none" }, { transform: `translateX(${isRtl(this.element) ? "-100%" : "100%"})` }], "base", "out");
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
          h("h2", {}, "Edit Home"),
          this.undoButton,
          h("button", { class: "plain tool close", title: "Close", "aria-label": "Close Edit Home", onclick: () => this.edit(false) })
        ),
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
      document.getElementById("sennit-message")?.remove(); // It offers the same Undo.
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

    /**
     * Shows a change that is not saved yet, while something is being dragged.
     *
     * @param {Function} change
     * @param {boolean} [onward] adds to the change before, instead of starting from what is saved
     */
    preview(change, onward) {
      const draft = this.settled(onward ? this.saved : undefined);
      change(draft);
      this.draft = draft;
      this.drawCards();
    },

    /** Saves what preview() showed as one step. */
    keep(text) {
      const { draft } = this;
      this.draft = null;
      if (draft && JSON.stringify(draft) != JSON.stringify(this.settled())) {
        this.alter(saved => Object.assign(saved, draft), text);
      }
    },

    /** Every card that has a place, of this Home or one that is not saved yet. */
    placed: home => home.cards.filter(card => gSennit.cards[card.kind]),

    resizeTo(id, w, height) {
      this.preview(home => {
        const { kind } = home.cards.find(c => c.id == id);
        const [least, low] = HomeRules.least(kind);
        HomeRules.put(this.placed(home), id, { w: clamp(w, least, WIDE), h: clamp(height, low, WIDE) });
      });
    },

    /** One step. With fewer than eight columns a card changes places with the one before or after it. */
    step(id, right, down) {
      const cards = [...this.boxes.values()].map(box => box.card);
      const at = cards.findIndex(card => card.id == id);
      const { x, y } = cards[at];
      if (this.wide) {
        this.preview(home => HomeRules.put(this.placed(home), id, { x: x + right, y: y + down }));
        return;
      }
      const by = right + down;
      const other = cards[at + by];
      if (other) {
        const [moved, to] = by < 0 ? [id, other] : [other.id, cards[at]];
        this.preview(home => HomeRules.put(this.placed(home), moved, { x: to.x, y: to.y }), true);
      }
    },

    remove(id) {
      const { name, element } = this.boxes.get(id);
      const near = (element.nextElementSibling ?? element.previousElementSibling)?.querySelector("[data-key^=remove]");
      this.alterCard(id, (card, cards) => cards.splice(cards.indexOf(card), 1), `Removed ${name}. Nothing in it was deleted`);
      (this.editing ? (near ?? this.undoButton) : this.editButton).focus();
    },

    duplicate(id) {
      const { name } = this.boxes.get(id);
      this.alterCard(id, (card, cards) => cards.splice(cards.indexOf(card) + 1, 0, { ...card, id: "", x: undefined }), `Duplicated ${name}`);
    },

    add(kind) {
      const { name } = CARDS[kind];
      const before = new Set(this.boxes.keys());
      this.alter(saved => saved.cards.push(HomeRules.makeCard(kind)), `Added ${name}`);
      const added = [...this.boxes].find(([id]) => !before.has(id))?.[1];
      added?.element.scrollIntoView({ block: "nearest" }); // It may stand in a gap further up.
    },

    // The buttons on a card

    addTools(box) {
      const { card, name, element, inside } = box;
      const { id } = card;
      const tool = (key, look, label, act) =>
        h("button", { class: `plain tool ${look}`, "data-key": `${key}-${id}`, title: label, "aria-label": label, onclick: act });
      box.mover = tool("move", "move", "Drag to move", null);
      box.mover.append(icon("grip-vertical"));
      const options = tool("change", "", `Change ${name}`, event => this.openMenu(id, event.currentTarget));
      options.setAttribute("aria-haspopup", "dialog");
      options.append(icon("adjustments"));
      element.querySelector("header").append(box.mover, options, tool("remove", "close", `Remove ${name}`, () => this.remove(id)));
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

    drawTools({ card, name, mover, sizer }) {
      mover.setAttribute("aria-label", `Move ${name}, now in column ${card.x + 1} and row ${card.y + 1}. Use the arrow keys.`);
      sizer.setAttribute("aria-label", `Resize ${name}, now ${card.w} wide and ${card.h} high. Use the arrow keys.`);
    },

    // Dragging a card by its heading, or its corner

    watchPointer() {
      const { grid } = this;
      const boxOf = element => [...this.boxes.values()].find(box => box.element == element.closest(".card"));
      grid.addEventListener("pointerdown", event => {
        const corner = event.target.closest(".size"); // Only there while Home is edited.
        const handle = event.target.closest(".move");
        const heading = this.editing && (handle || !event.target.closest("button")) && event.target.closest(".card > header");
        if (event.button || this.dragging || (!corner && !heading)) {
          return;
        }
        event.preventDefault();
        (corner ?? handle)?.focus({ preventScroll: true });
        this.drag(event, boxOf(event.target), corner ? this.resizer(event, boxOf(corner)) : this.mover(event, boxOf(heading)));
      });
      // Arrow keys on the corner and on the handle. A held key is one step to undo.
      const steps = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] };
      grid.addEventListener("keydown", event => {
        const step = event.target.matches(".size, .move") && steps[event.key];
        if (!step) {
          return;
        }
        event.preventDefault();
        const { card } = boxOf(event.target);
        const [right, down] = [step[0] * (isRtl(grid) ? -1 : 1), step[1]];
        if (event.target.matches(".move")) {
          this.step(card.id, right, down);
        } else {
          this.resizeTo(card.id, card.w + right, card.h + down);
        }
      });
      const done = ({ target }) => {
        if (target.matches(".size, .move") && !this.dragging) {
          this.keep(`${target.matches(".move") ? "Moved" : "Resized"} ${boxOf(target).name}`);
        }
      };
      grid.addEventListener("keyup", done);
      grid.addEventListener("focusout", done);
    },

    /** Follows the pointer until it lets go. The grid keeps the pointer, because a card may move meanwhile. */
    drag({ pointerId, clientX, clientY }, box, { follow, text, drop }) {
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
        const from = box.element.getBoundingClientRect();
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
        this.place();
        if (started) {
          drop?.(from);
        }
      };
      const acts = [
        ["pointermove", move],
        ["pointerup", event => event.pointerId == pointerId && stop(true)],
        ["pointercancel", event => event.pointerId == pointerId && stop(false)],
      ];
      this.dragging = { stop, row: this.row };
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
          const w = Math.min(WIDE - card.x, wide + Math.round((way * (event.clientX - clientX)) / ((width + gap) / wide)));
          const down = high + Math.round((event.clientY - clientY) / ((height + gap) / high));
          this.slide(element, () => this.resizeTo(card.id, w, down));
        },
      };
    },

    /** The card follows the pointer, and an outline shows the cells it will take. */
    mover({ clientX, clientY }, { card, name, element }) {
      const { grid, scroller } = this;
      const start = element.getBoundingClientRect();
      const gap = parseFloat(grid.style.gap);
      const spot = h("div", { class: "spot" });
      let last = `${card.x} ${card.y}`;
      const cellAt = (left, top) => {
        const all = grid.getBoundingClientRect();
        const inwards = isRtl(grid) ? all.right - left - start.width : left - all.left;
        const x = Math.round(inwards / ((all.width + gap) / WIDE));
        return { x: clamp(x, 0, WIDE - card.w), y: Math.max(0, Math.round((top - all.top) / (this.row + gap))) };
      };
      const order = () => [...this.boxes.values()].map(box => box.element);
      return {
        text: `Moved ${name}`,
        follow: event => {
          element.classList.add("carried");
          const view = scroller.getBoundingClientRect();
          scroller.scrollBy(0, event.clientY > view.bottom - 32 ? 16 : event.clientY < view.top + 32 ? -16 : 0);
          const [left, top] = [start.left + event.clientX - clientX, start.top + event.clientY - clientY];
          if (this.wide) {
            const to = cellAt(left, top);
            if (last != `${to.x} ${to.y}`) {
              last = `${to.x} ${to.y}`;
              this.slide(element, () => this.preview(home => HomeRules.put(this.placed(home), card.id, to)));
            }
          } else {
            const over = document.elementFromPoint(event.clientX, event.clientY)?.closest("#sennit-home .card");
            // Once is enough: the card that made room may still be under the pointer.
            if (over && over != last) {
              this.slide(element, () => {
                const by = Math.sign(order().indexOf(over) - order().indexOf(element));
                for (let n = order().length; n && (order().indexOf(over) - order().indexOf(element)) * by > 0; n--) {
                  this.step(card.id, 0, by);
                }
              });
            }
            last = over;
          }
          spot.style.gridArea = element.style.gridArea;
          grid.append(spot);
          element.style.translate = "";
          const now = element.getBoundingClientRect();
          element.style.translate = `${left - now.left}px ${top - now.top}px`;
        },
        drop: from => {
          spot.remove();
          element.classList.remove("carried");
          element.style.translate = "";
          this.slide(null, () => {}, new Map([[element, from]]));
        },
      };
    },

    /** The other cards slide to their new places, from wherever they are at this moment. */
    slide(held, act, known = new Map()) {
      const all = [...this.boxes.values()].map(({ element }) => element).filter(element => element != held);
      const from = all.map(element => known.get(element) ?? element.getBoundingClientRect());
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
          this.placeField(menu, id),
          h("p", { class: "small muted" }, "You can also drag a card by its name, and its size by the corner."),
          pictures("frame", "Background", framed, card.frame, value => set("frame", value)),
          card.frame == "color" && swatches("tint", "Color of this card", card.tint, value => set("tint", value), ["", "Color of the Space"]),
          h(
            "div",
            { class: "sennit-row" },
            button("duplicate", "Duplicate", leave(() => this.duplicate(id))),
            button("remove", "Remove", leave(() => this.remove(id)))
          ),
        ].filter(Boolean)
      );
    },

    /** Four buttons that move the card one step, for people who do not drag. */
    placeField(menu, id) {
      const { x, y, w } = this.boxes.get(id).card;
      const cards = [...this.boxes.keys()];
      const rtl = isRtl(this.grid) ? -1 : 1;
      const way = (key, look, label, right, down, end) =>
        h("button", {
          class: `plain tool ${look}`,
          "data-key": key,
          title: label,
          "aria-label": label,
          "aria-disabled": String(end),
          onclick: () => {
            if (!end) {
              this.step(id, right, down);
              this.keep();
              redraw(menu, () => this.drawMenu(menu, id));
            }
          },
        });
      const sides = [
        way("left", "left", "Move left", -rtl, 0, rtl > 0 ? x == 0 : x + w == WIDE),
        way("right", "right", "Move right", rtl, 0, rtl > 0 ? x + w == WIDE : x == 0),
      ];
      return h(
        "div",
        { class: "places", role: "group", "aria-label": "Place" },
        h("span", {}, "Place"),
        ...(this.wide ? sides : []),
        way("up", "up", "Move up", 0, -1, this.wide ? y == 0 : cards[0] == id),
        way("down", "down", "Move down", 0, 1, !this.wide && cards.at(-1) == id)
      );
    },

    /** What only one kind of card can be asked. */
    extras: {
      clock(card, set) {
        const hours = choice("hours", "Hours", [[0, "Like Windows"], [12, "12 hours"], [24, "24 hours"]], card.hours, value => set("hours", value));
        return card.style == "digits" ? [hours, tick("seconds", "Seconds", card.seconds, on => set("seconds", on))] : [];
      },

      timer(card, set) {
        const full = card.lengths.length >= 6;
        const field = (key, label, more) => h("input", { class: "sennit-field", "data-key": key, "aria-label": label, placeholder: label, disabled: full, onkeydown: event => event.key == "Enter" && add(), oninput: event => event.target.removeAttribute("aria-invalid"), ...more });
        const name = field("length-name", full ? "Six are the most" : "Name, such as Tea", { maxlength: 40 });
        const minutes = field("length-minutes", "Minutes", { inputmode: "numeric", maxlength: 4 });
        const add = () => {
          const number = /^\d+$/.test(minutes.value.trim()) ? Number(minutes.value) : 0;
          const wrong = [!name.value.trim() && name, (number < 1 || number > 1440) && minutes].filter(Boolean);
          wrong.forEach(one => one.setAttribute("aria-invalid", "true"));
          if (wrong.length) {
            wrong[0].focus();
            return;
          }
          const fresh = { name: name.value.trim(), minutes: number };
          name.value = minutes.value = ""; // What is typed stays when the menu is drawn again.
          name.focus();
          set("lengths", [...card.lengths, fresh]);
        };
        return [
          drops(
            "Lengths of your own",
            card.lengths.map((one, n) => [`${one.name}-${n}`, gSennit.lengthText(one), () => set("lengths", card.lengths.toSpliced(n, 1))]),
            h("div", { class: "new-length" }, name, minutes, button("length-add", "Add", add, { disabled: full }))
          ),
        ];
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
      const drawn = (key, legend, options) => pictures(key, legend, options, look[key], value => set({ [key]: value }));
      const frames = new Set(cards.map(c => c.frame));
      const all = Object.keys(CARDS).filter(kind => gSennit.cards[kind]);
      const reset = () =>
        this.alter(saved => {
          saved.look = HomeRules.cleanLook();
          saved.cards.forEach(card => (card.frame = "auto"));
        }, "Home looks as it did at first. Your cards are the same");
      return [
        h("p", { class: "muted" }, spaces.now.home ? `Changes stay in ${spaces.now.name}.` : "Spaces that share this Home change together."),
        homeDesign(look.design, design => set({ design })),
        drawn("mode", "Background", [["plain", "Like the window", null, ["", ""]], ["own", "Its own colors", null, ["", ""]], ["picture", "A picture", null, [icon("photo", 24)]]]),
        ...(look.mode == "own" ? colorControls(look, { set, preview: change => this.preview(draft => Object.assign(draft.look, change)), keep: () => this.keep() }) : []),
        ...(look.mode == "picture" ? this.pictureControls(set) : []),
        ...(look.mode == "own" ? [patterns(look.pattern, pattern => set({ pattern }))] : []),
        ...(look.mode == "own" && look.pattern ? [one("ink", "Pattern shows", [[5, "Faint"], [9, "Clear"], [16, "Strong"]])] : []),
        drawn("face", "Lettering of large text", [["", "Hanken"], ["ui", "Segoe UI"], ["serif", "Serif"], ["mono", "Typewriter"]].map(([id, name]) => [id, name, null, ["Ag"]])),
        one("scale", "Size of large text", [[1, "Normal"], [1.25, "Large"], [1.5, "Extra large"]]),
        ...(look.design == "joined" ? [] : [drawn("gap", "Space between cards", [["little", "Little"], ["", "Normal"], ["much", "Much"]].map(([id, name]) => [id, name, null, ["", "", "", ""]]))]),
        drawn("width", "Width", [["", "Whole page", null, [""]], ["narrow", "Centered column", null, [""]]]),
        drawn("fill", "Empty places", [["", "Cards keep their size"], ["grow", "Cards grow to fill them"]]),
        pictures("frames", frames.size == 1 ? "Background of every card" : "Background of every card, now mixed", framed, frames.size == 1 ? [...frames][0] : null, frame =>
          this.alter(saved => saved.cards.forEach(card => (card.frame = frame)))
        ),
        tick("names", "Show the names of cards", look.names, names => set({ names })),
        button("reset", "Reset the look of Home", reset),
        h("h3", {}, "Add a card"),
        h(
          "ul",
          {},
          ...all.map(kind => {
            const { name, about } = CARDS[kind];
            return h(
              "li",
              {},
              h("span", { class: "sennit-sign" }, icon(gSennit.cards[kind].icon, 18)),
              h("span", {}, h("b", {}, name), h("span", { class: "small muted" }, about)),
              button(`add-${kind}`, "Add", () => this.add(kind), { "aria-label": `Add ${name}` })
            );
          })
        ),
      ];
    },

    pictureControls(set) {
      // Firefox would name the window “File Upload”.
      const ask = async event => {
        event.preventDefault();
        const { target } = event;
        const path = await gSennit.library.pickFile("Choose a picture", "Pictures", "*.png; *.jpg; *.jpeg; *.webp; *.avif; *.gif");
        path && choosePicture({ target: { files: [await File.createFromFileName(path)] } });
        target.focus();
      };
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
            h("input", { type: "file", accept: "image/png,image/jpeg,image/webp,image/avif,image/gif", "data-key": "picture", onchange: choosePicture, onclick: ask })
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
