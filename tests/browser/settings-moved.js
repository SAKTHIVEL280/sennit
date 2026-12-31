// CUS-01: Sennit Settings moved into a window of its own, also while that window is still starting, shows the Space there and follows it.
const heard = []; Services.console.registerListener({ observe: m => m instanceof Ci.nsIScriptError && !(m.flags & 1) && /sennit/.test(m.sourceName) && heard.push(`${m.errorMessage} ${m.sourceName.split("/").at(-1)}:${m.lineNumber}`) });
await open("Page"); S.create({ name: "Work", icon: "book", color: "teal" }); S.switchTo(Spaces.all[0]); await wait(300);
await openPreferences("paneSennitHome"); await until("Settings open", () => gBrowser.selectedBrowser.contentDocument?.querySelector(".stage"));
const there = gBrowser.replaceTabWithWindow(gBrowser.selectedTab); await until("a window of its own", () => there.gSennit?.spaces?.on); await wait(1500);
const page = there.gBrowser.selectedBrowser.contentDocument, ground = () => page.querySelector(".stage").style.background;
is("it shows the Space of the window", [heard.splice(0), !!ground()], [[], true]);
// The page hears that it is visible before its window has its Space. The timing is chance, so the moment is made here.
const { now } = there.gSennit.spaces; there.gSennit.spaces.now = null; page.dispatchEvent(new page.defaultView.Event("visibilitychange")); await wait(200); there.gSennit.spaces.now = now;
is("nothing fails while the window starts", heard.splice(0), []);
const first = ground(); there.gSennit.spaces.switchTo(Spaces.all[1]); await wait(800); is("it follows the Space of its new window", [ground() != first, heard], [true, []]); there.close();
