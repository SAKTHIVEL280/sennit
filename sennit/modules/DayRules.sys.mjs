/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/**
 * The board for a day or a week (docs/home.md, "Your day"). Pure rules, tested by tests/day.mjs.
 *
 * A time block has a `day` such as "2027-01-06", and `from` and `to` in minutes after midnight. It says what the clock
 * on the wall shows, wherever the PC is.
 */

import { ReminderRules } from "./ReminderRules.sys.mjs";

const STEP = 15;
const MIDNIGHT = 24 * 60;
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

  /** Moved by minutes and days, it keeps its length and stays inside a day. */
  move({ day, from, to }, by, days = 0) {
    const start = Math.min(MIDNIGHT - (to - from), Math.max(0, from + by));
    return { day: Temporal.PlainDate.from(day).add({ days }).toString(), from: start, to: start + to - from };
  },

  /** Longer or shorter at its end. */
  stretch: ({ from, to }, by) => ({ to: Math.min(MIDNIGHT, Math.max(from + STEP, to + by)) }),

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
