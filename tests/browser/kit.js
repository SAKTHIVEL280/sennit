/* Helpers for every test in this folder. run.py puts them in front of the test. */
/* eslint-disable no-unused-vars */
const bad = [];
const wait = time => new Promise(done => setTimeout(done, time));

/** Compares two values and notes the difference. The test goes on, so one run shows every fault. */
// At 125% or 150% a pixel of the screen is a part of one in CSS, so what stands on whole pixels there differs by less than one.
const near = (a, b) =>
  typeof a == "number" && typeof b == "number" ? Math.abs(a - b) < 1 : Array.isArray(a) && Array.isArray(b) ? a.length == b.length && a.every((one, i) => near(one, b[i])) : JSON.stringify(a) == JSON.stringify(b);
const is = (what, got, want) => {
  const [a, b] = [got, want].map(value => JSON.stringify(value));
  if (a != b && !(devicePixelRatio % 1 && near(got, want))) {
    bad.push(`${what}: got ${a}, wanted ${b}`);
  }
};

/** Waits for something to become true, and notes it when that takes more than 10 seconds. */
const until = async (what, test) => {
  for (let i = 0; i < 200; i++) {
    const found = await test();
    if (found) {
      return found;
    }
    await wait(50);
  }
  bad.push(`${what} did not happen`);
  return null;
};

/** An invented page. The title is the name, and the color is that of its icon. */
const url = (name, color = "teal") => `http://127.0.0.1:8765/${encodeURIComponent(name)}?${color}`;

const open = async (name, options = {}, color) => {
  const tab = gBrowser.addTrustedTab(url(name, color), options);
  await until(`${name} opens`, () => tab.label == name);
  return tab;
};

/** The part of a panel that can be seen. In Windows there is room for its shadow around it. */
const drawn = panel => panel.shadowRoot.querySelector("[part=content]").getBoundingClientRect();

/** For example layout({ edge: "right" }, 900, 600). The size is what can be seen: a window in Windows has a frame nobody sees around it. */
const layout = async (settings, width = window.innerWidth, height = window.innerHeight) => {
  window.resizeTo(width + window.outerWidth - window.innerWidth, height + window.outerHeight - window.innerHeight);
  Services.prefs.setStringPref("sennit.layout", JSON.stringify(settings));
  await wait(700);
};

const { capture } = ChromeUtils.importESModule("chrome://remote/content/shared/Capture.sys.mjs");
/** Saves a picture of the window when run.py was asked for pictures. */
const picture = async name => {
  const folder = PICTURES;
  if (folder) {
    const canvas = await capture.canvas(window, window.browsingContext, 0, 0, window.innerWidth, window.innerHeight);
    const image = await (await fetch(canvas.toDataURL())).arrayBuffer();
    await IOUtils.write(PathUtils.join(folder, `${name}.png`), new Uint8Array(image));
  }
};

/** Keeps measured lines beside the pictures, when run.py was asked for them. */
const keepLines = async (name, lines) => {
  const folder = PICTURES;
  if (folder) {
    await IOUtils.writeUTF8(PathUtils.join(folder, `${name}.txt`), `${lines.join("\n")}\n`);
  }
};

const { Spaces } = ChromeUtils.importESModule("resource:///modules/sennit/Spaces.sys.mjs");
const S = gSennit.spaces;

/**
 * Records the frames that reach the screen while something moves (docs/motion.md, "How to prove it").
 * `missed` is every frame that stood longer than one and a half refreshes, `start` the wait before the first one that
 * moved, and `layouts` how often the window was laid out while it moved.
 */
const frames = async (run, hertz = 60) => {
  let layouts = 0;
  const count = () => layouts++;
  const watcher = { reflow: count, reflowInterruptible: count, QueryInterface: ChromeUtils.generateQI(["nsIReflowObserver", "nsISupportsWeakReference"]) };
  const moving = () => document.getAnimations().filter(a => a.playState == "running" && a.effect?.getProperties().some(p => !p.property.includes("color")));
  const before = new Set(moving());
  const record = window.windowUtils.startFrameTimeRecording();
  await run();
  let own = [];
  for (let i = 0; i < 60 && !own.length; i++) {
    await new Promise(requestAnimationFrame);
    own = moving().filter(a => !before.has(a));
  }
  docShell.addWeakReflowObserver(watcher);
  await Promise.allSettled(own.map(a => a.finished));
  docShell.removeWeakReflowObserver(watcher);
  // The first number counts from the last frame before the recording, so it says nothing.
  const [, start = 0, ...times] = window.windowUtils.stopFrameTimeRecording(record).map(Math.round);
  return { moved: own.length, start, times, longest: Math.max(0, ...times), missed: times.filter(time => time > 1500 / hertz).length, layouts };
};
