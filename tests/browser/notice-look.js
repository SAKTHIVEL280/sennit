// A notice above the page, such as "this page wanted to open a new window", is a lifted card as wide as the page.
const token = (name, property = "color") => { const e = document.createElement("i"); e.style[property] = `var(--sennit-${name})`; document.body.append(e); const v = getComputedStyle(e)[property]; e.remove(); return v; };
const tab = await open("Reading"); gBrowser.selectedTab = tab; const box = () => gBrowser.getNotificationBox(tab.linkedBrowser);
const LOOKS = { left: { edge: "left", address: "bar" }, right: { edge: "right", address: "bar" }, column: { edge: "left", address: "column", width: 260 }, top: { edge: "top" }, bottom: { edge: "bottom" }, hidden: { edge: "left", address: "bar", compact: true, hide: "both" } };
const seen = n => { const r = n.getBoundingClientRect(), at = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return r.top >= 0 && (at == n || n.contains(at)); };
const tell = async (id, label, priority) => { const n = await box().appendNotification(id, { label, priority }, [{ label: "Allow", callback() {} }]); await wait(500); return n; };
for (const [name, change] of Object.entries(LOOKS)) {
  await layout({ compact: false, width: 240, ...change }, 1280, 800); const n = await tell("one", "This page wanted to open a new window.", 5), css = getComputedStyle(n);
  const a = n.getBoundingClientRect(), p = gBrowser.selectedBrowser.getBoundingClientRect(); is(`${name}: as wide as the page`, [a.left, a.right].map(Math.round), [p.left, p.right].map(Math.round)); is(`${name}: 8 pixels above it`, Math.round(p.top - a.bottom), 8);
  is(`${name}: its colors and corners`, [css.backgroundColor, css.color, css.borderTopLeftRadius], [token("color-surface"), token("color-text"), token("radius-control", "borderTopLeftRadius")]); is(`${name}: nothing hides it`, seen(n), true); is(`${name}: no stripe`, getComputedStyle(n, "::before").display, "none");
  const mid = e => { const r = e.getBoundingClientRect(); return r.top + r.height / 2; }, q = s => n.shadowRoot.querySelector(s) ?? n.querySelector(s), inX = q(".close").shadowRoot.querySelector("button"); is(`${name}: sign, words, button and X in one line`, [".icon", ".message", ".notification-button"].map(q).concat(inX).map(e => Math.abs(mid(e) - mid(n)) <= 0.6), [true, true, true, true]); is(`${name}: the sign keeps its size`, q(".icon").getBoundingClientRect().height, 16);
  is(`${name}: the X keeps its size`, getComputedStyle(inX.querySelector(".button-background")).backgroundSize, "16px auto");
  if (["left", "top", "hidden"].includes(name)) await picture(`notice-${name}`); n.close(); await wait(300); is(`${name}: the page takes its room back`, Math.round(gBrowser.selectedBrowser.getBoundingClientRect().top), Math.round(p.top - a.height - 8));
}
await layout({ edge: "left", address: "bar", width: 240, compact: false }, 1280, 800); await tell("one", "This page wanted to open a new window.", 5); await tell("two", "A long notice: the page takes up much of the memory of this computer, and other tabs may answer slowly until it is closed or loaded again.", 8); await picture("notice-two"); 
{ const [a, b] = box().allNotifications.map(n => n.getBoundingClientRect()).sort((x, y) => x.top - y.top), p = gBrowser.selectedBrowser.getBoundingClientRect(); is("two stand under each other, above the page", [Math.round(b.top - a.bottom), Math.round(p.top - b.bottom)], [8, 8]); }
const other = await open("Letters"); gBrowser.selectedTab = other; await wait(400); is("a notice belongs to its page", [box().allNotifications.some(n => n.checkVisibility()), document.documentElement.style.getPropertyValue("--sennit-notice")], [false, "0px"]);
// Home makes room too
gBrowser.selectedTab = tab; await wait(300); box().removeAllNotifications(true); const all = await gNotificationBox.appendNotification("whole", { label: "A new version is ready.", priority: 5 }, []); await wait(400); document.getElementById("home-button").click(); await until("Home comes", () => document.getElementById("sennit-home").checkVisibility()); await wait(500);
is("a notice for the whole window stands above Home", Math.round(document.getElementById("sennit-home").getBoundingClientRect().top - all.getBoundingClientRect().bottom), 8); await picture("notice-home"); all.close();

// F11: the whole window fills the screen, and the notice still stands above the page
document.getElementById("home-button").click(); await wait(500); gBrowser.selectedTab = tab; await wait(400);
for (const [name, change] of Object.entries({ left: LOOKS.left, column: LOOKS.column, top: LOOKS.top })) {
  await layout({ compact: false, width: 240, ...change }, 1280, 800); const n = await tell("one", "This page wanted to open a new window.", 5); window.fullScreen = true; await until(`${name}: F11`, () => document.documentElement.hasAttribute("inFullscreen")); await wait(1200);
  const a = n.getBoundingClientRect(), p = gBrowser.selectedBrowser.getBoundingClientRect(); is(`${name}: F11 keeps it, over nothing`, [seen(n), a.bottom <= p.top, Math.round(p.top - a.bottom) <= 8], [true, true, true]); await picture(`notice-f11-${name}`);
  window.fullScreen = false; await until(`${name}: back`, () => !document.documentElement.hasAttribute("inFullscreen")); await wait(700); n.close(); await wait(300);
}

// Contrast themes give it a line around it and the system's colors. Right to left, the X stands on the left.
await layout({ ...LOOKS.left, compact: false, width: 240 }, 1280, 800); window.browsingContext.forcedColorsOverride = "active"; await wait(600);
{ const n = await tell("one", "This page wanted to open a new window.", 5), c = getComputedStyle(n); is("contrast: a line around it", [parseFloat(c.borderTopWidth) > 0.5, c.borderTopColor == c.color, c.backgroundColor != c.color], [true, true, true]); n.close(); }
window.browsingContext.forcedColorsOverride = "none"; Services.prefs.setStringPref("intl.l10n.pseudo", "bidi"); await wait(1200);
{ const n = await tell("one", "This page wanted to open a new window.", 5), at = s => (n.shadowRoot.querySelector(s) ?? n.querySelector(s)).getBoundingClientRect().left, a = n.getBoundingClientRect(), p = gBrowser.selectedBrowser.getBoundingClientRect();
  is("right to left: the X, the button, the sign", at(".close") < at(".notification-button") && at(".notification-button") < at(".icon"), true); is("right to left: as wide as the page", [a.left, a.right], [p.left, p.right]); n.close(); }
Services.prefs.clearUserPref("intl.l10n.pseudo");
