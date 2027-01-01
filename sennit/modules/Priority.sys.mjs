/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/* What matters most to the person: speed, a balance, or battery and memory (docs/product.md, "Priority").
   It only sets settings that exist anyway, so each of them can still be changed by itself. */

const READY = "sennit.ready.tabs"; // see Sleep.sys.mjs
const MINUTES = "sennit.sleep.minutes";
const ECO = "dom.ipc.processPriorityManager.backgroundUsesEcoQoS"; // Windows runs pages in the background in its efficiency mode. Firefox has it on there (firefox.js) and has no such setting elsewhere.

const VALUES = {
  speed: { [READY]: -2, [MINUTES]: 480, [ECO]: false },
  balance: { [READY]: -1, [MINUTES]: 120, [ECO]: true },
  saving: { [READY]: 0, [MINUTES]: 30, [ECO]: true },
};
const USUAL = VALUES.balance;

const read = name => (name == ECO ? Services.prefs.getBoolPref(ECO, USUAL[ECO]) : Services.prefs.getIntPref(name, USUAL[name]));
const write = (name, value) => (name == ECO ? Services.prefs.setBoolPref(ECO, value) : Services.prefs.setIntPref(name, value));

export const Priority = {
  /** Value, name, and what it does */
  CHOICES: [
    ["balance", "A balance", "The tabs you used last are ready after a start. A tab you do not use sleeps after 2 hours."],
    ["speed", "Speed", "Twice as many tabs are ready after a start, stay awake for 8 hours and run at full speed in the background. This takes more memory and power."],
    ["saving", "Battery and memory", "A tab loads when you open it and sleeps after 30 minutes. This takes the least memory and power."],
  ],

  prefs: [READY, MINUTES, ECO],

  /** @returns {string} empty when the person mixed something of their own */
  get now() {
    return Object.keys(VALUES).find(name => this.prefs.every(pref => read(pref) == VALUES[name][pref])) ?? "";
  },

  /** @returns {Function} the way back */
  set(name) {
    const before = this.prefs.map(pref => [pref, Services.prefs.prefHasUserValue(pref) ? read(pref) : null]);
    Object.entries(VALUES[name]).forEach(([pref, value]) => write(pref, value));
    return () => before.forEach(([pref, value]) => (value === null ? Services.prefs.clearUserPref(pref) : write(pref, value)));
  },
};
