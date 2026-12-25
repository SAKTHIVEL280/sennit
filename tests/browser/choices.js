// CUS-09, CUS-10: Essentials, the close button, the Home button, and light or dark for one Space.
// The sections of Sennit Settings, drawn in the window itself, so that a tab can stay in front. customize.js opens the real page.
let stop = null;
const section = async part => {
  stop?.(); document.getElementById("test-section")?.remove();
  const inside = gSennit.h("div", {}), box = gSennit.h("div", { id: "test-section", style: "position: fixed; inset: 0 0 auto auto; width: 0; height: 0; overflow: hidden" }, gSennit.undoButton(), inside);
  document.getElementById("tabbrowser-tabbox").append(box);
  stop = gSennit.keepDrawn(inside, () => gSennit.choices[part](window)); await wait(300);
};
const body = () => document.getElementById("test-section");
const pick = async (key, words) => {
  const one = [...body().querySelectorAll("label")].find(l => l.textContent.trim() == words && l.querySelector(`input[data-key^="${key}"]`));
  one ? one.querySelector("input").click() : bad.push(`no choice ${words} in ${key}`);
  await wait(300);
};
const undo = async () => { document.querySelector('#test-section [data-key="undo"]').click(); await wait(300); };
const css = (e, name) => getComputedStyle(e)[name], back = tab => tab.querySelector(".tab-background");

await layout({ edge: "left" }, 1280, 800);
const first = await open("Reading"), second = await open("Desk"), other = await open("Notes"); gBrowser.selectedTab = other; await wait(300);
gBrowser.pinTab(first); await wait(400);
await section("window");
const plain = css(back(first), "backgroundColor");
await pick("essentials", "Site color");
await until("the Essential takes the color of its site", () => css(back(first), "backgroundColor") != plain); await picture("site-color");
const site = css(back(first), "backgroundColor").match(/\d+/g).map(Number); is("teal, so less red than the others", site[0] < site[1] && site[0] < site[2], true);
const style = () => first.style.getPropertyValue("--sennit-site-frame"); window.browsingContext.forcedColorsOverride = "active"; await wait(500);
is("high contrast has no site colors", [matchMedia("(forced-colors: active)").matches, style()], [true, ""]); window.browsingContext.forcedColorsOverride = "none"; await until("they come back after it", () => style().startsWith("rgb(") && !style().includes("NaN"));
const old = gBrowser.getIcon(first); gBrowser.setIcon(first, "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Crect width='16' height='16' fill='white'/%3E%3C/svg%3E"); await wait(500);
const far = (a, b) => a.match(/\d+/g).slice(0, 3).reduce((sum, v, i) => sum + Math.abs(v - b.match(/\d+/g)[i]), 0), strip = css(document.getElementById("sidebar-container"), "backgroundColor");
is("a gray or white icon still leaves a tile to see", far(css(back(first), "backgroundColor"), strip) >= 20, true); gBrowser.setIcon(first, old); await wait(300);
await pick("essentials", "No fill"); is("no fill", css(back(first), "backgroundColor"), "rgba(0, 0, 0, 0)");
await undo(); await undo(); is("undo twice brings the gray back", css(back(first), "backgroundColor"), plain);

const label = first.querySelector(".tab-label-container"), seen = e => e.getBoundingClientRect().width > 4 && css(e, "display") != "none";
is("one Essential shows its icon only", seen(label), false);
await pick("names", "Show names of one or two Essentials"); is("and its name when asked", [seen(label), first.querySelector(".tab-label").textContent], [true, "Reading"]); await picture("names");
const [icon, name, box] = [first.querySelector(".tab-icon-image"), first.querySelector(".tab-label"), back(first)].map(e => e.getBoundingClientRect());
is("8 px beside its icon", Math.round(name.left - icon.right), 8); is("both in the middle", Math.abs(icon.left + name.right - box.left - box.right) <= 2, true);
first.label = "A very long name of a website that has no room here"; await wait(200); await picture("long-name");
is("a long name ends inside", label.getBoundingClientRect().right <= box.right - 7, true); first.label = "Reading";
gBrowser.pinTab(second); const third = await open("Third"); gBrowser.pinTab(third); await wait(400); is("three have no room for names", [first, second, third].map(t => seen(t.querySelector(".tab-label-container"))), [false, false, false]);
gBrowser.unpinTab(third); gBrowser.unpinTab(second); await wait(300); is("not when it is an ordinary tab again", seen(second.querySelector(".tab-label-container")), true); await undo();

const x = second.querySelector(".tab-close-button"), shut = () => css(x, "display") != "none" && css(x, "visibility") != "hidden";
is("the close button comes with the pointer", shut(), false);
for (const edge of ["left", "right", "top", "bottom"]) { await layout({ edge }, 1280, 800); await wait(300); await pick("close", "Always"); is(`${edge}: always there`, shut(), true); const r = x.getBoundingClientRect(), t = second.getBoundingClientRect(); is(`${edge}: inside its tab`, r.right <= t.right && r.left > t.left && Math.abs(r.top + r.bottom - t.top - t.bottom) <= 9, true); }
await picture("close"); await layout({ edge: "left" }, 1280, 800);

const home = () => !!document.getElementById("home-button")?.getBoundingClientRect().width;
is("the Home button is there", home(), true); const before = CustomizableUI.getPlacementOfWidget("home-button");
const reset = async () => { document.querySelector('#test-section [data-key="reset-layout"]').click(); await wait(400); };
CustomizableUI.removeWidgetFromArea("home-button"); await wait(300); await reset(); const ticked = () => document.querySelector('#test-section [data-key="home"]').checked; is("a reset brings it back", [home(), ticked()], [true, true]); await undo(); is("and Undo takes it away again", [home(), ticked()], [false, false]); CustomizableUI.addWidgetToArea("home-button", before.area, before.position); await layout({ edge: "left" }, 1280, 800);
await pick("home", "Home button"); is("and gone", home(), false); await undo(); is("back in its old place", [home(), CustomizableUI.getPlacementOfWidget("home-button")], [true, before]);

// Light or dark belongs to a Space: its window and its pages, and to no other Space.
await section("look");
const isDark = win => win.matchMedia("(prefers-color-scheme: dark)").matches;
const page = "data:text/html,<script>document.title = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'; matchMedia('(prefers-color-scheme: dark)').onchange = e => document.title = e.matches ? 'dark' : 'light'</script>";
const tab = gBrowser.addTrustedTab(page); gBrowser.selectedTab = tab; await until("the page is light at first", () => tab.label == "light");
const personal = S.now;
await pick("light", "Dark"); await wait(400);
is("the window is dark", isDark(window), true); await until("and so is the page", () => tab.label == "dark");
const frame = () => Math.max(...css(document.getElementById("nav-bar"), "backgroundColor").match(/\d+/g).map(Number)); is("and drawn dark", frame() < 90, true); await picture("dark");
const settings = gBrowser.addTrustedTab("about:preferences#sennitLook"); gBrowser.selectedTab = settings; await until("Settings opens", () => settings.linkedBrowser.contentDocument?.querySelector(".sennit-settings [data-key=light-dark]"));
is("Settings is dark and shows the choice", [isDark(settings.linkedBrowser.contentWindow), settings.linkedBrowser.contentDocument.querySelector("[data-key=light-dark]").checked], [true, true]);
S.create({ name: "Study", icon: "book", color: "teal", container: 0 }); await wait(800);
is("another Space follows Windows", [S.now.name, isDark(window), frame() > 200], ["Study", false, true]);
S.switchTo(personal); await wait(600); is("and back it is dark again", isDark(window), true);
const extra = OpenBrowserWindow(); await wait(2500); is("a second window in this Space is dark too", [extra.gSennit.spaces.now.id == personal.id, isDark(extra)], [true, true]); extra.close();
await section("look"); await pick("light", "Like Windows"); await wait(300); is("Like Windows ends it", isDark(window), false); await undo(); is("Undo brings it back", isDark(window), true);
document.querySelector('#test-section [data-key="edit-space"]').click(); await wait(400); is("name, icon and logins are one click away", [!!document.getElementById("sennit-sheet"), document.getElementById("sennit-name")?.value], [true, personal.name]);
await layout({}, 1280, 800);
