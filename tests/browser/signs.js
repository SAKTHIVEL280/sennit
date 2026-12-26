// DSN-02, DLY-05: every sign Firefox can show in the address bar stands on its middle line and keeps clear of the next one, on top and in the column.
const by = id => document.getElementById(id), box = e => e.getBoundingClientRect(), middle = r => r.top + r.height / 2;
const { SitePermissions: P } = ChromeUtils.importESModule("resource:///modules/SitePermissions.sys.mjs");
by("remote-control-box").style.display = "none"; // Only a browser under test has this robot.
const field = () => by("urlbar"), browser = () => gBrowser.selectedBrowser, site = () => browser().contentPrincipal;
const hover = () => window.synthesizeMouseEvent("mousemove", box(field()).left + 60, middle(box(field())), { inputSource: MouseEvent.MOZ_SOURCE_MOUSE }, { isDOMEventSynthesized: false });
const allow = (names, state) => names.forEach(name => state ? P.setForPrincipal(site(), name, state, P.SCOPE_PERSISTENT) : P.removeFromPrincipal(site(), name));
const ALL = ["geo", "xr", "desktop-notification", "camera", "microphone", "screen", "persistent-storage", "popup", "canvas", "midi"];
const shown = (id, on) => { by(id).hidden = !on; };
let question;
const STATES = {
  "one blocked": [() => allow(["geo"], P.BLOCK), () => allow(["geo"])],
  "three blocked": [() => allow(["geo", "camera", "popup"], P.BLOCK), () => allow(["geo", "camera", "popup"])],
  "all blocked": [() => allow(ALL, P.BLOCK), () => allow(ALL)],
  "granted": [() => allow(["geo", "camera"], P.ALLOW), () => allow(["geo", "camera"])],
  "sharing": [() => gBrowser.updateBrowserSharing(browser(), { webRTC: { sharing: "camera", camera: true }, geo: true }), () => gBrowser.updateBrowserSharing(browser(), { webRTC: null, geo: false })],
  "a question": [() => { question = PopupNotifications.show(browser(), "seeds", "May this page know where you are?", "geo-notification-icon", { label: "Allow", accessKey: "A", callback() {} }, [], { dismissed: true }); }, () => PopupNotifications.remove(question)],
  "not secure": [() => { by("trust-icon-container").classList.replace("secure", "insecure"); }, () => { by("trust-icon-container").classList.replace("insecure", "secure"); }],
  "camera, and more blocked": [() => { allow(ALL.slice(4), P.BLOCK); gBrowser.updateBrowserSharing(browser(), { webRTC: { sharing: "camera", camera: true } }); }, () => { allow(ALL.slice(4)); gBrowser.updateBrowserSharing(browser(), { webRTC: null }); }],
  "page tools": [() => { shown("reader-mode-button", true); shown("picture-in-picture-button", true); FullZoom.enlarge(); }, async () => { shown("reader-mode-button", false); shown("picture-in-picture-button", false); await FullZoom.reset(); }],
  "searching bookmarks": [() => { gURLBar.focus(); gURLBar.searchMode = { source: 1, entry: "other" }; }, () => { gURLBar.searchMode = null; gURLBar.handleRevert(); gURLBar.blur(); }],
};
const id = ContextualIdentityService.create("Allotment club", "tree", "purple").userContextId;
for (const [name, change] of Object.entries({ top: { edge: "top" }, column: { edge: "left", address: "column", width: 256 }, narrow: { edge: "left", address: "column", width: 200 } })) {
  await layout(change, 1280, 800); const tab = await open("Ash", { userContextId: id }); gBrowser.selectedTab = tab; await wait(400);
  for (const [state, [on, off]] of Object.entries(STATES)) {
    await on(); hover(); await wait(600);
    const f = box(field()), line = middle(f);
    const parts = [...field().querySelectorAll("image, label, .urlbar-input, #sennit-login svg, .searchmode-switcher-title, .searchmode-switcher-close, .searchmode-switcher-dropmarker, #urlbar-search-mode-indicator-title, #urlbar-search-mode-indicator-close, #urlbar-zoom-button")]
      .filter(e => !e.closest(".urlbarView, .search-one-offs") && !e.parentNode.closest("#urlbar-zoom-button") && e.checkVisibility({ visibilityProperty: true })).map(e => { const r = box(e), c = getComputedStyle(e); return { id: e.closest("#sennit-login") ? "container" : e.id || e.dataset.permissionId || e.className, left: r.left + (e.localName == "image" ? parseFloat(c.paddingLeft) : 0), right: r.right - (e.localName == "image" ? parseFloat(c.paddingRight) : 0), top: r.top, bottom: r.bottom }; })
      .filter(p => p.right > p.left && p.top >= f.top - 2 && p.bottom <= f.bottom + 2).sort((a, b) => a.left - b.left);
    const at = `${name}, ${state}`;
    is(`${at}: on the middle line`, parts.filter(p => Math.abs((p.top + p.bottom) / 2 - line) > 0.5).map(p => `${p.id} ${(p.top + p.bottom) / 2 - line}`), []);
    is(`${at}: clear of the next one`, parts.slice(1).map((p, i) => [parts[i], p, Math.round((p.left - parts[i].right) * 10) / 10]).filter(([a, b, gap]) => gap < 4).map(([a, b, gap]) => `${a.id} to ${b.id} ${gap}`), []);
    if (name != "top" && state != "searching bookmarks") {
      is(`${at}: the site keeps its room`, box(gURLBar.inputField).width >= 72 && box(gURLBar.inputField).right <= f.right, true);
      is(`${at}: the container keeps its sign`, parts.some(p => p.id == "container"), true);
      if (/sharing|camera/.test(state)) is(`${at}: what is in use shows`, parts.some(p => p.id == "webrtc-sharing-icon"), true);
    }
    await picture(`signs-${name}-${state.replaceAll(" ", "-")}`);
    await off(); await wait(300);
  }
  gBrowser.removeTab(tab); await wait(200);
}
// The browser's own pages show their address in the column, not only the browser's name
await layout({ edge: "left", address: "column", width: 220 }, 1280, 800); const own = gBrowser.addTrustedTab("about:preferences"); gBrowser.selectedTab = own; await wait(1500);
{ const input = gURLBar.inputField, f = box(field()); is("about:preferences fits into the column", [input.scrollWidth <= input.clientWidth + 1, box(input).right <= f.right], [true, true]); await picture("signs-own"); }
