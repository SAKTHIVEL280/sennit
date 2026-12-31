/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/* "Pick up here": the button, the menu entries and the form that asks for the next step. The card that brings it back
   stands in home-library.js, and saving in modules/PickUp.sys.mjs. */

"use strict";

{
  const { HomeRules } = ChromeUtils.importESModule("resource:///modules/sennit/HomeRules.sys.mjs");
  const { PickUp } = ChromeUtils.importESModule("resource:///modules/sennit/PickUp.sys.mjs");
  const { Sleep } = ChromeUtils.importESModule("resource:///modules/sennit/Sleep.sys.mjs");
  const { h, button, library, spaces } = gSennit;
  const SVG = "http://www.w3.org/2000/svg";
  const ROW = 24; // one page beside the line, as in spaces.css
  const STAYS = { sound: "Playing sound", media: "Playing", text: "Text not sent", asks: "May have changes", work: "Still busy" }; // Sleep.busyWith

  const draw = (tag, attributes, ...children) => {
    const element = document.createElementNS(SVG, tag);
    Object.entries(attributes).forEach(([name, value]) => element.setAttribute(name, value));
    element.append(...children);
    return element;
  };

  /** What every command keeps of the page in a tab, without a name or password in its address. */
  const pageOf = tab => {
    const url = Services.io.createExposableURI(gSennit.pageURI(tab.linkedBrowser)).spec;
    return /^https?:/.test(url) ? { url, title: tab.linkedBrowser.contentTitle || tab.label, container: tab.userContextId, icon: gBrowser.getIcon(tab) } : null;
  };

  /** Another number after every load, also of the same address. */
  const loadOf = tab => tab.linkedBrowser.browsingContext?.currentWindowGlobal?.innerWindowId;

  gSennit.pickUp = {
    drafts: new WeakMap(), // What was typed for a tab and not saved yet

    init() {
      if (!library.store) {
        return; // Nothing is saved from a private window.
      }
      PickUp.addButton();
      this.entry = document.createXULElement("toolbarbutton");
      this.entry.id = "sennit-menu-pick-up";
      this.entry.className = "subviewbutton";
      this.entry.setAttribute("label", "Pick up here");
      this.entry.addEventListener("command", () => this.open());
      PanelMultiView.getViewNode(document, "appMenu-bookmarks-button").before(this.entry);
      this.addTabEntry();
      gBrowser.addProgressListener({
        onLocationChange: (progress, request, uri, flags) => {
          this.drawButton();
          if (!(flags & Ci.nsIWebProgressListener.LOCATION_CHANGE_SAME_DOCUMENT)) {
            this.close(); // It belonged to the page that was there.
          }
        },
      });
      window.addEventListener("resize", () => this.form && this.place());
      this.drawButton();
    },

    /** The same in the menu of a tab, for all tabs that are chosen. The clicked one leads. */
    addTabEntry() {
      const menu = document.getElementById("tabContextMenu");
      const entry = document.createXULElement("menuitem");
      entry.id = "sennit-tab-pick-up";
      entry.setAttribute("label", "Pick up here");
      entry.addEventListener("command", () => {
        const { contextTab, contextTabs } = TabContextMenu;
        this.open(contextTab, contextTabs.length > 1 ? contextTabs : undefined);
      });
      document.getElementById("context_bookmarkSelectedTabs").before(entry);
      menu.addEventListener("popupshowing", event => {
        if (event.target == menu) {
          entry.hidden = !pageOf(TabContextMenu.contextTab);
        }
      });
    },

    pageOf,

    get button() {
      return document.getElementById(PickUp.BUTTON);
    },

    drawButton() {
      if (this.entry) {
        const off = gSennit.home.isOver || !pageOf(gBrowser.selectedTab);
        this.entry.disabled = off;
        this.button?.toggleAttribute("disabled", off);
      }
    },

    // The drawing: a line from the pages to what comes next. Only this feature has it.

    /** @param {number} pages how many rows it passes */
    line(pages) {
      const end = pages * ROW + 31;
      return draw(
        "svg",
        { class: "sennit-line", width: 36, height: end + 6, "aria-hidden": "true" },
        draw("path", { d: `M9 16.5V${end - 24}l18 12v7.5` }),
        draw("circle", { cx: 9, cy: 12, r: 4.5 }),
        draw("circle", { cx: 27, cy: end, r: 4.5 })
      );
    },

    source: ({ url, title }) =>
      h(
        "div",
        { class: "source", title: url },
        h("img", { src: `page-icon:${url}`, alt: "", width: 16, height: 16 }),
        h("span", { class: "cut", dir: "auto" }, title || url),
        title && h("span", { class: "cut host" }, new URL(url).host)
      ),

    // The form

    toggle() {
      return this.form ? this.close() : this.open();
    },

    close() {
      const { left } = this;
      this.left = null;
      gSennit.dismiss(this.form);
      this.form = null;
      this.button?.removeAttribute("open");
      left?.();
    },

    /** The form, or the list after it. Only one is there at a time. */
    show(form, first) {
      form.addEventListener("keydown", event => {
        if (event.key == "Escape") {
          event.preventDefault();
          this.close();
          gBrowser.selectedBrowser.focus();
        }
      });
      this.form = form;
      document.body.append(form);
      form.showPopover();
      this.place();
      this.button?.setAttribute("open", "true");
      gSennit.arrive(form);
      first.focus();
      gSennit.clickAway(form, `#${PickUp.BUTTON}`, () => this.close());
    },

    /**
     * @param {MozTabbrowserTab} [tab] whose page leads
     * @param {MozTabbrowserTab[]} [chosen] tabs to save with it. Without them the others of its group are offered.
     */
    open(tab = gBrowser.selectedTab, chosen) {
      this.close();
      const page = pageOf(tab);
      if (!page) {
        gSennit.say("Only web pages can be saved");
        return;
      }
      gSennit.spaces.leavePops(this);
      const operation = Services.uuid.generateUUID().toString().slice(1, -1);
      const words = h("textarea", { class: "sennit-field", id: "sennit-next-words", rows: 3, maxlength: 2000, dir: "auto" });
      words.value = this.drafts.get(tab) ?? "";
      const wrong = h("p", { class: "sennit-wrong", role: "alert" });
      const mates = [...(chosen ?? tab.group?.tabs ?? [])]
        .map(one => ({ tab: one, page: pageOf(one) }))
        .filter(({ page: other }, at, all) => other && other.url != page.url && all.findIndex(one => one.page?.url == other.url) == at);
      const tick = checked => h("input", { type: "checkbox", checked });
      const row = (box, text) => h("label", { class: "sennit-choice" }, box, h("span", { class: "cut", dir: "auto", title: text }, text));
      const boxes = mates.map(() => tick(!!chosen));
      // Only the page in view has a width.
      const width = tab.selected ? Math.round(tab.linkedBrowser.getBoundingClientRect().width) : 0;
      const sized = tick(false);
      const marked = tick(true);
      let mark = "";
      const extra = h("fieldset", { hidden: !mates.length && !width }, h("legend", {}, "Save with it"), ...mates.map((mate, at) => row(boxes[at], mate.page.title)), width > 0 && row(sized, `The width of this page, ${width} pixels`));
      const say = text => {
        wrong.textContent = text;
        words.toggleAttribute("aria-invalid", false);
        if (text) {
          words.setAttribute("aria-invalid", "true");
          words.focus();
        }
      };
      words.addEventListener("input", () => {
        this.drafts.set(tab, words.value);
        say("");
      });
      words.addEventListener("keydown", event => {
        if (event.key == "Enter" && !event.shiftKey && !event.isComposing) {
          event.preventDefault();
          form.requestSubmit();
        }
      });
      const save = async event => {
        event.preventDefault();
        const text = words.value.trim();
        if (!text) {
          say("Write what you will do next.");
          return;
        }
        if (form.inert) {
          return;
        }
        form.inert = true; // Two presses save once.
        const kept = [{ tab, page }, ...mates.filter((mate, at) => boxes[at].checked)];
        const { id: space, name } = spaces.now;
        let undo;
        try {
          ({ undo } = await PickUp.save({ text, pages: kept.map(one => one.page), space, operation, mark: marked.checked ? mark : "", width: sized.checked ? width : 0 }));
        } catch (error) {
          form.inert = false;
          say(library.explain(error));
          return;
        }
        this.drafts.delete(tab);
        const rows = kept.length > 1 ? await Promise.all(kept.map(this.closing)) : [];
        const isHere = this.form == form; // Nobody went on to something else meanwhile.
        if (isHere) {
          this.close();
        }
        if (isHere && rows.some(one => one.can)) {
          this.offerToClose(rows, () => this.told(undo, name));
        } else {
          this.told(undo, name);
        }
      };
      const form = h(
        "form",
        { id: "sennit-next", tabindex: -1, class: "sennit-pop", popover: "manual", role: "dialog", "aria-label": "Pick up here", onsubmit: save },
        h("h2", {}, "Pick up here"),
        h("div", { class: "sennit-path" }, this.line(1), this.source(page), h("label", { class: "name", for: words.id }, "What will you do next?"), words, wrong),
        extra,
        h(
          "div",
          { class: "sennit-row" },
          h("button", { class: "sennit-button main" }, "Save next step"),
          button("Cancel", () => {
            this.drafts.delete(tab);
            this.close();
            gBrowser.selectedBrowser.focus();
          })
        )
      );
      this.show(form, words);
      tab.linkedBrowser.finder?.getInitialSelection().then(
        found => {
          mark = found?.selectedText ?? "";
          if (mark && this.form == form) {
            extra.querySelector("legend").after(row(marked, `The words you marked: “${mark}”`));
            extra.hidden = false;
            this.place();
          }
        },
        () => {} // The page went away.
      );
    },

    /** Under its button. Beside the column, so that the tabs stay in view. */
    place(form = this.form) {
      const { column, side, edge } = gSennit.now;
      const seen = [this.button, document.getElementById("PanelUI-menu-button")].find(one => one?.getBoundingClientRect().width);
      const from = (seen ?? document.getElementById("nav-bar")).getBoundingClientRect();
      const { offsetWidth: width, offsetHeight: height } = form; // Without the movement it opens with
      const bar = column && side && document.getElementById("nav-bar").getBoundingClientRect();
      const x = !bar ? from.left : edge == "right" ? bar.left - width - 8 : bar.right + 8;
      const y = bar ? from.top : from.bottom + 4;
      const within = (value, most) => Math.max(8, Math.min(value, most - 8));
      form.style.left = `${within(x, window.innerWidth - width)}px`;
      form.style.top = `${within(y, window.innerHeight - height)}px`;
    },

    // Closing the tabs that were saved: the small list, number 2 of "Close tabs" in design/coming-back.html

    /** What the list says of a tab. `can` is false when closing it is not offered. */
    async closing({ tab, page }) {
      const { essential, pin } = spaces.describe(tab);
      const load = loadOf(tab);
      const busy = await Sleep.busyWith(tab);
      const other = pageOf(tab)?.url != page.url && "Another page now"; // That one is not saved.
      const fixed = (essential && "Essential") || (pin && "Pinned") || other;
      return { tab, page, load, busy, can: !fixed && !tab.closing, note: fixed || STAYS[busy] };
    },

    /** @param {Function} saved says that the step is saved, when every tab stays */
    offerToClose(rows, saved) {
      const boxes = rows.map(({ can, note }) => h("input", { type: "checkbox", checked: can && !note, disabled: !can, onchange: () => draw() }));
      const picked = () => rows.filter((row, at) => boxes[at].checked);
      const shut = button("", () => {
        const chosen = picked();
        this.left = null;
        this.close();
        this.shut(chosen);
      });
      shut.classList.add("main");
      const draw = () => {
        const { length } = picked();
        shut.textContent = length ? `Close ${length} ${length == 1 ? "tab" : "tabs"}` : "Close no tab";
        shut.disabled = !length;
      };
      draw();
      const list = h(
        "section",
        { id: "sennit-close-tabs", tabindex: -1, class: "sennit-pop", popover: "manual", role: "dialog", "aria-label": "Tabs to close" },
        h("div", {}, h("h2", {}, "Saved. Close these tabs?"), h("p", { class: "note" }, "Home opens them again with your step.")),
        h(
          "div",
          { class: "list" },
          ...rows.map(({ page, note }, at) =>
            h("label", { class: "sennit-choice", title: page.url }, boxes[at], h("img", { src: `page-icon:${page.url}`, alt: "", width: 16, height: 16 }), h("span", { class: "cut", dir: "auto" }, page.title || page.url), note && h("span", { class: "note" }, note))
          )
        ),
        h("div", { class: "sennit-row" }, shut, button("Keep all open", () => this.close()))
      );
      this.show(list, boxes.find(box => !box.disabled)); // Not the button, so that Enter pressed twice closes nothing.
      this.left = saved;
    },

    /** Closes what is still as the list showed it. Undo brings the tabs back. */
    async shut(rows) {
      const isSame = ({ tab, page, load }) => tab.isConnected && !tab.closing && loadOf(tab) == load && pageOf(tab)?.url == page.url;
      const refused = new Set();
      for (const row of rows) {
        if (isSame(row) && row.tab.linkedPanel && (await gBrowser.runBeforeUnloadForTabs([row.tab]))) {
          refused.add(row); // Someone chose to stay, and knows it.
        }
      }
      const willing = rows.filter(row => !refused.has(row));
      await spaces.flush(willing.filter(isSame).map(row => row.tab));
      const busy = await Promise.all(willing.map(row => isSame(row) && Sleep.busyWith(row.tab)));
      // From here to the last closed tab nothing else runs.
      const ready = willing.filter((row, at) => isSame(row) && (!busy[at] || busy[at] == row.busy)).map(row => row.tab);
      const stayed = willing.map(row => row.tab).filter(tab => !ready.includes(tab) && tab.isConnected && !tab.closing);
      const back = spaces.bringBack(ready);
      ready.forEach(tab => gBrowser.removeTab(tab, { skipPermitUnload: true, closeWindowWithLastTab: false }));
      const said = [
        ready.length && `${ready.length} ${ready.length == 1 ? "tab" : "tabs"} closed`,
        stayed.length && (stayed.length == 1 ? `“${stayed[0].label}” changed and stays open` : `${stayed.length} tabs changed and stay open`),
      ].filter(Boolean);
      if (said.length) {
        gSennit.say(said.join(". "), ready.length ? back : null);
      }
    },

    told(undo, space) {
      const { home } = gSennit;
      const back = () => library.did("Not saved after all", undo());
      if (home.saved.cards.some(card => card.kind == "next")) {
        gSennit.say(`Saved. ${space} Home shows it when you come back.`, back);
        return;
      }
      const add = () => home.change(({ cards }) => cards.unshift(HomeRules.makeCard("next")));
      gSennit.say("Saved. You find it when you add “Pick up here” to Home.", back, [["Add it to Home", add]]);
    },
  };
}
