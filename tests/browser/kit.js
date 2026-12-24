/* Helpers for every test in this folder. run.py puts them in front of the test. */
/* eslint-disable no-unused-vars */
const bad = [];
const wait = time => new Promise(done => setTimeout(done, time));

/** Compares two values and notes the difference. The test goes on, so one run shows every fault. */
const is = (what, got, want) => {
  const [a, b] = [got, want].map(value => JSON.stringify(value));
  if (a != b) {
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

/** For example layout({ edge: "right" }, 900, 600) */
const layout = async (settings, width = window.outerWidth, height = window.outerHeight) => {
  window.resizeTo(width, height);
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

const { Spaces } = ChromeUtils.importESModule("resource:///modules/sennit/Spaces.sys.mjs");
const S = gSennit.spaces;
