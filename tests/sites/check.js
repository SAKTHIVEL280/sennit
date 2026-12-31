// DLY-04. Runs in the window of Sennit and of plain Firefox with ONE, a line of sites.json. Returns what was seen, and run.py compares the two.
const [done] = arguments;
const wait = time => new Promise(r => setTimeout(r, time));
/** Runs in the page, with WORKS from sites.json written into it, because many pages forbid code made from text. It answers with words and numbers only, never with content of the page. */
function look() {
  const q = s => document.querySelector(s), all = s => [...document.querySelectorAll(s)], text = document.body?.innerText ?? "", says = words => words.test(text);
  let works_;
  try { works_ = !!(WORKS); } catch (e) { works_ = false; }
  return { works: works_, refused: /(unsupported browser|browser (is not|isn.t|is no longer) (fully )?supported|(update|upgrade) your browser|(doesn.t|does not) support your browser|switch to (a different|another|a supported) browser)/i.test(text), robot: /(are you a robot|not a robot|unusual traffic|verify you are human|just a moment)/i.test(text + document.title), error: document.documentURI.startsWith("about:") ? document.documentURI.slice(0, 40) : "" };
}
const protectedVideo = async () => {
  const config = [{ initDataTypes: ["cenc"], videoCapabilities: [{ contentType: 'video/mp4; codecs="avc1.42E01E"', robustness: "SW_SECURE_CRYPTO" }] }], say = async system => { try { const access = await navigator.requestMediaKeySystemAccess(system, config), keys = await access.createMediaKeys(); return `works, ${keys ? "keys made" : "no keys"}`; } catch (e) { return `${e.name}: ${e.message}`.slice(0, 120); } };
  return say("com.widevine.alpha");
};
(async () => {
  const saw = {}, tab = gBrowser.addTrustedTab(ONE.url), browser = tab.linkedBrowser; gBrowser.selectedTab = tab; if (ONE.mute) tab.toggleMuteAudio();
  const ask = async code => {  return new Promise(answer => { const name = `answer-${Math.random()}`, { messageManager: mm } = browser, end = setTimeout(() => answer(null), 60000); mm.addMessageListener(name, function hear({ data }) { mm.removeMessageListener(name, hear); clearTimeout(end); answer(data); }); mm.loadFrameScript(`data:,(async () => { let r; try { const box = new Cu.Sandbox(content, { sandboxPrototype: content, sameZoneAs: content, wantXrays: false }); r = await Cu.evalInSandbox(${encodeURIComponent(JSON.stringify(`(async () => JSON.stringify(await (${code})()))()`))}, box); } catch (e) { r = JSON.stringify({ failed: String(e).slice(0, 200) }); } sendAsyncMessage(${JSON.stringify(name)}, r); })()`, false); }).then(r => r && JSON.parse(r)); };
  const start = Date.now(); let last = null; for (; Date.now() - start < 45000; await wait(1500)) { if (browser.currentURI.spec == "about:blank") continue; last = await ask(look.toString().replace("WORKS", () => ONE.works)); if (last?.works || last?.error) break; }
  Object.assign(saw, last ?? { works: false, failed: "no answer" });
  if (ONE.drm) { saw.widevine = await ask(protectedVideo); if (!/^works/.test(saw.widevine)) { Services.prefs.setBoolPref("media.eme.enabled", true); for (let i = 0; i < 12 && !/^works/.test(saw.widevine); i++) { await wait(5000); saw.widevine = await ask(protectedVideo); } saw.widevine += " (after turning protected content on)"; } }
  await wait(2500); if (ONE.pictures) { const box = browser.getBoundingClientRect(), image = await browser.browsingContext.currentWindowGlobal.drawSnapshot(new DOMRect(0, 0, box.width, box.height), 0.6, "white", false).catch(() => null); if (image) { const c = new OffscreenCanvas(image.width, image.height); c.getContext("2d").drawImage(image, 0, 0); await IOUtils.write(ONE.pictures, new Uint8Array(await (await c.convertToBlob()).arrayBuffer())); } }
  gBrowser.removeTab(tab, { skipPermitUnload: true }); done(JSON.stringify(saw));
})().catch(e => done(JSON.stringify({ works: false, failed: String(e).slice(0, 300) })));
