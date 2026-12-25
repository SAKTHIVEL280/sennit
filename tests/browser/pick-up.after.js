// After a restart Home shows the next step again, with its page.
await until("Spaces are ready", () => S.row);
if (!gSennit.home.isOpen) BrowserCommands.home();
const card = await until("the card is there", () => document.querySelector('#sennit-home .card[data-kind="next"] .statement') && document.querySelector('#sennit-home .card[data-kind="next"]'));
is("the words and the page are back together", [card?.querySelector(".statement").textContent, card?.querySelector(".source .cut").textContent], ["Ask Ines about plot 7", "Timetable"]); await picture("pick-up-after");
[...card.querySelectorAll("button")].find(b => b.textContent == "Open the page").click();
await until("the page opens", () => gBrowser.selectedTab.label == "Timetable");

// A new window shows its cards once, in their last places. Nothing jumps down when the next step arrives.
{
  const other = OpenBrowserWindow(), seen = new Set(), start = performance.now();
  while (performance.now() - start < 2500) { await new Promise(done => setTimeout(done, 4)); const grid = other.document?.querySelector("#sennit-home .cards"); if (grid?.children.length && other.getComputedStyle(grid).visibility == "visible") seen.add([...grid.children].map(c => `${c.dataset.kind} ${c.style.gridRowStart}`).join()); }
  is("one arrangement from the first moment", [seen.size, [...seen][0]?.startsWith("next 1")], [1, true]); other.close();
}
