// TIM-01: one timer in every card and window. tests/timer.mjs checks sleep and a changed clock.
await until("Spaces are ready", () => S.row); await layout({ edge: "left" }, 1400, 1000);
const { HomeRules } = ChromeUtils.importESModule("resource:///modules/sennit/HomeRules.sys.mjs"), { HomeTimer } = ChromeUtils.importESModule("resource:///modules/sennit/HomeTimer.sys.mjs");
const show = async (...cards) => { gSennit.home.change(saved => (saved.cards = cards.map((more, i) => HomeRules.makeCard("timer", { id: `t${i}`, ...more })))); await wait(300); };
const all = (win = window) => [...win.document.querySelectorAll('#sennit-home .card[data-kind="timer"]')];
const texts = win => all(win).map(c => c.querySelector("time")?.textContent);
const words = card => [...card.querySelectorAll("button")].filter(b => b.checkVisibility()).map(b => b.textContent);
const press = (word, card = all()[0]) => [...card.querySelectorAll("button")].find(b => b.textContent == word).click();
const seconds = text => text.split(":").reduce((sum, part) => sum * 60 + Number(part), 0);
await show({ style: "digits" }, { style: "ring", w: 3 }, { style: "bar", w: 3 });
is("three cards, one timer", texts(), ["25:00", "25:00", "25:00"]);
is("it offers three lengths", [words(all()[0]), all()[0].querySelector("[aria-pressed=true]")?.textContent], [["Start", "5", "25", "50"], "25"]);
const rows = c => new Set([...c.querySelectorAll(".length")].map(b => b.getBoundingClientRect().top)).size; is("the lengths stand in one line", all().map(rows), [1, 1, 1]); await picture("timer-new");
press("5"); await wait(100);
is("a length chosen in one card counts in all", [texts(), all()[1].querySelector("[aria-pressed=true]")?.textContent], [["5:00", "5:00", "5:00"], "5"]);
const go = all()[0].querySelector('[data-key="timer-go"]'); go.focus(); go.click(); await wait(1400);
is("all count down together", [new Set(texts()).size, seconds(texts()[0]) < 300, words(all()[2])], [1, true, ["Pause", "Reset", "Focus"]]);
is("the button stays, so a press or the focus is never lost", [go.isConnected, document.activeElement == go, go.textContent], [true, true, "Pause"]);
const marks = []; for (let i = 0; i < 45; i++) { const t = seconds(texts()[0]); if (marks.at(-1) != t) marks.push(t); await wait(100); }
is("no second is left out or shown twice", marks.slice(1).filter((t, i) => marks[i] - t != 1), []);
await picture("timer-runs");

// Two windows
const other = OpenBrowserWindow(); await until("a second window", () => all(other).length == 3 && texts(other)[0]); await wait(600);
is("a second window shows the same one", Math.abs(seconds(texts(other)[0]) - seconds(texts()[0])) <= 1, true);
press("Pause", all(other)[0]); await wait(200); const still = texts();
await wait(1500);
is("a pause there is a pause here", [texts(), texts(other), words(all()[0])], [still, still, ["Resume", "Reset", "Focus"]]);
press("Resume", all(other)[1]); await wait(200);
other.close(); await wait(600);
is("closing one window leaves it running", [HomeTimer.running, words(all()[0])], [true, ["Pause", "Reset", "Focus"]]);

// It goes on without Home
gBrowser.selectedTab = gBrowser.addTrustedTab(url("Start")); await wait(700);
const before = HomeTimer.left; await wait(1100);
is("it goes on behind a page, and nothing is drawn there", [HomeTimer.left < before, gSennit.home.ticking], [true, false]);
const message = () => document.querySelector("#sennit-message span")?.textContent;
is("no message yet", message()?.includes("over") ?? false, false);
HomeTimer.choose(0.03); HomeTimer.start(); await until("the end is told, also on a page", () => /over/.test(message() ?? "")); await picture("timer-over");
is("once, and it is ready again", [message(), HomeTimer.running, HomeTimer.over], ["Your timer is over", false, null]);
HomeTimer.choose(25); HomeTimer.start(); HomeTimer.pause();
BrowserCommands.home(); await wait(300);
press("Reset"); await wait(100); is("reset", [texts()[0], words(all()[0])], ["25:00", ["Start", "5", "25", "50"]]);

// Dark, and as small as it goes
Services.prefs.setIntPref("ui.systemUsesDarkTheme", 1); await show({ w: 2, h: 2 }, { w: 2, h: 2, style: "ring" }, { w: 2, h: 2, style: "bar" }, { w: 8, h: 5, style: "ring" }); HomeTimer.choose(0.1); press("Start"); await wait(2500); await picture("timer-dark");
const lefts = all().map(c => { const [a, b] = [c.querySelector("h3"), c.querySelector(".big, svg circle") && (c.querySelector("svg circle") ?? c.querySelector(".big"))].map(e => e.getBoundingClientRect().left); return Math.abs(a - b) < 1; });
is("the face stands under its title", lefts, [true, true, true, true]);
 Services.prefs.clearUserPref("ui.systemUsesDarkTheme");
window.browsingContext.top.forcedColorsOverride = "active"; await wait(400); const circles = all()[1].querySelectorAll("circle"); is("a contrast theme still shows how much is left", getComputedStyle(circles[0]).strokeWidth != getComputedStyle(circles[1]).strokeWidth, true); await picture("timer-contrast"); window.browsingContext.top.forcedColorsOverride = "none";
gSennit.home.change(saved => (saved.look.design = "open")); await show({ w: 3, h: 3, style: "ring" }, { w: 3, h: 3 }, { w: 2, h: 3, style: "bar" }); await picture("timer-open");
// For timer.after.js: it runs over the restart
HomeTimer.choose(50); HomeTimer.start(); await wait(200);
// and an earlier one ran out that nobody was told about
Services.prefs.setStringPref("sennit.timer", JSON.stringify({ ...JSON.parse(Services.prefs.getStringPref("sennit.timer")), over: { total: 300000, at: Date.now() - 49 * 3600000 } }));
