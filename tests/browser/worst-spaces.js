// The worst names and numbers a person could really have. For looking at pictures, and for the checks at the end.
for (let i = 0; i < 40 && !gSennit.spaces.row; i++) await wait(100);
const { ContextualIdentityService: C } = ChromeUtils.importESModule("resource://gre/modules/ContextualIdentityService.sys.mjs");
const { SpaceRules } = ChromeUtils.importESModule("resource:///modules/sennit/SpaceRules.sys.mjs");
const boxes = ["Rechtsanwaltskanzlei Wiśniewska-Kowalczyk und Partner", "北京大学图书馆", "Jo"].map(n => C.create(n, "fingerprint", "toolbar").userContextId);
const names = ["Donaudampfschifffahrtsgesellschaftskapitänswitwe", "X", "عمل المكتب والمراجعات الشهرية", "🧪 Lab", "Bartholomew Fitzgerald, Northwind Industries, quarterly reports", "ภาษาไทยที่สูงมาก", "<b>Bold</b> & Co."];
for (let i = 0; i < 39; i++) {
  gSennit.spaces.create({ name: names[i] ?? `Client ${i}`, icon: ["school", "receipt", "plant-2", "home"][i % 4], color: SpaceRules.COLORS[i % 7], container: [0, ...boxes][i % 4] });
}
const long = gSennit.spaces.now;
const page = n => `http://127.0.0.1:8765/${encodeURIComponent(n)}`;
for (const n of ["Donaudampfschifffahrtsgesellschaftskapitänswitwe-Rente-Antragsformular", "x", "مراجعة الميزانية السنوية للمكتب الرئيسي", "(1,284) Inbox"]) {
  gBrowser.selectedTab = gBrowser.addTrustedTab(page(n)); await wait(250);
}
await wait(500);
