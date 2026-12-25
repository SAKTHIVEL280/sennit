// Owner's rule of 25 December 2026: outside Edit Home no card can be changed, and the way into it is always in view.
await until("Spaces are ready", () => S.row);
const home = gSennit.home, { element } = home, $ = q => element.querySelector(q);
const mouse = (type, x, y, more = {}) => window.synthesizeMouseEvent(type, x, y, { button: 0, clickCount: 1, inputSource: MouseEvent.MOZ_SOURCE_MOUSE, ...more }, { isDOMEventSynthesized: false });
const box = e => e.getBoundingClientRect(), saved = () => JSON.stringify(Spaces.data.home.cards), kept = saved();
await layout({ edge: "left" }, 1280, 900);
if (element.hidden) { BrowserCommands.home(); await wait(400); }

const card = $(".card"), { right, bottom, left, top } = box(card);
is("no corner can be seen", [...element.querySelectorAll(".size")].some(e => e.checkVisibility()), false);
mouse("mousemove", right - 1, bottom - 1); mouse("mousedown", right - 1, bottom - 1); mouse("mousemove", right + 90, bottom + 90); mouse("mousemove", right + 160, bottom + 120); mouse("mouseup", right + 160, bottom + 120); await wait(300);
is("dragging a corner changes nothing", [saved(), !!home.draft], [kept, false]);
mouse("contextmenu", left + 20, top + 12, { button: 2 }); await wait(300);
is("a right click neither", $(":popover-open"), null);

const button = home.editButton, words = () => button.querySelector("span").checkVisibility();
is("with room for all of Home the button has its words", [words(), box(button).bottom <= innerHeight], [true, true]);
await picture("home-room");
for (const [name, width, height] of [["low", 1280, 480], ["small", 760, 480]]) {
  await layout({ edge: "left" }, width, height); home.scroller.scrollTop = 0; await wait(300);
  const at = box(button), cards = [...element.querySelectorAll(".card")].map(box);
  is(`${name}: only its icon stays, at the lower left`, [words(), at.bottom <= innerHeight, Math.round(at.width) == Math.round(at.height), at.left - box(home.scroller).left < 20, button.title], [false, true, true, true, "Edit Home"]);
  is(`${name}: it can be clicked`, button.contains(document.elementFromPoint((at.left + at.right) / 2, (at.top + at.bottom) / 2)), true);
  if (name == "low") is(`${name}: it covers no card`, cards.some(c => at.left < c.right && c.left < at.right && at.top < c.bottom && c.top < at.bottom), false);
  await picture(`home-${name}`);
  home.scroller.scrollTop = 9999; await wait(300);
  is(`${name}: at the end it has its words again`, [words(), box(button).bottom <= innerHeight], [true, true]); await picture(`home-${name}-end`);
}
await layout({ edge: "left" }, 1280, 600); home.scroller.scrollTop = 0; await wait(200); button.click(); await wait(300);
const close = box($('[aria-label="Close Edit Home"]'));
is("the way out stays in view", [button.textContent, close.height > 0 && close.top >= 0 && close.bottom <= innerHeight], ["Finish editing", true]);
is("nothing shows through it", getComputedStyle(button).backgroundColor.startsWith("rgb("), true);
is("and now the corners are there", [...element.querySelectorAll(".size")].every(e => e.checkVisibility()), true); await picture("home-editing-low");
