// DSN-02, LAY-05: every sign a tab can carry stands on the middle line of its tab and keeps clear of its title, in every layout.
const box = e => e.getBoundingClientRect(), middle = r => r.top + r.height / 2, tabs = [];
const SIGNS = { plain: {}, sound: { soundplaying: "true" }, muted: { muted: "true" }, blocked: { "activemedia-blocked": "true" }, camera: { sharing: "camera" }, floating: { pictureinpicture: "true", soundplaying: "true" }, loading: { busy: "true" }, crashed: { crashed: "true" }, changed: { titlechanged: "true", attention: "true" } };
for (const name of Object.keys(SIGNS)) tabs.push([name, await open(`${name[0].toUpperCase()}${name.slice(1)} and a long title for it`)]);
const LOOKS = { left: { edge: "left", address: "bar", width: 256 }, narrow: { edge: "left", address: "column", width: 200 }, icons: { edge: "left", address: "bar", compact: true, hide: "titles" }, top: { edge: "top", compact: false }, short: { edge: "top", compact: true, hide: "titles" } };
for (const [look, change] of Object.entries({ ...LOOKS, "icons, touch": { ...LOOKS.icons, spacing: "touch" }, "icons, dense": { ...LOOKS.icons, spacing: "dense" }, "left, touch": { ...LOOKS.left, spacing: "touch" }, "top, touch": { ...LOOKS.top, spacing: "touch" } })) {
  await layout({ compact: false, spacing: "comfortable", ...change }, 1280, 800); gBrowser.selectedTab = tabs[0][1]; await wait(500);
  for (const [name, tab] of tabs) for (const [key, value] of Object.entries(SIGNS[name])) tab.setAttribute(key, value);
  await wait(300);
  for (const [name, tab] of tabs) {
    const t = box(tab.querySelector(".tab-background")), at = `${look}, ${name}`;
    const parts = [...tab.querySelectorAll(".tab-throbber, .tab-icon-pending, .tab-icon-image, .tab-sharing-icon-overlay, .tab-icon-overlay, .tab-audio-button, .tab-note-icon, .tab-close-button, .tab-label-container")].filter(e => e.checkVisibility({ visibilityProperty: true, opacityProperty: true })).map(e => [e.className.split(" ")[0], box(e)]).filter(([, r]) => r.width && r.height).sort((a, b) => a[1].left - b[1].left);
    is(`${at}: inside its tab`, parts.filter(([, r]) => r.left < t.left - 0.5 || r.right > t.right + 0.5 || r.top < t.top - 0.5 || r.bottom > t.bottom + 0.5).map(([c, r]) => `${c} ${Math.round(r.left - t.left)}-${Math.round(r.right - t.left)} of ${Math.round(t.width)}`), []);
    is(`${at}: on the middle line`, parts.filter(([c, r]) => !/overlay/.test(c) && Math.abs(middle(r) - middle(t)) > 0.5).map(([c, r]) => `${c} ${Math.round((middle(r) - middle(t)) * 10) / 10}`), []);
    if (change.compact && change.edge == "left") is(`${at}: in the middle of its tab`, parts.filter(([c]) => /icon-image|throbber|pending/.test(c) || c == "tab-sharing-icon-overlay").map(([c, r]) => [c, (r.left + r.right - t.left - t.right) / 2]).filter(([, off]) => Math.abs(off) > 0.5).map(String), []);
    const row = parts.filter(([c]) => !/overlay|throbber|pending/.test(c));
    is(`${at}: nothing lies on another`, row.slice(1).map(([c, r], i) => [row[i][0], c, Math.round((r.left - row[i][1].right) * 10) / 10]).filter(([, , gap]) => gap < 0).map(String), []);
  }
  { // The dot is a background, so its place is worked out from the style.
    const tab = tabs.at(-1)[1], content = tab.querySelector(".tab-content"), c = box(content), [x, y] = [getComputedStyle(content).backgroundPositionX, getComputedStyle(content).backgroundPositionY];
    const dot = x.endsWith("%") ? c.left + ((c.width - 4) * parseFloat(x)) / 100 + 2 : c.left + parseFloat(x) + 2, icon = box(tab.querySelector(".tab-icon-image"));
    is(`${look}: the dot stands under the middle of the icon, ${dot} and ${icon.left + icon.width / 2}, ${x} ${y}`, Math.abs(dot - icon.left - icon.width / 2) <= 0.5, true);
  }
  if (!change.compact) { // The drawing on the button of the sound is 12 px wide in a box of 24.
    const tab = tabs[1][1], icon = box(tab.querySelector(".tab-icon-image")), sound = box(tab.querySelector(".tab-audio-button")), title = box(tab.querySelector(".tab-label-container"));
    is(`${look}: as much room before the speaker as after it, ${sound.left + 6 - icon.right} and ${title.left - sound.right + 6}`, Math.abs((sound.left + 6 - icon.right) - (title.left - sound.right + 6)) <= 1, true);
  }
  await wait(1200); await picture(`tab-signs-${look.replace(", ", "-")}`);
  for (const [name, tab] of tabs) for (const key of Object.keys(SIGNS[name])) tab.removeAttribute(key);
}
