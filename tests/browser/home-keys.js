// DLY-07: with Home in front the blank page beneath it is out of reach. F6 goes to Home, which says its name, and Tab goes on to the first card.
const tip = Cc["@mozilla.org/text-input-processor;1"].createInstance(Ci.nsITextInputProcessor); tip.beginInputTransactionForTests(window);
const press = async (key, keyCode, shiftKey) => { const shift = new KeyboardEvent("", { key: "Shift", code: "ShiftLeft", keyCode: 16 }); shiftKey && tip.keydown(shift); const e = new KeyboardEvent("", { key, code: key, keyCode }); tip.keydown(e); tip.keyup(e); shiftKey && tip.keyup(shift); await wait(120); };
const at = () => document.activeElement, home = document.getElementById("sennit-home"), inPage = () => at() == gBrowser.selectedBrowser;
for (const how of [{ edge: "top", address: "bar" }, { edge: "left", address: "column" }]) {
  const name = how.address; await layout(how, 1280, 800); const page = await open("Ash"); BrowserCommands.openTab(); await until("Home", () => !home.hidden); await wait(500); const tab = gBrowser.selectedTab;
  is(`${name}: a new tab starts in the address`, gURLBar.focused, true); await press("F6", 117); is(`${name}: F6 goes to Home`, at() == home, true); is(`${name}: Home says its name`, [home.getAttribute("role"), home.getAttribute("aria-label")], ["region", "Home"]);
  await press("Tab", 9); is(`${name}: Tab goes to the first card`, at() != home && home.contains(at()), true); await press("Tab", 9, true); is(`${name}: and back out`, home.contains(at()) && at() != home, false); is(`${name}: never into the blank page`, inPage(), false);
  home.querySelector("input, textarea").focus(); await press("F6", 117); is(`${name}: F6 again goes to the address`, gURLBar.focused, true); await press("F6", 117, true); is(`${name}: Shift+F6 too`, at() == home, true);
  const seen = new Set(); for (let i = 0; i < 40; i++) { await press("Tab", 9); seen.add(at()); } is(`${name}: Tab never stops at it`, seen.has(gBrowser.selectedBrowser), false);
  // A page has the keyboard as before, and coming back to Home gives it to Home or the address, never to nothing.
  gBrowser.selectedTab = page; await wait(400); gBrowser.selectedBrowser.focus(); await wait(100); is(`${name}: a page takes the keyboard`, inPage(), true); gBrowser.selectedTab = tab; await wait(500); is(`${name}: coming back, the keyboard is somewhere`, gURLBar.focused || home.contains(at()), true); gBrowser.selectedTab = page; await wait(400); is(`${name}: and back in the page`, inPage(), true);
  gBrowser.removeTab(tab); gBrowser.removeTab(page); await wait(300);
}
