// What has no room in the column stands behind the ». Every button that can come there is a row like the others.
const CUI = CustomizableUI, before = CUI.getWidgetIdsInArea("nav-bar"), extra = ["print-button", "history-panelmenu", "zoom-controls", "edit-controls", "downloads-button", "find-button", "screenshot-button", "developer-button", "email-link-button", "logins-button", "fullscreen-button", "new-window-button"];
const page = await open("Reading"); gBrowser.selectedTab = page; for (const id of extra) CUI.addWidgetToArea(id, "nav-bar");
await layout({ edge: "left", address: "column", width: 200 }, 1280, 800); await wait(900);
const button = document.getElementById("nav-bar-overflow-button"), panel = document.getElementById("widget-overflow"); const show = async () => { button.click(); await until("the » opens", () => panel.state == "open"); await wait(600); };
gSennit.home.command(); await wait(400); await show();
const list = document.getElementById("widget-overflow-list"), all = [...panel.querySelectorAll(".toolbarbutton-1, #overflowMenu-customize-button")].filter(b => b.checkVisibility() && !b.closest(".toolbaritem-combined-buttons"));
const round = n => Math.round(n * 2) / 2, rows = all.map(b => { const r = b.getBoundingClientRect(), i = [...b.querySelectorAll(".toolbarbutton-icon")].find(x => x.checkVisibility())?.getBoundingClientRect(), t = b.querySelector(".toolbarbutton-text"), w = t && (() => { const g = document.createRange(); g.selectNodeContents(t); return g.getBoundingClientRect(); })(); return { id: b.id, height: round(r.height), icon: i && [round(i.width), round(i.height), round(i.x - r.x)], middle: i && round(i.y + i.height / 2 - r.y - r.height / 2), text: t && round(t.getBoundingClientRect().x - r.x) }; });
is("several are there, also Home", [rows.length > 5, rows.some(r => r.id == "home-button")], [true, true]);
is("one height, one icon, one line for the words", rows.filter(r => r.height != 32 || JSON.stringify(r.icon) != "[16,16,12]" || r.middle || r.text != 40), []);
const home = document.getElementById("home-button"), icon = home.querySelector(".toolbarbutton-icon"); is("the open Home colors its row, not a square behind its icon", [getComputedStyle(icon).backgroundColor, getComputedStyle(home).backgroundColor != "rgba(0, 0, 0, 0)"], ["rgba(0, 0, 0, 0)", true]);
panel.hidePopup(); await wait(300); CUI.reset(); await wait(500);
