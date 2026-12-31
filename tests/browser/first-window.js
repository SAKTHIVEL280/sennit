// CUS-07: a window that has no place of its own yet opens in the middle of the screen, the first launch above all. It is never seen anywhere else.
const { xulStore } = Services, ASKED = "sennit.setup.asked", FILE = document.URL;
const middle = w => [w.screenX + w.outerWidth / 2 - (screen.availLeft + screen.availWidth / 2), w.screenY + w.outerHeight / 2 - (screen.availTop + screen.availHeight / 2)].map(n => Math.abs(n) <= 1);
/** A new window, and every place it had from its first frame on. */
const start = async () => {
  const w = OpenBrowserWindow(), places = new Set(); w.addEventListener("MozAfterPaint", () => places.add(`${w.screenX},${w.screenY},${w.outerWidth}`));
  await until("the window is there", () => w.gSennit?.spaces?.row && w.gBrowserInit?.delayedStartupFinished); await wait(900); return { w, places };
};
const close = async w => { w.close(); await until("it is closed", () => w.closed); await wait(300); };

// The first launch, also where Firefox would fill a small screen
for (const attribute of ["width", "height", "screenX", "screenY", "sizemode"]) xulStore.removeValue(FILE, "main-window", attribute);
Services.prefs.clearUserPref(ASKED);
{
  const { w, places } = await start(), small = screen.availWidth * 0.9 < 1280 && screen.availHeight * 0.9 < 1040;
  is("the questions are there", !!w.document.getElementById("sennit-setup"), true);
  is("in the middle", middle(w), [true, true]); is("from the first frame on", places.size, 1);
  is("beside it the desktop can be seen", [w.windowState == w.STATE_NORMAL, w.outerWidth < screen.availWidth, w.outerHeight < screen.availHeight], [true, true, true]);
  is("wide enough for the picture, not square", w.innerWidth / w.innerHeight >= 1.5 && w.innerHeight <= 800, true); w.gSennit.setup.end(); await until("the browser is there", () => !w.document.getElementById("sennit-setup")); await wait(900);
  is("then it fills a small screen, as every new Firefox", w.windowState == w.STATE_MAXIMIZED, small); await close(w);
}
// Later windows go where the last one was, and a small window of a page stays where the page put it
Services.prefs.setBoolPref(ASKED, true);
for (const [attribute, value] of Object.entries({ width: 900, height: 600, screenX: 20, screenY: 30, sizemode: "normal" })) xulStore.setValue(FILE, "main-window", attribute, String(value));
{ const { w } = await start(); is("a window with a place is not moved to the middle", middle(w), [false, false]); await close(w); }
