// A page that asks for the full screen gets all of it, in every layout.
const script = `document.body.innerHTML = '<button style="position:fixed;inset:0;width:100%;height:100%">x</button>'; document.querySelector("button").onclick = () => document.body.requestFullscreen()`;
const tab = gBrowser.addTrustedTab(`${url("Film")}#${encodeURIComponent(script)}`);
await until("Film opens", () => tab.label == "Film");
gBrowser.selectedTab = tab;

const full = () => document.documentElement.hasAttribute("inDOMFullscreen");
const place = () => {
  const { x, y, width, height } = gBrowser.selectedBrowser.getBoundingClientRect();
  return [x, y, width, height];
};
for (const edge of ["left", "right", "top", "bottom"]) {
  for (const more of [{}, { compact: true }, { address: "column" }, { address: "column", bookmarks: true }, { address: "column", compact: true, bookmarks: true }, { hide: "titles", compact: true }, { bookmarks: true }]) {
    const name = JSON.stringify({ edge, ...more });
    await layout({ edge, ...more }, 1280, 800);
    const before = place();
    const [x, y] = [before[0] + before[2] / 2, before[1] + before[3] / 2];
    for (const type of ["mousedown", "mouseup"]) {
      window.synthesizeMouseEvent(type, x, y, { button: 0, clickCount: 1, inputSource: MouseEvent.MOZ_SOURCE_MOUSE }, { isDOMEventSynthesized: false });
    }
    await until(`${name} fills the screen`, full);
    await wait(400);
    is(name, place(), [0, 0, window.innerWidth, window.innerHeight]);
    FullScreen.exitDomFullScreen();
    await until(`${name} comes back`, () => !full());
    await wait(400);
    is(`${name} afterwards`, place(), before);
  }
}
