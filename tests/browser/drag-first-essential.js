// SPC-05: while there are no Essentials, dragging the first one shows its area, which covers no words.
const labels = () => gBrowser.visibleTabs.map(t => t.label), box = e => e.getBoundingClientRect(), middle = e => [box(e).x + box(e).width / 2, box(e).y + box(e).height / 2];
const strip = gBrowser.tabContainer, mark = () => document.getElementById("sennit-drop-place"), essentials = () => gBrowser.visibleTabs.filter(t => t.pinned).map(t => t.label);
/** A whole drag through Firefox's own code: dragstart on the tab, dragover on the way, and drop. */
const drag = async (tab, [x, y], { drop = true, name } = {}) => {
  const dataTransfer = new DataTransfer(), [x0, y0] = middle(tab);
  const send = (type, on, x, y) => on.dispatchEvent(new DragEvent(type, { bubbles: true, cancelable: true, composed: true, dataTransfer, clientX: x, clientY: y, screenX: x + window.mozInnerScreenX, screenY: y + window.mozInnerScreenY }));
  const at = (x, y) => document.elementsFromPoint(x, y).find(e => e != tab && !tab.contains(e) && strip.contains(e)) ?? strip;
  window.dispatchEvent(new MouseEvent("mousedown", { screenX: x0, screenY: y0 })); send("dragstart", tab, x0, y0);
  for (let n = 1; n <= 8; n++) { const [px, py] = [x0 + (x - x0) * n / 8, y0 + (y - y0) * n / 8]; send("dragover", at(px, py), px, py); await wait(40); }
  for (let n = 0; n < 12; n++) { send("dragover", at(x, y), x, y); await wait(100); } if (name) await picture(name);
  const shown = { line: mark() && !mark().hidden ? box(mark()) : null, words: document.getElementById("sennit-drag").textContent };
  if (drop) send("drop", at(x, y), x, y); else send("dragleave", strip, -9, -9);
  const moves = []; for (let n = 0; n < 4; n++) { await new Promise(requestAnimationFrame); moves.push(...tab.getAnimations().map(a => a.effect.getKeyframes()[0].transform)); }
  send("dragend", tab, x, y); await wait(500); return { ...shown, moves: moves.filter(Boolean) };
};

for (const edge of ["left", "top"]) {
  await layout({ edge }, 1280, 800); const tabs = {}; for (const name of ["Ash", "Beech", "Cedar", "Date"]) tabs[name] = await open(name); gBrowser.selectedTab = tabs.Date; await wait(300);
  const goal = edge == "left" ? [middle(tabs.Ash)[0], box(S.name).y + 4] : [box(tabs.Ash).x + 2, middle(tabs.Ash)[1]];
  const done = drag(tabs.Date, goal, { name: `first-essential-${edge}` }); await wait(1350); const area = document.getElementById("pinned-drop-indicator"), words = document.getElementById("pinned-drop-indicator-text");
  const over = [S.name, S.button, ...gBrowser.visibleTabs.filter(t => t != tabs.Date)].filter(e => e?.checkVisibility()).filter(e => { const a = box(area), b = box(e); return area.checkVisibility() && a.top < b.bottom - 1 && b.top < a.bottom - 1 && a.left < b.right - 1 && b.left < a.right - 1; }).map(e => e.id || e.label);
  const here = box(area), dashed = document.querySelectorAll(".sennit-drop")[1], place = edge == "left" ? S.name : S.button; is(`${edge}: the frame around the place for pins moved along`, [Math.round(box(dashed).x - (edge == "left" ? 8 : box(place).x)), Math.round(box(dashed).y - box(place).y)], [0, 0]);
  is(`${edge}: said once`, [words.checkVisibility(), !document.getElementById("sennit-drag").hidden], edge == "left" ? [true, false] : [false, true]); is(`${edge}: the dragged row does not cover it`, getComputedStyle(tabs.Date).opacity, "0");
  is(`${edge}: the area covers nothing`, over, []); if (edge == "left") is(`${edge}: its words are inside it`, box(words).top >= box(area).top && box(words).bottom <= box(area).bottom, true);
  is(`${edge}: no line through it`, (await done).line, null); is(`${edge}: it becomes the first one`, essentials(), ["Date"]); { const now = box(tabs.Date.querySelector(".tab-background")); is(`${edge}: it stands where the area was`, [now.x, now.y, now.width, now.height].map(Math.round), [here.x, here.y, here.width, here.height].map(Math.round)); } await picture(`first-essential-after-${edge}`);
  for (const tab of Object.values(tabs)) { if (tab.pinned) gBrowser.unpinTab(tab); gBrowser.removeTab(tab); } await wait(400);
}
