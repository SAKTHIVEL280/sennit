// DSN-01: where a person can end up in Firefox's own way to do what Sennit does, they meet Sennit's instead.
const byId = id => document.getElementById(id), shown = id => { const e = byId(id); return !!e && getComputedStyle(e).display != "none"; };
await layout({ edge: "right" }, 1280, 800);

// The panel "Customize sidebar" and the way to it
const strip = byId("toolbar-context-customize-sidebar");
is("the free space of the column offers Customize", strip.getAttribute("label"), "Customize");
strip.doCommand(); await until("Sennit's panel opens", () => byId("sennit-customize"));
is("and not Firefox's", SidebarController.isOpen, false);
is("with the side of the tabs", !!byId("sennit-customize").querySelector("[data-key=edge-left]"), true);
gSennit.customize.close();

// Help has nothing of Mozilla's help center, feedback pages or offers
await PanelUI.show(); await wait(300);
PanelMultiView.getViewNode(document, "appMenu-help-button2").doCommand(); await wait(600); await picture("help");
const help = [...byId("PanelUI-helpView").querySelectorAll("toolbarbutton[id^=appMenu_]")].filter(e => e.getBoundingClientRect().height);
is("help", help.map(e => e.id.replace("appMenu_", "")).filter(id => ["menu_openHelp", "feedbackPage", "helpSwitchDevice", "help_reportBrokenSite"].includes(id)), []);
is("help still has About", help.some(e => e.id == "appMenu_aboutName"), true);
PanelUI.hide(); await wait(300);
const popup = byId("menu_HelpPopup"); popup.openPopup(byId("nav-bar"), "after_start"); await until("the menu bar's help opens", () => popup.state == "open");
is("the menu bar's help", [...popup.children].filter(e => e.localName == "menuitem" && e.getBoundingClientRect().height).map(e => e.id), ["helpSafeMode", "troubleShooting", "menu_HelpPopup_reportPhishingtoolmenu", "aboutName"]); popup.hidePopup();

// Moving toolbar buttons
gCustomizeMode.enter(); await until("the screen for toolbar buttons", () => document.documentElement.hasAttribute("customizing")); await wait(1200); await picture("toolbar");
is("no spacing, bars or themes of Firefox", ["customization-uidensity-button", "customization-toolbar-visibility-button", "customization-titlebar-visibility-checkbox", "customization-lwtheme-link"].filter(shown), []);
is("no sidebars, library or bookmarks menu of Firefox", ["sidebar-button", "library-button", "bookmarks-menu-button"].filter(id => shown(`wrapper-${id}`)), []);
is("other buttons are there", ["print-button", "screenshot-button"].every(id => shown(`wrapper-${id}`)), true);
await gCustomizeMode.reset(); await wait(500); gCustomizeMode.exit(); await until("it closes", () => !document.documentElement.hasAttribute("customizing")); await wait(800);
is("Restore Defaults leaves the layout", [gSennit.now.edge, Services.prefs.getBoolPref("sidebar.position_start"), byId("PersonalToolbar").getBoundingClientRect().height], ["right", false, 0]);
const column = byId("sidebar-container").getBoundingClientRect(); is("on the screen too", Math.round(column.right), 1280);
is("and the Home button", !!byId("home-button")?.getBoundingClientRect().width, true); await picture("after");

// The drawings
byId("unified-extensions-button").click(); await wait(800); await picture("extensions");
const art = PanelMultiView.getViewNode(document, "unified-extensions-empty-state")?.querySelector("img"); is("no drawing of Mozilla", !!art && getComputedStyle(art).display, "none");
await layout({}, 1280, 800);

// Firefox Relay would offer its email masks in sign-up forms
const { FirefoxRelayUtils } = ChromeUtils.importESModule("resource://gre/modules/FirefoxRelayUtils.sys.mjs");
is("no offer of Firefox Relay in email fields", FirefoxRelayUtils.relayIsAvailableOrEnabled(), false);

// Firefox adds a restart without a question, for people who build it, to every build that is not Mozilla's own
window.DevelopmentHelpers?.init(); is("no Restart (Developer) in the File menu, and no key for it", [typeof window.DevelopmentHelpers, byId("menu_FileRestartItem"), byId("key_quickRestart")], ["object", null, null]);
