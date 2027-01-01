/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

"use strict";

/* Split view (docs/product.md): up to four pages of one Space beside each other. Firefox keeps the pages together, also
   after a restart, and shows them (tabsplitview.js). It knows two of them in one row. Where they stand, the lines between
   them, their tools and dropping a tab on a page or on another tab are Sennit's. */

{
  const { h, icon } = gSennit;
  const MAX = 4;
  const ROOM = { columns: 240, rows: 160 }; // px a page needs. With less, only the page in front is shown.
  const PLACE = "sennit.split"; // How the pages stand, kept with each of their tabs
  const NEAR = 64; // px from the top of a page where its tools come
  const WAYS = [
    ["columns", "layout-columns", "Show side by side"],
    ["rows", "layout-rows", "Show one above the other"],
    ["grid", "layout-grid", "Show as a grid"],
  ];
  const ASKS = [
    ["geolocation", "Asks for your location"],
    ["webRTC-shareDevices", "Asks for the camera or microphone"],
    ["web-notifications", "Asks to send you notifications"],
  ];
  const even = n => Array(n).fill(1 / n);
  const count = (way, n) => (way == "grid" ? { columns: 2, rows: 2 } : { columns: way == "columns" ? n : 1, rows: way == "rows" ? n : 1 });

  gSennit.split = {
    /** What was drawn last, so that a page that only comes to the front draws nothing again. */
    drawn: null,

    init() {
      this.panels = document.getElementById("tabbrowser-tabpanels");
      this.over = h("div", { id: "sennit-split", hidden: true });
      document.getElementById("tabbrowser-tabbox").append(this.over);

      // Firefox keeps a list of its own, which still holds a page that was closed or taken out. The tabs are what is there.
      const show = gBrowser.showSplitViewPanels;
      gBrowser.showSplitViewPanels = tabs => {
        const view = tabs.find(tab => tab.splitview)?.splitview;
        show.call(gBrowser, view ? view.tabs.filter(tab => !tab.closing) : tabs);
        this.draw();
      };
      const Wrapper = customElements.get("tab-split-view-wrapper").prototype;
      Wrapper.close = function () {
        gBrowser.removeTabs(this.tabs);
      };
      Wrapper.reverseTabs = function () {
        gSennit.split.order(this, this.tabs.reverse());
      };
      const unsplit = Wrapper.unsplitTabs;
      Wrapper.unsplitTabs = function (...args) {
        const { spaces } = gSennit;
        const tabs = this.tabs;
        spaces.sorting = true; // A pin goes back to its place among the others, and nobody moved it.
        unsplit.apply(this, args);
        gSennit.split.forget(tabs);
        spaces.sorting = false;
        spaces.on && spaces.sort();
      };
      const Tab = customElements.get("tabbrowser-tab").prototype;
      const label = Tab.updateSplitViewAriaLabel;
      Tab.updateSplitViewAriaLabel = function (index) {
        const { splitview } = this;
        if (splitview?.tabs.length == 2 && gSennit.split.read(splitview).way == "columns") {
          label.call(this, index);
        } else if (splitview) {
          this.setAttribute("aria-label", `${this.label}, page ${index + 1} of ${splitview.tabs.length} in split view`);
        }
      };

      // Resting on the middle of another tab makes a group in Firefox. In Sennit both pages then stand beside each other.
      const group = gBrowser.addTabGroup;
      gBrowser.addTabGroup = (parts, options = {}) => {
        if (options.telemetryUserCreateSource != "drag") {
          return group.call(gBrowser, parts, options);
        }
        this.joinDropped(parts, options.insertBefore);
        return null;
      };

      const again = event => {
        const view = event.target.closest?.("tab-split-view-wrapper") ?? event.target.splitview;
        view?.hasActiveTab && view.tabs.length > 1 ? gBrowser.showSplitViewPanels(view.tabs) : this.draw();
      };
      for (const type of ["TabSplitViewDeactivate", "SplitViewTabChange", "SplitViewRemoved", "TabSelect", "TabClose", "SSTabRestoring"]) {
        gBrowser.tabContainer.addEventListener(type, again);
      }
      gBrowser.tabContainer.addEventListener("TabAttrModified", event => {
        if (event.target.splitview?.hasActiveTab) {
          event.detail.changed.includes("label") && this.name();
          event.detail.changed.includes("busy") && this.asks(); // Another page takes the question with it.
        }
      });
      new ResizeObserver(() => this.now && this.fit()).observe(this.panels);
      window.addEventListener("mousemove", event => this.near(event), { passive: true });
      const asked = () => {
        if (!this.hears) {
          this.hears = true; // Firefox tells nobody when a page takes its question back.
          const { PopupNotifications } = window;
          const remove = PopupNotifications.remove;
          PopupNotifications.remove = (...args) => {
            remove.apply(PopupNotifications, args);
            this.asks();
          };
        }
        this.asks();
      };
      Services.obs.addObserver(asked, "PopupNotifications-backgroundShow");
      window.addEventListener("unload", () => Services.obs.removeObserver(asked, "PopupNotifications-backgroundShow"), { once: true });
      this.watchDrops();
      this.addMenu();
      this.draw();
    },

    // What stands where

    /** The split view in front, if there is one. A page in Peek lies over it. */
    get now() {
      const view = (gSennit.peek.under(gBrowser.selectedTab) ?? gBrowser.selectedTab).splitview;
      return view?.isConnected && this.pages(view).length > 1 ? view : null;
    },

    pages(view) {
      return view.tabs.filter(tab => !tab.closing);
    },

    /** @returns {{way: string, columns: number[], rows: number[]}} the arrangement and the share of each column and row */
    read(view) {
      const tabs = this.pages(view);
      let kept = {};
      try {
        kept = JSON.parse(tabs.map(tab => SessionStore.getCustomTabValue(tab, PLACE)).find(Boolean) ?? "{}") ?? {};
      } catch {} // Someone changed the file. The pages then stand side by side.
      const way = WAYS.some(([name]) => name === kept.way) && (kept.way != "grid" || tabs.length > 2) ? kept.way : "columns";
      const shares = Object.entries(count(way, tabs.length)).map(([side, n]) => {
        const old = kept[side];
        const isFine = Array.isArray(old) && old.length == n && old.every(share => share > 0 && share < 1) && Math.abs(old.reduce((a, b) => a + b, 0) - 1) < 0.01;
        return [side, isFine ? old : even(n)];
      });
      return { way, ...Object.fromEntries(shares) };
    },

    keep(view, change) {
      const next = JSON.stringify({ ...this.read(view), ...change });
      for (const tab of this.pages(view)) {
        SessionStore.setCustomTabValue(tab, PLACE, next);
      }
      this.draw();
    },

    arrange(way, view = this.now) {
      if (view) {
        const from = this.boxes(view);
        this.keep(view, { way });
        this.pages(view).forEach((tab, at) => tab.updateSplitViewAriaLabel(at));
        this.slide(from, view);
      }
    },

    /** For a key: the page in front beside the one before it, or both apart again. */
    toggle() {
      if (gSennit.peek.shown) {
        gSennit.peek.toBeside();
        return;
      }
      const { selectedTab: tab } = gBrowser;
      if (tab.splitview) {
        this.apart(tab.splitview);
        return;
      }
      const before = gBrowser.visibleTabs.filter(one => one != tab && !one.splitview && !one.closing && !this.refuses([one], tab)).sort((a, b) => b.lastAccessed - a.lastAccessed)[0];
      before ? this.join([before], tab, { at: 0 }) : gSennit.say("There is no other tab to put beside this page");
    },

    /** The next arrangement that makes sense for so many pages */
    next(view) {
      const ways = WAYS.filter(([way]) => way != "grid" || this.pages(view).length > 2);
      return ways[(ways.findIndex(([way]) => way == this.read(view).way) + 1) % ways.length];
    },

    // Drawing

    draw() {
      const view = this.now;
      // Under Peek the pages stay in view, although Firefox puts them away with the tab in front.
      const seen = new Set(view ? this.pages(view).map(tab => tab.linkedPanel) : []);
      this.panels.querySelectorAll(".split-view-panel").forEach(panel => panel.classList.toggle("split-view-panel-active", seen.has(panel.id)));
      if (view) {
        view.hasActiveTab = true; // Under Peek too, so its row in the list stays as it is.
      }
      this.panels.toggleAttribute("sennit-split", !!view);
      this.over.hidden = !view;
      if (!view) {
        this.over.replaceChildren();
        this.panels.querySelectorAll(".sennit-split-tools, .sennit-split-asks").forEach(e => e.remove());
        this.drawn = null;
        return;
      }
      const tabs = this.pages(view);
      const { way, columns, rows } = this.read(view);
      const share = parts => parts.map(part => `minmax(0, ${part}fr)`).join(" ");
      for (const element of [this.panels, this.over]) {
        element.style.setProperty("--split-columns", share(columns));
        element.style.setProperty("--split-rows", share(rows));
        element.dataset.way = way;
        element.dataset.pages = tabs.length;
      }
      const panels = tabs.map(tab => gBrowser.getPanel(tab.linkedBrowser));
      const what = `${way} ${panels.map(panel => panel.id)}`;
      // The page of a tab from another window is still on its way. It is drawn when Firefox shows it.
      if (what != this.drawn && panels.every(panel => panel.parentNode == this.panels)) {
        this.drawn = what;
        // Tab and a screen reader follow the document, so the pages stand in it as they are seen.
        const { selectedPanel } = this.panels;
        for (const [at, panel] of panels.slice(1).entries()) {
          if (!(panels[at].compareDocumentPosition(panel) & Node.DOCUMENT_POSITION_FOLLOWING)) {
            this.panels.moveBefore(panel, panels[at].nextSibling);
          }
        }
        this.panels.selectedPanel = selectedPanel;
        this.panels.querySelectorAll(".sennit-split-tools").forEach(e => e.remove());
        tabs.forEach((tab, at) => panels[at].querySelector(".browserStack").append(this.tools(tab, view)));
        this.over.replaceChildren(...this.lines(way, tabs.length));
      }
      this.name();
      this.fit();
      this.asks();
    },

    /** Too little room, and Focus on one page, show the page in front alone. The tabs change between them. */
    fit() {
      const view = this.now;
      if (view) {
        const { width, height } = this.panels.getBoundingClientRect();
        const { columns, rows } = this.read(view);
        const isTight = width * Math.min(...columns) < ROOM.columns - 8 || height * Math.min(...rows) < ROOM.rows - 8;
        const wouldFit = width / columns.length >= ROOM.columns && height / rows.length >= ROOM.rows;
        const one = (isTight && !wouldFit) || this.pages(view).some(tab => tab.hasAttribute("sennit-away")); // Focus on one of them
        this.panels.toggleAttribute("sennit-split-one", one);
        this.over.hidden = one || !!gSennit.peek.shown;
        for (const line of this.over.children) {
          const { side, at } = line.dataset;
          line.setAttribute("aria-valuenow", Math.round(this.read(view)[side].slice(0, +at + 1).reduce((a, b) => a + b, 0) * 100));
        }
      } else {
        this.panels.removeAttribute("sennit-split-one");
      }
    },

    /** The lines between the pages. Pulling one, or the arrow keys on it, changes the pages on both sides. */
    lines(way, pages) {
      const { columns, rows } = count(way, pages);
      const line = (side, at) => {
        const isColumn = side == "columns";
        const element = h("div", {
          class: "sennit-split-line",
          role: "separator",
          tabindex: 0,
          "aria-orientation": isColumn ? "vertical" : "horizontal",
          "aria-label": isColumn ? "Width of the pages" : "Height of the pages",
          "aria-valuemin": 0,
          "aria-valuemax": 100,
          "data-side": side,
          "data-at": at,
        });
        element.style.setProperty("--at", at + 2);
        this.watchLine(element, side, at);
        return element;
      };
      return [...Array(columns - 1).keys()].map(at => line("columns", at)).concat([...Array(rows - 1).keys()].map(at => line("rows", at)));
    },

    watchLine(line, side, at) {
      let grab = null;
      let shares = null; // while it moves
      const size = () => this.panels.getBoundingClientRect()[side == "columns" ? "width" : "height"] - 8 * (this.read(this.now)[side].length - 1);
      const put = (start, by) => {
        const least = Math.min(ROOM[side] / size(), (start[at] + start[at + 1]) / 2);
        const first = Math.min(start[at] + start[at + 1] - least, Math.max(least, start[at] + by));
        shares = start.with(at, first).with(at + 1, start[at] + start[at + 1] - first);
        for (const element of [this.panels, this.over]) {
          element.style.setProperty(`--split-${side}`, shares.map(share => `minmax(0, ${share}fr)`).join(" "));
        }
        line.setAttribute("aria-valuenow", Math.round(shares.slice(0, at + 1).reduce((a, b) => a + b, 0) * 100));
      };
      const save = () => {
        grab = null;
        line.removeAttribute("held");
        if (shares && this.now) {
          this.keep(this.now, { [side]: shares });
        }
        shares = null;
      };
      const along = event => (side == "columns" ? event.clientX * (window.RTL_UI ? -1 : 1) : event.clientY);
      line.addEventListener("pointerdown", event => {
        if (event.button == 0) {
          grab = { from: along(event), shares: this.read(this.now)[side] };
          line.setPointerCapture(event.pointerId);
          line.toggleAttribute("held", true);
        }
      });
      line.addEventListener("mousedown", event => event.preventDefault()); // The mouse leaves no focus on it.
      line.addEventListener("pointermove", event => grab && put(grab.shares, (along(event) - grab.from) / size()));
      line.addEventListener("lostpointercapture", save);
      line.addEventListener("dblclick", () => {
        shares = null;
        this.keep(this.now, { [side]: even(this.read(this.now)[side].length) });
      });
      line.addEventListener("keydown", event => {
        const step = (side == "columns" ? { ArrowLeft: window.RTL_UI ? 1 : -1, ArrowRight: window.RTL_UI ? -1 : 1 } : { ArrowUp: -1, ArrowDown: 1 })[event.key];
        if (step) {
          event.preventDefault();
          put(shares ?? this.read(this.now)[side], (step * 16) / size());
        }
      });
      line.addEventListener("keyup", save);
      line.addEventListener("blur", save);
    },

    // What a page can do

    tools(tab, view) {
      const [way, drawing, label] = this.next(view);
      const button = (name, act, what) => h("button", { class: "sennit-icon-button", "data-does": what, onclick: act }, icon(name));
      const grip = button("grip", null, "Move % to another place");
      this.watchGrip(grip, tab);
      const turn = button(drawing, () => this.arrange(way), "");
      turn.setAttribute("aria-label", label);
      turn.title = label;
      const tools = h("div", { class: "sennit-split-tools", role: "toolbar" }, grip, turn, button("maximize", () => this.alone(tab), "Show % alone"), button("x", () => gBrowser.removeTab(tab, { animate: true }), "Close %"));
      tools.tab = tab;
      return tools;
    },

    name() {
      for (const tools of this.panels.querySelectorAll(".sennit-split-tools")) {
        const { label } = tools.tab;
        tools.setAttribute("aria-label", label);
        for (const button of tools.querySelectorAll("[data-does]:not([data-does=''])")) {
          button.setAttribute("aria-label", button.dataset.does.replace("%", () => label));
          button.title = button.dataset.does.replace(" %", "");
        }
      }
    },

    /** The tools of a page come when the pointer reaches its top. */
    near({ clientX: x, clientY: y, buttons }) {
      if (this.over.hidden || buttons) {
        return;
      }
      for (const tools of this.panels.querySelectorAll(".sennit-split-tools")) {
        const { left, right, top } = window.windowUtils.getBoundsWithoutFlushing(tools.parentElement);
        tools.toggleAttribute("near", x >= left && x <= right && y >= top && y <= top + NEAR);
      }
    },

    /** A page that is not in front asks for something. Firefox keeps the question until its page, and so its address, is in front. */
    asks() {
      const view = this.now;
      for (const tab of view ? this.pages(view) : []) {
        const stack = gBrowser.getPanel(tab.linkedBrowser).querySelector(".browserStack");
        const old = stack.querySelector(".sennit-split-asks");
        const waits = !tab.selected && window.PopupNotifications.getNotificationsForBrowser(tab.linkedBrowser).find(one => !one.dismissed);
        const words = waits && (ASKS.find(([id]) => id == waits.id)?.[1] ?? "Has a question");
        if (!words) {
          old?.remove();
        } else if (old) {
          old.lastChild.textContent = words;
        } else {
          stack.append(h("button", { class: "sennit-split-asks", onclick: () => (gBrowser.selectedTab = tab) }, icon("bell"), h("span", {}, words)));
        }
      }
    },

    // Putting pages together and taking them apart

    /** @returns {string} why these tabs cannot stand beside that one, or nothing */
    refuses(tabs, onto) {
      const there = onto.splitview ? this.pages(onto.splitview) : [onto];
      const all = new Set([...there, ...tabs]);
      if ([...all].some(tab => tab.pinned)) {
        return "Essentials stand alone";
      }
      if ([...all].some(tab => gSennit.spaces.isEmptyPage(tab) || tab.hasAttribute("customizemode") || PrivateBrowsingUtils.isWindowPrivate(tab.ownerDocument.defaultView) != PrivateBrowsingUtils.isWindowPrivate(window))) {
        return "Only pages stand side by side";
      }
      return all.size > MAX ? "Four pages at most" : "";
    },

    /**
     * @param {Element[]} tabs that come
     * @param {Element} onto the tab, alone or in a split view, that they join
     * @param {object} [options]
     * @param {number} [options.at] the place among all pages, or the end
     * @param {string} [options.way] the arrangement, or the one there is
     * @returns {boolean} whether they stand there now
     */
    join(tabs, onto, { at = Infinity, way } = {}) {
      const why = this.refuses(tabs, onto);
      if (why) {
        gSennit.say(why);
        return false;
      }
      const { spaces } = gSennit;
      const before = onto.splitview ? this.pages(onto.splitview) : [onto];
      const come = tabs.filter(tab => !before.includes(tab));
      const from = this.now == onto.splitview && onto.splitview ? this.boxes(onto.splitview) : null;
      come.filter(tab => tab.splitview).forEach(tab => this.leave(tab));
      let view = onto.splitview;
      const kept = view && this.read(view);
      if (view) {
        view.addTabs(come);
      } else {
        // Pins stay in their list. One that stands beside a page is shown below them, and goes back later.
        const isPin = [onto, ...come].some(tab => tab.ownerDocument == document && spaces.describe(tab).pin);
        const loose = gBrowser.tabs.find(tab => !tab.pinned && !spaces.describe(tab).pin && !tab.hidden && !come.includes(tab) && tab != onto);
        view = gBrowser.addTabSplitView([onto, ...come], { insertBefore: isPin ? (loose?.group ?? loose?.splitview ?? loose ?? null) : onto });
      }
      const now = this.pages(view);
      const added = now.filter(tab => !before.includes(tab)); // A tab of another window is a new one here.
      const place = Math.min(at, before.length);
      this.order(view, before.toSpliced(place, 0, ...added));
      this.keep(view, { way: way ?? kept?.way ?? "columns" });
      if (view.hasActiveTab) {
        gBrowser.showSplitViewPanels(now);
      }
      from && this.slide(from, view);
      return true;
    },

    /** Firefox moves a split view as a whole. Inside it the tabs change places here. */
    order(view, tabs) {
      if (tabs.some((tab, at) => tab != view.tabs[at])) {
        for (const tab of tabs) {
          gBrowser.handleTabMove(tab, () => view.append(tab));
        }
        if (view.hasActiveTab) {
          gBrowser.showSplitViewPanels(tabs);
        }
      }
    },

    swap(tab, other) {
      const view = tab.splitview;
      const from = this.boxes(view);
      const tabs = this.pages(view);
      const [a, b] = [tabs.indexOf(tab), tabs.indexOf(other)];
      this.order(view, tabs.with(a, other).with(b, tab));
      gBrowser.selectedTab = tab;
      this.slide(from, view);
    },

    /** Takes one page out. Its tab stands below the others. */
    leave(tab) {
      const view = tab.splitview;
      if (this.pages(view).length < 3) {
        this.apart(view);
        return;
      }
      const from = this.boxes(view);
      const { spaces } = gSennit;
      spaces.sorting = true;
      gBrowser.handleTabMove(tab, () => view.after(tab));
      this.forget([tab]);
      spaces.sorting = false;
      spaces.on && spaces.sort();
      if (tab.selected) {
        view.hasActiveTab = false;
      }
      this.draw();
      this.slide(from, view);
    },

    /** Every page has a tab of its own again. */
    apart(view) {
      view.unsplitTabs();
      this.draw();
    },

    /** Firefox hides a page that was in a split view while another tab is in front. */
    forget(tabs) {
      this.panels.removeTabsFromSplitview(tabs.filter(tab => tab.linkedPanel));
      tabs.forEach(tab => {
        SessionStore.deleteCustomTabValue(tab, PLACE);
        tab.setAttribute("aria-label", tab.label);
      });
    },

    alone(tab) {
      const view = tab.splitview;
      const tabs = this.pages(view);
      const how = this.read(view);
      this.apart(view);
      gBrowser.selectedTab = tab;
      gSennit.say(`${tab.label} is shown alone`, () => {
        if (!tabs.some(one => one.splitview)) {
          this.again(tabs, how);
        }
      });
    },

    /** @returns {Function} puts the pages of this view side by side as they stand now. It may get other tabs for them. */
    remember(view) {
      const [tabs, how] = [this.pages(view), this.read(view)];
      return (now = tab => tab) => this.again(tabs.map(now), how);
    },

    /** Those that are gone are left out. */
    again(tabs, how) {
      const there = tabs.filter(one => one.isConnected && !one.closing && !one.pinned);
      const onto = there.find(one => one.splitview) ?? there[0];
      const come = there.filter(one => one != onto && !one.splitview);
      if (!come.length || this.refuses(come, onto)) {
        return;
      }
      this.join(come, onto);
      const all = this.pages(onto.splitview);
      this.order(onto.splitview, [...there.filter(one => all.includes(one)), ...all.filter(one => !there.includes(one))]);
      this.keep(onto.splitview, how);
    },

    // Motion: each page goes from where it stood to where it stands. After a key nothing moves.

    boxes(view) {
      return new Map(this.pages(view).map(tab => [tab, gBrowser.getPanel(tab.linkedBrowser).getBoundingClientRect()]));
    },

    slide(from, view) {
      if (!gSennit.byMouse || view != this.now) {
        return;
      }
      for (const tab of this.pages(view)) {
        const panel = gBrowser.getPanel(tab.linkedBrowser);
        const old = from.get(tab);
        const { left, top } = panel.getBoundingClientRect();
        if (old && (old.left != left || old.top != top)) {
          gSennit.animate(panel, [{ transform: `translate(${old.left - left}px, ${old.top - top}px)` }, { transform: "none" }], "moderate", "out");
        } else if (!old) {
          gSennit.animate(panel, [{ opacity: 0 }, { opacity: 1 }], "base", "out");
        }
      }
    },

    // Dropping a tab

    /** Firefox hands over what was dragged and the tab it rested on, in the order they were seen in. */
    joinDropped(parts, onto) {
      const flat = part => part.tabs ?? [part];
      const target = flat(onto)[0];
      const come = parts.filter(part => part != onto).flatMap(flat);
      const isBefore = parts.indexOf(onto) > 0;
      if (this.join(come, target, { at: isBefore ? 0 : Infinity })) {
        gBrowser.selectedTab = come.find(tab => tab.isConnected) ?? target;
      }
    },

    /** What resting on this tab will do, for the words beside the pointer. */
    willJoin(tab, onto) {
      const moving = tab._dragData?.movingTabs ?? [tab];
      return this.refuses(moving.flatMap(one => one.tabs ?? [one]), onto.tabs?.[0] ?? onto) || "Open side by side";
    },

    /** The half of a page under the pointer. Beside a single page all four sides count, later a page goes before or after another. */
    landing({ clientX, clientY }, moving) {
      const page = this.panels.getBoundingClientRect();
      const front = this.front;
      const view = front.splitview;
      const tabs = (view ? this.pages(view) : [front]).filter(tab => tab == front || !this.panels.hasAttribute("sennit-split-one"));
      const boxes = tabs.map(tab => gBrowser.getPanel(tab.linkedBrowser).getBoundingClientRect());
      const at = boxes.findIndex(box => clientX >= box.left && clientX <= box.right && clientY >= box.top && clientY <= box.bottom);
      const why = this.refuses(moving, front);
      if (why) {
        return { why, page };
      }
      if (at < 0 || (moving.length == 1 && moving[0] == tabs[at])) {
        return null;
      }
      const box = boxes[at];
      const [x, y] = [(clientX - box.left) / box.width, (clientY - box.top) / box.height];
      const old = view ? this.read(view).way : null;
      const isSideways = old && old != "grid" ? old == "columns" : Math.abs(x - 0.5) > Math.abs(y - 0.5);
      const isLate = (isSideways ? x : y) > 0.5;
      const half = {
        left: box.left + (isSideways && isLate ? box.width / 2 : 0),
        top: box.top + (!isSideways && isLate ? box.height / 2 : 0),
        width: box.width / (isSideways ? 2 : 1),
        height: box.height / (isSideways ? 1 : 2),
      };
      const isAfter = isSideways ? isLate != window.RTL_UI : isLate;
      const place = (view ? this.pages(view) : [front]).indexOf(tabs[at]) + (isAfter ? 1 : 0);
      const all = new Set([...(view ? this.pages(view) : [front]), ...moving]).size;
      const { width, height } = page;
      const tight = (old ?? (isSideways ? "columns" : "rows")) == "columns" ? width / all < ROOM.columns : height / all < ROOM.rows;
      return { box: half, page, at: place, way: all > 2 && (tight || all == MAX) ? "grid" : (old ?? (isSideways ? "columns" : "rows")), isSideways };
    },

    watchDrops() {
      const land = h("div", { class: "sennit-land", "aria-hidden": "true", hidden: true });
      document.body.append(land);
      let moving = null; // the tabs in the hand, while they are over a page
      const leave = () => {
        land.hidden = true;
        gSennit.spaces.sayAt?.(null, "");
      };
      const carried = event => {
        const { dataTransfer } = event;
        const tab = dataTransfer?.mozItemCount && dataTransfer.mozGetDataAt("application/x-moz-tabbrowser-tab", 0);
        if (!gBrowser.isTab(tab) || tab.closing) {
          return null;
        }
        return (tab._dragData?.movingTabs ?? [tab]).filter(one => gBrowser.isTab(one));
      };
      const isOver = event => this.panels.contains(event.target) || this.over.contains(event.target);
      const over = event => {
        const tabs = isOver(event) && carried(event);
        if (!tabs?.length) {
          if (moving) {
            moving = null;
            leave();
          }
          return;
        }
        if (!moving) {
          // Pressing a tab brings it to the front. The page used before it takes it.
          this.front = gBrowser.selectedTab;
          if (tabs.includes(this.front) && !this.front.splitview) {
            const others = gBrowser.visibleTabs.filter(tab => !tabs.includes(tab) && !gSennit.spaces.isEmptyPage(tab));
            this.front = others.sort((a, b) => b.lastAccessed - a.lastAccessed)[0] ?? this.front;
            this.wasFront = this.front == gBrowser.selectedTab ? null : gBrowser.selectedTab;
            gBrowser.selectedTab = this.front;
          }
          moving = tabs;
        }
        event.preventDefault();
        event.stopPropagation();
        const to = this.landing(event, moving);
        event.dataTransfer.dropEffect = "move"; // With "none" Firefox tears the tab off into a new window.
        gSennit.spaces.sayAt?.(event, to ? (to.why ?? (to.isSideways ? "Show beside it" : "Show above or below")) : "");
        land.hidden = !to?.box;
        if (to?.box) {
          const { left, top, width, height } = to.box;
          Object.assign(land.style, { transform: `translate(${left}px, ${top}px)`, width: `${width}px`, height: `${height}px` });
        }
        this.to = to;
      };
      const drop = event => {
        const tabs = moving;
        const { to, front } = this;
        moving = null;
        leave();
        if (!tabs || !isOver(event)) {
          return;
        }
        event.preventDefault();
        event.stopPropagation();
        if (to && !to.why) {
          this.wasFront = null;
          // Firefox pushed the tabs apart. It puts them back only where they stood.
          const strip = tabs[0].ownerDocument.defaultView.gBrowser.tabContainer.tabDragAndDrop;
          strip.finishMoveTogetherSelectedTabs(event.dataTransfer.mozGetDataAt("application/x-moz-tabbrowser-tab", 0));
          strip.finishAnimateTabMove();
          const inside = front.splitview && tabs.length == 1 && tabs[0].splitview == front.splitview;
          if (!inside && this.join(tabs, front, to)) {
            gBrowser.selectedTab = this.pages(front.splitview)[to.at] ?? front;
          }
        }
      };
      const end = () => {
        moving = null;
        leave();
        if (this.wasFront?.isConnected && !this.wasFront.closing) {
          gBrowser.selectedTab = this.wasFront; // Nothing was let go there.
        }
        this.wasFront = null;
      };
      window.addEventListener("dragenter", over, true);
      window.addEventListener("dragover", over, true);
      window.addEventListener("drop", drop, true);
      window.addEventListener("dragend", end, true);
      window.addEventListener("dragleave", event => !event.relatedTarget && moving && ((moving = null), leave()), true);
    },

    /** Holding the grip moves a page to the place of another one. With the keyboard the arrow keys do it. */
    watchGrip(grip, tab) {
      let held = false;
      const target = ({ clientX: x, clientY: y }) =>
        this.pages(tab.splitview).find(other => {
          const { left, right, top, bottom } = gBrowser.getPanel(other.linkedBrowser).getBoundingClientRect();
          return other != tab && x >= left && x <= right && y >= top && y <= bottom;
        });
      const land = document.getElementsByClassName("sennit-land");
      grip.addEventListener("pointerdown", event => {
        if (event.button == 0) {
          held = true;
          grip.setPointerCapture(event.pointerId);
        }
      });
      grip.addEventListener("pointermove", event => {
        if (held) {
          const other = target(event);
          land[0].hidden = !other;
          if (other) {
            const { left, top, width, height } = gBrowser.getPanel(other.linkedBrowser).getBoundingClientRect();
            Object.assign(land[0].style, { transform: `translate(${left}px, ${top}px)`, width: `${width}px`, height: `${height}px` });
          }
          gSennit.spaces.sayAt?.(event, other ? "Change places" : "");
        }
      });
      const end = event => {
        if (held) {
          held = false;
          land[0].hidden = true;
          gSennit.spaces.sayAt?.(null, "");
          const other = event.type == "pointerup" && target(event);
          other && this.swap(tab, other);
        }
      };
      grip.addEventListener("pointerup", end);
      grip.addEventListener("lostpointercapture", end);
      grip.addEventListener("keydown", event => {
        const step = { ArrowLeft: window.RTL_UI ? 1 : -1, ArrowUp: -1, ArrowRight: window.RTL_UI ? -1 : 1, ArrowDown: 1 }[event.key];
        const tabs = this.pages(tab.splitview);
        const other = step && tabs[tabs.indexOf(tab) + step];
        if (step) {
          event.preventDefault();
        }
        if (other) {
          this.swap(tab, other);
          gBrowser.getPanel(tab.linkedBrowser).querySelector(".sennit-split-tools button")?.focus();
        }
      });
    },

    /** Everything the pointer can do is in the menu of the tab too. */
    addMenu() {
      const menu = document.getElementById("tabContextMenu");
      const apart = document.getElementById("context_separateSplitView");
      const reverse = document.getElementById("context_reverseSplitView");
      const entry = (id, label, act) => {
        const element = document.createXULElement("menuitem");
        element.id = id;
        element.setAttribute("label", label);
        element.addEventListener("command", () => act(TabContextMenu.contextTab));
        return element;
      };
      const ways = WAYS.map(([way, , label]) => entry(`sennit-split-${way}`, label, tab => this.arrange(way, tab.splitview)));
      const out = entry("sennit-split-leave", "Take Out of Split View", tab => this.leave(tab));
      const alone = entry("sennit-split-alone", "Show This Page Alone", tab => this.alone(tab));
      const beside = entry("sennit-split-join", "Open Beside the Page in Front", tab => {
        const front = gBrowser.selectedTab;
        this.join(TabContextMenu.contextTabs.filter(one => one != front), front);
        gBrowser.selectedTab = tab;
      });
      document.getElementById("context_moveTabToSplitView").after(beside);
      reverse.after(...ways, out, alone);
      apart.addEventListener("command", () => this.draw());
      menu.addEventListener("popupshowing", event => {
        if (event.target != menu) {
          return;
        }
        const tab = TabContextMenu.contextTab;
        const view = tab.splitview;
        const now = view && this.read(view).way;
        ways.forEach((element, at) => (element.hidden = !view || TabContextMenu.multiselected || WAYS[at][0] == now || (WAYS[at][0] == "grid" && this.pages(view).length < 3)));
        out.hidden = !view || this.pages(view).length < 3;
        alone.hidden = !view;
        const several = document.getElementById("context_moveTabToSplitView");
        several.disabled = TabContextMenu.contextTabs.length > 1 && !!this.refuses(TabContextMenu.contextTabs.slice(1), TabContextMenu.contextTabs[0]);
        const front = gBrowser.selectedTab;
        beside.hidden = !!view || tab == front || gSennit.spaces.isEmptyPage(front) || !!this.refuses(TabContextMenu.contextTabs, front) || TabContextMenu.contextTabs.includes(front);
      });
    },
  };
}
