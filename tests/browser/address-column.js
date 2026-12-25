// "The address in the column" in docs/layouts.md: only the site, and everything else with a click.
const field = gURLBar.inputField, column = document.getElementById("sidebar-container"), star = document.getElementById("star-button-box");
document.getElementById("remote-control-box").style.display = "none"; // only there in tests
const seen = e => !!e?.checkVisibility() && e.getBoundingClientRect().width > 0, box = e => e.getBoundingClientRect();
const click = async e => { const r = box(e); for (const type of ["mousemove", "mousedown", "mouseup"]) window.synthesizeMouseEvent(type, r.x + r.width / 2, r.y + r.height / 2, { button: 0, clickCount: 1, inputSource: MouseEvent.MOZ_SOURCE_MOUSE }, { isDOMEventSynthesized: false }); await wait(500); };
const tab = await open("Reading"), long = tab.linkedBrowser.currentURI.spec; gBrowser.selectedTab = tab;
await layout({ edge: "left", address: "column" }, 1280, 800);
is("only the site", field.value, "http://127.0.0.1:8765");
const A = gSennit.address, show = (url, usual = url.replace(/^https:\/\//, "")) => A.siteOf(url, usual);
is("without what every address has", ["https://www.example.org/a/b?c=d#e", "https://example.org/", "https://www.org/x", "https://mira:secret@example.org/a", "https://example.org:8443/a"].map(u => show(u)), ["example.org", "example.org", "www.org", "example.org", "example.org:8443"]);
is("one that is not protected says so", show("http://www.example.org/a"), "http://example.org");
is("one that looks like another stays in its real letters", show("https://\u0430pple.com/a").startsWith("xn--"), true);
is("everything else stays whole", ["about:config", "file:///tmp/a", "moz-extension://a/b", "two words"].map(u => show(u)), [null, null, null, null]);

// The lines of the column
const text = e => { const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect(); };
const lines = where => {
  const start = parseFloat(getComputedStyle(field).paddingInlineStart) + box(field).left, title = text(tab.querySelector(".tab-label")).left, middle = e => box(e).x + box(e).width / 2;
  is(`${where}: the site begins where the titles do`, Math.abs(start - title) < 0.6, true); if (Math.abs(start - title) >= 0.6) is(`${where}: numbers`, start, title);
  is(`${where}: its shield stands above the icons`, Math.abs(middle(document.getElementById("trust-icon")) - middle(tab.querySelector(".tab-icon-image"))) < 0.6, true);
  is(`${where}: the field is as wide as a tab`, [box(gURLBar).left, box(gURLBar).right].map(Math.round), [box(tab.querySelector(".tab-background")).left, box(tab.querySelector(".tab-background")).right].map(Math.round));
  const buttons = [...document.querySelectorAll("#nav-bar .toolbarbutton-1")].filter(seen);
  is(`${where}: all buttons in one line`, new Set(buttons.map(b => Math.round(middle(b.querySelector(".toolbarbutton-icon, .toolbarbutton-badge-stack") ?? b) * 0 + box(b).y))).size, 1);
  is(`${where}: none is cut`, buttons.every(b => box(b).right <= box(document.getElementById("nav-bar")).right + 0.5), true);
};
for (const how of [{ edge: "left" }, { edge: "right" }]) for (const width of [200, 228, 248, 256, 360]) {
  await layout({ ...how, address: "column", width }, 1280, 800); await wait(300); window.windowUtils.sendMouseEvent?.("mousemove", 700, 500, 0, 0, 0); await wait(200);
  lines(`${how.edge} ${width}`); await picture(`address-column-${how.edge}-${width}`);
}

// One row at every width. What has no room is behind the », in a small popup, and comes back.
const nav = document.getElementById("nav-bar"), more = document.getElementById("nav-bar-overflow-button"), list = document.getElementById("widget-overflow-list");
const row = () => [...nav.querySelectorAll(".toolbarbutton-1")].filter(seen).sort((a, b) => box(a).x - box(b).x).map(b => b.id), inside = () => [...list.children].map(b => b.id).filter(id => !["fxa-toolbar-menu-button", "alltabs-button"].includes(id)); // two that never show there
for (const edge of ["left", "right"]) {
  await layout({ edge, address: "column", width: 256 }, 1280, 800); await wait(300); is(`${edge}: with room there is no »`, [seen(more), inside()], [false, []]);
  gSennit.showWidth(200); await wait(400); is(`${edge}: dragged narrow, the rest is behind the »`, [seen(more), inside(), row().at(-1)], [true, ["forward-button", "home-button"], "nav-bar-overflow-button"]);
  is(`${edge}: it stands in the row and is not cut`, [Math.round(box(more).y) == Math.round(box(document.getElementById("back-button")).y), box(more).right <= box(nav).right], [true, true]);
  await click(more); await until("the popup opens", () => document.getElementById("widget-overflow").state == "open"); await wait(300); is(`${edge}: with names`, inside().every(id => seen(document.getElementById(id).querySelector(".toolbarbutton-text"))), true); await picture(`address-column-more-${edge}`);
  document.getElementById("widget-overflow").hidePopup(); await wait(400);
  gSennit.showWidth(256); await wait(400); is(`${edge}: wide again, all are back in their order`, [seen(more), inside(), row().slice(-3)], [false, [], ["forward-button", "reload-button", "home-button"]]);
}
await layout({ edge: "left", address: "column", width: 200 }, 1280, 800); await wait(300); await layout({ edge: "left", address: "bar", width: 200 }, 1280, 800); await wait(400); is("a bar on top has them all", inside(), []);

// The mouse takes the whole room beside the tabs to change the width, and leaves no mark
for (const edge of ["left", "right"]) {
  await layout({ edge, address: "column", width: 256 }, 1280, 800); await wait(300); const grip = gSennit.divider, at = [...Array(innerWidth).keys()].filter(x => document.elementFromPoint(x, 500) == grip); is(`${edge}: 8 pixels to take`, at.length, 8);
  const go = (type, x) => window.synthesizeMouseEvent(type, x, 500, { button: 0, clickCount: 1, inputSource: MouseEvent.MOZ_SOURCE_MOUSE }, { isDOMEventSynthesized: false }), by = edge == "left" ? -50 : 50;
  go("mousedown", at[3]); go("mousemove", at[3] + by / 2); go("mousemove", at[3] + by); go("mouseup", at[3] + by); await wait(400); is(`${edge}: dragged`, [gSennit.width, seen(more), document.activeElement == grip], [206, true, false]);
}

gSennit.divider.focus({ focusVisible: true }); await wait(200); { const s = getComputedStyle(gSennit.divider); is("with the keyboard it is a thin line", [s.backgroundClip, s.width, s.paddingLeft], ["content-box", "8px", `${(8 - parseFloat(s.getPropertyValue("--sennit-focus-width"))) / 2}px`]); } await picture("address-column-grip"); document.activeElement.blur();

// The star comes with the pointer
await layout({ edge: "left", address: "column", width: 248 }, 1280, 800);
is("no star at rest", seen(star), false);
const bar = document.getElementById("nav-bar"); InspectorUtils.addPseudoClassLock(bar, ":hover"); await wait(200);
is("a star under the pointer", seen(star), true); is("and a way to copy", seen(document.getElementById("sennit-copy-address")), true); await click(document.getElementById("sennit-copy-address")); is("which copies all of it", [await navigator.clipboard.readText(), document.documentElement.hasAttribute("sennit-seek") || gURLBar.focused, document.getElementById("sennit-message").textContent.startsWith("Copied the address")], [long, false, true]);
is("the star on the line of the close buttons", Math.abs(box(star).x + box(star).width / 2 - (box(tab.querySelector(".tab-close-button")).x + box(tab.querySelector(".tab-close-button")).width / 2)) < 0.6, true); await picture("address-column-hover");
InspectorUtils.removePseudoClassLock(bar, ":hover"); await wait(200);

// A click widens it where it stands, on both sides, and neither its icon nor its words move
for (const edge of ["right", "left"]) {
  await layout({ edge, address: "column", width: 248 }, 1280, 800); const text = document.querySelector("#urlbar .urlbar-input"), shield = document.getElementById("trust-icon");
  const at = () => [text, shield].map(e => [edge == "left" ? box(e).x : 0, box(e).y + box(e).height / 2]), rest = at(), old = box(gURLBar);
  await click(field); const now = box(gURLBar); is(`${edge}: nothing in it moves`, at(), rest);
  is(`${edge}: it grows over the page`, [now.width, now.height, edge == "left" ? now.x == old.x : now.right == old.right, getComputedStyle(gURLBar, "::backdrop").opacity], [640, 40, true, "0"]); await picture(`address-column-click-${edge}`);
  gURLBar.inputField.setUserInput("read"); await wait(600); const head = q => box([...gURLBar.querySelectorAll(q)].find(e => e.checkVisibility())).x; is(`${edge}: the list stands on the same lines`, [head(".urlbarView-favicon"), head(".urlbarView-title")], [now.x + 8, now.x + 32]); const plate = box([...gURLBar.querySelectorAll(".urlbarView-row-inner")].find(e => e.checkVisibility())); is(`${edge}: and has the same room on both sides`, plate.x - now.x, now.right - plate.right); is(`${edge}: typed words too`, head(".urlbar-input"), now.x + 32);
  is(`${edge}: typing does not move it`, [box(gURLBar).x, box(gURLBar).y], [now.x, now.y]); await picture(`address-column-typed-${edge}`);
  gURLBar.handleRevert(); await A.leave(new Event("x", { cancelable: true })); await wait(300);
}

// All of it with a click
await click(field);
is("a click opens the whole address", [document.documentElement.hasAttribute("sennit-seek"), field.value, field.selectionStart, field.selectionEnd], [true, long, 0, long.length]); await picture("address-column-open");
await A.leave(new Event("x", { cancelable: true })); await wait(300);
is("and the site is back", field.value, "http://127.0.0.1:8765");
await layout({ edge: "left", address: "column", floating: "never" }, 1280, 800);
await click(field); is("edited in place it is whole too", [field.value, gBrowser.userTypedValue], [long, null]);
gBrowser.selectedBrowser.focus(); await wait(300); is("and short again", field.value, "http://127.0.0.1:8765");
field.focus(); field.setUserInput("garden notes"); gBrowser.selectedBrowser.focus(); await wait(300); is("typed words stay", field.value, "garden notes"); gURLBar.handleRevert(); await wait(200);
is("Escape brings the site back", field.value, "http://127.0.0.1:8765");
await layout({ edge: "left", address: "bar" }, 1280, 800); is("a bar on top shows all of it", field.value, long);
await layout({ edge: "left", address: "column" }, 1280, 800); is("and the column the site", field.value, "http://127.0.0.1:8765");

// Without "www.", with a name that is too long, and in a container
const put = async spec => { gURLBar.setURI({ uri: Services.io.newURI(spec) }); await wait(300); };
await put("https://www.example.org/letters/2026?page=3"); is("no www.", [field.value, gURLBar.untrimmedValue], ["example.org", "https://www.example.org/letters/2026?page=3"]);
field.dispatchEvent(new MouseEvent("mouseenter")); is("resting on it says all of it", field.title, "https://www.example.org/letters/2026?page=3"); await picture("address-column-www");
const wide = "www.letters-from-the-library-of-invented-papers.example.org"; await put(`https://${wide}/a`);
is("a long name shows its end", [field.value, field.scrollLeft > 0, field.scrollLeft == field.scrollLeftMax, gURLBar.getAttribute("textoverflow")], [wide.slice(4), true, true, "left"]); await picture("address-column-long");
gURLBar.setURI(); await wait(200); is("back to the page", field.value, "http://127.0.0.1:8765");
const id = ChromeUtils.importESModule("resource:///modules/sennit/Containers.sys.mjs").Containers.save(null, { name: "University", icon: "school", color: "violet" });
const away = () => window.synthesizeMouseEvent("mousemove", 800, 500, { inputSource: MouseEvent.MOZ_SOURCE_MOUSE }, { isDOMEventSynthesized: false }); away(); const other = gBrowser.addTrustedTab(url("Letters"), { userContextId: id }); gBrowser.selectedTab = other; await until("it opens", () => other.label == "Letters"); await wait(500);
is("the container stays visible", seen(document.getElementById("userContext-icons")), true);
{ const mark = box(document.querySelector("#sennit-login")), cross = box(other.querySelector(".tab-close-button")); is("its mark stands above the close buttons", Math.abs(mark.x + mark.width / 2 - cross.x - cross.width / 2) < 0.6, true); } await picture("address-column-container");
BrowserCommands.home(); await wait(600); is("the hint fits", [field.placeholder, field.scrollWidth <= field.clientWidth], ["Search or enter address", true]); await picture("address-column-home");
{ const engine = gURLBar.querySelector(".searchmode-switcher").shadowRoot.querySelector("img"), icon = gBrowser.visibleTabs[0].querySelector(".tab-icon-image"); is("and the engine above the icons", Math.abs(box(engine).x + box(engine).width / 2 - box(icon).x - box(icon).width / 2) < 0.6, true);
  const start = parseFloat(getComputedStyle(field).paddingInlineStart) + box(field).left; is("at Home the words begin there too", Math.abs(start - text(gBrowser.visibleTabs[0].querySelector(".tab-label")).left) < 0.6, true); }
