// Runs after timer.js and a restart, with a timer of 50 minutes that was running.
const told = () => document.querySelector("#sennit-message span")?.textContent ?? "";
await until("it says what ran out while Sennit was closed", () => told());
const then = new Services.intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(new Date(Date.now() - 49 * 3600000));
is("with its day, because it was not today", [told().startsWith("Your 5 minutes ended on "), told().includes(then)], [true, true]);
await until("Home is back", () => document.querySelector('#sennit-home .card[data-kind="timer"] time'));
const { HomeTimer } = ChromeUtils.importESModule("resource:///modules/sennit/HomeTimer.sys.mjs");
const left = HomeTimer.left / 1000;
is("it ran on while Sennit was closed", [HomeTimer.running, HomeTimer.total, left < 3000 && left > 2700], [true, 3000000, true]);
is("the card shows it", document.querySelector('#sennit-home .card[data-kind="timer"] [data-key="timer-go"]').textContent, "Pause");
HomeTimer.reset();
