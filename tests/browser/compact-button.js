// LAY-02: one click beside the name of the Space hides the tabs, and one brings them back. Asked for on 27 December 2026.
const el = id => document.getElementById(id), r = e => e.getBoundingClientRect(), mid = e => [r(e).left + r(e).width / 2, r(e).top + r(e).height / 2].map(n => Math.round(n * 2) / 2), saved = () => gSennit.now.compact ?? JSON.parse(Services.prefs.getStringPref("sennit.layout")).compact ?? false;
const point = (x, y) => window.synthesizeMouseEvent("mousemove", x, y, { inputSource: MouseEvent.MOZ_SOURCE_MOUSE }, { isDOMEventSynthesized: false });
const click = async () => { const [x, y] = mid(el("sennit-compact")); is("nothing lies over it", document.elementFromPoint(x, y)?.id, "sennit-compact"); for (const type of ["mousemove", "mousedown", "mouseup"]) window.synthesizeMouseEvent(type, x, y, { button: 0, clickCount: 1, inputSource: MouseEvent.MOZ_SOURCE_MOUSE }, { isDOMEventSynthesized: false }); await wait(300); };
const said = () => [el("sennit-compact").getAttribute("aria-label"), el("sennit-compact").title];
const twice = words => [words, words], what = how => (how.address ? "the tabs" : "the tabs and the top bar");
gBrowser.selectedTab = await open("Oak"); const long = S.create({ name: "A Space whose name is far too long for the column it stands in", icon: "school", color: "leaf" });
for (const how of [{ edge: "left" }, { edge: "right" }, { edge: "left", address: "column" }, { edge: "right", address: "column" }, { edge: "left", width: 200, spacing: "dense" }, { edge: "left", spacing: "touch" }]) {
  const name = Object.values(how).join(" "); await layout(how, 1280, 800); const button = el("sennit-compact");
  is(`${name}: it can be seen`, button.checkVisibility(), true); is(`${name}: it says what it does`, said(), twice(`Hide ${what(how)}`));
  is(`${name}: as high as the name, so that nothing cuts its ring`, [r(button).top, r(button).height], [r(S.name).top, r(S.name).height]); is(`${name}: above the search, on the line of the name`, mid(button), [mid(document.querySelector(".sennit-find"))[0], mid(S.name)[1]]);
  // Its color under the pointer fills the same width as that of New Tab. It reached the edge of the window and touched this button.
  const ends = e => [r(e).left, r(e).right], word = r(S.name.querySelector("span")).left; is(`${name}: the name is as wide as New Tab`, ends(S.name), ends(el("tabs-newtab-button"))); is(`${name}: its word stands above the icon of New Tab`, word, r(el("tabs-newtab-button").querySelector(".toolbarbutton-icon")).left);
  InspectorUtils.addPseudoClassLock(S.name, ":hover"); await wait(200); if (!how.width) await picture(`space-name-${name.replaceAll(" ", "-")}`); InspectorUtils.clearPseudoClassLocks(S.name);
  S.switchTo(long); await wait(200); is(`${name}: a long name ends before it`, r(S.name.querySelector("span")).right <= r(button).left, true); if (!how.width) await picture(`compact-button-${name.replaceAll(" ", "-")}`); S.switchTo(Spaces.all[0]); await wait(300);
  is(`${name}: the first tab stands right below the name`, Math.round(r(gBrowser.visibleTabs.find(t => !t.pinned)).top - r(S.name).bottom) < 12, true);
  await click(); point(640, 500); await wait(900); is(`${name}: the tabs are hidden`, [saved(), r(S.name).right <= 0 || r(S.name).left >= innerWidth || !S.name.checkVisibility({ opacityProperty: true })], [true, true]);
  gSennit.show("tabs", true); await wait(500); is(`${name}: it says the way back`, said(), twice(`Always show ${what(how)}`)); await click(); is(`${name}: they stay again`, saved(), false); point(640, 500); await wait(700); is(`${name}: also without the pointer`, S.name.checkVisibility({ opacityProperty: true }) && r(S.name).left >= 0 && r(S.name).right <= innerWidth, true);
}
// Compact mode that hides only the titles leaves a rail, with the way back in it.
await layout({ edge: "left", compact: true, hide: "titles" }, 1280, 800); is("it says what comes back", said(), twice("Always show the tab titles")); is("in the rail", el("sennit-compact").checkVisibility(), true); is("in its middle", mid(el("sennit-compact"))[0], mid(gBrowser.selectedTab.querySelector(".tab-background"))[0]); await picture("compact-button-rail"); await click(); is("the titles are back", saved(), false);
for (const more of [{ edge: "right" }, { edge: "left", spacing: "touch" }, { edge: "left", spacing: "dense" }]) { await layout({ ...more, compact: true, hide: "titles" }, 1280, 800); const name = Object.values(more).join(" "); is(`${name}: in the middle of the rail`, mid(el("sennit-compact"))[0], mid(gBrowser.selectedTab.querySelector(".tab-background"))[0]); await picture(`compact-button-rail-${name.replaceAll(" ", "-")}`); }
// A small window makes a rail of its own. No button can widen that.
await layout({ edge: "left" }, 640, 700); is("not in the rail of a small window", el("sennit-compact").checkVisibility(), false);
await layout({ edge: "top" }, 1280, 800); is("not with tabs on top", el("sennit-compact").checkVisibility(), false);
await layout({ edge: "left", hide: "bar" }, 1280, 800); is("it says what is hidden here", said(), twice("Hide the top bar"));
