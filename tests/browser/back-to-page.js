// A click on the tab that is already selected leads back to its page, from every screen of Sennit that stands over it.
const mouse = (el, more = {}) => { const r = el.getBoundingClientRect(); for (const type of ["mousemove", "mousedown", "mouseup"]) window.synthesizeMouseEvent(type, r.x + r.width / 3, r.y + r.height / 2, { button: 0, clickCount: 1, inputSource: MouseEvent.MOZ_SOURCE_MOUSE, ...more }, { isDOMEventSynthesized: false }); };
const paper = await open("Sample sizes"); gBrowser.selectedTab = paper;
const screens = { "Your day": () => gSennit.day.open(), Bookmarks: () => gSennit.bookmarks.open(), "Your data": () => gSennit.data.open(), "New Space": () => S.openForm() };
for (const edge of ["left", "top"]) {
  await layout({ edge }, 1280, 800);
  for (const [name, show] of Object.entries(screens)) {
    await show(); await wait(300); is(`${edge}, ${name}: it is open over the page`, [!!S.sheet, gBrowser.selectedTab == paper], [true, true]);
    mouse(paper); await wait(300); is(`${edge}, ${name}: the click leads back`, [!!S.sheet, gBrowser.selectedTab == paper], [false, true]);
  }
}
// Words that were typed can be brought back, and other clicks change nothing
await S.openForm(); await wait(300); const field = document.getElementById("sennit-name"); field.value = "Thesis"; field.dispatchEvent(new Event("input", { bubbles: true })); mouse(paper); await wait(300);
is("typed words are kept", document.getElementById("sennit-message")?.textContent.includes("not saved"), true);
await gSennit.day.open(); await wait(300); mouse(paper, { button: 1 }); await wait(300); is("the middle button closes the tab, not the screen", paper.closing || !paper.isConnected, true);
