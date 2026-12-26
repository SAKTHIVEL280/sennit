/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/* FOC-01 to FOC-03: the rules of Focus. All sites are invented. Run it with Node: node tests/focus.mjs */

import assert from "node:assert/strict";
import { FocusRules as F } from "../sennit/modules/FocusRules.sys.mjs";

const MINUTE = 60000;

// The sites to ask about, as people write them
assert.deepEqual(F.sites("daily-news.example, clips.example"), { sites: ["daily-news.example", "clips.example"], wrong: "" });
assert.deepEqual(F.sites(" https://www.Daily-News.example/sport?x=1\n daily-news.example;clips.example. "), { sites: ["daily-news.example", "clips.example"], wrong: "" });
assert.deepEqual(F.sites("müller.example"), { sites: ["xn--mller-kva.example"], wrong: "" });
assert.deepEqual(F.sites(""), { sites: [], wrong: "" });
assert.deepEqual(F.sites("clips.example, news"), { sites: ["clips.example"], wrong: "news" }, "a word alone is no site");
assert.equal(F.sites("a..b").wrong, "a..b");
assert.equal(F.show(["xn--mller-kva.example", "clips.example"], host => host.replace("xn--mller-kva", "müller")), "müller.example, clips.example");

// Which site an address belongs to
const sites = ["daily-news.example", "clips.example"];
assert.equal(F.asks("daily-news.example", sites), "daily-news.example");
assert.equal(F.asks("sport.daily-news.example", sites), "daily-news.example", "its parts belong to it");
assert.equal(F.asks("not-daily-news.example", sites), "", "a name that only ends the same is another site");
assert.equal(F.asks("daily-news.example.org", sites), "");
assert.equal(F.asks("", sites), "");

// What the time says
const at = (left, more) => F.time({ timed: true, up: false, total: 25 * MINUTE, left, running: true, ...more });
assert.deepEqual(at(25 * MINUTE), { text: "25 min left", done: 0 });
assert.deepEqual(at(11 * MINUTE - 1), { text: "11 min left", done: 56 });
assert.deepEqual(at(59999), { text: "Less than a minute left", done: 96 });
assert.deepEqual(at(11 * MINUTE, { running: false }), { text: "Paused, 11 min left", done: 56 });
assert.deepEqual(at(25 * MINUTE, { running: false, up: true }), { text: "Time is up", done: 100 });
assert.deepEqual(F.time({ timed: false, total: 25 * MINUTE, left: 3 * MINUTE, running: true }), { text: "No end set", done: 0 }, "a timer of its own is not the time of Focus");

// The end of the timer. A pause and a reset are none.
const due = 1000000;
assert.equal(F.isUp({ due, now: due + 5, running: false }), true);
assert.equal(F.isUp({ due, now: due + 3 * 3600000, running: false }), true, "the PC slept meanwhile");
assert.equal(F.isUp({ due, now: due - 5 * MINUTE, running: false }), false, "paused or reset");
assert.equal(F.isUp({ due, now: due + 5, running: true }), false, "five more minutes");
assert.equal(F.isUp({ due: 0, now: due, running: false }), false);

// What the session file brings back
const session = { text: "Write the methods section", what: "page", timed: true, before: 50, task: "t-1", sites, since: due };
assert.deepEqual(F.check(JSON.stringify(session)), session);
assert.deepEqual(F.check(JSON.stringify({ text: "Read" })), { text: "Read", what: "page", timed: false, before: 0, task: "", sites: [], since: 0 });
for (const damaged of ["", "{", "null", "[]", '{"text":""}', '{"text":5}', JSON.stringify({ text: "a".repeat(501) })]) {
  assert.equal(F.check(damaged), null, damaged);
}
assert.deepEqual(F.check(JSON.stringify({ ...session, what: "everything", sites: ["ok.example", 5, "<b>"] })), { ...session, what: "page", sites: ["ok.example"] });

// How long it was
assert.equal(F.spent(20000), "less than a minute");
assert.equal(F.spent(MINUTE), "1 minute");
assert.equal(F.spent(14.6 * MINUTE), "14 minutes");
assert.equal(F.spent(125 * MINUTE), "2 hours and 5 minutes");
assert.equal(F.spent(61 * MINUTE), "1 hour and 1 minute");
assert.equal(F.spent(60 * MINUTE), "1 hour");

console.log("PASS focus: sites, time, its end, and what a session brings back");
