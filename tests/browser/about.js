// DLY-10, ENG-07: About says which Sennit this is, so that a report about a fault can name it. Its lines begin at one edge.
const isOurs = Services.appinfo.name == "Sennit", said = isOurs ? Services.prefs.getStringPref("sennit.version") : "0.1.0 alpha 3 + 17 changes (f9b3c9b)";
if (!isOurs) Services.prefs.getDefaultBranch("").setStringPref("sennit.version", said); is("the form of a version", /^\d+\.\d+\.\d+( (alpha|beta) \d+)?( \+ \d+ changes?)? \([0-9a-f]{7,}\)$/.test(said), true);
Services.prefs.setBoolPref("app.update.disabledForTesting", false); openAboutDialog(); const about = await until("About is open", () => Services.wm.getMostRecentWindow("Browser:About")); await until("it is drawn", () => about.document.readyState == "complete" && about.document.getElementById("version").textContent); await wait(800);
const by = id => about.document.getElementById(id), seen = e => { const r = e.getBoundingClientRect(); return r.width * r.height > 0; };
is("Sennit's version", by("release").textContent.trim(), `Version ${said}`); is("nothing about help or feedback of Firefox", [seen(by("aboutDialogHelpLink")), seen(by("submit-feedback")), seen(by("currentChannelText"))], [false, false, false]);
if (isOurs) is("Firefox's is named as what it is", by("version").textContent, `Built on Firefox ${Services.appinfo.version}esr (64-bit)`);
const left = e => { const range = about.document.createRange(); range.selectNodeContents(e); return Math.round((range.getBoundingClientRect().width ? range : e).getBoundingClientRect().left); };
if (isOurs) is("the ways to what is new and to support", [by("releasenotes").href, by("sennit-support").href, seen(by("sennit-support"))], ["https://github.com/SAKTHIVEL280/sennit/releases", "https://github.com/sponsors/SAKTHIVEL280", true]);
is("one edge", [...new Set(["release", "version", "communityDesc"].map(id => left(by(id))))].length, 1); about.close(); Services.prefs.setBoolPref("app.update.disabledForTesting", true);
