// The worst names and numbers a person could really have. Look at the pictures too.
const { ContextualIdentityService: C } = ChromeUtils.importESModule("resource://gre/modules/ContextualIdentityService.sys.mjs");
const { SpaceRules } = ChromeUtils.importESModule("resource:///modules/sennit/SpaceRules.sys.mjs");
const boxes = ["Rechtsanwaltskanzlei Wiśniewska-Kowalczyk und Partner", "北京大学图书馆", "Jo"].map(n => C.create(n, "fingerprint", "toolbar").userContextId);
const names = ["Donaudampfschifffahrtsgesellschaftskapitänswitwe", "X", "عمل المكتب والمراجعات الشهرية", "🧪 Lab", "Bartholomew Fitzgerald, Northwind Industries, quarterly reports", "ภาษาไทยที่สูงมาก", "<b>Bold</b> & Co."];
for (let i = 0; i < 39; i++) {
  S.create({ name: names[i] ?? `Client ${i}`, icon: ["school", "receipt", "plant-2", "home"][i % 4], color: SpaceRules.COLORS[i % 7], container: [0, ...boxes][i % 4] });
}
for (const name of ["Donaudampfschifffahrtsgesellschaftskapitänswitwe-Rente-Antragsformular", "x", "مراجعة الميزانية السنوية للمكتب الرئيسي", "(1,284) Inbox"]) {
  gBrowser.selectedTab = await open(name);
}
document.getElementById("sennit-message")?.remove();
const long = Spaces.all.find(s => s.name.startsWith("Bartholomew"));
const inside = (what, element, frame) => {
  const [a, b] = [element, frame].map(e => e.getBoundingClientRect());
  is(what, a.width > 0 && a.left >= b.left - 0.5 && a.right <= b.right + 0.5, true);
};
const column = document.getElementById("sidebar-container");
for (const [name, settings] of [["narrow", { edge: "left", width: 200 }], ["wide", { edge: "left", width: 360 }], ["right", { edge: "right" }]]) {
  await layout(settings, 900, 600);
  for (const space of [long, Spaces.all.at(-1)]) {
    S.switchTo(space); await wait(200);
    inside(`${name}: name of the Space`, S.name.firstElementChild, column);
    inside(`${name}: its icon is in view`, S.dock.querySelector(".on"), S.dock);
  }
  is(`${name}: each icon is at least 24 pixels`, [...S.dock.children].every(b => b.getBoundingClientRect().width >= 24), true);
  is(`${name}: the list of all Spaces is offered`, S.more.hidden, false);
  inside(`${name}: menu button`, document.getElementById("PanelUI-menu-button"), document.getElementById("nav-bar"));
  is(`${name}: buttons do not overlap`, document.getElementById("unified-extensions-button").getBoundingClientRect().right <= document.getElementById("PanelUI-menu-button").getBoundingClientRect().left + 0.5, true);
  await picture(`worst-${name}`);
}
S.openList(S.more); await until("the list opens", () => S.popup.state == "open");
is("the list has every Space", S.popup.querySelectorAll("[type=radio]").length, 40);
S.popup.hidePopup();
await layout({ edge: "left" }, 640, 700);
S.openForm(long); await wait(300);
is("the form fits a narrow window", S.sheet.scrollWidth - S.sheet.clientWidth, 0);
await picture("worst-form");
S.closeForm();
await S.delete(long); await wait(300);
inside("a long message", document.getElementById("sennit-message"), document.getElementById("tabbrowser-tabbox"));
await picture("worst-message");
