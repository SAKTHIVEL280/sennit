/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/**
 * Watches the reminders of tasks and bookmarks (docs/home.md, "How reminders should work"). There is one for all windows.
 *
 *   await Reminders.start();
 *   const stop = Reminders.listen(draw);
 *   Reminders.due                                  // [{ record, count, last }], the oldest first
 *   await Reminders.set(record, rule);             // or null for none. Gives { record, undo }
 *   await Reminders.dismiss(records);              // told, and the tasks stay open. Gives { undo }
 *
 * A reminder is the field `remind` of its record. So finishing, deleting and undoing always include it, and no alert
 * can belong to something else. Windows only holds copies: they are compared with the records after every change, and
 * whatever does not belong there is taken back. The words of an alert never say what it is about.
 */

import { LibraryStore } from "./Library.sys.mjs";
import { ReminderRules } from "./ReminderRules.sys.mjs";

const lazy = {};
ChromeUtils.defineESModuleGetters(lazy, {
  clearTimeout: "resource://gre/modules/Timer.sys.mjs",
  setTimeout: "resource://gre/modules/Timer.sys.mjs",
});

const PREF = "sennit.reminders";
const KINDS = ["task", "bookmark"];
const MINUTE = 60000;
const AHEAD = 7; // So many times of a repeating one are given to Windows, for when Sennit stays closed.
const MOST = 1000; // Windows holds 4096 for one app.

const listeners = new Set();
let started = null;
let records = [];
let due = [];
let timer = 0;
let reads = 0;
let given = "";
let told = "";

/** Other profiles have alerts at the same Windows, so each one only touches its own. */
const own = () => {
  let name = Services.prefs.getStringPref(PREF, "");
  if (!/^r[0-9a-f]{12}$/.test(name)) {
    name = `r${Services.uuid.generateUUID().toString().replace(/\W/g, "").slice(0, 12)}`;
    Services.prefs.setStringPref(PREF, name);
    Services.prefs.savePrefFile(null); // Now, or the alerts would be nobody's after a crash.
  }
  return name;
};

const ahead = now =>
  records
    .flatMap(({ id, remind }) => {
      const times = [];
      for (let found = ReminderRules.next(remind, now); found && times.length < AHEAD; found = ReminderRules.next(remind, found.time)) {
        times.push({ time: found.time, tag: `${id.slice(0, 36)}-${found.time.toString(36)}` });
      }
      return times;
    })
    .sort((a, b) => a.time - b.time)
    .slice(0, MOST);

const tellWindows = wanted => {
  const now = wanted.map(({ tag }) => tag).join();
  if (now == given) {
    return;
  }
  try {
    const alerts = Reminders.alerts;
    const name = own();
    const waiting = new Set(alerts.waiting().filter(tag => tag.startsWith(`${name}-`)));
    for (const { tag, time } of wanted) {
      if (!waiting.delete(`${name}-${tag}`)) {
        alerts.schedule(`${name}-${tag}`, "Reminder", time);
      }
    }
    for (const tag of waiting) {
      const late = Date.now() - parseInt(tag.slice(tag.lastIndexOf("-") + 1), 36);
      // One that is due now stays when the person is in another program. Windows needs a moment to show it.
      if (Reminders.inFront || !(late >= 0 && late < MINUTE)) {
        alerts.cancel(tag);
      }
    }
    given = now;
  } catch {} // Not on Windows, or alerts are off there. The next look tries again.
};

const look = () => {
  lazy.clearTimeout(timer);
  const now = Date.now();
  due = records
    .map(record => ({ record, ...ReminderRules.missed(record.remind, record.remind.told, now) }))
    .filter(({ count }) => count)
    .sort((a, b) => a.last.time - b.last.time);
  const next = ahead(now);
  tellWindows(next);
  if (next.length) {
    // Once a minute at least, because the clock may have been set and the PC may be in another country.
    timer = lazy.setTimeout(look, Math.min(MINUTE, next[0].time - now));
  }
  const news = JSON.stringify([due, records]);
  if (news != told) {
    told = news;
    listeners.forEach(tell => tell());
  }
};

const read = async () => {
  const mine = ++reads;
  const lists = await Promise.all(KINDS.map(kind => LibraryStore.list(kind, { state: "open" })));
  if (mine == reads) {
    records = lists.flat().filter(({ remind, lost }) => remind && !lost);
    look();
  }
};

export const Reminders = {
  /** The part that talks to Windows. A test puts its own here. */
  get alerts() {
    return Cc["@sennit/alerts;1"].getService(Ci.nsISennitAlerts);
  },

  /** Whether Windows shows a reminder too, also while Sennit is closed. */
  get outside() {
    try {
      return this.alerts.allowed;
    } catch {
      return false;
    }
  },

  /** Whether the person is in Sennit, and sees the list there. */
  get inFront() {
    return !!Services.focus.activeWindow;
  },

  /** What a window showed by itself already, so that the next one does not. */
  announced: new Set(),

  start() {
    started ??= (async () => {
      LibraryStore.listen(({ kind }) => {
        if (!kind || KINDS.includes(kind)) {
          read().catch(console.error);
        }
      });
      Services.obs.addObserver({ observe: look }, "wake_notification");
      await read();
    })().catch(error => {
      started = null;
      throw error;
    });
    return started;
  },

  get due() {
    return due;
  },

  /** Every record with a reminder that is still open. */
  get all() {
    return records;
  },

  set(record, rule) {
    return LibraryStore.change(record, { remind: rule && { ...rule, told: Date.now() } });
  },

  async dismiss(these) {
    const undos = [];
    const undo = async () => {
      for (const back of undos.splice(0)) {
        await back();
      }
    };
    try {
      for (const record of these) {
        undos.push((await this.set(record, record.remind.repeat ? record.remind : null)).undo);
      }
    } catch (error) {
      await undo().catch(() => {}); // The first error is the one to tell.
      throw error;
    }
    return { undo };
  },

  listen(tell) {
    listeners.add(tell);
    return () => listeners.delete(tell);
  },
};
