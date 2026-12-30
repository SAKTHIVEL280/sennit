/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/**
 * The timer of Home (docs/home.md). There is one for all windows, and every Timer card shows it.
 *
 *   const stop = HomeTimer.listen(draw);   // after every change, not every second
 *   HomeTimer.start();  HomeTimer.pause();  HomeTimer.reset();  HomeTimer.choose(minutes, name);
 *   HomeTimer.left                          // milliseconds
 *   HomeTimer.takeOver()                    // { total, name, at } once after it ran out, for the window that tells the person
 *
 * While Sennit runs it counts with a clock that knows about sleep and that nobody can set. `end` is the time of day it
 * will be over. It is saved, and only used after a restart and for the alert of Windows.
 */

const PREF = "sennit.timer";
const MINUTE = 60000;
const MOST = 24 * 60 * MINUTE;

const lazy = {};
ChromeUtils.defineESModuleGetters(lazy, {
  clearTimeout: "resource://gre/modules/Timer.sys.mjs",
  setTimeout: "resource://gre/modules/Timer.sys.mjs",
});

const uptime = () => Services.telemetry.msSinceProcessStartIncludingSuspend();
const isTime = (value, most) => Number.isFinite(value) && value > 0 && value <= most;

const asName = value => (typeof value == "string" ? value.slice(0, 40) : "");

const listeners = new Set();
let total = 25 * MINUTE;
let name = ""; // what a person calls this length, such as Tea
let left = total; // when it was last started or paused
let end = 0; // 0 while it does not run
let due = 0; // the same moment on the clock of uptime()
let over = null;
let tag = "";
let next = 0;

const save = () => {
  Services.prefs.setStringPref(PREF, JSON.stringify({ total, name, left, end, over, tag }));
  Services.prefs.savePrefFile(null); // Now, because a crash must not turn it back.
};

/** Windows shows this one also while Sennit is closed. It makes no promise, so Sennit tells it too. */
const alert = (time = end) => {
  try {
    const alerts = Cc["@sennit/alerts;1"].getService(Ci.nsISennitAlerts);
    if (time) {
      alerts.schedule(tag, name ? `${name} is over` : "Time is up", time);
    } else {
      alerts.cancel(tag);
    }
  } catch {} // Not on Windows, or alerts are off there.
};

const changed = () => {
  save();
  alert();
  wait();
  listeners.forEach(tell => tell());
};

/** Looks once a minute, because the clock may have been set. */
const wait = () => {
  lazy.clearTimeout(next);
  if (end) {
    next = lazy.setTimeout(check, Math.min(MINUTE, Math.max(0, due - uptime())));
  }
};

const check = () => {
  if (!end) {
    return;
  }
  const rest = due - uptime();
  if (rest <= 0) {
    const planned = end;
    over = { total, name, at: Math.round(Date.now() + rest) };
    left = total;
    end = 0;
    save();
    listeners.forEach(tell => tell());
    // Not told yet, because the person is in another program. The alert of Windows may still come, so it is not taken
    // back here. Only one that waits for a wrong time, after someone set the clock back, comes now.
    if (over && planned - Date.now() > 2000) {
      alert(Date.now() + 1000);
    }
    return;
  }
  if (Math.abs(Date.now() + rest - end) > 2000) {
    end = Math.round(Date.now() + rest);
    save();
    alert();
  }
  wait();
};

const load = () => {
  let saved;
  try {
    saved = JSON.parse(Services.prefs.getStringPref(PREF, ""));
  } catch {}
  tag = typeof saved?.tag == "string" && /^[\w-]{1,64}$/.test(saved.tag) ? saved.tag : `timer-${Services.uuid.generateUUID().toString().slice(1, -1)}`;
  if (!isTime(saved?.total, MOST)) {
    return;
  }
  total = saved.total;
  name = asName(saved.name);
  left = isTime(saved.left, total) ? saved.left : total;
  if (isTime(saved.over?.total, MOST) && isTime(saved.over.at, 8e15)) {
    over = { total: saved.over.total, name: asName(saved.over.name), at: saved.over.at };
  }
  if (!isTime(saved.end, 8e15)) {
    return;
  }
  const rest = saved.end - Date.now();
  if (rest > 0) {
    // A clock that was set back must not make it longer.
    due = uptime() + Math.min(rest, left);
    end = Math.round(Date.now() + Math.min(rest, left));
    alert();
    wait();
  } else {
    over = { total, name, at: saved.end };
    left = total;
    save();
  }
};

export const HomeTimer = {
  get total() {
    return total;
  },

  get name() {
    return name;
  },

  get left() {
    return end ? Math.max(0, due - uptime()) : left;
  },

  get running() {
    return !!end;
  },

  /** It ran out and nobody was told yet. */
  get over() {
    return over;
  },

  takeOver() {
    const told = over;
    if (told) {
      over = null;
      save();
      alert(); // Told here, so Windows need not.
    }
    return told;
  },

  start() {
    if (!end) {
      due = uptime() + left;
      end = Math.round(Date.now() + left);
      over = null;
      changed();
    }
  },

  pause() {
    if (end) {
      left = Math.max(1, this.left);
      end = 0;
      changed();
    }
  },

  reset() {
    left = total;
    end = 0;
    changed();
  },

  choose(minutes, called = "") {
    total = minutes * MINUTE;
    name = asName(called);
    this.reset();
  },

  listen(tell) {
    listeners.add(tell);
    return () => listeners.delete(tell);
  },
};

load();
Services.obs.addObserver({ observe: check }, "wake_notification");
