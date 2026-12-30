// One timer stays one timer: pause, sleep, a changed clock and a restart, without a browser. Run with: node tests/timer.mjs
import assert from "node:assert/strict";

const MIN = 60000;
let wall, up, prefs, alerts, waiting, observers;
const pc = {
  // Time goes by. Firefox's own timers fire on the way unless the PC sleeps.
  go(ms) {
    for (let left = ms; left > 0; ) {
      const step = Math.min(left, waiting ? Math.max(0, waiting.at - up) : left);
      wall += step; up += step; left -= step;
      if (waiting && up >= waiting.at) { const { run } = waiting; waiting = null; run(); }
      else if (!step) break;
    }
  },
  sleep(ms) { wall += ms; up += ms; observers.forEach(o => o.observe(null, "wake_notification")); },
  setClock(ms) { wall += ms; },
};
Date.now = () => wall;
globalThis.ChromeUtils = { defineESModuleGetters: lazy => Object.assign(lazy, { setTimeout: (run, ms) => ((waiting = { run, at: up + ms }), 1), clearTimeout: () => (waiting = null) }) };
globalThis.Ci = {};
globalThis.Cc = { "@sennit/alerts;1": { getService: () => ({ schedule: (tag, text, at) => { if (at <= wall) throw new Error("past"); alerts.set(tag, { text, at }); }, cancel: tag => alerts.delete(tag) }) } };
globalThis.Services = {
  uuid: { generateUUID: () => "{0f0e-timer}" },
  telemetry: { msSinceProcessStartIncludingSuspend: () => up },
  prefs: { getStringPref: (name, other) => prefs[name] ?? other, setStringPref: (name, value) => (prefs[name] = value), savePrefFile() {} },
  obs: { addObserver: o => observers.push(o) },
};
let turn = 0;
/** Starts Sennit. What is saved and what Windows holds stays, all else is new. */
const start = async () => { up = 1000; waiting = null; observers = []; return (await import(`../sennit/modules/HomeTimer.sys.mjs?${turn++}`)).HomeTimer; };
const fresh = async saved => { wall = Date.UTC(2027, 0, 8, 9); prefs = saved ? { "sennit.timer": saved } : {}; alerts = new Map(); return start(); };
const at = t => [t.left / 1000, t.running];

let T = await fresh();
assert.deepEqual([T.total, ...at(T)], [25 * MIN, 1500, false], "a new one has 25 minutes and waits");
T.start(); T.start(); pc.go(10 * MIN);
assert.deepEqual(at(T), [900, true], "starting twice is one start");
assert.deepEqual([...alerts.values()], [{ text: "Time is up", at: wall + 15 * MIN }], "Windows holds one alert, with nothing personal in it");
T.pause(); pc.go(60 * MIN);
assert.deepEqual([at(T), alerts.size], [[900, false], 0], "a paused one waits, and Windows forgets the alert");
T.start(); pc.go(MIN);
assert.deepEqual([at(T), alerts.size], [[840, true], 1], "it goes on where it was");
T.reset();
assert.deepEqual([at(T), alerts.size], [[1500, false], 0], "reset");
T.choose(5);
assert.deepEqual([T.total, ...at(T)], [5 * MIN, 300, false], "five minutes");

// Its end is told once, to all who listen
const heard = []; T.listen(() => heard.push([T.left, T.running, T.over?.total]));
T.start(); heard.length = 0; pc.go(20 * MIN);
assert.deepEqual(heard, [[5 * MIN, false, 5 * MIN]], "the end is one event, and it is ready to start again");
const over = T.takeOver();
assert.deepEqual([over.total, wall - over.at, T.takeOver()], [5 * MIN, 15 * MIN, null], "one window tells it, no second one");

// Windows may show its alert a little late. It stays until a window of Sennit has told it, or nobody would hear of it.
T = await fresh(); T.start(); const planned = wall + 25 * MIN; pc.go(26 * MIN);
assert.deepEqual([...alerts.values()].map(a => a.at), [planned], "over while the person is in another program: the alert stays");
T.takeOver(); assert.equal(alerts.size, 0, "told in Sennit: no second one from Windows");
T.listen(() => T.takeOver()); T.start(); pc.go(26 * MIN); assert.equal(alerts.size, 0, "told at once: the same");
T = await fresh(); T.start(); pc.go(24.5 * MIN); pc.setClock(-3 * 60 * MIN); pc.go(MIN);
assert.deepEqual([...alerts.values()].map(a => a.at - wall <= 1000), [true], "a clock set back just before the end brings no alert hours later");
T = await fresh(); T.choose(5);

// Sleep counts
T.start(); pc.sleep(2 * MIN);
assert.deepEqual(at(T), [180, true], "two minutes of sleep are two minutes");
pc.sleep(60 * MIN);
assert.deepEqual([at(T), T.takeOver().total], [[300, false], 5 * MIN], "over during sleep: told once after it");

// Someone sets the clock of the PC
for (const change of [3 * 60 * MIN, -3 * 60 * MIN]) {
  T = await fresh(); T.start(); pc.go(5 * MIN); pc.setClock(change);
  assert.deepEqual(at(T), [1200, true], "a changed clock changes nothing");
  pc.go(2 * MIN);
  assert.deepEqual([...alerts.values()].map(a => a.at - wall), [18 * MIN], "Windows is told the new time of the end");
  T = await start();
  assert.deepEqual(at(T), [1080, true], "also after a restart");
}

// Restart
T = await fresh(); T.start(); pc.go(5 * MIN); wall += 4 * MIN; T = await start();
assert.deepEqual([at(T), alerts.size], [[960, true], 1], "the time while Sennit was closed counts");
pc.go(MIN); assert.deepEqual(at(T), [900, true], "and it goes on");
T.pause(); wall += 24 * 60 * MIN; T = await start();
assert.deepEqual(at(T), [900, false], "a paused one is still paused the next day");
T.start(); const end = wall + 15 * MIN; wall += 60 * MIN; T = await start();
assert.deepEqual([at(T), T.over], [[1500, false], { total: 25 * MIN, name: "", at: end }], "over while closed, with the time it was over");
T = await start(); assert.equal(T.takeOver().at, end, "and told after another restart when nobody heard it");
T = await start(); assert.equal(T.takeOver(), null, "but once");
T.start(); wall -= 60 * MIN; T = await start();
assert.deepEqual(at(T), [1500, true], "a clock that was set back never makes it longer than it was");

// What stands in the setting is not trusted
for (const saved of ["", "{", "null", "[]", '{"total":"9"}', '{"total":-5,"left":3}', '{"total":1e99,"left":1}', '{"total":300000,"left":900000,"end":"x"}', '{"total":300000,"left":300000,"end":1e99}']) {
  T = await fresh(saved);
  assert.ok([5 * MIN, 25 * MIN].includes(T.total) && T.left > 0 && T.left <= T.total && !T.running, saved);
}

// No alerts, as on Linux or when Windows refuses
T = await fresh(); globalThis.Cc = {}; T.start(); pc.go(26 * MIN);
assert.equal(T.takeOver().total, 25 * MIN, "it works without Windows alerts");
console.log("PASS timer: one timer through pause, sleep, clock changes and restarts");
