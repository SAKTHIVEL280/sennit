/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// Sennit's default settings. Firefox reads this file last, so these values win over its own.

// No usage reports, studies or messages from Mozilla.
pref("datareporting.policy.dataSubmissionEnabled", false);
pref("datareporting.healthreport.uploadEnabled", false);
pref("datareporting.usage.uploadEnabled", false);
pref("toolkit.telemetry.archive.enabled", false);
pref("app.normandy.enabled", false);
pref("app.shield.optoutstudies.enabled", false);
pref("nimbus.rollouts.enabled", false);
pref("browser.search.serpEventTelemetryCategorization.enabled", false);
pref("browser.discovery.enabled", false);
pref("browser.urlbar.groupLabels.enabled", false);
pref("browser.urlbar.showSearchSuggestionsFirst", false); // Open tabs and pages the person knows stand first.
pref("browser.urlbar.trending.featureGate", false); // Asks the search engine before anything is typed.
pref("messaging-system.askForFeedback", false);
pref("browser.newtabpage.activity-stream.telemetry", false);
pref("browser.newtabpage.activity-stream.telemetry.privatePing.enabled", false);
pref("browser.newtabpage.activity-stream.asrouter.providers.cfr", "null");
pref("browser.newtabpage.activity-stream.asrouter.providers.message-groups", "null");
pref("browser.newtabpage.activity-stream.asrouter.providers.messaging-experiments", "null");
pref("browser.newtabpage.activity-stream.asrouter.providers.onboarding", "null");
pref("browser.newtabpage.activity-stream.asrouter.userprefs.cfr.addons", false);
pref("browser.newtabpage.activity-stream.asrouter.userprefs.cfr.features", false);

// No advertising, sponsored content or content picked by Mozilla.
pref("browser.topsites.contile.enabled", false);
pref("browser.topsites.useRemoteSetting", false);
pref("browser.newtabpage.activity-stream.default.sites", "");
pref("browser.newtabpage.activity-stream.showSponsored", false);
pref("browser.newtabpage.activity-stream.system.showSponsored", false);
pref("browser.newtabpage.activity-stream.showSponsoredTopSites", false);
pref("browser.newtabpage.activity-stream.showSponsoredCheckboxes", false);
pref("browser.newtabpage.activity-stream.unifiedAds.tiles.enabled", false);
pref("browser.newtabpage.activity-stream.unifiedAds.spocs.enabled", false);
pref("browser.newtabpage.activity-stream.discoverystream.enabled", false);
pref("browser.newtabpage.activity-stream.feeds.section.topstories", false);
pref("browser.newtabpage.activity-stream.system.showWeather", false);
pref("browser.newtabpage.activity-stream.showWeather", false);

// Sennit's Home stands over a blank page (docs/home.md). Firefox's own Home and new tab page never load.
pref("browser.startup.homepage", "about:blank");
pref("browser.newtabpage.enabled", false);
// Every Space comes back with its tabs after a restart (docs/product.md).
pref("browser.startup.page", 3);
// While Windows still loads the browser, Firefox draws a picture of its own toolbar. It would not match Sennit's.
pref("browser.startup.preXulSkeletonUI", false);
// Updates come only from the address in engine.json (patch 0022). This check wants a number that only Mozilla's builds set.
pref("app.update.checkInstallTime", false);
pref("app.update.interval", 21600); // Every 6 hours, as in Firefox.
pref("app.update.badgeWaitTime", 0); // An update that is ready shows a sign on the menu at once,
pref("app.update.promptWaitTime", 86400); // and asks for a restart after a day.
pref("app.update.url.manual", "https://github.com/SAKTHIVEL280/sennit/releases");
pref("app.update.url.details", "https://github.com/SAKTHIVEL280/sennit/releases");
pref("app.releaseNotesURL", "https://github.com/SAKTHIVEL280/sennit/releases"); // "What's new" in Settings and in About
pref("app.releaseNotesURL.aboutDialog", "https://github.com/SAKTHIVEL280/sennit/releases");
// A crash is recorded on this PC and sent nowhere (patch 0023).
pref("browser.tabs.crashReporting.sendReport", false);
pref("browser.crashReports.unsubmittedCheck.enabled", false);
pref("browser.crashReports.onDemand", false); // Mozilla asks for reports of certain crashes.
// No news page after an update. Sennit says it in one line (window.js, sayNew).
pref("startup.homepage_override_url", "");

// No promotion of Mozilla's other products. Sync is outside the beta, so its account is off too.
pref("identity.fxaccounts.enabled", false);
pref("browser.aboutwelcome.enabled", false);
// Firefox's welcome page is off, and a tab with it would crash after a restart (Firefox 153, seen without our code).
pref("startup.homepage_welcome_url", "");
pref("startup.homepage_welcome_url.additional", "");

// Firefox asks people to accept Mozilla's terms and says that it sends data to Mozilla. Neither is true of Sennit.
pref("browser.preonboarding.enabled", false);
pref("termsofuse.bypassNotification", true);
pref("browser.preferences.moreFromMozilla", false);
pref("browser.settings-redesign.promo.dismissed", true);
pref("browser.tabs.splitview.hasUsed", true); // No "New" beside it.

// Menus are drawn in Sennit's colors, so Windows does not put its own material behind them.
pref("browser.netError.illustration.enabled", false); // Firefox's fox
pref("widget.windows.mica.popups", 0);
pref("browser.vpn_promo.enabled", false);
pref("browser.promo.focus.enabled", false);
pref("signon.firefoxRelay.feature", "disabled"); // Email masks of Firefox Relay, offered in sign-up forms.
pref("browser.promo.pin.enabled", false);
pref("browser.contentblocking.report.lockwise.enabled", false);
pref("browser.contentblocking.report.show_mobile_app", false);
pref("browser.contentblocking.report.hide_vpn_banner", true);
pref("extensions.getAddons.showPane", false);
// "Build your own theme with Firefox Color" on the page of themes.
pref("extensions.recommendations.themeRecommendationUrl", "");
pref("extensions.htmlaboutaddons.recommendations.enabled", false);

// Sennit draws the tab column. Firefox's tips and rounded page for it stay away (docs/engineering/architecture.md).
pref("sidebar.revamp", true);
pref("sidebar.revamp.round-content-area", false);
pref("sidebar.verticalTabs.dragToPinPromo.dismissed", true);
// Without this, Firefox adds its sidebar button to the toolbar at the second start.
pref("browser.toolbarbuttons.introduced.sidebar-button", true);

// Spaces: containers are on, a restart loads no Essential or pin by itself, and closing the last tab
// keeps the window open (docs/home.md, "Last exit" is off by default).
pref("privacy.userContext.enabled", true);
pref("privacy.userContext.ui.enabled", true);
pref("browser.sessionstore.restore_pinned_tabs_on_demand", true);
pref("sennit.ready.tabs", -1); // How many tabs load ahead after a start. -1 and -2 go by the memory of the PC (Sleep.sys.mjs).
pref("browser.tabs.closeWindowWithLastTab", false);
// A site as an app in the taskbar would take the tab out of its Space into a window without Sennit's interface.
pref("browser.taskbarTabs.enabled", false);

// Mozilla's location service is not asked which country this PC is in.
pref("browser.region.network.url", "");
pref("browser.region.update.enabled", false);

// Language packs from Mozilla would bring back Firefox's name.
pref("intl.multilingual.enabled", false);
pref("intl.multilingual.downloadEnabled", false);

// AI features are outside the beta (docs/beta.md). Page translation is in it and works on this PC.
pref("browser.ai.control.pdfjsAltText", "blocked");
pref("browser.ai.control.smartTabGroups", "blocked");
pref("browser.ai.control.linkPreviewKeyPoints", "blocked");
pref("browser.ai.control.sidebarChatbot", "blocked");
pref("browser.ai.control.smartWindow", "blocked");
pref("browser.ml.chat.enabled", false);
pref("browser.ml.chat.menu", false);
pref("browser.ml.chat.page", false);
pref("browser.ml.linkPreview.enabled", false);
pref("browser.tabs.groups.smart.enabled", false);

// The developer console reads this without a value to fall back on, and evaluates nothing when it is missing.
// 0 is Firefox's own value: until something was typed five times, it warns before code is pasted.
pref("devtools.selfxss.count", 0);
