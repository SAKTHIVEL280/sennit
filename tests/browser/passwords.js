// The passwords page looks like the other pages of Sennit: a lifted card without lines, and headings in the same lettering.
const add = (host, name) => { const login = Cc["@mozilla.org/login-manager/loginInfo;1"].createInstance(Ci.nsILoginInfo); login.init(`https://${host}`, `https://${host}`, null, name, "invented-7", "", ""); return Services.logins.addLoginAsync(login); };
// The page has a process of its own, so the questions are asked in there.
const ask = async (tab, question) => { const { messageManager: mm } = tab.linkedBrowser; return new Promise(done => { mm.addMessageListener("answer", function hear({ data }) { mm.removeMessageListener("answer", hear); done(data); }); mm.loadFrameScript(`data:,${encodeURIComponent(`sendAsyncMessage("answer", (${question})(content.document, content));`)}`, false); }); };
const go = async () => { const tab = gBrowser.addTrustedTab("about:logins"); gBrowser.selectedTab = tab; await wait(2500); return tab; };
const look = (d, w) => {
  const css = e => w.getComputedStyle(e), list = d.querySelector("login-list"), root = list.shadowRoot, box = list.getBoundingClientRect(), heads = [d.querySelector("login-intro").shadowRoot.querySelector("h1"), d.querySelector("login-item").shadowRoot.querySelector(".title")];
  const lined = e => e.getBoundingClientRect().height && ["Top", "Right", "Bottom", "Left"].some(s => parseFloat(css(e)[`border${s}Width`]) && css(e)[`border${s}Color`] != "rgba(0, 0, 0, 0)");
  return { heads: heads.map(e => [/Hanken/.test(css(e).fontFamily), css(e).fontWeight].join()), lines: [list, ...root.querySelectorAll("div, section, ol, .login-list-header"), ...[...root.querySelectorAll("login-list-item")].map(e => e.shadowRoot?.querySelector("li")).filter(Boolean)].filter(lined).map(e => e.className || e.localName), card: [parseFloat(css(list).borderTopLeftRadius) >= 12, box.left >= 8, box.bottom <= w.innerHeight - 8], font: heads.some(e => { const range = d.createRange(); range.selectNodeContents(e); return InspectorUtils.getUsedFontFaces(range).some(f => /Hanken/.test(f.name)); }), wide: d.documentElement.scrollWidth - w.innerWidth, cut: (e => e ? e.scrollWidth - e.clientWidth : 0)(d.querySelector("login-item").shadowRoot.querySelector(".container")), out: ((root, r) => [...root.querySelectorAll("*")].filter(e => e.getBoundingClientRect().right > r.right + 1).map(e => e.localName + "." + e.className + Math.round(e.getBoundingClientRect().width)))(d.querySelector("login-item").shadowRoot, d.querySelector("login-item").getBoundingClientRect()) };
};
const right = { heads: ["true,500", "true,500"], lines: [], card: [true, true, true], font: true, wide: 0, cut: 0, out: [] };
await layout({ edge: "left", address: "bar" }, 1280, 800);
let tab = await go(); is("without passwords", await ask(tab, look), right); await picture("passwords-empty"); gBrowser.removeTab(tab);
for (const [host, name] of [["bakery.example", "ines"], ["trains.example", "ines.okafor@northwind-industries-holdings.example"], ["a-very-long-subdomain-of-the-county-records.archive.example", "jo"]]) await add(host, name);
tab = await go(); is("with three", await ask(tab, look), right); await picture("passwords");
await layout({ edge: "left", address: "bar" }, 760, 600); await wait(400); is("in a small window", await ask(tab, look), right); await picture("passwords-narrow");
await layout({ edge: "left", address: "bar" }, 1280, 800); Services.prefs.setIntPref("ui.systemUsesDarkTheme", 1); await wait(600); await picture("passwords-dark"); Services.prefs.clearUserPref("ui.systemUsesDarkTheme");

// Search results in Engine Settings
tab = gBrowser.addTrustedTab("about:preferences#privacy"); gBrowser.selectedTab = tab; await wait(2500); const d = tab.linkedBrowser.contentDocument, css = e => d.defaultView.getComputedStyle(e);
const field = d.getElementById("searchInput"); field.focus(); field.value = "cookies"; field.dispatchEvent(new d.defaultView.Event("input", { bubbles: true })); const head = await until("results", () => { const e = d.getElementById("search-query-header"); return e?.getBoundingClientRect().height && e; });
is("the heading over the results", [css(head).fontFamily.includes("Hanken"), css(head).fontWeight], [true, "500"]); await picture("passwords-search");

// Changing a password in a small window
await layout({ edge: "left", address: "bar" }, 760, 600); tab = await go();
await ask(tab, d => { d.querySelector("login-item").shadowRoot.querySelector("edit-button").shadowRoot?.querySelector("button")?.click() ?? d.querySelector("login-item").shadowRoot.querySelector("edit-button").click(); }); await wait(600);
is("editing in a small window", (await ask(tab, look)).out, []); await picture("passwords-edit");
