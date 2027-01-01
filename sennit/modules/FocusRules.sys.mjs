/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/**
 * The rules of Focus (docs/product.md): which sites it asks about, what the time says and what a session keeps.
 * No window and no clock in here, so that Node can test it (tests/focus.mjs).
 */

const MINUTE = 60000;
const MOST = 500; // letters of what someone does, as in LibraryRules

const hostOf = word => {
  try {
    const { hostname } = new URL(/^https?:\/\//i.test(word) ? word : `http://${word}`);
    const host = hostname.replace(/\.$/, "").replace(/^www\./, "");
    return /^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(host) || host == "localhost" ? host : "";
  } catch {
    return "";
  }
};

const count = (number, word) => `${number} ${word}${number == 1 ? "" : "s"}`;

export const FocusRules = {
  /** @returns {{ sites: string[], wrong: string }} `wrong` is the first word that is no site */
  sites(text) {
    const words = text.split(/[\s,;]+/).filter(Boolean);
    return {
      sites: [...new Set(words.map(hostOf).filter(Boolean))],
      wrong: words.find(word => !hostOf(word)) ?? "",
    };
  },

  /** For the field. `readable` turns a coded name back into the letters people know. */
  show: (sites, readable = host => host) => sites.map(readable).join(", "),

  /** @returns {string} the site on the list that this host belongs to, or an empty text */
  asks: (host, sites) => sites.find(site => host == site || host.endsWith(`.${site}`)) ?? "",

  /** Minutes only. Seconds that run would be a distraction themselves. */
  time({ timed, up, total, left, running }) {
    if (!timed) {
      return { text: "No end set", done: 0 };
    }
    if (up) {
      return { text: "Time is up", done: 100 };
    }
    const rest = left < MINUTE ? "Less than a minute left" : `${Math.ceil(left / MINUTE)} min left`;
    return { text: running ? rest : `Paused, ${rest[0].toLowerCase()}${rest.slice(1)}`, done: Math.floor((1 - left / total) * 100) };
  },

  /** `due` is when the timer would have ended, as it was last seen running. */
  isUp: ({ due, now, running }) => !running && due > 0 && now >= due - 500,

  /** @returns {?object} a session that can go on, or null for a damaged one */
  check(json) {
    let saved;
    try {
      saved = JSON.parse(json);
    } catch {}
    const { text, what, timed, before, task, sites, since } = saved ?? {};
    if (typeof text != "string" || !text || text.length > MOST) {
      return null;
    }
    return {
      text,
      what: ["page", "pair", "two", "space"].includes(what) ? what : "page",
      timed: timed === true,
      before: Number.isInteger(before) && before > 0 && before <= 1440 ? before : 0, // the minutes of the timer before Focus set it
      task: typeof task == "string" ? task : "",
      sites: Array.isArray(sites) ? sites.filter(site => typeof site == "string" && hostOf(site) == site) : [],
      since: Number.isFinite(since) ? since : 0,
    };
  },

  spent(time) {
    const minutes = Math.floor(time / MINUTE);
    const hours = Math.floor(minutes / 60);
    const rest = minutes % 60;
    if (!minutes) {
      return "less than a minute";
    }
    return [hours && count(hours, "hour"), rest && count(rest, "minute")].filter(Boolean).join(" and ");
  },
};
