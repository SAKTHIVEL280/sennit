/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/* Coming back to a next step (docs/identity.md): its words and the place for the answer stand in a note beside its
   pages. Two pages stand beside each other. The note belongs to the tabs of the step and goes when they do. */

"use strict";

{
  const { h, button, library } = gSennit;
  const BOTH = 1240; // px of the window that two pages and the note need
  const BESIDE = 440; // px a page keeps beside the note. With less, the note stands under it.
  const PAUSE = 500; // ms after the last key
  const AGAIN = 5000; // ms until a failed save is tried again

  const answerOf = ({ answer = "", points = [] }) => JSON.stringify({ answer, points });

  /** One step that is open in this window. It is drawn once, so what is being typed stays as it is. */
  class Open {
    #timer = null;
    #saving = Promise.resolve();

    constructor(step, pages, tabs) {
      Object.assign(this, { step, pages, tabs: [...tabs], lead: tabs[0], names: pages.map(page => page.title || new URL(page.url).host) });
      this.two = pages.length == 2 && tabs[0] != tabs[1];
      this.points = (step.points ?? []).map(({ name, answers }) => ({ name, answers: [answers[0] ?? "", answers[1] ?? ""] }));
      this.answer = step.answer ?? "";
      this.state = h("p", { class: "state", role: "status" });
      this.sides = h("div", { class: "sides", role: "group", "aria-label": "Page" });
      this.widths = h("div", { class: "widths", role: "group", "aria-label": "Width of the page" });
      this.width = step.width ?? 0;
      this.element = h(
        "div",
        { class: "slip" },
        h("h2", { class: step.text.length > 160 ? "long" : "", dir: "auto" }, step.text),
        this.state,
        this.two && this.sides,
        step.mark && h("section", { class: "marked" }, h("span", { class: "name" }, "You marked"), h("p", { class: "quote", dir: "auto" }, step.mark), button("Find them again", () => this.seek())),
        this.widths,
        this.two ? this.#compare() : this.#words(),
        h("div", { class: "sennit-row" }, h("button", { class: "sennit-button main", onclick: () => this.done() }, "Mark done"), button("Not now", () => this.leave()))
      );
    }

    #words() {
      const field = h("textarea", { class: "sennit-field", id: "sennit-answer", dir: "auto", maxlength: 20000, oninput: () => this.#typed(() => (this.answer = field.value)), onblur: () => this.save() });
      field.value = this.answer;
      return h("div", { class: "answer" }, h("label", { class: "name", for: field.id }, "Your answer"), field);
    }

    #compare() {
      const names = [...this.names]; // The two columns stay when one of the pages is closed.
      const rows = h("div", { class: "points" });
      const add = point => {
        const cell = at => {
          const field = h("input", { class: "sennit-field", dir: "auto", maxlength: 500, "aria-label": `${point.name}, ${names[at]}`, oninput: () => this.#typed(() => (point.answers[at] = field.value)), onblur: () => this.save() });
          field.value = point.answers[at];
          return field;
        };
        const row = h(
          "section",
          {},
          h("b", { class: "cut", dir: "auto", title: point.name }, point.name),
          h("button", {
            class: "close",
            title: "Remove",
            "aria-label": `Remove ${point.name}`,
            onclick: () => {
              this.points.splice(this.points.indexOf(point), 1);
              row.remove();
              fresh.focus();
              this.save();
            },
          }),
          cell(0),
          cell(1)
        );
        rows.append(row);
        return row;
      };
      this.points.forEach(add);
      const fresh = h("input", { class: "sennit-field", dir: "auto", maxlength: 200, placeholder: "What to compare, such as the price", "aria-label": "What to compare" });
      const form = h("form", {}, fresh);
      form.addEventListener("submit", event => {
        event.preventDefault();
        const name = fresh.value.trim();
        if (name && this.points.length < 30) {
          this.points.push({ name, answers: ["", ""] });
          fresh.value = "";
          add(this.points.at(-1)).querySelector("input").focus();
          this.save();
        }
      });
      return h("div", { class: "compare" }, h("div", { class: "names" }, ...this.names.map(name => h("span", { class: "cut", dir: "auto", title: name }, name))), rows, form);
    }

    // Saving, without a button

    #typed(take) {
      take();
      clearTimeout(this.#timer);
      this.#timer = setTimeout(() => this.save(), PAUSE);
    }

    get saved() {
      return answerOf(this) == answerOf(this.step);
    }

    /** @returns {Promise<boolean>} whether everything that was typed is on the disk */
    save() {
      clearTimeout(this.#timer);
      return (this.#saving = this.#saving.catch(() => {}).then(() => this.#save()));
    }

    async #save() {
      if (this.saved) {
        return true;
      }
      const written = answerOf(this);
      const change = async step => {
        this.step = (await library.store.change(step, JSON.parse(written))).record;
      };
      try {
        try {
          await change(this.step);
        } catch (error) {
          // Something else of the step changed, such as its Space. The answer is still the one that was here.
          if (!error.current || answerOf(error.current) != answerOf(this.step)) {
            throw error;
          }
          await change(error.current);
        }
        this.wrong = "";
      } catch (error) {
        this.wrong = library.explain(error);
        if (error instanceof library.store.NotSaved) {
          this.#timer = setTimeout(() => this.save(), AGAIN);
        }
      }
      this.tell();
      return !this.wrong;
    }

    async done() {
      if (!(await this.save())) {
        return; // What was typed is only here, so the note stays.
      }
      if (await library.did("Marked done. The pages stay in your bookmarks.", library.store.change(this.step, { state: "done" }))) {
        gSennit.note.close(this);
      }
    }

    /** Words that could not be saved are said first. The second press drops nothing that was not told. */
    async leave() {
      const told = this.wrong;
      if ((await this.save()) || told) {
        gSennit.note.close(this);
      }
    }

    // The pages

    get apart() {
      return this.two && this.tabs.length == 2 && !(this.tabs[0].splitview && this.tabs[0].splitview == this.tabs[1].splitview);
    }

    /** Two pages beside each other while there is room. Someone who took them apart keeps them apart. */
    arrange() {
      const wide = window.innerWidth >= BOTH;
      if (this.wide == wide || !this.two || this.tabs.length < 2) {
        return;
      }
      this.wide = wide;
      if (!wide && !this.apart) {
        this.tabs[0].splitview.unsplitTabs();
      } else if (wide && this.apart && this.tabs.every(tab => !tab.pinned && !tab.splitview)) {
        gBrowser.addTabSplitView(this.tabs, { insertBefore: this.tabs[0] });
      }
    }

    /** The page that was in view when the step was saved. Its words and its width were kept. */
    get first() {
      return this.tabs.includes(this.lead) ? this.lead : null;
    }

    /** The words that were marked, on the first page. Firefox's search finds, shows and marks them. */
    seek() {
      const { finder } = this.first?.linkedBrowser ?? {};
      if (!finder || !this.step.mark) {
        return;
      }
      this.sought = true;
      const heard = {
        onFindResult: ({ result }) => {
          finder.removeResultListener(heard);
          this.gone = result == Ci.nsITypeAheadFind.FIND_NOTFOUND;
          this.tell();
        },
      };
      finder.addResultListener(heard);
      finder.fastFind(this.step.mark, false, false);
    }

    /** @param {number} width of the first page in pixels, or 0 for all the room */
    resize(width) {
      this.width = width;
      const stack = this.first && gBrowser.getBrowserContainer(this.first.linkedBrowser).querySelector(".browserStack");
      if (stack) {
        stack.toggleAttribute("sennit-width", !!width);
        stack.style.setProperty("--sennit-width", `${width}px`);
      }
    }

    tell() {
      if (!this.sought && this.first && !this.first.hasAttribute("busy") && this.first.linkedBrowser.currentURI.spec != "about:blank") {
        this.seek();
      }
      const width = this.first ? this.step.width : 0;
      const narrow = width && !this.apart && gBrowser.getBrowserContainer(this.first.linkedBrowser).getBoundingClientRect().width < width;
      const lost = this.tabs.filter(tab => /^about:(neterror|certerror|httpsonlyerror)/.test(tab.linkedBrowser.documentURI?.spec));
      const missing = Math.max(0, this.step.bookmarks.length - this.pages.length);
      this.state.textContent =
        this.wrong ||
        (lost.length ? `${lost.map(tab => this.names[this.tabs.indexOf(tab)] ?? "The page").join(" and ")} did not open. The address is still saved.` : "") ||
        (missing ? `${missing == 1 ? "One page is" : `${missing} pages are`} no longer in your bookmarks.` : "") ||
        (this.gone ? "The page has changed. The marked words are gone." : "") ||
        (narrow ? `Saved at ${width} wide. This window has less room.` : "") ||
        (this.apart && !this.wide ? "Too narrow for both. One page at a time." : "");
      const sized = (text, to) =>
        h("button", { class: "sennit-button", "aria-pressed": String(this.width == to), onclick: () => {
          this.resize(to);
          this.tell();
        } }, text);
      this.widths.replaceChildren(...(width ? [sized(`${width} wide`, width), sized("All the room", 0)] : []));
      this.sides.replaceChildren(
        ...(this.apart ? this.tabs.map((tab, at) => h("button", { class: "sennit-button", "aria-pressed": String(tab == gBrowser.selectedTab), onclick: () => (gBrowser.selectedTab = tab) }, h("span", { class: "cut", dir: "auto" }, this.names[at]))) : [])
      );
    }
  }

  gSennit.note = {
    open: new Set(),

    init() {
      if (!library.store) {
        return;
      }
      this.box = h("aside", { id: "sennit-note", tabindex: -1, class: "sennit-pop", "aria-label": "Your next step", hidden: true });
      this.box.addEventListener("keydown", event => {
        if (event.key == "Escape" && !event.isComposing) {
          event.preventDefault();
          gBrowser.selectedBrowser.focus();
        }
      });
      document.getElementById("browser").append(this.box);
      const show = () => this.show();
      for (const name of ["TabSelect", "TabSplitViewActivate", "TabSplitViewDeactivate", "SplitViewTabChange"]) {
        gBrowser.tabContainer.addEventListener(name, show);
      }
      gBrowser.tabContainer.addEventListener("TabClose", ({ target }) => {
        for (const job of this.open) {
          if (job.tabs.includes(target)) {
            job.names.splice(job.tabs.indexOf(target), 1);
            job.tabs.splice(job.tabs.indexOf(target), 1);
            job.tabs.length ? this.show() : this.close(job);
          }
        }
      });
      gBrowser.addTabsProgressListener({
        onStateChange: (browser, progress, request, flags) => {
          if (progress.isTopLevel && flags & Ci.nsIWebProgressListener.STATE_STOP) {
            this.now?.tell();
          }
        },
      });
      let still = null;
      window.addEventListener("resize", () => {
        clearTimeout(still);
        still = setTimeout(show, 150);
      });
      // Done, deleted or answered on Home or in another window
      const stop = library.store.listen(async ({ kind } = {}) => {
        if (this.open.size && (!kind || kind == "step")) {
          const steps = await library.store.list("step", { state: "open" }).catch(() => null);
          for (const job of steps ? [...this.open] : []) {
            const now = steps.find(step => step.id == job.step.id);
            if (!now) {
              this.close(job);
            } else if (job.saved && answerOf(now) != answerOf(job)) {
              this.open.delete(job);
              this.open.add(new Open(now, job.pages, job.tabs));
              this.show();
            }
          }
        }
      });
      window.addEventListener("unload", () => {
        stop();
        this.open.forEach(job => job.save());
      }, { once: true });
    },

    /** @param {MozTabbrowserTab[]} tabs those that show the pages, in the same order */
    start(step, pages, tabs) {
      const same = [...this.open].find(job => job.step.id == step.id && job.tabs.length == tabs.length && job.tabs.every((tab, at) => tab == tabs[at]));
      if (!same) {
        [...this.open].filter(job => job.step.id == step.id || job.tabs.some(tab => tabs.includes(tab))).forEach(job => this.close(job));
        this.open.add(new Open(step, pages, tabs));
      }
      this.show();
      gSennit.fade(this.box);
    },

    show() {
      const job = [...this.open].find(one => one.tabs.includes(gBrowser.selectedTab)) ?? null;
      if (job != this.now) {
        this.now?.save();
        this.now = job;
        this.box.replaceChildren(...(job ? [job.element] : []));
      }
      this.box.hidden = !job;
      const { root } = gSennit;
      root.toggleAttribute("sennit-note", !!job);
      if (job) {
        job.arrange();
        job.resize(job.width);
        const { width } = document.getElementById("tabbrowser-tabbox").getBoundingClientRect();
        root.setAttribute("sennit-note", width - gSennit.panel.room - this.width < BESIDE ? "below" : "beside");
        job.tell();
      }
    },

    get width() {
      return parseFloat(getComputedStyle(this.box).getPropertyValue("--note"));
    },

    close(job) {
      job.save();
      job.resize(0);
      this.open.delete(job);
      this.show();
    },
  };
}
