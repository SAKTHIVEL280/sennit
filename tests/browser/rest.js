// The last faults of 25 December 2026: icons of pages, the icon rail, the hint of the address, the site panel, split pages.
const $ = q => document.querySelector(q), r = e => e.getBoundingClientRect(), middle = e => r(e).x + r(e).width / 2;
const plain = gBrowser.addTrustedTab("about:license"); await wait(600);
const pin = await open("Pinned"), page = await open("Reading"); S.pin(pin); await wait(300); gBrowser.selectedTab = page;

await layout({ edge: "top" }, 1280, 800); await wait(300);
const icon = plain.querySelector(".tab-icon-image"); is("tabs on top: a page without an icon gets the usual one", [icon.checkVisibility(), Math.round(r(icon).width)], [true, 16]);

// The icon rail
await layout({ edge: "left", address: "bar", compact: true, hide: "titles" }, 1280, 800); await wait(500);
const last = $("[sennit-last-pin]"), line = getComputedStyle(last, "::after"); is("the line of the pins stands under the icon, inside the rail", [r(last).x + parseFloat(line.left), parseFloat(line.width)], [16, 20]);
const group = gBrowser.addTabGroup([page], { label: "Trips", color: "blue" }); await wait(400);
is("the arrow of a group stands over the icons of its tabs", middle(group.querySelector(".tab-group-label")), middle(page.querySelector(".tab-background"))); await picture("rest-rail");

// The hint
const hint = () => document.l10n.getAttributes(gURLBar.inputField).id;
await layout({ edge: "left", address: "column", compact: false }, 1280, 800); await wait(400); is("column: a short hint", gURLBar.inputField.placeholder, "Search or address"); for (const width of [200, 256]) { await layout({ edge: "left", address: "column", width }, 1280, 800); gSennit.home.command(); await wait(600); const f = gURLBar.inputField, pen = document.createElementNS("http://www.w3.org/1999/xhtml", "canvas").getContext("2d"); pen.font = getComputedStyle(f).font; is(`${width}: it is not cut`, pen.measureText(f.placeholder).width <= f.clientWidth, true); gBrowser.selectedTab = page; await wait(300); }
await layout({ address: "bar" }, 1280, 800); await wait(300); is("the bar on top names the engine again", hint(), "urlbar-placeholder-with-name");

// The site panel
$("#trust-icon-container").click(); const shield = await until("the site panel", () => { const p = $("#trustpanel-popup"); return p?.state == "open" && p; }); await wait(600);
is("the site panel begins on one line", ["popup-icon", "etp-label", "etp-description"].map(id => Math.round(r($(`#trustpanel-${id}`)).x - drawn(shield).x)), [17, 17, 17]);
is("the arrow of Clear cookies stands at the end", parseFloat(getComputedStyle($("#trustpanel-clear-cookies-button"), "::after").marginInlineStart) > 100, true);
$("#trustpanel-popup-icon").removeAttribute("src"); await wait(100); is("also the name of a site without an icon", Math.round(r($("#trustpanel-popup-host")).x - drawn(shield).x), 17); shield.hidePopup(); await wait(300);

// Compact with only the titles is not possible in one column
await layout({ edge: "left", address: "column", buttons: "strip", compact: true, hide: "titles" }, 1280, 800); is("titles in one column count as both", [gSennit.now.hideTabs, gSennit.now.hideBar], [true, true]); await layout({ compact: false, hide: "both" }, 1280, 800);

// Two pages of this computer beside each other
gBrowser.ungroupTab(page); const other = await open("Desk"), next = await open("Notes"); await wait(200); gBrowser.addTabSplitView([other, next]); gBrowser.selectedTab = other; await wait(900);
is("both halves are there", !!other.splitview && other.splitview == next.splitview, true); is("no half warns about a page of this computer", [document.querySelectorAll("split-view-footer .split-view-security-warning:not([hidden])").length > 0, ...[...document.querySelectorAll("split-view-footer .split-view-security-warning")].filter(e => e.checkVisibility())], [true]); await picture("rest-split");
// The same two in the icon rail: over the other icons, on one ground, without a line
await layout({ edge: "left", compact: true, hide: "titles" }, 1280, 800); gBrowser.selectedTab = page; await wait(500);
const icons = [page, other, next, plain].map(t => Math.round(middle(t.querySelector(".tab-icon-image")) * 2) / 2); is("all icons stand over each other", new Set(icons).size == 1 ? 1 : icons, 1);
is("no line between the halves, and no fill that runs into the page", [getComputedStyle(other).borderBottomWidth, r(other.splitview).x, r(other.splitview).width], ["0px", 8, 36]); await picture("rest-rail-split");
gBrowser.selectedTab = other; await wait(400); await picture("rest-rail-split-on");
await layout({ edge: "top" }, 660, 800); gSennit.home.command(); await wait(500); is("a narrow window has the short hint", gURLBar.inputField.placeholder, "Search or address");
// Only a page of this computer is spared the warning.
const L = Ci.nsIWebProgressListener, seen = (address, isSecureContext, state) => gSennit.isLocal({ currentURI: Services.io.newURI(address), securityUI: { isSecureContext, state } });
is("a page of this computer, a page on the web, a broken https page, a broken local page", [seen("http://127.0.0.1/", true, L.STATE_IS_INSECURE), seen("http://garden.example/", false, L.STATE_IS_INSECURE), seen("https://garden.example/", true, L.STATE_IS_BROKEN), seen("http://127.0.0.1/", true, L.STATE_IS_BROKEN)], [true, false, false, false]);
