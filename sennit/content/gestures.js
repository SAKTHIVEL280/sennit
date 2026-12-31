/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/* Gestures: the right button is held on a web page and the mouse moves in one direction (docs/customization.md). Off until
   someone turns it on in the settings. */

"use strict";

{
  const { Shortcuts } = ChromeUtils.importESModule("resource:///modules/sennit/Shortcuts.sys.mjs");
  const { h, icon } = gSennit;
  const START = 16; // px a hand may shake during a plain click
  const FAR = 48; // px that mean something
  const TURN = { left: "90deg", up: "180deg", right: "270deg", down: "0deg" };

  gSennit.gestures = {
    init() {
      window.addEventListener("mousedown", event => this.begin(event), true);
      // In Windows the menu opens after the button is let go.
      window.addEventListener(
        "contextmenu",
        event => {
          if (this.moved && event.button == 2) {
            event.preventDefault(); // Then the page does not hear of it either.
            event.stopImmediatePropagation();
          }
          this.moved = false;
        },
        true
      );
    },

    begin(event) {
      this.end();
      this.moved = false;
      const page = event.target;
      if (event.button != 2 || page.localName != "browser" || !gBrowser.tabpanels.contains(page) || !Services.prefs.getBoolPref("sennit.gestures", false)) {
        return;
      }
      const tab = gBrowser.getTabForBrowser(page);
      if (!tab || (tab != gBrowser.selectedTab && !tab.splitview)) {
        return;
      }
      const from = [event.clientX, event.clientY];
      const { gestures } = Shortcuts;
      let way = "";
      const steps = {
        mousemove: ({ clientX, clientY, buttons }) => {
          if (!(buttons & 2)) {
            this.end(); // The button was let go where nobody heard it.
            return;
          }
          const [x, y] = [clientX - from[0], clientY - from[1]];
          const [across, along] = [Math.abs(x), Math.abs(y)];
          this.moved ||= Math.hypot(x, y) >= START;
          const next = Math.max(across, along) < FAR || Math.max(across, along) < 2 * Math.min(across, along) ? "" : across > along ? (x < 0 ? "left" : "right") : y < 0 ? "up" : "down";
          if (next != way) {
            way = next;
            this.sign(way, Shortcuts.moves[gestures[way]]?.name);
          }
        },
        mouseup: ({ button }) => {
          if (button == 2) {
            this.end();
            const act = Shortcuts.moves[gestures[way]];
            if (act && tab.isConnected) {
              gBrowser.selectedTab = tab; // The other page of a split view
              act.run(window);
            }
          }
        },
        keydown: key => {
          if (key.key == "Escape") {
            key.preventDefault();
            key.stopImmediatePropagation();
            this.end();
          }
        },
        deactivate: () => this.end(), // Not blur: it also comes when the other page of a split view gets the keyboard.
      };
      Object.entries(steps).forEach(([type, step]) => window.addEventListener(type, step, true));
      this.stop = () => Object.entries(steps).forEach(([type, step]) => window.removeEventListener(type, step, true));
    },

    end() {
      this.stop?.();
      this.stop = null;
      this.sign("");
    },

    /** Says what will happen when the button is let go. */
    sign(way, name) {
      this.element?.remove();
      this.element = null;
      if (name) {
        const arrow = icon("chevron-down");
        arrow.style.rotate = TURN[way];
        this.element = h("div", { id: "sennit-gesture", role: "status" }, arrow, h("span", {}, name));
        document.getElementById("tabbrowser-tabbox").append(this.element);
        gSennit.fade(this.element);
      }
    },
  };
}
