/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/* What people see of Spaces: the row of icons, the name above the tabs, the menus, the form for a
   new Space, the message with Undo, and the Space's color on the window. */

"use strict";

{
  const { Spaces } = ChromeUtils.importESModule("resource:///modules/sennit/Spaces.sys.mjs");
  const { SpaceRules } = ChromeUtils.importESModule("resource:///modules/sennit/SpaceRules.sys.mjs");
  const { Accounts } = ChromeUtils.importESModule("resource:///modules/sennit/Accounts.sys.mjs");
  const { SessionStartup } = ChromeUtils.importESModule("resource:///modules/sessionstore/SessionStartup.sys.mjs");
  const { Sleep } = ChromeUtils.importESModule("resource:///modules/sennit/Sleep.sys.mjs");
  const { ICON_GROUPS } = ChromeUtils.importESModule("resource:///modules/sennit/Icons.sys.mjs");
  const { blend, pattern } = ChromeUtils.importESModule("resource:///modules/sennit/Paint.sys.mjs");
  const { palette, rgb, ratio } = ChromeUtils.importESModule("resource:///modules/sennit/Color.sys.mjs");
  const { Pages } = ChromeUtils.importESModule("resource:///modules/sennit/Pages.sys.mjs");
  const { Containers } = ChromeUtils.importESModule("resource:///modules/sennit/Containers.sys.mjs");

  const { h, icon, tile } = gSennit;
  const { HomePictures } = ChromeUtils.importESModule("resource:///modules/sennit/HomePictures.sys.mjs");
  const { redraw, spaceLook } = gSennit.controls;
  const byId = id => document.getElementById(id);
  const grounds = {}; // What colors are mixed into, by light and dark
  const count = (n, one, many) => `${n} ${n == 1 ? one : many}`;

  const item = (label, act, { type, checked, disabled = false, key = "" } = {}) => {
    const element = document.createXULElement("menuitem");
    element.setAttribute("label", label);
    if (type) {
      element.setAttribute("type", type);
      element.toggleAttribute("checked", !!checked);
    }
    if (key) {
      element.setAttribute("acceltext", key);
    }
    element.toggleAttribute("disabled", disabled);
    element.addEventListener("command", event => {
      event.stopPropagation();
      act();
    });
    return element;
  };
  const separator = () => document.createXULElement("menuseparator");
  gSennit.item = item;

  // The message at the bottom, with Undo

  /** @param {Array} more buttons before Undo, each [text, act] */
  gSennit.say = function (text, undo, more) {
    byId("sennit-message")?.remove();
    clearTimeout(this.timers.message);
    const close = () => {
      message.inert = true; // A second click on Undo does nothing.
      const going = this.animate(message, [{ opacity: 1 }, { opacity: 0 }], "fast", "fade");
      going.onfinish = () => message.remove();
    };
    const message = h(
      "div",
      { id: "sennit-message", role: "status" },
      h("span", { dir: "auto" }, text),
      ...[...(more || []), undo && ["Undo", undo]].filter(Boolean).map(([word, act]) => h("button", { onclick: () => (close(), act()) }, word)),
      h("button", { class: "close", "aria-label": "Close message", title: "Close message", onclick: close })
    );
    byId("tabbrowser-tabbox").append(message);
    this.rise(message, true);
    const wait = () => {
      this.timers.message = setTimeout(() => {
        if (message.matches(":hover, :focus-within")) {
          wait();
        } else {
          close();
        }
      }, 8000);
    };
    wait();
  };

  const spaces = gSennit.spaces;
  const start = spaces.init;

  Object.assign(spaces, {
    async init() {
      if (!PrivateBrowsingUtils.isWindowPrivate(window)) {
        // The session comes back after the first paint. Its Space is shown before that.
        const session = SessionStartup.willRestore() && SessionStartup.state?.windows[0];
        this.now = Spaces.get(session?.extData?.["sennit.space"]);
        this.build();
        this.drawName();
        this.paint();
      }
      await start.call(this);
      if (this.on) {
        this.draw();
        for (const way of ["(prefers-color-scheme: dark)", "(forced-colors)"]) {
          matchMedia(way).addEventListener("change", () => this.paint());
        }
        // Settings and other pages of the browser belong to the window in front.
        window.addEventListener("activate", () => Pages.paint(...(this.pageColors ?? [null])));
      }
    },

    /** While a tab is dragged, both areas are outlined, and words beside the pointer say what letting go will do. */
    watchDrags() {
      const strip = gBrowser.tabContainer;
      const words = h("div", { id: "sennit-drag", "aria-hidden": "true", popover: "manual", hidden: true }); // A popover, to lie over the address field.
      const areas = [0, 1].map(() => h("div", { class: "sennit-drop", "aria-hidden": "true", hidden: true }));
      const line = h("div", { id: "sennit-drop-place", "aria-hidden": "true", hidden: true });
      document.body.append(...areas, words, line);
      const text = byId("pinned-drop-indicator-text"); // Firefox's area for the first one. A pin is something else here.
      text.removeAttribute("data-l10n-id");
      text.textContent = "Add to Essentials";
      const first = byId("pinned-drop-indicator");
      let mark = null; // What the area for pins lies on or beside, and where that stood. Firefox's area for the first one moves it.
      new ResizeObserver(() => {
        if (mark && !areas[1].hidden) {
          const { left, top } = mark.on.getBoundingClientRect();
          areas[1].style.translate = `${left - mark.left}px ${top - mark.top}px`;
        }
      }).observe(first);
      const dragged = event => {
        const tab = this.on && event.dataTransfer.mozItemCount && event.dataTransfer.mozGetDataAt("application/x-moz-tabbrowser-tab", 0);
        return gBrowser.isTab(tab) && tab.ownerDocument == document && !this.isEmptyPage(tab) ? tab : null;
      };
      const say = (event, what) => {
        words.textContent = what;
        words.hidden = !what;
        words.togglePopover(!!what);
        if (what) {
          const { width, height } = words.getBoundingClientRect();
          const gap = 16; // room for the pointer
          const x = event.clientX + gap + width > innerWidth ? event.clientX - gap - width : event.clientX + gap;
          words.style.translate = `${Math.max(0, x)}px ${Math.min(event.clientY + gap, innerHeight - height)}px`;
        }
      };
      this.sayAt = say; // Split view says it over a page.
      const places = [this.name, this.button, this.railButton]; // One of them shows in every layout, and takes the first pin.
      const hide = () => {
        [words, line, ...areas].forEach(one => (one.hidden = true));
        words.hidePopover();
        strip.removeAttribute("sennit-over-essentials");
      };

      // Windows draws a small picture of the page at the pointer, over everything. Among the tabs, where the tab itself
      // moves along, it would cover the words and what lies under them. Away from them it shows what is carried.
      const nothing = h("canvas", { width: 1, height: 1 });
      nothing.getContext("2d"); // Without one a canvas has no picture, and Windows keeps the one before.
      let isBare = false;
      const draws = (dataTransfer, ...image) => DataTransfer.prototype.updateDragImage.call(dataTransfer, ...image);
      const bare = (event, on) => {
        if (on != isBare) {
          isBare = on;
          on ? draws(event.dataTransfer, nothing, 0, 0) : draws(event.dataTransfer, strip._dndCanvas, -16, -16); // As in startTabDrag of Firefox
        }
      };

      // Measured before Firefox moves the tabs apart.
      strip.addEventListener("dragstart", event => {
        if (!dragged(event)) {
          return;
        }
        const { dataTransfer } = event;
        isBare = false;
        dataTransfer.updateDragImage = (...image) => isBare || draws(dataTransfer, ...image); // Firefox calls it when the picture is ready.
        const shown = this.tabsShown.filter(tab => !this.isEmptyPage(tab));
        const pins = shown.filter(tab => this.describe(tab).pin);
        const place = places.filter(one => one.getClientRects().length).slice(0, 1);
        const parts = [shown.filter(tab => tab.pinned), pins.length ? [this.name, ...pins] : place];
        const on = pins.length ? strip.arrowScrollbox : place[0];
        mark = on && { on, left: on.getBoundingClientRect().left, top: on.getBoundingClientRect().top };
        areas[1].style.translate = "";
        const { bottom, right } = strip.arrowScrollbox.getBoundingClientRect();
        for (const [n, area] of areas.entries()) {
          const boxes = parts[n].map(part => part.getBoundingClientRect()).filter(box => box.width && box.height);
          area.hidden = !boxes.length;
          const edge = (side, pick) => pick(...boxes.map(box => box[side]));
          const box = { x: edge("left", Math.min), y: edge("top", Math.min), right: edge("right", Math.max), bottom: edge("bottom", Math.max) };
          if (strip.verticalMode) {
            const inset = parseFloat(gSennit.token("space-2")); // A tab is as wide as the column, and what is seen of it is not.
            const column = strip.getBoundingClientRect();
            box.x = column.left + inset;
            box.right = column.right - inset;
          }
          if (n && pins.length) {
            box.right = Math.min(box.right, right); // Long rows of pins scroll away under the end of the strip.
            box.bottom = Math.min(box.bottom, bottom);
          }
          Object.assign(area.style, { left: `${box.x}px`, top: `${box.y}px`, width: `${box.right - box.x}px`, height: `${box.bottom - box.y}px` });
        }
      });
      strip.addEventListener("dragover", event => {
        const tab = dragged(event);
        if (tab?._dragData) {
          bare(event, true);
        }
        const isFirst = !!tab?._dragData && first.hasAttribute("interactive");
        // In the column the area for the first one says it itself.
        say(event, (tab?._dragData && !(isFirst && text.checkVisibility()) && this.willDo(tab, tab._dragData, event.target)) || "");
        show(isFirst ? { over: 0 } : tab?._dragData && placeAt(tab, event));
      });
      strip.addEventListener("dragleave", event => {
        if (!strip.contains(event.relatedTarget)) {
          bare(event, false);
          say(event, "");
          show(null);
        }
      });

      // Into the Essentials and out of them. Firefox puts such a tab last, or first, wherever it was let go.
      /** @returns {?object} what would stand after the tab there, how many before it, and the line that shows it */
      const placeAt = (tab, { target, clientX, clientY }) => {
        const over = [strip.pinnedTabsContainer, strip.arrowScrollbox].findIndex(part => part.contains(target));
        if (over != (tab.pinned ? 1 : 0) || !gBrowser.isTab(tab) || tab.ownerDocument != document) {
          return null;
        }
        const isRow = !over || !strip.verticalMode; // Essentials stand side by side in every layout, in one row or more.
        const others = this.tabsShown.filter(one => one != tab && !this.isEmptyPage(one) && (over ? !one.pinned && !this.describe(one).pin : one.pinned));
        const boxes = others.map(one => one.querySelector(".tab-background").getBoundingClientRect());
        const isPast = ({ top, bottom, left, right }) =>
          !isRow ? clientY > (top + bottom) / 2 : bottom < clientY || (top <= clientY && (clientX > (left + right) / 2) != window.RTL_UI);
        const index = boxes.filter(isPast).length;
        const before = boxes[index - 1];
        const after = boxes[index];
        const isAfter = !!before && (!after || (isRow && after.top > before.top && clientY < after.top)); // The end of a row, not the start of the next
        const box = isAfter ? before : after;
        if (!box) {
          return { index, over };
        }
        const wide = 2;
        const inset = parseFloat(gSennit.token("space-1"));
        const [start, end] = !isRow ? ["top", "bottom"] : window.RTL_UI ? ["right", "left"] : ["left", "right"];
        const isBetween = before && after && (!isRow || before.top == after.top);
        const at = isBetween ? (before[end] + after[start]) / 2 : isAfter ? box[end] : box[start];
        return {
          index,
          over,
          next: others[index],
          line: isRow ? { left: at - wide / 2, top: box.top + inset, width: wide, height: box.height - 2 * inset } : { left: box.left + inset, top: at - wide / 2, width: box.width - 2 * inset, height: wide },
        };
      };
      const show = place => {
        line.hidden = !place?.line;
        strip.toggleAttribute("sennit-over-essentials", !!place && !place.over);
        for (const [side, value] of Object.entries(place?.line ?? {})) {
          line.style[side] = `${value}px`;
        }
      };
      window.addEventListener("drop", event => {
        const tab = strip.contains(event.target) && dragged(event);
        const place = tab?._dragData && event.dataTransfer.dropEffect != "copy" && placeAt(tab, event);
        if (!place) {
          return;
        }
        const wasPinned = tab.pinned;
        const from = gSennit.tabPlaces(one => one.getBoundingClientRect());
        this.landingAt = { index: place.index };
        // Firefox has moved it by then, and nothing was drawn yet.
        setTimeout(() => {
          this.landingAt = null;
          if (wasPinned && !tab.pinned) {
            const { next } = place;
            next ? gBrowser.moveTabBefore(tab, next) : gBrowser.moveTabToEnd(tab);
          }
          this.sort();
          const { width, height } = tab.getBoundingClientRect();
          from.set(tab, new DOMRect(event.clientX - width / 2, event.clientY - height / 2, width, height));
          gSennit.slideFrom(from);
        });
      }, true);

      const canPin = event => {
        const tab = dragged(event);
        return tab && !tab.pinned && !this.describe(tab).pin ? tab : null;
      };
      for (const place of places) {
        place.addEventListener("dragover", event => {
          if (canPin(event)) {
            event.preventDefault();
            event.stopPropagation();
            say(event, `Pin to ${this.now.name}`);
          }
        });
        place.addEventListener("dragleave", event => say(event, ""));
        place.addEventListener("drop", event => {
          const tab = canPin(event);
          if (tab) {
            event.preventDefault();
            event.stopPropagation();
            this.pinChosen(tab, 0);
          }
        });
      }
      window.addEventListener("dragend", hide, true);
      window.addEventListener("drop", hide, true);
    },

    build() {
      const tabs = gBrowser.tabContainer;
      const list = e => {
        e.preventDefault(); // Firefox would show the menu of its toolbar on a right click.
        e.stopPropagation();
        this.openList(e.currentTarget);
      };
      this.name = h("button", { id: "sennit-space-name", "aria-haspopup": "menu", onclick: e => this.openMenu(this.now, e.currentTarget) });
      this.toggle = h("button", { id: "sennit-compact", onclick: () => gSennit.Layout.set({ compact: !gSennit.Layout.get().compact }) });
      byId("tabbrowser-arrowscrollbox").before(this.name, this.toggle);
      this.drawToggle();
      this.button = h("button", { class: "sennit-space-button", "aria-haspopup": "menu", onclick: list, oncontextmenu: list });
      tabs.prepend(this.button, ...gSennit.bookmarks.ribbon());
      this.dock = h("div", { class: "sennit-dock", role: "group", "aria-label": "Spaces", onkeydown: e => this.arrows(e), onwheel: e => this.wheel(e) });
      this.railButton = h("button", { class: "sennit-space-button", "aria-haspopup": "menu", onclick: list, oncontextmenu: list });
      this.more = h("button", { class: "sennit-more", "aria-haspopup": "menu", "aria-label": "All Spaces", title: "All Spaces", onclick: list });
      this.row = h(
        "div",
        { id: "sennit-spaces" },
        this.railButton,
        this.dock,
        this.more,
        ...gSennit.bookmarks.ribbon(),
        h("button", { class: "sennit-add", "aria-label": "New Space", title: "New Space", onclick: () => this.openForm() })
      );
      byId("sidebar-container").append(this.row);
      this.watchDrags();
      new ResizeObserver(() => this.fitDock()).observe(this.dock);
      this.popup = document.createXULElement("menupopup");
      this.popup.id = "sennit-space-menu";
      this.tip = document.createXULElement("tooltip"); // Firefox shows a title only under the mouse.
      this.tip.id = "sennit-space-tip";
      byId("mainPopupSet").append(this.popup, this.tip);
      this.dock.addEventListener("focusin", ({ target }) => {
        if (target.matches(":focus-visible")) {
          this.tip.label = target.title;
          this.tip.openPopup(target, "before_start");
        }
      });
      this.dock.addEventListener("focusout", () => this.tip.hidePopup());
      this.name.addEventListener("contextmenu", e => this.openMenu(this.now, e.currentTarget, e));
      // Only this window's own ordinary tabs. A tab of another window is first moved here by Firefox's own dragging.
      const drop = tab => tab?.ownerDocument == document && !tab.pinned && !this.describe(tab).pin;
      this.dock.addEventListener("dragover", e => {
        const tab = e.dataTransfer.mozItemCount && e.dataTransfer.mozGetDataAt("application/x-moz-tabbrowser-tab", 0);
        const over = e.target.closest?.(".sennit-space");
        if (drop(tab) && over) {
          e.preventDefault();
          e.stopPropagation();
          over.classList.add("over");
        }
      });
      for (const type of ["dragleave", "drop"]) {
        this.dock.addEventListener(type, e => {
          const over = e.target.closest?.(".sennit-space");
          over?.classList.remove("over");
          if (type == "drop" && over) {
            e.preventDefault();
            e.stopPropagation();
            this.moveTo(e.dataTransfer.mozGetDataAt("application/x-moz-tabbrowser-tab", 0), Spaces.get(over.dataset.space));
          }
        });
      }
      this.addTabMenu();
      this.addMoves();
      this.replaceSettings();
      this.addGroupMenu();
    },

    /** A tab without a loaded page sleeps. An empty pin or Essential is not open at all. */
    showSleep(tab, live = this.describe(tab).live) {
      const asleep = live && (!tab.linkedPanel || tab.hasAttribute("pending"));
      if (tab.toggleAttribute("sennit-asleep", asleep)) {
        tab.setAttribute("aria-description", "Sleeping");
      } else {
        tab.removeAttribute("aria-description");
      }
    },

    /** The button beside the name turns compact mode on and off, and says what that hides here. */
    drawToggle() {
      const { Layout } = gSennit;
      const layout = Layout.get();
      const { hideTabs, hideBar, narrow } = Layout.resolve({ ...layout, compact: true }, window.innerWidth);
      const what = [hideTabs && "the tabs", hideBar && "the top bar"].filter(Boolean).join(" and ") || "the tab titles";
      this.toggle.toggleAttribute("sennit-on", layout.compact);
      this.toggle.title = layout.compact ? `Always show ${what}` : `Hide ${what}`;
      this.toggle.setAttribute("aria-label", this.toggle.title);
      this.toggle.hidden = narrow; // A small window has its rail in any case.
    },

    drawName() {
      const { now } = this;
      this.name.replaceChildren(h("span", { dir: "auto" }, now.name));
      this.name.setAttribute("aria-label", `Space: ${now.name}`);
      for (const button of [this.button, this.railButton]) {
        button.replaceChildren(tile(now, true), h("span", { dir: "auto" }, now.name));
        button.setAttribute("aria-label", `Space: ${now.name}`);
        button.title = now.name;
      }
    },

    draw() {
      gSennit.home.draw();
      if (!this.row) {
        return;
      }
      const { now } = this;
      const open = new Map();
      for (const tab of this.tabs) {
        const what = this.describe(tab);
        if (!what.essential && what.live) {
          open.set(what.space, (open.get(what.space) ?? 0) + 1);
        }
        tab.toggleAttribute("sennit-pin", what.pin);
        tab.toggleAttribute("sennit-idle", !what.live);
        this.showSleep(tab, what.live);
        // Firefox then opens a link to another site beside the tab. Peek takes it from there.
        const page = tab.linkedPanel && tab.linkedBrowser.browsingContext;
        const stays = what.essential || what.pin;
        if (page && page.isAppTab != stays) {
          page.isAppTab = stays;
        }
      }
      gBrowser.tabContainer.querySelectorAll("[sennit-last-pin]").forEach(one => one.removeAttribute("sennit-last-pin"));
      const last = gBrowser.visibleTabs.findLast(tab => tab.hasAttribute("sennit-pin"));
      (last?.splitview ?? last)?.setAttribute("sennit-last-pin", ""); // The line goes under both halves of a split view.
      this.showLogin(gBrowser.selectedTab.userContextId);
      this.drawName();
      const focused = this.dock.contains(document.activeElement) && document.activeElement.dataset.space;
      this.dock.replaceChildren(
        ...Spaces.all.map(space =>
          h(
            "button",
            {
              class: `sennit-space${space.id == now.id ? " on" : ""}`,
              "data-space": space.id,
              title: space.name,
              "aria-label": `${space.name}, ${count(open.get(space.id) ?? 0, "open tab", "open tabs")}`,
              "aria-current": space.id == now.id ? "true" : null,
              tabindex: space.id == now.id ? 0 : -1,
              onclick: () => this.switchTo(space),
              oncontextmenu: e => this.openMenu(space, e.currentTarget, e),
            },
            tile(space)
          )
        )
      );
      if (focused) {
        this.dock.querySelector(`[data-space="${CSS.escape(focused)}"]`)?.focus();
      }
      this.fitDock();
      this.paint();
    },

    /** The address bar names the container of the page. Firefox would show the same icon for each of them. */
    showLogin(id) {
      byId("sennit-login")?.remove();
      const login = Containers.all.find(c => c.id == id);
      const icons = byId("userContext-icons");
      icons.hidden = !login;
      if (login) {
        byId("userContext-label").textContent = login.name;
        icons.prepend(h("span", { id: "sennit-login" }, tile(login)));
        icons.setAttribute("role", "img");
        icons.title = `Uses the logins in ${login.name}`;
        icons.setAttribute("aria-label", icons.title);
      }
    },

    fitDock() {
      const { dock, more } = this;
      const place = dock.scrollLeft; // Measuring makes the row wider for a moment, which pulls its end back.
      more.hidden = true;
      dock.classList.remove("full");
      if (dock.scrollWidth > dock.clientWidth + 1) {
        more.hidden = false;
        dock.classList.add("full");
        const first = parseFloat(getComputedStyle(dock).paddingInlineStart);
        dock.style.setProperty("--rest", `${(dock.clientWidth - first) % 24}px`); // Each icon takes 24 px.
      }
      dock.scrollLeft = place;
      dock.querySelector(".on")?.scrollIntoView({ block: "nearest", inline: "nearest" });
    },

    /** The wheel of a mouse moves a row that is too long. A touchpad does that by itself, sideways. */
    wheel(event) {
      if (event.deltaY && event.deltaMode == WheelEvent.DOM_DELTA_LINE && !event.ctrlKey) {
        event.preventDefault();
        const rtl = gSennit.root.matches(":-moz-locale-dir(rtl)") ? -1 : 1;
        this.dock.scrollBy({ left: event.deltaY * 24 * rtl }); // Each icon takes 24 px.
      }
    },

    /** Left and right move between the icons, and only one of them is a stop for Tab. */
    arrows(event) {
      const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
      const all = [...this.dock.children];
      const at = all.indexOf(document.activeElement);
      if (step && at >= 0) {
        event.preventDefault();
        const rtl = gSennit.root.matches(":-moz-locale-dir(rtl)") ? -1 : 1;
        all[(at + step * rtl + all.length) % all.length].focus();
      }
    },

    // The window is one piece: every part of it has the Space's color, and only web pages stay out (docs/customization.md).

    paint() {
      const { root } = gSennit;
      const { theme, color } = this.sheet?.trying ?? this.now; // The form for a new Space shows what it will look like.
      window.browsingContext.prefersColorSchemeOverride = theme.look || "none";
      root.setAttribute("sennit-look", theme.look ?? "");
      const contrast = matchMedia("(forced-colors)").matches; // Its colors are names, and they always win.
      const dark = matchMedia("(prefers-color-scheme: dark)").matches;
      const now = JSON.stringify([theme, color, contrast, dark, Spaces.all.map(space => space.color)]);
      if (now == this.shown) {
        gSennit.layEssentials();
        return;
      }
      this.shown = now;
      const clean = () => this.painted?.forEach(name => root.style.removeProperty(name));
      root.toggleAttribute("sennit-tint", !contrast);
      gSennit.weaker = false;
      if (contrast) {
        clean();
        gSennit.essentialColor = null;
        gSennit.layEssentials();
        Pages.paint(null);
        return;
      }
      if (!grounds[dark]) {
        clean(); // They would hide the tokens.
        const [danger, warning] = ["danger", "warning"].map(name => rgb(gSennit.token(`color-${name}`)));
        grounds[dark] = { base: rgb(gSennit.token(dark ? "color-frame" : "color-surface")), danger, warning };
      }
      const ground = grounds[dark];
      const colors = theme.colors?.length ? theme.colors : [gSennit.token(`mark-${color}`)];
      const ink = theme.pattern ? (theme.ink ?? 9) / 100 : 0;
      const wall = theme.picture ? { low: rgb(theme.low), high: rgb(theme.high), show: (theme.show ?? 30) / 100 } : null;
      const mixed = palette(ground.base, colors.map(rgb), (theme.strength ?? 16) / 100, ink, ground, wall);
      const layers = [ink && [pattern(theme.pattern, mixed.text, ink), "auto"], mixed.ends.length > 1 && [blend(mixed.ends, theme), "100vw 100vh"]].filter(Boolean);
      const image = list => list.map(([one]) => one).join() || "none";
      const size = list => list.map(([, one]) => one).join() || "auto";
      const plain = { image: image(layers), size: size(layers) }; // For pages, which may not read files
      const values = {
        ...Object.fromEntries(Object.entries(mixed.tokens).map(([name, value]) => [`--sennit-color-${name}`, value])),
        "--sennit-ground-image": plain.image,
        "--sennit-ground-size": plain.size,
      };
      if (mixed.show) {
        // The picture fills the window from its middle, under a veil of the ground. The size is in full, because a part that
        // moves counts from itself, and each part names the edge it stands at (spaces.css).
        const { wide } = theme;
        const [w, h] = [`max(100vw, ${100 * wide}vh)`, `max(100vh, ${100 / wide}vw)`];
        const over = [ink && layers[0], [blend(mixed.ends.length > 1 ? mixed.ends : [mixed.ends[0], mixed.ends[0]], theme, 1 - mixed.show), "100vw 100vh"]].filter(Boolean);
        const all = [...over, [`url("${PathUtils.toFileURI(HomePictures.path(theme.picture))}")`, `${w} ${h}`]];
        const place = (x, y) => [...over.map(() => `${x} 0px ${y} 0px`), `${x} calc((100vw - ${w}) / 2) ${y} calc((100vh - ${h}) / 2)`].join();
        Object.assign(values, {
          "--sennit-ground-image": image(all),
          "--sennit-ground-size": size(all),
          "--sennit-ground-place": place("left", "top"),
          "--sennit-ground-place-right": place("right", "top"),
          "--sennit-ground-place-bottom": place("left", "bottom"),
        });
      }
      this.painted?.forEach(name => name in values || root.style.removeProperty(name));
      Object.entries(values).forEach(([name, value]) => root.style.setProperty(name, value));
      this.painted = Object.keys(values);
      gSennit.weaker = mixed.weaker;
      gSennit.ground = { ...ground, text: mixed.text };
      gSennit.home?.repaint?.();
      gSennit.essentialColor = mixed.hover;
      gSennit.layEssentials();
      const seen = Spaces.all.every(s => mixed.all.every(f => ratio(rgb(gSennit.token(`mark-${s.color}`)), f) >= 3));
      root.toggleAttribute("sennit-plain-marks", !seen);
      this.pageColors = [mixed.tokens, dark, plain];
      if (window == Services.focus.activeWindow || !Services.focus.activeWindow) {
        Pages.paint(...this.pageColors);
      }
    },

    // Menus

    openPopup(items, anchor, event) {
      this.popup.replaceChildren(...items);
      if (event) {
        event.preventDefault();
        event.stopPropagation();
      }
      if (event?.button == 2) {
        this.popup.openPopupAtScreen(event.screenX, event.screenY, true, event);
      } else {
        this.popup.openPopup(anchor, gSennit.now.side ? "before_start" : "after_start");
      }
    },

    openList(anchor) {
      this.openPopup(
        [
          ...Spaces.all.map(space => {
            const open = this.openCount(space);
            return item(space.name, () => this.switchTo(space), {
              type: "radio",
              checked: space.id == this.now.id,
              key: open ? String(open) : "",
            });
          }),
          separator(),
          item("New Space", () => this.openForm()),
          item("Customize", () => gSennit.customize.open()),
          item("Containers", () => this.openContainers()),
          ...(gSennit.library.store ? [item("Your data", () => gSennit.data.open())] : []),
        ],
        anchor
      );
    },

    openMenu(space, anchor, event) {
      const at = Spaces.all.findIndex(s => s.id == space.id);
      this.openPopup(
        [
          item("Edit name, icon and logins", () => this.openForm(space)),
          separator(),
          item("Move earlier", () => this.move(space, -1), { disabled: !at }),
          item("Move later", () => this.move(space, 1), { disabled: at == Spaces.all.length - 1 }),
          separator(),
          item("New Space", () => this.openForm()),
          item("Customize", () => gSennit.customize.open()),
          item("Containers", () => this.openContainers()),
          ...(gSennit.library.store ? [item("Your data", () => gSennit.data.open())] : []),
          item("Delete Space", () => this.delete(space), { disabled: Spaces.all.length < 2 }),
        ],
        anchor,
        event
      );
    },

    /** Split view needs a page and another tab for the second half. Firefox would show an empty half. */
    canSplit(tab) {
      return !this.isEmptyPage(tab) && gBrowser.visibleTabs.some(t => t != tab && !t.pinned && !t.splitview && !this.isEmptyPage(t));
    },

    /** Firefox's menu of a tab, with Sennit's words and what belongs to Spaces. */
    addTabMenu() {
      for (const [owner, name] of [[BrowserCommands, "addTabSplitView"], [TabContextMenu, "moveTabsToSplitView"]]) {
        const split = owner[name];
        owner[name] = (...args) => {
          const several = owner == TabContextMenu && owner.contextTabs.length > 1;
          const tab = owner == TabContextMenu ? owner.contextTabs[0] : gBrowser.selectedTab;
          return several || this.canSplit(tab) ? split.apply(owner, args) : gSennit.say("Open a page in a second tab first, then both can stand side by side");
        };
      }
      const menu = byId("tabContextMenu");
      const essential = byId("context_pinTab");
      const loose = byId("context_unpinTab");
      const pin = item("", () => {
        const tab = TabContextMenu.contextTab;
        this.describe(tab).pin ? this.chosen(tab).filter(one => this.describe(one).pin).forEach(one => this.unpin(one)) : this.pinChosen(tab);
      });
      pin.id = "sennit-pin-tab";
      const send = document.createXULElement("menu");
      send.id = "sennit-move-tab";
      const awake = item("Keep this site awake", () => {
        const tab = TabContextMenu.contextTab;
        Sleep.keep(tab, !Sleep.isKept(tab));
      });
      awake.id = "sennit-keep-awake";
      awake.setAttribute("type", "checkbox");
      const always = item("", () => {
        const { currentURI } = TabContextMenu.contextTab.linkedBrowser;
        const { userContextId } = TabContextMenu.contextTab;
        const before = Accounts.ruleFor(currentURI);
        const isRule = before === userContextId;
        Accounts.choose(currentURI, isRule ? null : userContextId);
        gSennit.say(`${currentURI.displayHostPort} ${isRule ? "no longer always opens" : "always opens"} ${Accounts.how(userContextId)}`, () => Accounts.choose(currentURI, before));
      });
      always.id = "sennit-account";
      always.setAttribute("type", "checkbox");
      send.setAttribute("label", "Move to another Space");
      const popup = document.createXULElement("menupopup");
      send.append(popup);
      for (const [entry, letter] of [[pin, "p"], [send, "n"], [awake, "K"], [always, "A"]]) {
        entry.setAttribute("accesskey", letter);
      }
      loose.after(pin, send, awake, always);
      popup.addEventListener("popupshowing", event => {
        event.stopPropagation();
        const tab = TabContextMenu.contextTab;
        const from = this.describe(tab).space;
        popup.replaceChildren(...Spaces.all.filter(s => s.id != from).map(s => item(s.name, () => this.moveTo(tab, s))));
      });
      menu.addEventListener("popupshowing", event => {
        if (event.target != menu) {
          return;
        }
        for (const [element, text] of [[essential, "Add to Essentials"], [byId("context_pinSelectedTabs"), "Add to Essentials"], [loose, "Remove from Essentials"], [byId("context_unpinSelectedTabs"), "Remove from Essentials"]]) {
          element.removeAttribute("data-l10n-id");
          element.setAttribute("label", text);
          element.setAttribute("accesskey", "l"); // Firefox's letter belongs to its word, "pin".
        }
        const tab = TabContextMenu.contextTab;
        const what = this.describe(tab);
        awake.hidden = always.hidden = !Sleep.canKeep(tab);
        const container = tab.userContextId, rule = Accounts.ruleFor(tab.linkedBrowser.currentURI);
        // Without containers there is nothing to choose between.
        always.hidden ||= !container && rule === null && !Containers.all.length;
        always.setAttribute("label", `Always open this site ${Accounts.how(container)}`);
        always.toggleAttribute("checked", rule === container);
        awake.toggleAttribute("checked", !awake.hidden && Sleep.isKept(tab));
        pin.hidden = what.essential;
        pin.setAttribute("label", what.pin ? "Unpin" : `Pin to ${this.now.name}`);
        send.hidden = what.essential || what.pin || Spaces.all.length < 2;
      });
    },

    /** What dragging a tab does, as commands. */
    addMoves() {
      const popup = byId("moveTabOptionsMenu");
      const steps = [["Move before", -1, "b"], ["Move after", 1, "a"]].map(([name, direction, letter]) => ({
        direction,
        entry: item("", () => this.step(TabContextMenu.contextTab, direction)),
        letter,
        name,
      }));
      for (const { entry, letter } of steps) {
        entry.setAttribute("accesskey", letter);
      }
      let windows = [];
      byId("context_moveToStart").before(...steps.map(s => s.entry));
      popup.addEventListener("popupshowing", () => {
        const { contextTabs } = TabContextMenu;
        for (const { entry, name, direction } of steps) {
          const near = contextTabs.length == 1 && this.neighbor(contextTabs[0], direction);
          entry.setAttribute("label", near ? `${name} “${near.label}”` : name);
          entry.toggleAttribute("disabled", !near && !(contextTabs.length == 1 && contextTabs[0].group)); // The first and the last can still leave their group.
        }
        for (const entry of windows) {
          entry.remove();
        }
        windows = BrowserWindowTracker.orderedWindows
          .filter(w => w != window && w.toolbar.visible && PrivateBrowsingUtils.isWindowPrivate(w) == gSennit.private.isOn)
          .map(w => item(`Move to “${w.gSennit.spaces.front.label}”, the other window`, () => {
            for (const tab of contextTabs) {
              w.gBrowser.adoptTab(tab, { tabIndex: w.gBrowser.tabs.length, selectTab: true });
            }
            w.focus();
          }));
        byId("context_openTabInWindow").after(...windows);
      });
    },

    /** @param {number} direction 1 for the next tab in the same part of the strip, -1 for the one before */
    neighbor(tab, direction) {
      const { pin } = this.describe(tab);
      return gBrowser.tabContainer.findNextTab(tab, {
        direction,
        filter: t => !t.hidden && t.pinned == tab.pinned && this.describe(t).pin == pin,
      });
    },

    /** One place on, with the same steps into and out of a group as Firefox's own keys, which only move the selected tab. */
    step(tab, direction) {
      const near = this.neighbor(tab, direction);
      let target = near;
      let before = direction < 0;
      if (tab.group && tab.group != near?.group) {
        target = tab.group;
      } else if (near.group?.collapsed) {
        target = near.group;
      } else if (near.group != tab.group) {
        before = !before; // It stays where it is and joins the group.
      }
      before ? gBrowser.moveTabBefore(tab, target) : gBrowser.moveTabAfter(tab, target);
    },

    /** Firefox's panel for a tab group gets the same way to another Space as a tab has. */
    addGroupMenu() {
      const send = document.createXULElement("toolbarbutton");
      send.id = "sennit-move-group";
      send.className = "subviewbutton";
      send.setAttribute("tabindex", "0");
      send.setAttribute("label", "Move to another Space");
      byId("tabGroupEditor_moveGroupToNewWindow").after(send);
      const panel = send.closest("panel");
      panel.addEventListener("popupshowing", () => (send.hidden = Spaces.all.length < 2));
      send.addEventListener("command", () => {
        const group = gBrowser.tabGroupMenu.activeGroup;
        panel.hidePopup();
        const others = Spaces.all.filter(s => s.id != this.now.id);
        this.openPopup(others.map(s => item(s.name, () => this.moveGroupTo(group, s))), group.labelElement);
      });
    },

    // The form for a new Space, or for changing one

    closeForm() {
      const inside = this.sheet?.contains(document.activeElement);
      this.takeSheet();
      if (inside) {
        this.formClosed();
      }
    },

    /** Takes the sheet away. Text that was typed into it and neither saved nor cancelled can be brought back. */
    takeSheet() {
      const { sheet } = this;
      this.sheet = null;
      if (sheet?.trying) {
        this.paint();
      }
      const refused = sheet?.querySelector(".sennit-wrong:not([hidden])");
      gSennit.dismiss(sheet);
      if (sheet?.typedIn && (!sheet.sent || refused)) {
        gSennit.say("Your changes were not saved", null, [["Open them again", () => this.showSheet(sheet, sheet.typedIn)]]);
      }
    },

    showSheet(sheet, focus) {
      this.takeSheet();
      this.leavePops();
      this.sheet = sheet;
      byId("tabbrowser-tabbox").append(sheet);
      if (sheet.trying) {
        this.paint();
      }
      gSennit.rise(sheet);
      focus.focus({ preventScroll: true }); // Every screen starts at its heading.
    },

    /** What was changed in a form. The rest may have changed elsewhere while it was open, and stays as it is. */
    changedIn: (form, before) => Object.fromEntries(Object.keys(before).filter(key => form[key] !== before[key]).map(key => [key, form[key]])),

    /** The name of a Space or a container. `read` writes it into the form, or says that it is missing or `taken`. */
    nameField(form, what, maxlength, taken = () => false) {
      const wrong = h("p", { class: "sennit-wrong", role: "alert", hidden: true });
      const mark = text => {
        wrong.hidden = !text;
        wrong.textContent = text;
        name.setAttribute("aria-invalid", !!text);
      };
      const name = h("input", { class: "sennit-field", id: "sennit-name", maxlength, dir: "auto", value: form.name, oninput: () => name.value.trim() && mark("") });
      const read = () => {
        form.name = name.value.trim();
        const problem = !form.name ? `Give the ${what} a name.` : taken(form.name) ? `Another ${what} has this name.` : "";
        mark(problem);
        if (problem) {
          name.focus();
        }
        return !problem;
      };
      return { part: h("div", {}, h("label", { class: "name", for: "sennit-name" }, "Name"), name, wrong), input: name, read };
    },

    /** The look of a new Space. The whole window shows it at once. Its icon gets the color nearest to the first one. */
    themeField(form) {
      const part = h("div", { class: "choices" });
      const mark = color => gSennit.token(`mark-${color}`);
      const { color } = form;
      const far = (a, b) => rgb(a).reduce((sum, v, i) => sum + (v - rgb(b)[i]) ** 2, 0);
      const show = change => {
        form.theme = { ...form.theme, ...change };
        const [first] = form.theme.colors ?? [];
        form.color = first ? SpaceRules.COLORS.toSorted((a, b) => far(mark(a), first) - far(mark(b), first))[0] : color;
        form.drawIcon();
        this.paint();
      };
      const draw = () => redraw(part, () => part.replaceChildren(...spaceLook(form.theme, mark(form.color), { set, preview: show, keep: changed, own: form.color }, gSennit.weaker)));
      const changed = () => {
        draw();
        this.sheet.typedIn = part.querySelector(":focus") ?? part.querySelector("input"); // So it can be brought back.
        this.sheet.sent = false;
      };
      const set = change => {
        show(change);
        changed();
      };
      form.drawTheme = draw; // once the window shows this look, and knows whether it had to draw it weaker
      return part;
    },

    /** Icon and color, for a Space or a container. Writes what is chosen into the form. */
    lookField(form) {
      const look = h("span", { class: "sennit-look" });
      const drawLook = () => look.replaceChildren(tile(form, true), "Change icon");
      form.drawIcon = drawLook;
      const isNew = form.theme && !form.id; // It chooses its colors below, and the icon follows.
      drawLook();
      const icons = h("div", { class: "sennit-icons", hidden: true });
      const find = h("input", { class: "sennit-field", type: "search", placeholder: "Search icons", "aria-label": "Search icons" });
      const results = h("div", {});
      icons.append(find, results);
      const drawIcons = () => {
        const words = find.value.trim().toLowerCase();
        const groups = Object.entries(ICON_GROUPS)
          .map(([topic, all]) => [topic, Object.keys(all).filter(n => `${topic} ${n} ${all[n][1]}`.toLowerCase().includes(words))])
          .filter(([, found]) => found.length);
        results.replaceChildren(
          ...groups.flatMap(([topic, found]) => [
            h("h3", {}, topic),
            h(
              "div",
              { class: "grid" },
              ...found.map(n =>
                h(
                  "button",
                  {
                    type: "button",
                    title: n.replaceAll("-", " "),
                    "aria-label": n.replaceAll("-", " "),
                    "aria-pressed": String(n == form.icon),
                    tabindex: -1,
                    onclick: () => {
                      form.icon = n;
                      icons.hidden = true;
                      drawLook();
                      change.focus();
                    },
                  },
                  icon(n, 20)
                )
              )
            ),
          ]),
          ...(groups.length ? [] : [h("p", {}, "No icon has that name.")])
        );
        const stop = results.querySelector('[aria-pressed="true"]') ?? results.querySelector("button");
        stop?.setAttribute("tabindex", "0");
      };
      // One stop for Tab. The arrow keys go through the icons as they stand, and Up leads back to the search.
      const step = key => {
        const all = [...results.querySelectorAll("button")];
        const now = all.indexOf(document.activeElement);
        if (now < 0) {
          return key == "ArrowDown" ? results.querySelector('[tabindex="0"]') : null;
        }
        const side = { ArrowLeft: -1, ArrowRight: 1 }[key];
        if (side) {
          return all[now + side * (gSennit.root.matches(":-moz-locale-dir(rtl)") ? -1 : 1)];
        }
        const box = all[now].getBoundingClientRect();
        const far = b => {
          const { left, top } = b.getBoundingClientRect();
          return (key == "ArrowDown" ? top - box.top : box.top - top) * 1000 + Math.abs(left - box.left);
        };
        const beyond = (key == "ArrowDown" ? all.slice(now + 1) : all.slice(0, now)).filter(b => far(b) >= 1000);
        return beyond.length ? beyond.reduce((a, b) => (far(b) < far(a) ? b : a)) : key == "ArrowUp" ? find : null;
      };
      results.addEventListener("focusin", event => {
        results.querySelector('[tabindex="0"]')?.setAttribute("tabindex", "-1");
        event.target.setAttribute("tabindex", "0");
      });
      find.addEventListener("input", drawIcons);
      icons.addEventListener("keydown", event => {
        const inText = event.target == find && event.key != "ArrowDown";
        if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(event.key) && !inText) {
          event.preventDefault();
          step(event.key)?.focus();
        }
        if (event.key == "Escape") {
          event.stopPropagation(); // It closes the icons, not the whole form.
          icons.hidden = true;
          change.focus();
        }
      });
      const change = h(
        "button",
        {
          type: "button",
          class: "sennit-button",
          onclick: () => {
            icons.hidden = !icons.hidden;
            if (!icons.hidden) {
              drawIcons();
              find.focus();
            }
          },
        },
        look
      );
      return h(
        "fieldset",
        {},
        h("legend", {}, isNew ? "Icon" : "Icon and color"),
        h(
          "div",
          { class: "sennit-row" },
          change,
          !isNew && h(
            "span",
            { class: "sennit-dots", role: "radiogroup", "aria-label": "Color" },
            ...SpaceRules.COLORS.map(c =>
              h("input", {
                type: "radio",
                name: "color",
                value: c,
                title: c,
                "aria-label": c,
                checked: c == form.color,
                style: `--mark: var(--sennit-mark-${c})`,
                onchange: () => {
                  form.color = c;
                  drawLook();
                },
              })
            )
          )
        ),
        icons
      );
    },

    /** One sheet at a time stands where the page is. Escape closes it and the focus goes back to where it was. */
    openSheet(parts, focus, onsubmit, trying = null) {
      const before = this.sheet ? this.formClosed : (at => () => at?.isConnected && at.focus())(document.activeElement);
      const sheet = h(
        onsubmit ? "form" : "div",
        { id: "sennit-sheet", tabindex: -1, novalidate: !!onsubmit, onsubmit, onkeydown: e => e.key == "Escape" && this.closeForm() },
        ...parts
      );
      sheet.trying = trying;
      if (onsubmit) {
        sheet.addEventListener("input", e => {
          sheet.typedIn = e.target;
          sheet.sent = false;
        });
        sheet.addEventListener("submit", () => (sheet.sent = true), true);
        // Cancel and Delete mean it.
        sheet.lastElementChild.addEventListener("click", e => e.target.type == "button" && (sheet.typedIn = null), true);
      }
      this.showSheet(sheet, focus);
      this.formClosed = before;
    },

    openForm(space = null) {
      const { COLORS } = SpaceRules;
      const color = COLORS.find(c => !Spaces.all.some(s => s.color == c)) ?? COLORS[Spaces.all.length % COLORS.length];
      const before = { ...space };
      const form = space
        ? { ...space }
        : { name: "", icon: "folder", color, container: this.now.container, home: null, theme: {} };
      const choice = (name, value, on, text, note, act) =>
        h(
          "label",
          { class: "sennit-choice" },
          h("input", { type: "radio", name, value, checked: on, onchange: act }),
          h("span", {}, h("span", { dir: "auto" }, text), note && h("span", { class: "note", dir: "auto" }, note))
        );
      const usedBy = id => Spaces.all.filter(s => s.container == id && s.id != space?.id).map(s => s.name);
      const note = id => {
        const names = usedBy(id);
        return names.length > 0 && `Shared with ${names.slice(0, 3).join(", ")}${names.length > 3 ? ` and ${names.length - 3} more` : ""}`;
      };
      const newName = h("input", { class: "sennit-field", id: "sennit-container-name", maxlength: 40, dir: "auto" });
      const newBox = h("div", { class: "sennit-new-login", hidden: true }, h("label", { class: "name", for: "sennit-container-name" }, "Container name"), newName);
      const setContainer = value => {
        form.container = value;
        newBox.hidden = value != "new";
        if (value == "new") {
          newName.focus();
        }
      };
      const name = this.nameField(form, "Space", 80);
      const save = event => {
        event.preventDefault();
        if (!name.read()) {
          return;
        }
        if (space && !Spaces.all.some(s => s.id == space.id)) {
          this.closeForm();
          gSennit.say(`${space.name} was deleted meanwhile`);
          return;
        }
        if (form.container == "new") {
          const label = newName.value.trim() || form.name;
          form.container = Containers.save(null, { name: label, icon: form.icon, color: form.color });
        } else if (!Containers.all.some(c => c.id == form.container)) {
          form.container = 0; // Deleted meanwhile, and a Space goes on without it, as in dropContainer.
        }
        this.closeForm();
        const { name: title, icon: drawing, color, container, home, theme } = form;
        if (space) {
          gSennit.say(`Changed ${title}`, this.edit(space, this.changedIn(form, before)));
        } else {
          this.create({ name: title, icon: drawing, color, container, home, theme });
          gURLBar.focus(); // A new Space is empty, so the next thing is an address.
        }
      };
      const parts = [
        h("h1", {}, space ? "Edit Space" : "New Space"),
        name.part,
        this.lookField(form),
        space && h("p", { class: "note" }, "This color belongs to its icon. The colors of its window are in Customize."),
        !space && this.themeField(form),
        h(
          "fieldset",
          {},
          h("legend", {}, "Logins"),
          ...[{ id: 0, name: "No container" }, ...Containers.all].map(c =>
            choice("container", c.id, c.id == form.container, c.name, note(c.id), () => setContainer(c.id))
          ),
          choice("container", "new", false, "New container", "Starts signed out of every site", () => setContainer("new")),
          newBox,
          space && h("p", { class: "note" }, "Open tabs keep the logins they have now.")
        ),
        h(
          "fieldset",
          {},
          h("legend", {}, "Home"),
          choice("home", "", !form.home, "Same Home", "The same cards as your other Spaces", () => (form.home = null)),
          choice("home", "own", !!form.home, "Its own Home", "Starts as a copy. Changes stay in this Space.", () => (form.home = space?.home ?? gSennit.home.copy()))
        ),
        h(
          "div",
          { class: "sennit-row" },
          h("button", { class: "sennit-button main" }, space ? "Save changes" : "Create Space"),
          h("button", { type: "button", class: "sennit-button", onclick: () => this.closeForm() }, "Cancel")
        ),
      ];
      this.closeForm();
      this.openSheet(parts, name.input, save, space ? null : form);
      form.drawTheme?.();
    },
  });

}
