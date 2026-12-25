// What a careful look at the window found on 25 December 2026: groups, split view, corners, touch and hover.
const box = e => { const r = (typeof e == "string" ? document.querySelector(e) : e).getBoundingClientRect(); return [r.x, r.y, r.width, r.height].map(n => Math.round(n * 10) / 10); };
const said = () => document.getElementById("sennit-message")?.querySelector("span").textContent;
const [a, b, c, d, e] = [await open("Reading"), await open("Desk"), await open("Notes"), await open("Orders"), await open("Letters")]; gBrowser.selectedTab = a;
await layout({ edge: "left" }, 1280, 800);

// Groups
const group = gBrowser.addTabGroup([b, c], { label: "Garden plan", color: "green" }), label = group.querySelector(".tab-group-label"); gBrowser.selectedTab = a; await wait(700);
const open_ = box(label), last = box(e); await picture("polish-group"); group.collapsed = true; await wait(700); const shut = box(label);
is("a closed group stays in its place", shut, open_); is("half a step below the last tab", Math.round(open_[1] - last[1] - last[3]), 18); is("without Firefox's outline", getComputedStyle(label).outlineColor, "rgba(0, 0, 0, 0)"); await picture("polish-group-shut");
is("its arrow has the color of the group", getComputedStyle(label).fill == getComputedStyle(label).color, false); group.collapsed = false; await wait(400);

// Split view
S.pin(e); S.pin(a); await wait(600); gBrowser.selectedTab = a; BrowserCommands.addTabSplitView();
const rows = await until("the page that asks for the second half", () => { const list = gBrowser.selectedBrowser.contentDocument?.querySelector("splitview-opentabs")?.shadowRoot?.querySelector("sidebar-tab-list")?.shadowRoot?.querySelectorAll("sidebar-tab-row"); return list?.length && [...list]; }); await wait(400); await picture("polish-choose");
const own = gBrowser.selectedBrowser.contentWindow; is("it has the window's color", own.getComputedStyle(own.document.documentElement).backgroundColor, getComputedStyle(document.getElementById("nav-bar")).backgroundColor); is("and no second background", own.getComputedStyle(own.document.documentElement).backgroundImage, "none");
rows.find(r => r.title == "Orders").shadowRoot.querySelector("a").click(); await until("both halves", () => d.splitview && d.splitview == a.splitview); await wait(500);
is("both halves have one height, also with a pin", box(a).slice(1, 2).concat(box(a)[3]), box(d).slice(1, 2).concat(box(d)[3])); is("one line for the pins, under both", [...document.querySelectorAll("[sennit-last-pin]")].map(x => x.localName), ["tab-split-view-wrapper"]); await picture("polish-split");
is("the chosen half has the color of a hovered row", getComputedStyle(a.splitview).backgroundColor, getComputedStyle(document.documentElement).getPropertyValue("--sennit-color-frame-hover").trim().replace(/^#(..)(..)(..)$/, (_, ...x) => `rgb(${x.slice(0, 3).map(v => parseInt(v, 16)).join(", ")})`).replace(/(\d) (?=\d)/g, "$1, "));
a.splitview.unsplitTabs(); await wait(500); const all = gBrowser.tabs.length; S.create({ name: "Study", icon: "book", color: "teal", container: 0 }); await wait(700); const only = await open("Alone"); gBrowser.selectedTab = only; await wait(500); const count = gBrowser.tabs.length; BrowserCommands.addTabSplitView(); await wait(500);
is("nothing to put beside it: no empty half and no stray tab", [!!only.splitview, gBrowser.tabs.length, said()], [false, count, "Open a page in a second tab first, then both can stand side by side"]);
S.switchTo(Spaces.all[0]); await wait(500); gBrowser.selectedTab = a;

// Corners, touch and the strip
const field = () => getComputedStyle(document.querySelector("#urlbar .urlbar-background")).borderRadius; const seen = [];
for (const corners of ["soft", "square", "round"]) { await layout({ edge: "left", corners }, 1280, 800); await wait(200); seen.push(field()); } is("corners change the address too", seen, ["14px", "3px", "20px"]);
await layout({ edge: "left", address: "column", spacing: "touch" }, 1280, 800); await wait(400);
is("no button is wider than its place", [...document.querySelectorAll("#nav-bar .toolbarbutton-1")].filter(x => x.checkVisibility()).filter(x => x.querySelector(".toolbarbutton-icon")?.getBoundingClientRect().width > x.getBoundingClientRect().width + 0.1).map(x => x.id), []); await picture("polish-touch");
await layout({ edge: "top" }, 1280, 800); await wait(400); const center = q => { const r = document.querySelector(q).getBoundingClientRect(); return r.y + r.height / 2; };
is("everything in the strip on one line", [center("#tabbrowser-tabs .sennit-ribbon"), center("#tabbrowser-tabs .sennit-tile")], [center(".tabbrowser-tab[selected] .tab-content"), center(".tabbrowser-tab[selected] .tab-content")]);

// A window that is not maximized: Windows takes the first 8 px for changing its size
await layout({ edge: "left", compact: true, hide: "bar" }, 1280, 800); await wait(500); if (window.windowState == window.STATE_NORMAL) is("the hidden bar comes before the very edge", [gSennit.edgeAt(600, 10), gSennit.edgeAt(600, 30)], ["bar", ""]);
await layout({}, 1280, 800);
