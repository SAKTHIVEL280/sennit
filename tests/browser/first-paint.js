// A new window looks at its first paint as it does a moment later. Nothing of Firefox flashes up, and nothing jumps.
const parts = { back: "#back-button", address: "#urlbar", tabs: "#tabbrowser-tabs", space: ".sennit-space-button", menu: "#PanelUI-menu-button" };
const look = win => {
  const get = win.getComputedStyle.bind(win), one = q => [...win.document.querySelectorAll(q)].find(e => e.getBoundingClientRect().width);
  const place = q => { const r = one(q)?.getBoundingClientRect(); return r ? [r.left, r.top, r.width, r.height].map(Math.round).join() : "missing"; };
  return { ...Object.fromEntries(Object.entries(parts).map(([name, q]) => [name, place(q)])),
    strip: get(win.document.getElementById("navigator-toolbox")).backgroundColor, bar: get(win.document.getElementById("nav-bar")).backgroundColor,
    space_name: one(".sennit-space-button")?.textContent, tabs_color: get(win.document.getElementById("tabbrowser-tabs")).color };
};
const firstPaint = async (features = "") => {
  const opened = new Promise(done => Services.ww.registerNotification(function see(win, topic) {
    if (topic == "domwindowopened") { Services.ww.unregisterNotification(see); win.addEventListener("MozAfterPaint", () => done([win, look(win)]), { once: true }); }
  }));
  OpenBrowserWindow({ private: !!features });
  return opened;
};
const space = S.create({ name: "Thesis", icon: "school", color: "violet" }) ?? S.now;
Spaces.change(data => { const s = data.spaces.find(one => one.id == S.now.id), before = s.theme; s.theme = { colors: ["#7b3fa0", "#e0705a"], strength: 80 }; return () => (s.theme = before); });
for (const [name, saved] of Object.entries({ top: {}, bottom: { edge: "bottom" }, left: { edge: "left" }, right: { edge: "right" }, column: { edge: "left", address: "column" }, dense: { spacing: "dense" } })) {
  await layout(saved, 1280, 800); await wait(500);
  const [win, first] = await firstPaint(); await wait(1500); const later = look(win);
  for (const part of Object.keys(later)) { is(`${name}, ${part} at first paint`, first[part], later[part]); }
  if (name == "column") { const a = win.document.getElementById("urlbar").getBoundingClientRect(), c = win.document.getElementById("sidebar-container").getBoundingClientRect(); is("the address stands in the middle of the column", [a.left - c.left, c.right - a.right], [8, 8]); }
  await BrowserTestClose(win);
}
async function BrowserTestClose(win) { const gone = new Promise(done => win.addEventListener("unload", done, { once: true })); win.close(); await gone; await wait(200); }
