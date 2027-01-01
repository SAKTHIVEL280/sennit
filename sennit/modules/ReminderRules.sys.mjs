/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/**
 * When a reminder is due (docs/home.md, "How reminders should work"). Pure rules, tested by tests/reminders.mjs.
 *
 * A rule is { at: "2027-01-08T09:00", zone, repeat }. `at` is what the clock on the wall shows. `zone` is a name such
 * as "Europe/Berlin" for something fixed to a city, or null for "at 9 wherever I am". Times are milliseconds.
 *
 * What is found is { time, local, clock }. `clock` is "skipped" when that time does not exist on that day, because
 * clocks go forward, and `local` is then the next one that does. It is "twice" when clocks go back and the time comes
 * a second time. Only the first one counts. The interface says so in both cases.
 */

const REPEATS = { "": null, day: "days", workday: "days", week: "weeks", month: "months", year: "years" };
const MOST = 100;

const moment = (plain, zone) => {
  const first = plain.toZonedDateTime(zone, { disambiguation: "earlier" });
  const last = plain.toZonedDateTime(zone, { disambiguation: "later" });
  const same = first.epochMilliseconds == last.epochMilliseconds;
  const skipped = !same && !first.toPlainDateTime().equals(plain);
  const found = skipped ? first.getTimeZoneTransition("next") : first;
  return { time: found.epochMilliseconds, local: found.toPlainDateTime().toString({ smallestUnit: "minute" }), clock: same ? "" : skipped ? "skipped" : "twice" };
};

const isRest = plain => plain.dayOfWeek > 5;

/** The n-th time of a rule, counted from its start, so the 31st comes back after a short month. */
const nth = ({ at, repeat }, n) => Temporal.PlainDateTime.from(at).add({ [REPEATS[repeat]]: n });

export const ReminderRules = {
  repeats: Object.keys(REPEATS),

  /** The rule with only what belongs in it, or null when it is wrong. */
  check(rule) {
    const { at, zone = null, repeat = "" } = rule ?? {};
    if (![at, zone ?? "", repeat].every(value => typeof value == "string")) {
      return null; // [] would read as "" below.
    }
    try {
      if (!/^(19[7-9]|20\d|21\d)\d-\d\d-\d\dT\d\d:\d\d$/.test(at) || !Object.hasOwn(REPEATS, repeat) || (zone !== null && !/^[A-Z][\w+/-]+$/i.test(zone))) {
        return null;
      }
      Temporal.PlainDateTime.from(at, { overflow: "reject" }).toZonedDateTime(zone ?? "UTC");
      return { at, zone, repeat };
    } catch {
      return null;
    }
  },

  /** What one click offers, as { key, rule }. `now` is in milliseconds. */
  ready(now, here = Temporal.Now.timeZoneId()) {
    const instant = Temporal.Instant.fromEpochMilliseconds(now);
    const today = instant.toZonedDateTimeISO(here).toPlainDate();
    const soon = instant.add({ hours: 1 }).round({ smallestUnit: "minute", roundingMode: "ceil" });
    const local = plain => ({ at: plain.toString({ smallestUnit: "minute" }), zone: null, repeat: "" });
    const at = (day, hour) => local(day.toPlainDateTime({ hour }));
    let hour = local(soon.toZonedDateTimeISO(here).toPlainDateTime());
    if (this.first(hour, here).time != soon.epochMilliseconds) {
      hour = { ...local(soon.toZonedDateTimeISO("UTC").toPlainDateTime()), zone: "UTC" }; // That time comes twice tonight.
    }
    const evening = at(today, 18);
    return [
      { key: "hour", rule: hour },
      ...(this.first(evening, here).time > soon.epochMilliseconds ? [{ key: "evening", rule: evening }] : []),
      { key: "morning", rule: at(today.add({ days: 1 }), 9) },
      // On a Sunday that is not the day after, which stands above it already.
      { key: "monday", rule: at(today.add({ days: today.dayOfWeek == 7 ? 8 : 8 - today.dayOfWeek }), 9) },
    ];
  },

  first(rule, here = Temporal.Now.timeZoneId()) {
    return this.next(rule, -Infinity, here);
  },

  /** The first time after `after`, or null. `here` is the time zone of the PC. */
  next(rule, after, here = Temporal.Now.timeZoneId()) {
    const zone = rule.zone ?? here;
    const start = Temporal.PlainDateTime.from(rule.at);
    if (!rule.repeat) {
      const only = moment(start, zone);
      return only.time > after ? only : null;
    }
    // Two steps before the answer, so that no clock change can hide it.
    const unit = REPEATS[rule.repeat];
    const gone = after > 0 ? start.until(Temporal.Instant.fromEpochMilliseconds(after).toZonedDateTimeISO(zone).toPlainDateTime(), { largestUnit: unit })[unit] : 0;
    for (let n = Math.max(0, gone - 2); ; n++) {
      const plain = nth(rule, n);
      if (rule.repeat == "workday" && isRest(plain)) {
        continue;
      }
      const found = moment(plain, zone);
      if (found.time > after) {
        return found;
      }
    }
  },

  /** What came due after `told` and until `now`, as one thing: { count, last }, or null. It counts to 100. */
  missed(rule, told, now, here) {
    let count = 0;
    let last = null;
    const walk = (from, most) => {
      for (let found = this.next(rule, from, here); found && found.time <= now && most--; found = this.next(rule, found.time, here)) {
        last = found;
        count++;
      }
    };
    walk(told, MOST);
    if (count == MOST) {
      walk(now - 40 * 864e5, MOST); // Longer than any month. A yearly one never gets to 100.
    }
    return count ? { count: Math.min(count, MOST), last } : null;
  },
};
