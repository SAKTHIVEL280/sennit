// The downloads page has Sennit's heading, width and rows, with and without downloads.
const { Downloads } = ChromeUtils.importESModule("resource://gre/modules/Downloads.sys.mjs");
await layout({}, 1280, 800); gBrowser.selectedTab = gBrowser.addTrustedTab("about:downloads"); await wait(1200);
const page = () => gBrowser.selectedBrowser.contentDocument, box = e => e.getBoundingClientRect();
const css = (e, name, part) => page().defaultView.getComputedStyle(e, part)[name];
is("the heading", [page().documentElement.title || page().documentElement.getAttribute("title"), css(page().documentElement, "content", "::before")], ["Downloads", "attr(title)"]); await picture("downloads-empty");
const list = await Downloads.getList(Downloads.ALL), made = [];
for (const [name, text] of [["Field notes 2026.pdf", "notes"], ["A very long name of a table with sample sizes, plots, seasons and everything else that anyone wanted to know about them.csv", "table"], ["x.zip", "x"]]) {
  const one = await Downloads.createDownload({ source: url(text), target: PathUtils.join(PathUtils.tempDir, `sennit-${made.length}-${name}`) }); await one.start(); await list.add(one); made.push(one);
}
await until("three downloads show", () => page().querySelectorAll("#downloadsListBox > richlistitem").length == 3); await wait(400); await picture("downloads");
const rows = [...page().querySelectorAll("#downloadsListBox > richlistitem")], width = page().documentElement.clientWidth;
const left = box(rows[0]).left, right = box(rows[0]).right;
is("720 px in the middle", [Math.round(right - left), Math.round(left - (width - right))], [720, 0]);
is("every row alike", new Set(rows.map(r => Math.round(box(r).height))).size, 1);
const icons = rows.map(r => box(r.querySelector(".downloadTypeIcon"))), buttons = rows.map(r => box(r.querySelector(".downloadButton .button-icon")));
is("8 px to the icon and to the button", [...icons.map(i => Math.round(i.left - left)), ...buttons.map(b => Math.round(right - b.right))].every(gap => gap == Math.round(icons[0].left - left)), true);
rows[1].click(); page().getElementById("downloadsListBox").focus(); await wait(200); is("the chosen row has no old Windows look", css(rows[1], "backgroundImage"), "none"); is("one focus ring, on the row", [css(page().getElementById("downloadsListBox"), "outlineWidth"), Math.round(parseFloat(css(rows[1], "outlineWidth")))], ["0px", 2]); await picture("downloads-chosen");
const root = page().documentElement; is("a file on its way has the Space's color", [page().defaultView.getComputedStyle(root).getPropertyValue("--download-progress-fill-color").trim()], [page().defaultView.getComputedStyle(root).getPropertyValue("--sennit-color-action").trim()]);
resizeTo(500, 600); await wait(500); is("a small window has room on both sides", [box(rows[0]).left, page().documentElement.clientWidth - box(rows[0]).right].every(gap => gap >= 16 && gap <= 24), true); await picture("downloads-small");
for (const one of made) { await list.remove(one); await IOUtils.remove(one.target.path); }
const pages = () => gBrowser.tabs.filter(t => t.linkedBrowser.currentURI.spec == "about:downloads").length;
resizeTo(1280, 800); gBrowser.selectedTab = await open("Oak"); BrowserCommands.downloadsUI(); await wait(600);
is("Ctrl+J goes back to the open page", [pages(), gBrowser.selectedBrowser.currentURI.spec], [1, "about:downloads"]);
