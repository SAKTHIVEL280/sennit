// Runs after focus-edges.js and a restart, with Focus on.
const said = () => document.querySelector("#sennit-message span")?.textContent ?? "", F = gSennit.focus;
await until("it offers to go on", said); is("in words, and the window is the normal one", [said(), !!F.now, document.documentElement.hasAttribute("sennit-focus"), gBrowser.tabs.some(t => t.hasAttribute("sennit-away"))], ["Sennit closed during Focus. 25 min left.", false, false, false]); await picture("focus-after-restart");
[...document.querySelectorAll("#sennit-message button")].find(b => b.textContent == "Continue Focus").click(); await wait(300); is("it goes on", [F.now?.text, F.now?.sites, document.querySelector("#sennit-focus .num")?.textContent], ["Write the results", ["daily-news.example"], "25 min left"]);
is("and knows which pages belong to it", gBrowser.tabs.map(t => `${t.label} ${t.hasAttribute("sennit-away") ? "away" : "here"}`), ["New Tab away", "Draft methods here", "Second away", "Results so far here"]);
F.end(); const { HomeTimer: T } = ChromeUtils.importESModule("resource:///modules/sennit/HomeTimer.sys.mjs"); is("and the timer gets its own length back", T.total / 60000, 50);
