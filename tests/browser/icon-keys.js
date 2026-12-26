// SPC-11: the collection of icons by keyboard. It is one stop for Tab, and the arrow keys go through it as it stands.
const key = name => document.activeElement.dispatchEvent(new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true }));
await layout({ edge: "left" }, 1280, 800); S.openForm(); await wait(400);
const change = [...document.querySelectorAll(".sennit-button")].find(b => b.textContent == "Change icon"); change.click(); await wait(300);
const box = document.querySelector(".sennit-icons"), find = box.querySelector("input"), all = () => [...box.querySelectorAll(".grid button")], at = () => all().indexOf(document.activeElement);
const stops = () => all().filter(b => b.tabIndex == 0).length, place = b => { const r = b.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top)]; };
is("the search has the cursor", document.activeElement == find, true); is("there are many icons", all().length > 100, true); is("and one stop for Tab, the chosen one", [stops(), all().find(b => b.tabIndex == 0)?.ariaPressed], [1, "true"]);
key("ArrowDown"); is("Down leads into them", at() >= 0, true); all()[0].focus();
key("ArrowRight"); key("ArrowRight"); is("Right goes on", at(), 2); is("the stop goes along", [stops(), all()[2].tabIndex], [1, 0]); key("ArrowLeft"); is("Left goes back", at(), 1);
{ const [x, y] = place(document.activeElement); key("ArrowDown"); const [x2, y2] = place(document.activeElement); is("Down is the one below", [Math.abs(x2 - x) < 5, y2 > y], [true, true]); key("ArrowUp"); is("Up is the way back", at(), 1); }
key("ArrowUp"); is("above the first row is the search", document.activeElement == find, true);
all().at(-1).focus(); key("ArrowRight"); key("ArrowDown"); is("the last one is the end", at(), all().length - 1);
for (let i = 0; i < 80 && document.activeElement != find; i++) key("ArrowUp"); is("Up reaches the search from the very end", document.activeElement == find, true);
find.value = "plant"; find.dispatchEvent(new Event("input", { bubbles: true })); await wait(200); is("found ones have a stop too", stops(), 1); key("ArrowDown"); key("ArrowRight"); await wait(100); await picture("keys"); const name = document.activeElement.title; document.activeElement.click(); is("and can be chosen", [box.hidden, document.activeElement == change, !!name], [true, true, true]);
// The name of a new container keeps its distance.
const fresh = [...document.querySelectorAll(".sennit-choice")].find(l => l.textContent.includes("New container")); fresh.querySelector("input").click(); await wait(300);
const label = document.querySelector('label[for="sennit-container-name"]'), names = document.querySelector('label[for="sennit-name"]');
is("room above the name of a container", Math.round(label.getBoundingClientRect().top - fresh.getBoundingClientRect().bottom) >= 8, true); await picture("container"); S.closeForm();
