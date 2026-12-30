// The search of the settings: nothing found is a whole sentence, and clearing it leaves nothing behind.
await openPreferences("paneSennitTabs"); await wait(2500); const d = gBrowser.selectedBrowser.contentDocument, v = d.defaultView, field = d.getElementById("searchInput"), main = d.querySelector(".main-content");
const type = async text => { field.focus(); field.value = text; field.dispatchEvent(new v.Event("input", { bubbles: true })); await wait(1500); };
const pane = () => d.querySelector('.sennit-pane:not([hidden])'), top = () => Math.round(pane().getBoundingClientRect().top), over = () => [...d.getElementById("mainPrefPane").children].filter(e => e.checkVisibility() && e.getBoundingClientRect().height > 0).map(e => `${e.localName}#${e.id}.${e.className} ${Math.round(e.getBoundingClientRect().height)}`);
const before = [top(), over()]; await picture("search-before");
await type("zzzqqq"); await picture("search-none"); is("nothing found, in whole sentences", [[...d.querySelectorAll(".no-results-container > *")].filter(e => e.checkVisibility()).map(e => e.textContent.trim().replace(/[\u2068\u2069]/g, "")).join(" "), over().length], ["Sorry! There are no results in Settings for “zzzqqq”.", 2]);
await type(""); await picture("search-cleared"); is("cleared: as before", [top(), over()], before);
await type("compact"); is("found again", over().length > 0, true); await picture("search-compact"); await type(""); is("cleared again: as before", [top(), over()], before);
v.gotoPref("paneSennitLook"); await wait(500); is("another section too", over().length, before[1].length);
