// Sennit's mark at the New Tab row and in the address bar has a light version for dark windows. design/logo/ holds both.
await layout({ edge: "left" }, 1280, 800);
gBrowser.selectedTab = gBrowser.addTrustedTab("about:newtab"); await wait(800); gBrowser.selectedTab = gBrowser.addTrustedTab("about:preferences"); await wait(1500);
const icon = () => [...document.querySelectorAll(".tab-icon-image")].find(i => i.src?.startsWith("chrome://branding/")), drawn = () => [icon() && getComputedStyle(icon()).content, getComputedStyle(document.getElementById("identity-icon")).listStyleImage].map(x => /mark-16-dark\.svg/.test(x));
is("there is a mark to look at", !!icon(), true);
for (const [look, want] of [["dark", true], ["light", false]]) { Spaces.change(data => (data.spaces[0].theme = { look })); await wait(600); is(`${look}: the version for it`, drawn(), [want, want]); await picture(`mark-${look}`); }
