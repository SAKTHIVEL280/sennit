/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/**
 * The board for a day or a week (docs/home.md, "Your day"). Pure rules, tested by tests/day.mjs.
 *
 * A time block has a `day` such as "2027-01-06", and `from` and `to` in minutes after midnight. It says what the clock
 * on the wall shows, wherever the PC is. One that ends after midnight has a `to` above 1440. With a `repeat`, `day` is
 * the first one, `until` the last day it may come on, if any, and `skip` names the days that are left out.
 *
 * on() gives the pieces of blocks that stand on one day: `day` is then that day, `start` the day on which the piece
 * begins, and `late` is true for what is left of it after midnight.
 */

import { ReminderRules } from "./ReminderRules.sys.mjs";

const STEP = 15;
const MIDNIGHT = 24 * 60;
const AHEAD = 35; // days that a block which repeats is compared with others, more than any month
const minutes = time => +time.slice(0, 2) * 60 + +time.slice(3, 5);

export const DayRules = {
  STEP,
  minutes,

  /** 570 is "09:30". Midnight at the end of a day is "24:00" here, and "00:00" for a field. */
  clock: at => `${String(Math.floor(at / 60)).padStart(2, "0")}:${String(at % 60).padStart(2, "0")}`,

  /** The days to show: a week from its first day, or a day and the next. `first` is 1 for Monday and 7 for Sunday. */
  days(day, week, first = 1) {
    const start = Temporal.PlainDate.from(day);
    const from = week ? start.subtract({ days: (start.dayOfWeek - first + 7) % 7 }) : start;
    return Array.from({ length: week ? 7 : 2 }, (_, days) => from.add({ days }).toString());
  },

  /** The hours to show: the usual ones, and more when something stands outside them. */
  hours(blocks, times) {
    const all = [...blocks.flatMap(({ from, to }) => [from, to]), ...times];
    return [Math.min(7, ...all.map(at => Math.floor(at / 60))), Math.max(21, ...all.map(at => Math.min(24, Math.ceil((at + 1) / 60))))];
  },

  /** This day, or the Monday after a weekend. */
  workday(day) {
    const date = Temporal.PlainDate.from(day);
    return date.add({ days: date.dayOfWeek > 5 ? 8 - date.dayOfWeek : 0 }).toString();
  },

  /** Whether a block begins on this day. */
  starts({ day, repeat, skip, until }, on) {
    if (repeat && until && on > until) {
      return false;
    }
    if (on <= day || !repeat) {
      return on == day && !(repeat == "workday" && Temporal.PlainDate.from(on).dayOfWeek > 5) && !skip?.includes(on);
    }
    if (skip?.includes(on)) {
      return false;
    }
    const [first, date] = [day, on].map(one => Temporal.PlainDate.from(one));
    const months = (date.year - first.year) * 12 + date.month - first.month;
    switch (repeat) {
      case "day":
        return true;
      case "workday":
        return date.dayOfWeek <= 5;
      case "week":
        return date.dayOfWeek == first.dayOfWeek;
      case "month":
        return first.add({ months }).equals(date); // Counted from the first, so the 31st comes back after a short month.
      default:
        return !(months % 12) && first.add({ months }).equals(date);
    }
  },

  on(blocks, day) {
    const before = Temporal.PlainDate.from(day).subtract({ days: 1 }).toString();
    return blocks.flatMap(block => [
      ...(block.to > MIDNIGHT && this.starts(block, before) ? [{ ...block, day, start: before, late: true, from: 0, to: block.to - MIDNIGHT }] : []),
      ...(this.starts(block, day) ? [{ ...block, day, start: day, late: false, to: Math.min(MIDNIGHT, block.to) }] : []),
    ]);
  },

  /** The first other block that this one would stand beside, or null. */
  meets(block, blocks) {
    const first = Temporal.PlainDate.from(block.day);
    for (let days = 0; days < (block.repeat ? AHEAD : 2); days++) {
      const day = first.add({ days }).toString();
      const others = this.on(blocks, day);
      const found = this.on([block], day).map(piece => this.clash(piece, others)).find(Boolean);
      if (found) {
        return found;
      }
    }
    return null;
  },

  /** Another block at the same time. They only touch when one begins as the other ends. */
  clash: (block, blocks) => blocks.find(other => other.id != block.id && other.day == block.day && other.from < block.to && block.from < other.to) ?? null,

  /**
   * How blocks of one day stand beside each other: { block, at, of }. Those that touch the same time share the width,
   * so every one can be read and clicked. A very short one is drawn `least` minutes long, and needs that much room.
   */
  lanes(blocks, least = STEP) {
    const until = ({ from, to }) => Math.max(to, from + least);
    const placed = [];
    let group = [];
    let end = -1;
    const close = () => {
      const of = Math.max(0, ...group.map(({ at }) => at)) + 1;
      placed.push(...group.map(one => ({ ...one, of })));
      group = [];
    };
    for (const block of blocks.toSorted((a, b) => a.from - b.from || b.to - a.to)) {
      if (block.from >= end) {
        close();
      }
      const taken = group.filter(one => until(one.block) > block.from).map(one => one.at);
      let at = 0;
      while (taken.includes(at)) {
        at++;
      }
      group.push({ block, at });
      end = Math.max(end, until(block));
    }
    close();
    return placed;
  },

  /** Moved by minutes and days, it keeps its length. One of every day has no other day to go to. */
  move({ day, from, to, repeat, skip, until }, by, days = 0) {
    const start = Math.min(MIDNIGHT - STEP, Math.max(0, from + by));
    const shift = one => Temporal.PlainDate.from(one).add({ days: repeat == "day" || repeat == "workday" ? 0 : days }).toString();
    return { day: shift(day), from: start, to: start + to - from, ...(skip?.length && { skip: skip.map(shift) }), ...(until && { until: shift(until) }) };
  },

  /** Longer or shorter at its end, and never longer than a day. */
  stretch: ({ from, to }, by) => ({ to: Math.min(from + MIDNIGHT, Math.max(from + STEP, to + by)) }),

  /** The rule of a reminder, moved on the board. It stays on its day, unless it has the clock of another zone. One of every day has no other day to go to. */
  moveReminder(rule, by, days = 0) {
    const at = Temporal.PlainDateTime.from(rule.at);
    const now = at.hour * 60 + at.minute;
    const to = rule.zone ? now + by : Math.min(MIDNIGHT - STEP, Math.max(0, now + by));
    return { ...rule, at: at.add({ minutes: to - now, days: rule.repeat == "day" || rule.repeat == "workday" ? 0 : days }).toString({ smallestUnit: "minute" }) };
  },

  /** When reminders come on a day, as { record, at }. */
  reminders(records, day, here = Temporal.Now.timeZoneId()) {
    const start = Temporal.PlainDate.from(day);
    const midnight = date => date.toZonedDateTime(here).epochMilliseconds;
    const [from, to] = [midnight(start), midnight(start.add({ days: 1 }))];
    return records.flatMap(record => {
      const found = ReminderRules.next(record.remind, from - 1, here);
      if (!found || found.time >= to) {
        return [];
      }
      const { hour, minute } = Temporal.Instant.fromEpochMilliseconds(found.time).toZonedDateTimeISO(here);
      return [{ record, at: hour * 60 + minute }];
    });
  },
};
