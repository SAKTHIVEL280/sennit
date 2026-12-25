// Only web pages stay out of the look of a Space (docs/customization.md): the browser's own pages carry its blend and pattern too.
await layout({ edge: "left" }, 1280, 800);
const theme = async look => { Spaces.change(data => (data.spaces[0].theme = look)); await wait(900); };
const blend = { colors: ["#e0a100", "#b3261e"], strength: 60, pattern: "dots" };
for (const [name, address] of [["settings", "about:preferences#sennitLook"], ["engine", "about:preferences#privacy"], ["extensions", "about:addons"], ["downloads", "about:downloads"]]) {
  await theme({}); const tab = (gBrowser.selectedTab = gBrowser.addTrustedTab(address)); await wait(2500); const inside = () => tab.linkedBrowser.contentWindow, image = () => inside().getComputedStyle(inside().document.documentElement).backgroundImage;
  const drawn = (win, element) => { const s = win.getComputedStyle(element); return [s.backgroundSize.split(",").length, s.backgroundSize.startsWith("auto"), s.backgroundAttachment.split(",")[0], s.backgroundColor]; };
  is(`${name}: one color has no picture`, image(), "none");
  for (const look of ["light", "dark"]) {
    await theme({ ...blend, look }); is(`${name} ${look}: the blend and the pattern are there`, [/linear-gradient/.test(image()), /url\(/.test(image())], [true, true]);
    const parts = [inside().document.documentElement, ...inside().document.querySelectorAll("#search-container, .sticky-container, .main-search, .main-heading, .sticky-header")].filter(part => part.getClientRects().length);
    for (const part of parts) { is(`${name} ${look}: ${part.id || part.className || "page"} draws the same ground as the window`, drawn(inside(), part), drawn(window, document.getElementById("nav-bar"))); }
    await picture(`own-${name}-${look}`);
  }
  gBrowser.removeTab(tab);
}

// A page that scrolls as a whole: the strip under its scrollbar has the color of the ground, not white
for (const [name, address] of [["whole", "about:support"], ["inner", "about:preferences#sennitLook"]]) {
  await theme(blend); const tab = (gBrowser.selectedTab = gBrowser.addTrustedTab(address)); await wait(2500); await picture(`own-bar-${name}`);
  const shot = await window.browsingContext.currentWindowGlobal.drawSnapshot(new DOMRect(innerWidth - 40, innerHeight - 60, 32, 40), 1, "white"), pen = new OffscreenCanvas(shot.width, shot.height).getContext("2d"); pen.drawImage(shot, 0, 0);
  const all = pen.getImageData(0, 0, shot.width, shot.height).data; let light = 0; for (let i = 0; i < all.length; i += 4) light += all[i + 2] > 200; // The blend is far from it here.
  is(`${name}: no light strip under the scrollbar`, light, 0); gBrowser.removeTab(tab);
}
await theme({});
