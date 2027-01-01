/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/* Focus (docs/product.md): one window shows only what belongs to the work. With tabs in a column, the column stays and
   gets short. Otherwise the ground around the page fills while time passes.

   It lies over the saved layout and changes none of it: window.js asks lay() what to show, and tabs only get a mark. So
   the end, a crash or a closed window can leave nothing behind. The time is the one timer Sennit has. */

"use strict";

{
  const { FocusRules } = ChromeUtils.importESModule("resource:///modules/sennit/FocusRules.sys.mjs");
  const { HomeTimer } = ChromeUtils.importESModule("resource:///modules/sennit/HomeTimer.sys.mjs");
  const { addButton } = ChromeUtils.importESModule("resource:///modules/sennit/Buttons.sys.mjs");
  const { h, icon, library, spaces } = gSennit;
  const { button, choice } = gSennit.controls;

  const PREF = "sennit.focus"; // the last sites and length, for the next time
  const SESSION = "sennit.focus"; // what runs in this window, in Firefox's session file
  const BUTTON = "sennit-focus-button";
  const MINUTE = 60000;
  const EVENTS = ["TabSelect", "TabOpen", "TabClose", "TabAttrModified", "TabShow", "TabHide"];

  const byId = id => document.getElementById(id);
  const readable = host => Cc["@mozilla.org/network/idn-service;1"].getService(Ci.nsIIDNService).domainToDisplay(host);
  const saves = !!library.store; // A private window keeps nothing, and shows nothing that another one kept.

  /** What a private window counts with. The timer of Home is saved and belongs to the normal windows. */
  const ownTimer = () => {
    const now = () => Services.telemetry.msSinceProcessStartIncludingSuspend();
    let tell = () => {};
    return {
      total: 25 * MINUTE,
      rest: 25 * MINUTE,
      due: 0,
      get running() {
        return !!this.due;
      },
      get left() {
        return this.due ? Math.max(0, this.due - now()) : this.rest;
      },
      listen(act) {
        tell = act;
        return () => clearTimeout(this.next);
      },
      choose(minutes) {
        clearTimeout(this.next);
        this.total = this.rest = minutes * MINUTE;
        this.due = 0;
        tell();
      },
      start() {
        this.due = now() + this.left;
        this.wait();
        tell();
      },
      wait() {
        clearTimeout(this.next);
        this.next = setTimeout(() => {
          if (this.left) {
            this.wait();
          } else {
            this.due = 0;
            tell();
          }
        }, Math.min(MINUTE, this.left));
      },
    };
  };
  const timer = saves ? HomeTimer : ownTimer();

  const inUse = tab => tab.selected || tab.hasAttribute("sharing") || tab.hasAttribute("soundplaying") || tab.hasAttribute("pictureinpicture");
  const last = () => {
    if (!saves) {
      return { sites: [], minutes: 25 };
    }
    try {
      const { sites, minutes } = JSON.parse(Services.prefs.getStringPref(PREF, "{}"));
      return { sites: FocusRules.sites(String(sites ?? "")).sites, minutes: [0, 25, 50].includes(minutes) ? minutes : 25 };
    } catch {
      return { sites: [], minutes: 25 };
    }
  };

  gSennit.focus = {
    timer,
    now: null, // the session, as FocusRules.check() describes it
    pair: [], // the two pages that someone chose
    asks: [], // pages that wait for an answer: { channel, tab, site }
    allowed: new Set(),
    due: 0,

    init() {
      addButton({ inPrivate: true, id: BUTTON, label: "Focus", tooltiptext: "Show only what belongs to your work", after: "sennit-pick-up", act: win => win.gSennit.focus.toggle() });
      const item = document.createXULElement("toolbarbutton");
      item.id = "sennit-menu-focus";
      item.className = "subviewbutton";
      item.setAttribute("label", "Focus");
      item.addEventListener("command", () => this.toggle());
      (gSennit.pickUp.entry ?? PanelMultiView.getViewNode(document, "appMenu-bookmarks-button")).before(item);
      const stop = timer.listen(() => this.draw());
      window.addEventListener("unload", () => {
        stop();
        this.unwatch();
      }, { once: true });
      window.addEventListener("SSWindowRestored", () => this.offer());
    },

    // What the window shows

    /** window.js shows this instead of the saved layout, which stays as it is. */
    lay(layout) {
      if (!this.now) {
        return layout;
      }
      const column = layout.side && !layout.narrow;
      return { ...layout, focus: column ? "column" : "around", hideTabs: !column, hideBar: false, rail: false, short: false, corner: layout.corner && layout.edge == "right" ? "column" : layout.corner };
    },

    get inColumn() {
      return gSennit.now.focus == "column";
    },

    /** Tabs that do not belong to the work keep their place and only are not shown. */
    mark(away) {
      const { what } = this.now;
      const { front } = spaces;
      const own = what == "pair" && front.splitview ? front.splitview.tabs : [front, ...this.pair];
      away ??= gBrowser.tabs.filter(tab => what != "space" && !own.includes(tab));
      gBrowser.tabs.forEach(tab => tab.toggleAttribute("sennit-away", away.includes(tab)));
      if (saves) {
        away.forEach(tab => SessionStore.setCustomTabValue(tab, SESSION, "away")); // For going on after a restart.
        what == "two" && this.pair.forEach(tab => SessionStore.setCustomTabValue(tab, SESSION, "own"));
      }
      gSennit.split.fit();
    },

    /** How tabs were marked when the window closed: { away, own }. */
    forget() {
      const { away = [], own = [] } = Object.groupBy(gBrowser.tabs, tab => SessionStore.getCustomTabValue(tab, SESSION));
      [...away, ...own].forEach(tab => SessionStore.deleteCustomTabValue(tab, SESSION));
      return { away, own };
    },

    get others() {
      return gBrowser.visibleTabs.filter(tab => tab.hasAttribute("sennit-away") && !inUse(tab));
    },

    // Beginning and end

    toggle() {
      if (this.now) {
        this.end();
      } else if (this.form) {
        this.close();
      } else {
        this.open();
      }
    },

    start({ text, what, second, minutes, sites, task = "" }) {
      this.pair = what == "two" ? [spaces.front, second] : [];
      const own = Number.isInteger(minutes) && minutes > 0;
      const session = { text, what, timed: minutes !== 0, before: own ? Math.round(timer.total / MINUTE) : 0, task, sites, since: Date.now() };
      this.now = session;
      if (own) {
        timer.choose(minutes);
      }
      if (session.timed) {
        timer.start();
      }
      saves && Services.prefs.setStringPref(PREF, JSON.stringify({ sites: sites.join(" "), minutes: own || !minutes ? minutes : last().minutes }));
      this.enter();
    },

    enter(away) {
      this.allowed.clear();
      byId("sennit-message")?.remove(); // It told of the time before.
      this.opened = this.up = false;
      this.due = 0;
      saves && SessionStore.setCustomWindowValue(window, SESSION, JSON.stringify(this.now));
      this.mark(away);
      this.watch();
      saves && gSennit.missed.toggle(false); // Its bell goes, and it would stand over the address.
      gSennit.apply();
      this.draw();
      this.appear(this.part);
    },

    end() {
      const { timed, before, task, since } = this.now;
      this.asks.splice(0).forEach(ask => this.release(ask, false));
      this.unwatch();
      this.now = null;
      this.pair = [];
      this.due = 0;
      SessionStore.deleteCustomWindowValue(window, SESSION);
      this.forget();
      gBrowser.tabs.forEach(tab => tab.removeAttribute("sennit-away"));
      gSennit.split.fit();
      gSennit.root.removeAttribute("sennit-others");
      gSennit.root.style.removeProperty("--sennit-done");
      this.part?.remove();
      this.rest?.remove();
      this.part = this.rest = null;
      if (before) {
        timer.choose(before); // Focus had set it. A timer that ran before goes on.
      }
      gSennit.apply();
      this.appear(byId("navigator-toolbox"));
      this.appear(byId("sidebar-container"));
      gBrowser.selectedBrowser.focus();
      const goes = timed && !before && timer.running ? " The timer goes on." : this.opened ? " The tabs you opened stay." : "";
      gSennit.say(`Focus ended after ${FocusRules.spent(Date.now() - since)}.${goes}`, null, task && [["Mark the task done", () => this.finish(task)]]);
    },

    appear: part => gSennit.animate(part, [{ opacity: 0 }, { opacity: 1 }], "slow", "fade"),

    async finish(id) {
      const task = (await library.store.list("task")).find(one => one.id == id);
      if (task) {
        library.did("Task done", library.store.change(task, { state: "done" }));
      }
    },

    /** After a restart the window is the normal one. Going on is a choice. */
    offer() {
      const saved = FocusRules.check(SessionStore.getCustomWindowValue(window, SESSION));
      SessionStore.deleteCustomWindowValue(window, SESSION);
      const { away, own } = this.forget();
      const { running, left, total } = timer;
      if (this.now || !saved || (saved.timed && !running && left == total)) {
        return; // Its time is over, and the timer says so itself.
      }
      const { text } = FocusRules.time({ timed: saved.timed, total, left, running });
      const goOn = () => {
        this.pair = own.filter(tab => tab.isConnected);
        const what = this.pair.length == 2 ? "two" : saved.what == "two" ? "page" : saved.what;
        this.now = { ...saved, what: this.choices().some(([value]) => value == what) ? what : "space" };
        this.enter(away.filter(tab => tab.isConnected && tab != spaces.front));
      };
      gSennit.say(`Sennit closed during Focus.${saved.timed ? ` ${text}.` : ""}`, null, [["Continue Focus", goOn], ["Not now", () => {}]]);
      clearTimeout(gSennit.timers.message); // It waits for the answer.
    },

    // What happens meanwhile

    watch() {
      if (this.watching) {
        return; // Twice would leave one behind.
      }
      Services.obs.addObserver(this, "http-on-modify-request");
      EVENTS.forEach(name => gBrowser.tabContainer.addEventListener(name, this));
      // Ctrl+Tab stays with the work, and reaches the rest while the column shows it.
      gBrowser.tabContainer._canAdvanceToTab = tab => !tab.closing && (!tab.hasAttribute("sennit-away") || inUse(tab) || gSennit.root.hasAttribute("sennit-others"));
      this.watching = true;
    },

    unwatch() {
      if (this.watching) {
        this.watching = false;
        Services.obs.removeObserver(this, "http-on-modify-request");
        EVENTS.forEach(name => gBrowser.tabContainer.removeEventListener(name, this));
        delete gBrowser.tabContainer._canAdvanceToTab; // Firefox's own again
        this.asks.splice(0).forEach(ask => this.release(ask, false));
      }
      clearTimeout(this.next);
    },

    handleEvent({ type, target }) {
      if (type == "TabOpen") {
        this.opened = true;
      } else if (type == "TabClose") {
        this.asks.filter(({ tab }) => tab == target).forEach(ask => this.drop(ask, false));
      }
      clearTimeout(this.soon);
      this.soon = setTimeout(() => this.draw()); // Firefox is still changing the tab.
    },

    /**
     * A page is about to load. When its site is on the list, the request waits here and the page that is there stays.
     * It is the same request that goes on afterwards, so nothing a form sent is lost.
     */
    observe(channel) {
      channel.QueryInterface(Ci.nsIHttpChannel);
      const { externalContentPolicyType, targetBrowsingContext } = channel.loadInfo;
      const browser = externalContentPolicyType == Ci.nsIContentPolicy.TYPE_DOCUMENT && targetBrowsingContext?.top.embedderElement;
      const tab = browser && browser.ownerDocument == document && gBrowser.getTabForBrowser(browser);
      const site = tab && FocusRules.asks(channel.URI.host, this.now.sites);
      if (!site || this.allowed.has(site) || (browser.currentURI.schemeIs("http") || browser.currentURI.schemeIs("https")) && FocusRules.asks(browser.currentURI.host, [site])) {
        return;
      }
      channel.suspend();
      this.asks.filter(ask => ask.tab == tab).forEach(ask => this.drop(ask, false));
      this.asks.push({ channel, tab, site });
      this.draw();
    },

    drop(ask, go) {
      this.asks.splice(this.asks.indexOf(ask), 1);
      this.release(ask, go);
    },

    release({ channel, tab }, go) {
      const stopped = !Components.isSuccessCode(channel.status);
      if (!go) {
        channel.cancel(Cr.NS_BINDING_ABORTED);
      }
      channel.resume();
      if (go && stopped) {
        // Someone pressed Stop while it waited.
        tab.linkedBrowser.loadURI(channel.URI, { triggeringPrincipal: channel.loadInfo.triggeringPrincipal });
      }
    },

    answer(go) {
      const ask = this.asks.at(-1);
      const { tab, site } = ask;
      if (go) {
        this.allowed.add(site);
        this.asks.filter(other => other != ask && other.site == site).forEach(other => this.drop(other, true));
      }
      this.drop(ask, go);
      if (!go && tab.linkedBrowser.currentURI.spec == "about:blank" && !spaces.isEmptyPage(tab)) {
        gBrowser.removeTab(tab); // It was opened for this page only.
      }
      this.draw();
      gBrowser.selectedBrowser.focus();
    },

    // Drawing

    draw() {
      if (!this.now) {
        return;
      }
      const { text, timed } = this.now;
      const { running, left, total } = timer;
      if (running) {
        this.due = Date.now() + left;
        this.up = false;
      } else if (timed) {
        this.up ||= FocusRules.isUp({ due: this.due, now: Date.now(), running });
      }
      const { inColumn } = this;
      const ask = this.asks.at(-1);
      const calls = gBrowser.tabs.filter(tab => tab.hasAttribute("sharing"));
      const over = !!ask && !inColumn && !calls.length; // Nothing ever stands over a call.
      const others = inColumn ? this.others.length : 0;
      const signed = [...calls, ...this.pair.filter(tab => tab.isConnected && !tab.closing && !calls.includes(tab))]; // Without a column they are out of sight.
      const key = JSON.stringify([inColumn, ask?.site, over, this.up, signed.map(tab => [tab.label, tab.selected, calls.includes(tab)]), others]);
      if (key != this.key || !this.part) {
        this.key = key;
        const held = this.part?.contains(document.activeElement) && document.activeElement.dataset.key;
        this.part?.remove();
        const time = h("p", { class: "num", dir: "auto" });
        const bar = timed && inColumn && h("div", { class: "track", role: "progressbar", "aria-label": "Time" }, h("i"));
        this.time = time;
        this.bar = bar;
        const words = h("p", { class: "words", dir: "auto", title: text }, text);
        const finish = button("end", "End Focus", () => this.end(), { class: `sennit-button${this.up ? " main" : ""}` });
        const more = this.up && button("more", "5 more minutes", () => this.more());
        const acts = h("div", { class: "acts" }, more, finish);
        const signs = !inColumn && signed.filter(tab => !tab.selected).map(tab =>
          h("button", { class: "sign", title: tab.label, onclick: () => (gBrowser.selectedTab = tab) }, calls.includes(tab) && icon("microphone"), h("span", { class: "cut", dir: "auto" }, tab.label))
        );
        this.part = h(
          "section",
          { id: "sennit-focus", "aria-label": "Focus" },
          ...(ask && !over ? [h("p", { class: "words", role: "status" }, this.question(ask)), ...(signs || []), h("div", { class: "acts" }, ...this.answers())] : inColumn ? [h("div", { class: "two" }, words, time), bar, acts] : [words, ...signs, time, acts])
        );
        if (inColumn) {
          byId("sidebar-container").prepend(this.part);
        } else {
          document.body.append(this.part);
        }
        held && (this.part.querySelector(`[data-key="${held}"]`) ?? this.part.querySelector("button")).focus();
        this.drawRest(others);
        this.drawAsk(over && ask);
      }
      this.tick();
    },

    question: ({ site }) => `You wanted to be asked before ${readable(site)}.`,

    answers() {
      return [button("stay", "Stay here", () => this.answer(false), { class: "sennit-button main" }), button("open", "Open it", () => this.answer(true))];
    },

    /** "5 other tabs" at the end of the column. Nothing is out of reach. */
    drawRest(count) {
      const { root } = gSennit;
      const shown = () => root.hasAttribute("sennit-others");
      if (!count) {
        this.rest?.remove();
        this.rest = null;
        root.removeAttribute("sennit-others");
        return;
      }
      if (!this.rest) {
        this.rest = h("button", { id: "sennit-focus-rest", onclick: () => {
          root.toggleAttribute("sennit-others");
          this.rest.setAttribute("aria-expanded", shown());
        } }, icon("chevron-right"), h("span", { class: "cut", dir: "auto" }));
        saves ? byId("sennit-missed").before(this.rest) : byId("sidebar-container").append(this.rest); // No row of Spaces is below it there.
      }
      this.rest.setAttribute("aria-expanded", shown());
      this.rest.lastChild.textContent = `${count} other ${count == 1 ? "tab" : "tabs"}`;
    },

    /** Before a page of the list, with tabs on top or at the bottom: over the page, which stays as it is. */
    drawAsk(ask) {
      this.over?.remove();
      this.over = null;
      if (!ask) {
        return;
      }
      const { text } = this.now;
      const plate = h(
        "section",
        { tabindex: -1, class: "sennit-pop", role: "alertdialog", "aria-labelledby": "sennit-ask-name", "aria-describedby": "sennit-ask-words" },
        h("h2", { id: "sennit-ask-name" }, `Open ${readable(ask.site)}?`),
        h("p", { id: "sennit-ask-words" }, "You asked to be reminded before this site. You are at “", h("bdi", {}, text), "”."),
        h("div", { class: "sennit-row" }, ...this.answers())
      );
      this.over = h("div", { id: "sennit-focus-ask", onkeydown: event => {
        if (event.key == "Escape") {
          event.preventDefault();
          this.answer(false);
        }
      } }, plate);
      byId("tabbrowser-tabbox").append(this.over);
      gSennit.fade(this.over);
      plate.querySelector("button").focus();
    },

    /** Only the words and the ground change, and only when there is something new to say. */
    tick() {
      clearTimeout(this.next);
      const { timed } = this.now;
      const { running, left, total } = timer;
      const { text, done } = FocusRules.time({ timed, up: this.up, total, left, running });
      if (this.time.textContent != text) {
        this.time.textContent = text;
      }
      gSennit.root.style.setProperty("--sennit-done", `${done}%`);
      if (this.bar) {
        this.bar.setAttribute("aria-valuenow", done);
      }
      if (timed && running) {
        this.next = setTimeout(() => this.tick(), 5000);
      }
    },

    more() {
      this.up = false;
      this.now.before ||= Math.round(timer.total / MINUTE);
      timer.choose(5);
      timer.start();
    },

    // The form

    /** What can be the second of two pages, the one used last first. One in a split view would bring others along. */
    seconds() {
      const { front } = spaces;
      return gBrowser.visibleTabs.filter(tab => tab != front && !tab.closing && !tab.splitview && !spaces.isEmptyPage(tab)).sort((a, b) => b.lastAccessed - a.lastAccessed);
    },

    choices() {
      const { front } = spaces;
      const page = !gSennit.home.isOver && !spaces.isEmptyPage(front);
      return [page && ["page", "This page"], page && front.splitview && ["pair", `These ${front.splitview.tabs.length} pages`], page && !front.splitview && this.seconds().length && ["two", "Two pages"], ["space", "Whole Space"]].filter(Boolean);
    },

    close() {
      const { form } = this;
      gSennit.dismiss(form);
      this.form = null;
      byId(BUTTON)?.removeAttribute("open");
      gSennit.offerAgain(form, () => this.open(...form.again()));
    },

    /**
     * @param {object} [task] what someone wants to do
     * @param {object} [kept] what was typed before the form was closed
     */
    open(task, kept) {
      this.close();
      spaces.leavePops(this);
      const { side, rail, hideTabs } = gSennit.now;
      const inColumn = side && !rail && !hideTabs;
      const { running, left, total } = timer;
      const before = last();
      const lengths = running || left < total ? [["timer", `Timer, ${Math.ceil(left / MINUTE)} min`], [0, "No end"]] : [[25, "25 min"], [50, "50 min"], [0, "No end"]];
      const choices = this.choices();
      const plan = { what: choices.find(([value]) => value == "pair")?.[0] ?? choices[0][0], minutes: lengths[0][0] == "timer" ? "timer" : before.minutes };
      if (kept) {
        plan.what = choices.find(([value]) => value == kept.what)?.[0] ?? plan.what;
        plan.minutes = lengths.find(([value]) => value == kept.minutes)?.[0] ?? plan.minutes;
      }
      const seconds = this.seconds();
      plan.second = seconds.find(tab => tab == kept?.second) ?? seconds[0];
      const other = h("label", { class: "ask wide", hidden: plan.what != "two" }, h("span", {}, "The second page"), h("select", { class: "sennit-field", "data-key": "focus-second", onchange: ({ target }) => (plan.second = seconds[target.selectedIndex]) }, ...seconds.map(tab => h("option", { selected: tab == plan.second }, tab.label))));
      const wrong = h("p", { class: "sennit-wrong", role: "alert" });
      const words = h("input", { class: "sennit-field", id: "sennit-focus-words", value: kept?.words ?? task?.title ?? "", maxlength: 500, dir: "auto", autocomplete: "off" });
      const sites = h("input", { class: "sennit-field", value: kept?.sites ?? FocusRules.show(before.sites, readable), autocomplete: "off", spellcheck: "false", dir: "ltr", placeholder: "Sites, such as news.example" });
      const pick = (key, name, options, now, act) =>
        inColumn
          ? h("label", {}, h("span", {}, name), h("select", { class: "sennit-field", "data-key": key, onchange: ({ target }) => act(options[target.selectedIndex][0]) }, ...options.map(([value, text]) => h("option", { selected: value === now }, text))))
          : choice(key, name, options, now, act);
      const leave = () => {
        this.close();
        gBrowser.selectedBrowser.focus();
      };
      const submit = event => {
        event.preventDefault();
        const found = FocusRules.sites(sites.value);
        wrong.textContent = "";
        sites.toggleAttribute("aria-invalid", false);
        if (found.wrong) {
          wrong.textContent = `“${found.wrong}” is no site. Write it like news.example.`;
          sites.setAttribute("aria-invalid", "true");
          sites.focus();
          return;
        }
        if (plan.what == "two" && (!plan.second.isConnected || plan.second.closing)) {
          wrong.textContent = "The second page was closed.";
          return;
        }
        form.typedIn = null;
        this.close();
        this.start({ text: words.value.trim() || "Focus", ...plan, sites: found.sites, task: task?.id });
        gBrowser.selectedBrowser.focus();
      };
      const form = h(
        "form",
        { id: "sennit-focus-form", tabindex: -1, class: `sennit-pop${inColumn ? " in" : ""}`, popover: inColumn ? null : "manual", role: "dialog", "aria-label": "Focus", onsubmit: submit },
        h("div", { class: "head" }, h("label", { for: words.id }, "What will you do?"), h("button", { type: "button", class: "close", title: "Close", "aria-label": "Close", onclick: leave })),
        words,
        h("div", { class: "fields" }, pick("focus-with", "With", choices, plan.what, value => ((plan.what = value), (other.hidden = value != "two"))), other, pick("focus-for", "For", lengths, plan.minutes, value => (plan.minutes = value))),
        h("label", { class: "ask" }, h("span", {}, "Ask me before opening"), sites, wrong),
        h("div", { class: "sennit-row" }, h("button", { class: "sennit-button main" }, "Start Focus"))
      );
      form.addEventListener("keydown", event => {
        if (event.key == "Escape") {
          event.preventDefault();
          event.stopPropagation();
          leave();
        }
      });
      form.addEventListener("input", event => (form.typedIn = event.target));
      form.again = () => [task, { ...plan, words: words.value, sites: sites.value }];
      form.typedIn = kept ? words : null; // They are still not saved.
      this.form = form;
      if (inColumn) {
        byId("sidebar-container").prepend(form);
      } else {
        document.body.append(form);
        form.showPopover();
        gSennit.clickAway(form, `#${BUTTON}`, () => this.close());
      }
      byId(BUTTON)?.setAttribute("open", "true");
      gSennit.arrive(form);
      words.focus();
    },
  };
}
