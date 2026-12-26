/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

const lazy = {};
ChromeUtils.defineESModuleGetters(lazy, {
  BrowserWindowTracker: "resource:///modules/BrowserWindowTracker.sys.mjs",
});

const FLAG = "notification-windowsTag"; // Firefox's part for Windows passes on this one and the profile, nothing else.

/** Someone clicked an alert of Sennit, so Windows started it with the profile of the alert (SennitAlerts.cpp). */
export class AlertClick {
  static classID = Components.ID("{4f7e2c1a-90b3-4d5e-a6c8-2b1d7f3e9a60}");
  static contractID = "@sennit/alert-click;1";

  QueryInterface = ChromeUtils.generateQI([Ci.nsICommandLineHandler]);

  handle(line) {
    const at = line.findFlag(FLAG, false);
    if (at < 0 || at + 1 >= line.length || !line.getArgument(at + 1).startsWith("sennit-")) {
      return; // An alert of a website, or no alert
    }
    line.handleFlagWithParam(FLAG, false);
    const window = line.state != Ci.nsICommandLine.STATE_INITIAL_LAUNCH && lazy.BrowserWindowTracker.getTopWindow({ private: false });
    if (!window) {
      return; // It starts as always, and the list opens by itself.
    }
    line.preventDefault = true;
    window.focus();
    if (!window.gSennit.focus.now) {
      window.gSennit.missed.toggle(true);
    }
  }
}
