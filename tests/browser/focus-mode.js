// FOC-01 to FOC-03: Focus in both designs, by mouse and keyboard. docs/product.md, design/focus.html (2 and 3).
await until("Spaces are ready", () => S.row);
const { HomeTimer: T } = ChromeUtils.importESModule("resource:///modules/sennit/HomeTimer.sys.mjs");
const F = gSennit.focus, L = gSennit.library.store, root = document.documentElement, r = e => e.getBoundingClientRect(), el = id => document.getElementById(id);
const part = () => el("sennit-focus"), form = () => el("sennit-focus-form"), said = () => el("sennit-message")?.querySelector("span").textContent;
const mouse = (type, x, y) => window.synthesizeMouseEvent(type, x, y, { button: 0, clickCount: 1, inputSource: MouseEvent.MOZ_SOURCE_MOUSE }, { isDOMEventSynthesized: false });
const click = async e => { if (!e) return bad.push("nothing to click"); const b = r(e), x = b.left + b.width / 2, y = b.top + b.height / 2; is(`"${e.getAttribute("aria-label") || e.textContent}" can be hit`, e.contains(document.elementFromPoint(x, y)), true); mouse("mousedown", x, y); mouse("mouseup", x, y); await wait(300); };
const by = (where, text) => [...(where?.querySelectorAll("button") ?? [])].find(b => (b.getAttribute("aria-label") || b.textContent) == text);
const seen = () => gBrowser.tabs.filter(t => t.checkVisibility() && r(t).height > 5 && r(t).top >= 0 && r(t).top < innerHeight && r(t).left >= 0).map(t => t.label);
const inside = (name, box) => is(`${name}: nothing sticks out`, [...box.querySelectorAll("button, input, select, p, label, h2")].filter(e => r(e).width && (r(e).left < r(box).left - 0.5 || r(e).right > r(box).right + 0.5 || r(e).bottom > r(box).bottom + 0.5 || (e.scrollWidth > e.clientWidth + 1 && e.localName == "button"))).map(e => e.textContent || e.localName), []);
const state = () => JSON.stringify([...["sennit-edge", "sennit-hide-tabs", "sennit-hide-bar", "sennit-rail", "sennit-column", "sennit-focus", "sennit-others"].map(a => root.getAttribute(a)), gBrowser.tabs.map(t => t.hasAttribute("sennit-away")), Services.prefs.getStringPref("sennit.layout"), root.style.getPropertyValue("--sennit-done")]);
const gap = f => { const [a, b] = [...f.querySelectorAll(".choice > div")].map(r); return b.top >= a.bottom ? Math.round(b.top - a.bottom) >= 24 && 24 : Math.round(b.left - a.right); }; // below each other or beside each other
const news = "http://localhost:8765/Daily%20news?rose", go = (tab, address = news) => tab.linkedBrowser.loadURI(Services.io.newURI(address), { triggeringPrincipal: Services.scriptSecurityManager.getSystemPrincipal() });
const LONG = "Ask Aleksandra Wiśniewska-Kowalczyk whether bartholomew.fitzgerald@northwind-industries-holdings.example.com still has the counts from last spring";
await L.clear(); Services.prefs.clearUserPref("sennit.focus"); T.choose(50);

// Tabs on the left: the short column
await layout({ edge: "left", address: "bar" }, 1280, 800);
const methods = await open("Draft methods"), rota = await open("Greenhouse rota"), trains = await open("Train times"); gBrowser.selectedTab = methods; await wait(300);
const loads = []; const counter = { onStateChange: (b, p, q, flags) => { if (p.isTopLevel && flags & Ci.nsIWebProgressListener.STATE_START && flags & Ci.nsIWebProgressListener.STATE_IS_DOCUMENT) loads.push(b.currentURI.spec); } }; gBrowser.addTabsProgressListener(counter);
const before = state(); await click(el("sennit-focus-button")); await until("the form opens", form);
is("it asks first what to do", document.activeElement == form().querySelector("input"), true); inside("form", form()); await picture("focus-column-form");
document.activeElement.value = "Write the methods section"; { const sites = form().querySelector(".ask input"); sites.value = "localhost, nonsense"; form().requestSubmit(); await wait(50); is("a word that is no site is said beside its field", [form().querySelector(".sennit-wrong").textContent, document.activeElement == sites, !!F.now], ["“nonsense” is no site. Write it like news.example.", true, false]); sites.value = "localhost"; }
await click(by(form(), "Start Focus")); await until("Focus begins", () => F.now);
is("only the tab of the work is there", seen(), ["Draft methods"]); is("no page was loaded again", loads, []); is("words and time", [part().querySelector(".words").textContent, part().querySelector(".num").textContent, T.running, T.total / 60000], ["Write the methods section", "25 min left", true, 25]);
is("the saved layout is untouched", Services.prefs.getStringPref("sennit.layout"), JSON.stringify({ edge: "left", address: "bar" })); inside("column", part()); await picture("focus-column");
await click(el("sennit-focus-rest")); is("the others are one click away", [el("sennit-focus-rest").textContent, seen().length >= 3], ["2 other tabs", true]); await picture("focus-column-others"); await click(el("sennit-focus-rest"));
const fresh = await open("Sampling plan"); await wait(100); is("a tab opened meanwhile belongs to the work", seen(), ["Draft methods", "Sampling plan"]);

// A page of the list
go(methods); await until("it asks", () => F.asks.length); await wait(200); is("the page that is there stays", [methods.linkedBrowser.currentURI.spec, part().querySelector(".words").textContent], [url("Draft methods"), "You wanted to be asked before localhost."]); inside("question", part()); await picture("focus-column-ask");
await click(by(part(), "Stay here")); await wait(300); is("Stay here opens nothing", [methods.linkedBrowser.currentURI.spec, F.asks.length, part().querySelector(".words").textContent], [url("Draft methods"), 0, "Write the methods section"]);
{ const count = gBrowser.tabs.length, extra = gBrowser.addTrustedTab(news); await until("a new tab asks too", () => F.asks.length); await click(by(part(), "Stay here")); await wait(300); is("and is gone again when it was only for that", [gBrowser.tabs.length, extra.closing || !extra.isConnected], [count, true]); }
{ const extra = gBrowser.addTrustedTab(news); await until("asks", () => F.asks.length); gBrowser.removeTab(extra); await wait(200); is("closing the tab takes the question away", [F.asks.length, !!by(part(), "End Focus")], [0, true]); }
go(methods); await until("it asks again", () => F.asks.length); await wait(100); await click(by(part(), "Open it")); await until("Open it opens it", () => methods.label == "Daily news"); go(fresh); await until("and it does not ask twice", () => fresh.label == "Daily news"); is("no question is left", F.asks.length, 0);
go(methods, url("Draft methods")); await until("back", () => methods.label == "Draft methods");

// Time is up, five more minutes, the end
T.pause(); await wait(100); is("a pause is said", part().querySelector(".num").textContent, "Paused, 25 min left"); T.start(); await wait(100);
F.due = Date.now(); T.reset(); await wait(100); is("Time is up", [part().querySelector(".num").textContent, [...part().querySelectorAll("button")].map(b => b.textContent)], ["Time is up", ["5 more minutes", "End Focus"]]); inside("up", part()); await picture("focus-column-up");
await click(by(part(), "5 more minutes")); is("five more", [part().querySelector(".num").textContent, T.running], ["5 min left", true]);
await click(by(part(), "End Focus")); is("everything is as before", state().replace(",false]", "]"), before); is("the opened tab stays", seen().includes("Daily news"), true); is("the timer has its own length again", [T.running, T.total / 60000], [false, 50]); is("and it says so", said(), "Focus ended after less than a minute. The tabs you opened stay."); await picture("focus-ended");
gBrowser.removeTab(fresh);

// From a task, from a running timer, and the task is done at the end
const { record: task } = await L.add("task", { title: LONG }); T.choose(25); T.start(); F.open(task); await wait(200); is("a running timer is offered, and not replaced", form().querySelector('[data-key="focus-for"]').selectedOptions[0].textContent, "Timer, 25 min"); is("the words of the task are there", form().querySelector("input").value, LONG); await click(by(form(), "Start Focus")); inside("long", part()); await picture("focus-column-long");
{ const at = T.left; await wait(50); is("one timer stays one timer", T.running && T.left <= at, true); } await click(by(part(), "End Focus")); is("the timer goes on", [T.running, said()], [true, "Focus ended after less than a minute. The timer goes on."]); await click(by(el("sennit-message"), "Mark the task done")); await until("the task is done", async () => (await L.list("task")).find(t => t.id == task.id).state == "done"); T.reset();

// Address in the column, a small window, the other side
for (const [name, change, w, h] of [["address", { edge: "left", address: "column" }, 1280, 800], ["right", { edge: "right", address: "bar" }, 1000, 620], ["hidden", { edge: "left", address: "bar", compact: true, hide: "both" }, 1280, 800]]) { await layout(change, w, h); const was = state(); F.start({ text: "Write the methods section", what: "page", minutes: 25, sites: [] }); await wait(400); is(`${name}: words, time and the end are in view`, [part().checkVisibility() && r(part()).left >= 0 && r(part()).right <= innerWidth, !!by(part(), "End Focus")], [true, true]); inside(name, part()); await picture(`focus-column-${name}`); F.end(); await wait(200); is(`${name}: as before`, state(), was); }

// Tabs on top and at the bottom: the ground fills
for (const [name, change, w, h] of [["top", { edge: "top", address: "bar" }, 1280, 800], ["bottom", { edge: "bottom", address: "bar" }, 1000, 620], ["narrow", { edge: "left", address: "bar" }, 640, 560]]) {
  await layout(change, w, h); gBrowser.selectedTab = methods; const was = state(); await F.open(); await wait(200); if (name != "narrow") { inside(`${name} form`, form()); is(`${name}: room between the choices`, gap(form()), 24); } await picture(`focus-${name}-form`); form().querySelector("input").value = name == "bottom" ? LONG : "Write the methods section"; form().querySelector(".ask input").value = "localhost"; form().requestSubmit(); await wait(400);
  is(`${name}: around`, [root.getAttribute("sennit-focus"), seen()], ["around", []]); const page = r(el("tabbrowser-tabpanels")), foot = r(part()); is(`${name}: the page stands between its bar and the words`, [Math.round(page.left) == Math.round(innerWidth - page.right), page.bottom <= foot.top + 0.5, foot.bottom <= innerHeight, page.height > innerHeight / 2], [true, true, true, true]); { const at = q => { const b = r(document.querySelector(q)); return Math.round(b.left + b.width / 2); }; const own = r(document.querySelector("#nav-bar > .titlebar-buttonbox-container")), controls = own.width && own.left; /* only in Windows, and the star ends before them */ const off = [at("#back-button .toolbarbutton-icon") - page.left - 8, (controls ? controls - 13 : page.right) - at("#star-button") - 8].map(Math.round); is(`${name}: arrow and star stand on the edges of the page, ${off}`, off.every(n => Math.abs(n) <= 1), true); is(`${name}: nothing old is said`, said(), undefined); } inside(name, part());
  gSennit.root.style.setProperty("--sennit-done", "56%"); await wait(100); await picture(`focus-${name}`);
  go(methods); await until("it asks over the page", () => el("sennit-focus-ask")); await wait(400); is(`${name}: the keyboard is on staying`, document.activeElement.textContent, "Stay here"); inside(`${name} question`, el("sennit-focus-ask")); await picture(`focus-${name}-ask`); document.activeElement.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true })); await wait(200); is(`${name}: Escape stays`, [!!el("sennit-focus-ask"), F.asks.length, methods.label], [false, 0, "Draft methods"]);
  rota.setAttribute("sharing", "microphone"); F.draw(); go(methods); await until("it asks during a call", () => F.asks.length); await wait(100); is(`${name}: nothing stands over a call`, [!!el("sennit-focus-ask"), !!by(part(), "Stay here"), part().querySelector(".sign").textContent], [false, true, "Greenhouse rota"]); inside(`${name} call`, part()); await picture(`focus-${name}-call`); await click(by(part(), "Stay here")); rota.removeAttribute("sharing");
  F.end(); await wait(200); is(`${name}: as before`, state(), was);
}

// Dark, contrast, right to left
await layout({ edge: "top", address: "bar" }, 1280, 800); const look = async name => { F.start({ text: "Write the methods section", what: "page", minutes: 25, sites: [] }); await wait(300); root.style.setProperty("--sennit-done", "56%"); await wait(100); await picture(name); F.end(); };
for (const [edge, name] of [["top", "around"], ["left", "column"]]) {
  await layout({ edge, address: "bar" }, 1280, 800);
  Services.prefs.setIntPref("ui.systemUsesDarkTheme", 1); await wait(500); await look(`focus-${name}-dark`); Services.prefs.clearUserPref("ui.systemUsesDarkTheme");
  window.browsingContext.forcedColorsOverride = "active"; await wait(400); await look(`focus-${name}-contrast`); window.browsingContext.forcedColorsOverride = "none";
  Services.prefs.setStringPref("intl.l10n.pseudo", "bidi"); await wait(600); await look(`focus-${name}-rtl`); Services.prefs.clearUserPref("intl.l10n.pseudo"); await wait(300);
}

// After a crash the window is the normal one, and going on is a choice
SessionStore.setCustomWindowValue(window, "sennit.focus", JSON.stringify({ text: "Write the methods section", what: "page", timed: false, before: 0, task: "", sites: [], since: Date.now() })); F.offer(); await wait(200); is("nothing goes on by itself", [!!F.now, said()], [false, "Sennit closed during Focus."]); await picture("focus-crash"); await click(by(el("sennit-message"), "Continue Focus")); is("a click goes on", [F.now?.text, part()?.querySelector(".num").textContent], ["Write the methods section", "No end set"]);
F.end(); is("nothing is left in the session file", SessionStore.getCustomWindowValue(window, "sennit.focus"), ""); gBrowser.removeTabsProgressListener(counter);
