/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/* The first launch (docs/product.md): twelve questions, one at a time, beside a small live picture of the person's own
   browser. Every answer counts at once. What needs the network, another browser or Windows waits until the end.
   window.js loads this file when it is needed: at the first start, and from Settings. */

"use strict";

{
  const { Spaces } = ChromeUtils.importESModule("resource:///modules/sennit/Spaces.sys.mjs");
  const { HomeRules } = ChromeUtils.importESModule("resource:///modules/sennit/HomeRules.sys.mjs");
  const { OtherBrowsers } = ChromeUtils.importESModule("resource:///modules/sennit/OtherBrowsers.sys.mjs");
  const { SearchService } = ChromeUtils.importESModule("moz-src:///toolkit/components/search/SearchService.sys.mjs");
  const { AddonManager } = ChromeUtils.importESModule("resource://gre/modules/AddonManager.sys.mjs");
  const { UpdateUtils } = ChromeUtils.importESModule("resource://gre/modules/UpdateUtils.sys.mjs");
  const { Priority } = ChromeUtils.importESModule("resource:///modules/sennit/Priority.sys.mjs");
  gSennit.Layout.setOwn(false); // The answers are for every window.
  const { Layout, SpaceRules, spaces, home, library, h, icon, tile, controls } = gSennit;
  const { blends, button, choice, redraw, swatches, tick } = controls;

  const PEEK = "sennit.peek.links";
  const BLOCKER = "https://addons.mozilla.org/firefox/downloads/latest/ublock-origin/latest.xpi";
  const KINDS = { bookmarks: "Bookmarks", history: "History", passwords: "Passwords" };
  const NOT_ASKED = ["next", "spaces", "closed"]; // These cards fill themselves, and Edit Home has them.
  /** Name, address, and a drawing in place of its icon, which only the site itself could give. */
  const SITES = [
    ["YouTube", "https://www.youtube.com/", "movie", "rose"],
    ["Gmail", "https://mail.google.com/", "message", "orange"],
    ["Google Calendar", "https://calendar.google.com/", "calendar", "blue"],
    ["Google Drive", "https://drive.google.com/", "folder", "ochre"],
    ["Outlook", "https://outlook.live.com/", "message", "blue"],
    ["WhatsApp", "https://web.whatsapp.com/", "phone", "leaf"],
    ["Instagram", "https://www.instagram.com/", "camera", "violet"],
    ["LinkedIn", "https://www.linkedin.com/", "briefcase", "teal"],
    ["Reddit", "https://www.reddit.com/", "users", "orange"],
    ["GitHub", "https://github.com/", "code", "violet"],
    ["Spotify", "https://open.spotify.com/", "music", "leaf"],
    ["Wikipedia", "https://www.wikipedia.org/", "books", "teal"],
  ];

  const listed = words => new Intl.ListFormat("en").format(words);
  const placeOf = ({ edge, address }) => (edge == "left" || edge == "right" ? (address == "column" ? "column" : "left") : "top");
  /** A window as a small drawing: its tabs, its address and the page, without what is hidden. */
  const drawing = (place, hidden = "") =>
    h("span", { class: "drawing", "aria-hidden": "true", "data-place": place }, ...["tabs", "bar", "page"].map(part => h("i", { class: part, hidden: hidden == part || (hidden == "both" && part != "page") })));

  /** One of a few, each on a line of its own. `options` are a value, its name, what it means, and a drawing. */
  const picks = (key, legend, options, now, act) =>
    h(
      "div",
      { class: "picks", role: "radiogroup", "aria-label": legend },
      ...options.map(([value, text, about, picture]) =>
        h(
          "label",
          { class: "pick" },
          picture,
          h("input", { type: "radio", name: `sennit-setup-${key}`, "data-key": `${key}-${value}`, checked: value === now, onchange: () => act(value) }),
          h("span", {}, h("span", { class: "called", dir: "auto" }, text), about && h("span", { class: "muted" }, about))
        )
      )
    );

  window.windowUtils.loadSheetUsingURIString("chrome://browser/content/sennit/setup.css", window.windowUtils.AUTHOR_SHEET); // Before the first frame, which a link would miss.

  const setup = (gSennit.setup = {
    /** @param {boolean} [first] at the first start, when closing the window ends Sennit */
    open(first = false) {
      if (this.element) {
        return;
      }
      this.step = 0;
      this.first = first;
      this.later = { from: null, kinds: new Set(["bookmarks", "history"]), block: false, lead: false };
      this.found = this.engines = null;
      this.auto = undefined;
      this.todo = "";
      this.task = null;
      this.dropped = {}; // Cards that were taken away keep their style while the questions are open.
      this.heading = h("h1", { tabindex: -1, onkeydown: event => event.key == "Enter" && !event.repeat && this.next() }); // Held a little too long, Enter would run through all of them.
      this.body = h("div", { class: "question" }, this.heading);
      this.footer = h("footer");
      this.about = h("p", { class: "muted" });
      this.picture = h("div", { class: "live" }, h("i"));
      const shut = h("button", { type: "button", class: "close", title: "Close", "aria-label": "Close", onclick: () => (first ? window.close() : this.end()) });
      this.element = h(
        "section",
        { id: "sennit-setup", popover: "manual", role: "dialog", "aria-modal": "true", "aria-label": "Set up Sennit" },
        h("header", {}, h("span", { class: "logo", role: "img", "aria-label": "Sennit" }), h("button", { type: "button", title: "Minimize", "aria-label": "Minimize", onclick: () => window.minimize() }, icon("minus")), shut),
        h(
          "form",
          {
            novalidate: true,
            onsubmit: event => {
              event.preventDefault();
              this.next();
            },
          },
          this.body,
          this.footer
        ),
        h("div", { class: "stage", "aria-hidden": "true" }, this.picture, this.about)
      );
      this.element.addEventListener("keydown", event => this.pressed(event));
      document.body.id = "sennit-window"; // -moz-element() in setup.css draws what has this name.
      document.body.inert = true;
      document.documentElement.append(this.element); // Beside the body, which is out of reach meanwhile.
      this.element.showPopover();
      gSennit.tell();
      this.watcher = new ResizeObserver(() => this.follow());
      this.watcher.observe(document.body);
      this.watcher.observe(gURLBar);
      this.rise = event => event.newState == "open" && requestAnimationFrame(() => this.stayAbove());
      gURLBar.addEventListener("beforetoggle", this.rise);
      this.go(this.step);
    },

    /** What opens last lies on top, and Firefox opens the address field late at a start and again when it changes places. */
    stayAbove() {
      if (this.element) {
        const { activeElement } = document;
        const { scrollTop } = this.body;
        this.element.hidePopover();
        this.element.showPopover();
        this.body.scrollTop = scrollTop;
        this.element.contains(activeElement) && activeElement.focus({ preventScroll: true, focusVisible: activeElement != this.heading && undefined });
      }
    },

    /** The keyboard belongs to the questions. A shortcut would change the browser behind them. */
    pressed(event) {
      const { key, ctrlKey, altKey, metaKey } = event;
      if (key == "Tab" && !ctrlKey && !altKey) {
        // The browser behind is out of reach, so without this the keyboard would stand still at either end.
        const stops = [...this.element.querySelectorAll("button")];
        const [here, there] = event.shiftKey ? [stops[0], stops.at(-1)] : [stops.at(-1), stops[0]];
        if (document.activeElement == here) {
          event.preventDefault();
          there.focus();
        }
      }
      const isEditing = ctrlKey && !altKey && /^[acvxyz]$|^(Arrow|Home|End|Backspace|Delete)/i.test(key);
      if (key == "Escape" && !this.first) {
        this.end();
      }
      if (key == "Escape" || /^F\d/.test(key) ? !altKey : (ctrlKey || altKey || metaKey) && !isEditing && !event.getModifierState("AltGraph")) {
        event.preventDefault();
      }
    },

    /** The address field lies above the window (it is a popover), so the picture shows it by itself, in its place. */
    follow() {
      if (!this.element) {
        return;
      }
      const { style } = this.picture;
      const { width, height } = document.body.getBoundingClientRect();
      style.aspectRatio = `${width} / ${height}`;
      const field = gURLBar.getBoundingClientRect();
      const isSeen = field.width && field.bottom > 0 && gURLBar.checkVisibility({ visibilityProperty: true, opacityProperty: true });
      for (const [name, value] of Object.entries({ left: field.left / width, top: field.top / height, width: isSeen ? field.width / width : 0, height: field.height / height })) {
        this.picture.firstElementChild.style[name] = `${value * 100}%`;
      }
    },

    /** Bars slide for a moment after an answer. */
    followFor(time = 600) {
      const end = performance.now() + time;
      const next = () => {
        this.follow();
        this.element && performance.now() < end && requestAnimationFrame(next);
      };
      next();
    },

    draw() {
      const [title, why, about, ...parts] = QUESTIONS[this.step].call(this);
      this.heading.textContent = title;
      // The question itself and the buttons below stay in place, or the keyboard is lost when a list comes late.
      redraw(this.body, () => {
        while (this.heading.nextSibling) {
          this.heading.nextSibling.remove();
        }
        this.body.append(...[why && h("p", {}, why), ...parts].filter(Boolean));
      });
      this.about.textContent = about;
      this.followFor();
    },

    go(step) {
      const isLast = step == QUESTIONS.length - 1;
      this.step = step;
      this.draw();
      this.footer.replaceChildren(
        // The second click of a double click would answer the next question.
        h("button", { class: "sennit-button main", onclick: event => event.detail > 1 && event.preventDefault() }, isLast ? "Start Sennit" : "Continue"),
        ...(this.step ? [button("back", "Back", gSennit.once(() => this.go(this.step - 1)))] : []),
        h("span", { class: "muted" }, `${this.step + 1} of ${QUESTIONS.length}`),
        ...(isLast ? [] : [button("skip", this.step ? "Skip the rest" : "Skip setup", () => this.end(), { class: "sennit-button quiet" })])
      );
      this.body.scrollTop = 0;
      this.heading.focus({ focusVisible: false }); // Tab goes on to the answers.
    },

    next() {
      this.step == QUESTIONS.length - 1 ? this.end() : this.go(this.step + 1);
    },

    /** The small picture grows into the window. What waited for the end starts now. */
    async end() {
      const { element, picture, later, task } = this;
      if (!element || element.inert) {
        return;
      }
      document.activeElement?.blur(); // A task that is still being typed is saved as the field is left.
      element.inert = true;
      this.follow();
      const { left, top, width } = picture.getBoundingClientRect();
      if (width && gSennit.byMouse) {
        element.classList.add("leaving");
        await gSennit.animate(picture, [{ transform: `translate(${left}px, ${top}px) scale(${width / window.innerWidth})` }, { transform: "none" }], "slow", "out")?.finished.catch(() => {});
      }
      this.watcher.disconnect();
      gURLBar.removeEventListener("beforetoggle", this.rise);
      this.element = null;
      element.remove();
      document.body.inert = false;
      document.body.removeAttribute("id");
      gSennit.isSmall && window.maximize();
      gURLBar.focus();
      gSennit.tell();
      gSennit.sayHidden();
      await task;
      if (later.lead) {
        await this.lead(); // Windows opens its own window for it. The rest waits here for the person to come back.
      }
      later.from && this.bring(later.from, [...later.kinds]);
      later.block && this.block();
    },

    look(change) {
      const { now } = spaces;
      spaces.edit(now, { theme: { ...now.theme, ...change } });
      this.draw();
    },

    get essentials() {
      return Spaces.essentials(spaces.now.container);
    },

    /** @returns {string} what is wrong with it */
    addSite(url, title, look, from) {
      const { container } = spaces.now;
      const why = SpaceRules.canAddEssential(Spaces.data, container, url, container);
      if (why == "full") {
        return "Twelve are the most. Take one away first.";
      }
      if (!why) {
        const anchor = { id: Spaces.newId(), url, title, look };
        Spaces.change(data => SpaceRules.addAnchor(data, { container }, anchor));
        const tab = gBrowser.tabs.find(one => one.pinned && one.userContextId == container && spaces.anchorOf(one)?.id == anchor.id);
        this.fly(from, tab, look);
      }
      this.draw();
      return "";
    },

    dropSite({ id }) {
      Spaces.change(data => SpaceRules.removeAnchor(data, { container: spaces.now.container }, id));
      this.draw();
    },

    /** The icon travels from the list to its place in the small browser. */
    fly(from, tab, look) {
      const [a, b, stage] = [from?.getBoundingClientRect(), tab?.getBoundingClientRect(), this.picture.getBoundingClientRect()];
      if (!a?.width || !b?.width || !stage.width || !gSennit.byMouse) {
        return;
      }
      const scale = stage.width / window.innerWidth;
      const to = [stage.left + (b.left + b.width / 2) * scale - a.width / 2, stage.top + (b.top + b.height / 2) * scale - a.height / 2];
      const flying = tile(look);
      flying.classList.add("flying");
      flying.style.translate = `${to[0]}px ${to[1]}px`;
      this.element.append(flying);
      const moving = gSennit.animate(flying, [{ transform: `translate(${a.left - to[0]}px, ${a.top - to[1]}px)` }, { transform: `scale(${(16 * scale) / a.width})` }], "moderate", "out");
      moving ? (moving.onfinish = () => flying.remove()) : flying.remove();
    },

    async bring(from, wanted) {
      const name = from.name;
      try {
        const offers = await from.offers();
        const kinds = wanted.filter(kind => offers.includes(kind));
        if (!kinds.length) {
          return;
        }
        gSennit.say(`Copying ${listed(kinds)} from ${name}`);
        const report = await (await from.look()).copy(kinds);
        const good = kinds.filter(kind => !report.failed.includes(kind));
        gSennit.say([good.length && `Copied ${listed(good)} from ${name}`, report.failed.length && `Could not copy ${listed(report.failed)}`].filter(Boolean).join(". "), null, [
          ["What came?", () => gSennit.otherBrowsers.report(name, report)],
        ]);
      } catch (error) {
        console.error(error);
        gSennit.say(`Could not copy from ${name}`, null, [["Try again", () => this.bring(from, wanted)]]);
      }
    },

    /** Mozilla's page of the extension gives it. Firefox asks before it adds it, as for every extension. */
    async block() {
      try {
        const install = await AddonManager.getInstallForURL(BLOCKER, { telemetryInfo: { source: "sennit-setup" } });
        AddonManager.installAddonFromAOM(gBrowser.selectedBrowser, Services.io.newURI(BLOCKER), install);
      } catch (error) {
        console.error(error);
        gSennit.say("uBlock Origin could not be added", null, [["Try again", () => this.block()]]);
      }
    },

    async lead() {
      try {
        const { ShellService } = ChromeUtils.importESModule("moz-src:///browser/components/shell/ShellService.sys.mjs");
        await ShellService.setDefaultBrowser(false);
      } catch (error) {
        console.error(error);
        gSennit.say("Windows did not make Sennit the default browser", null, [["Try again", () => this.lead()]]);
      }
    },

    /** The task from the tenth question. Writing it again changes it, and emptying the field takes it away. */
    keepTask(title) {
      const { store } = library;
      this.task = (async () => {
        const old = await this.task;
        try {
          if (old && title) {
            return (await store.change(old, { title }))?.record ?? old;
          }
          old && (await store.remove(old));
          return title ? (await store.add("task", { title, space: spaces.now.id })).record : null;
        } catch (error) {
          gSennit.say(library.explain(error));
          return old;
        }
      })();
    },
  });

  /** Each gives its title, a sentence below it, a sentence below the picture, and its answers. */
  const QUESTIONS = [
    () => {
      const options = [
        ["left", "Tabs on the left", "Titles stay readable with many tabs. The address stays on top."],
        ["column", "All in one column", "The address moves in with your tabs, and the page gets the full height."],
        ["top", "Tabs on top", "Pages keep the full width of the window."],
      ];
      const set = place => {
        const isSide = place != "top";
        Layout.set({ edge: isSide ? "left" : "top", ...(isSide && { address: place == "column" ? "column" : "bar" }) });
        setup.followFor();
      };
      return ["Where do you want your tabs?", "", "This is your browser. It changes as you answer.", picks("place", "Tabs", options.map(([id, ...words]) => [id, ...words, drawing(id)]), placeOf(Layout.get()), set)];
    },

    () => {
      const layout = Layout.get();
      const place = placeOf(layout);
      const options = place == "column" ? [["", "Everything"], ["both", "Hide the column"]] : [["", "Everything"], ["tabs", "Hide the tabs"], ["bar", "Hide the top bar"], ["both", "Hide both"]];
      const now = !layout.compact ? "" : place == "column" ? "both" : layout.hide;
      const set = hide => {
        Layout.set(hide ? { compact: true, hide } : { compact: false });
        setup.draw();
      };
      return [
        "What should stay on screen?",
        "Hidden bars slide back when you move to that edge of the window, or when you use the keyboard.",
        now ? "What is hidden comes back when you need it." : "This is what stays on screen.",
        picks("bars", "On screen", options.map(([id, name]) => [id, name, "", drawing(place, id)]), now, set),
      ];
    },

    () => {
      const { theme, color } = spaces.now;
      const { PAINTS } = ChromeUtils.importESModule("resource:///modules/sennit/Paint.sys.mjs");
      const colors = theme.colors?.length ? theme.colors : [PAINTS[color]];
      const isPlain = theme.strength === 0;
      return [
        "What color should your browser be?",
        "You can mix your own later.",
        "Each Space you add later can have its own colors.",
        swatches("color", "Color", !isPlain && colors.length == 1 && colors[0], one => setup.look({ colors: [one], strength: theme.strength || 16 })),
        blends(isPlain ? [] : colors, list => setup.look({ colors: list, strength: 60 })),
        tick("plain", "No color", isPlain, on => setup.look({ strength: on ? 0 : 16 })),
        choice("light", "Light or dark", [["", "Like Windows"], ["light", "Light"], ["dark", "Dark"]], theme.look ?? "", look => setup.look({ look })),
      ];
    },

    () => {
      const { later, step } = setup;
      if (!setup.found) {
        setup.found = [];
        const draw = () => setup.element && setup.step == step && setup.draw();
        OtherBrowsers.list().then(async all => {
          for (const one of all) {
            one.has = await one.offers();
          }
          setup.found = all.filter(one => one.has.length);
          draw();
        }).catch(console.error);
      }
      const { from, kinds } = later;
      return [
        "Bring your things along?",
        "Sennit copies them. Your other browser stays as it is.",
        "Copying starts when Sennit opens. You can browse while it runs.",
        picks("from", "Copy from", [["", "Start fresh"], ...setup.found.map((one, n) => [n, one.name])], from ? setup.found.indexOf(from) : "", n => {
          later.from = setup.found[n] ?? null;
          setup.draw();
        }),
        from && h("fieldset", { class: "copy" }, h("legend", {}, `Copy from ${from.name}`), ...from.has.map(kind => tick(`copy-${kind}`, KINDS[kind], kinds.has(kind), on => (on ? kinds.add(kind) : kinds.delete(kind))))),
      ];
    },

    () => {
      const chosen = setup.essentials;
      const others = chosen.filter(({ url }) => !SITES.some(site => site[1] == url)).map(({ title, url }) => [title || url, url, "world", "blue"]);
      const wrong = h("p", { class: "sennit-wrong", role: "alert", id: "sennit-setup-wrong", hidden: true });
      const tell = text => {
        wrong.textContent = text;
        wrong.hidden = !text;
        text && field.setAttribute("aria-invalid", "true");
        text && field.focus();
      };
      const add = () => {
        const text = field.value.trim();
        const url = URL.parse(/^https?:\/\//i.test(text) ? text : `https://${text}`);
        if (!/^[^\s.]+(\.[^\s.]+)+$/.test(url?.hostname ?? "")) {
          tell("Type an address such as mail.example.");
          return;
        }
        field.value = "";
        const problem = setup.addSite(url.href, url.hostname.replace(/^www\./, ""), { icon: "world", color: "blue" }, plus);
        problem ? ((field.value = text), tell(problem)) : setup.body.querySelector('[data-key="other"]').focus();
      };
      const field = h("input", {
        class: "sennit-field",
        id: "sennit-setup-other",
        "data-key": "other",
        "aria-describedby": "sennit-setup-wrong",
        autocomplete: "off",
        spellcheck: "false",
        dir: "ltr",
        onkeydown: event => event.key == "Enter" && (event.preventDefault(), add()),
        oninput: () => (field.removeAttribute("aria-invalid"), (wrong.hidden = true)),
      });
      const plus = button("add", "Add", add);
      return [
        "Which sites do you open every day?",
        "Choose as many as you like, up to 12.",
        "These are your Essentials. Closing one keeps its icon. Later, drag any tab here to add it.",
        h(
          "div",
          { class: "sites" },
          ...[...SITES, ...others].map(([name, url, drawn, color], n) => {
            const own = chosen.find(one => one.url == url);
            const look = { icon: drawn, color };
            return h(
              "button",
              {
                type: "button",
                "data-key": `site-${n}`,
                "aria-pressed": String(!!own),
                title: url,
                onclick: ({ currentTarget }) => (own ? setup.dropSite(own) : tell(setup.addSite(url, name, look, currentTarget.querySelector(".sennit-tile")))),
              },
              tile(look),
              h("span", { class: "cut", dir: "auto" }, name),
              own && icon("check")
            );
          })
        ),
        h("div", {}, h("label", { class: "name", for: "sennit-setup-other" }, "Another site"), h("div", { class: "add" }, field, plus), wrong),
      ];
    },

    () => [
      "Block ads and trackers?",
      "uBlock Origin is a free extension by an independent developer. To hide ads it can read and change every page you visit. You can remove it at any time.",
      "Nothing is added unless you choose it.",
      picks("ads", "Ads and trackers", [["yes", "Add uBlock Origin", "Sennit gets it from Mozilla when it opens, and asks you once more."], ["", "Leave pages as they are"]], setup.later.block ? "yes" : "", answer => (setup.later.block = !!answer)),
    ],

    () => {
      const { step } = setup;
      if (!setup.engines) {
        setup.engines = [];
        SearchService.getVisibleEngines().then(async all => {
          setup.engines = all.filter(engine => engine.isGeneralPurposeEngine);
          setup.engine = await SearchService.getDefault();
          setup.element && setup.step == step && setup.draw();
        }).catch(console.error);
      }
      const { engines, engine } = setup;
      const set = n => {
        setup.engine = engines[n];
        SearchService.setDefault(engines[n], SearchService.CHANGE_REASON.USER).catch(console.error);
      };
      return ["Where should searches go?", "The company you choose receives what you search for.", "Type a search or an address in the same place.", picks("search", "Search with", engines.map((one, n) => [n, one.name]), engines.findIndex(one => one.name == engine?.name), set)];
    },

    () => [
      "How should links open?",
      "Many links ask for a new tab. Sennit can show the page over the one you are reading instead.",
      "One button turns the page above into a tab.",
      picks(
        "links",
        "Links",
        [
          [true, "Over the page, in Peek", "Press Esc to go back to where you were.", h("span", { class: "drawing", "aria-hidden": "true", "data-place": "peek" }, h("i", { class: "page" }), h("i", { class: "over" }))],
          [false, "In a new tab", "Hold Shift to open one in Peek.", h("span", { class: "drawing", "aria-hidden": "true", "data-place": "tab" }, h("i", { class: "tabs" }), h("i", { class: "over" }), h("i", { class: "page" }))],
        ],
        Services.prefs.getBoolPref(PEEK, true),
        on => Services.prefs.setBoolPref(PEEK, on)
      ),
    ],

    () => [
      "Open links from other apps in Sennit?",
      "A link in a chat or an email then opens here.",
      "You can change every answer later in Settings.",
      picks("main", "Default browser", [["yes", "Make Sennit my default browser", "Windows opens its settings, where you confirm it."], ["", "Not now"]], setup.later.lead ? "yes" : "", answer => (setup.later.lead = !!answer)),
    ],

    () => {
      const kinds = home.saved.cards.map(card => card.kind);
      const toggle = (kind, on) => {
        home.change(saved => {
          if (on) {
            saved.cards.push(...(setup.dropped[kind] ?? [HomeRules.makeCard(kind)]));
          } else {
            setup.dropped[kind] = saved.cards.filter(card => card.kind == kind);
            saved.cards = saved.cards.filter(card => card.kind != kind);
          }
        });
      };
      return [
        "What do you want to do first?",
        "Write one thing down, or leave it empty.",
        "Home appears whenever no page is open.",
        library.store && h("input", { class: "sennit-field", "data-key": "todo", "aria-label": "First task", autocomplete: "off", maxlength: 200, dir: "auto", value: setup.todo ?? "", onchange: ({ target }) => setup.keepTask((setup.todo = target.value.trim())) }),
        h(
          "fieldset",
          { class: "cards" },
          h("legend", {}, "Show on Home"),
          ...Object.keys(HomeRules.CARDS)
            .filter(kind => gSennit.cards[kind] && !NOT_ASKED.includes(kind))
            .map(kind => h("label", { class: "tick" }, h("input", { type: "checkbox", "data-key": `card-${kind}`, checked: kinds.includes(kind), onchange: ({ target }) => toggle(kind, target.checked) }), icon(gSennit.cards[kind].icon), h("span", {}, HomeRules.CARDS[kind].name)))
        ),
      ];
    },

    () => {
      const { step } = setup;
      if (setup.auto === undefined) {
        setup.auto = null; // Windows keeps the answer in a file for the whole installation.
        UpdateUtils.getAppUpdateAutoEnabled().then(isAuto => {
          setup.auto = isAuto;
          setup.element && setup.step == step && setup.draw();
        }).catch(console.error);
      }
      const set = answer => {
        setup.auto = !!answer;
        UpdateUtils.setAppUpdateAutoEnabled(setup.auto).catch(error => {
          console.error(error);
          gSennit.say("The choice about updates could not be saved");
        });
      };
      return [
        "How should Sennit stay up to date?",
        "Sennit asks GitHub a few times a day whether there is a new version. GitHub sees your internet address then, and nothing about you or your pages.",
        "A new version starts with the next start of Sennit. Your tabs come back.",
        picks("updates", "Updates", [["yes", "By itself", "New versions, also against security holes, load quietly in the background."], ["", "Ask me first", "Sennit tells you about a new version, and you decide."]], setup.auto === null ? null : setup.auto ? "yes" : "", set),
      ];
    },

    () => [
      "What matters most to you?",
      "Sennit sets itself up for it.",
      "You can change every answer later in Settings.",
      picks("priority", "What matters most", Priority.CHOICES, Priority.now, id => Priority.set(id)),
    ],
  ];
}
