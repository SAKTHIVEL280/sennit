# Privacy, extensions and engine choice

[Review index](../README.md) · Engine decided, extensions compared with Firefox

**Decision, 24 December 2026.** Sennit is built on Gecko, the Firefox engine. The comparison below records why. Full uBlock Origin must still be proven in the actual build during M0. First-launch setup offers it with one click and explains its permissions. Sennit never adds it silently.

## Decide what “supports uBlock Origin” means

People who just want fewer ads and people who maintain their own filtering rules may choose very different products. An older [mobile ad study](https://acceptableadscommittee.org/wp-content/uploads/2020/11/acceptable-ads-committee-mobileads-study.pdf#page=14) reports concerns about interruption and screen space. [Browser users comparing extensions](https://www.reddit.com/r/browsers/comments/1wyr032/is_ublock_origin_lite_999_as_good_as_the_original/) also discuss filter updates and advanced controls. Neither source measures current Windows demand. Ask which operations users rely on and test those operations.

| Option | Evidence | Decision for Sennit |
| --- | --- | --- |
| Full uBlock Origin | [Upstream project](https://github.com/gorhill/ublock/) and [Mozilla’s extension platform explanation](https://blog.mozilla.org/en/firefox/firefox-manifest-v3-adblockers/?trk=article-ssr-frontend-pulse_little-text-block) describe Firefox support and blocking capabilities. | If full uBO is required, start with a Firefox-based Windows build. Verify signed installation, updates, browser integration and policies in that actual build. |
| uBlock Origin Lite | [Maintainer FAQ](https://github.com/uBlockOrigin/uBOL-home/wiki/Frequently-asked-questions-%28FAQ%29) describes differences in rule conversion and handling broken sites. It also records newer support for custom filters and external lists. | Test current versions and modes. Label Lite accurately. Verify actual workflows before treating it as an acceptable option. |
| Chromium-based browser | [Chrome’s Manifest V2 timeline](https://developer.chrome.com/docs/extensions/develop/migrate/mv2-deprecation-timeline) documents Chrome’s retirement of MV2. A separate fork controls its own maintenance choices. | Require evidence for every claimed API and distribution channel. Avoid committing to indefinitely maintaining a removed extension platform. |
| WebView2 | [Microsoft’s extension API](https://learn.microsoft.com/en-us/microsoft-edge/webview2/reference/win32/icorewebview2profile7?view=webview2-1.0.4258.31) describes adding unpacked extensions from a local directory. [Profile support](https://learn.microsoft.com/en-us/microsoft-edge/webview2/concepts/multi-profile-support) documents separate browser data. | Suitable for an interaction prototype. This API alone establishes neither store integration nor full uBO compatibility. Validate the exact runtime. |
| Built-in blocking | [Brave Shields](https://brave.com/privacy-features/) illustrates a browser-owned approach. | Separate engineering and maintenance project requiring list licensing, updates, breakage support and per-site controls. Never market it as uBO. |

**Decision test.** On a clean Windows profile install an official supported package. Record engine, build, extension version, permissions, install path and update mechanism. Using controlled sample pages, verify standard filtering, cosmetic rules, element picker, custom list refresh, temporary site exceptions, logger, dynamic filtering if required, private-mode grants, restart and removal. Compare with stock Firefox and the same extension version. Mark each operation pass, partial, unsupported or untested. Full uBlock Origin passed 14 of 14 checks in Sennit and in stock Firefox on Windows, see [M0 results](engineering/m0-results.md).

Also test a password manager, translator, screen aid, developer extension and sidebar extension. Check extension popups, context menus, shortcuts, native integration and site-specific access. [Chrome’s permission guidance](https://developer.chrome.com/docs/extensions/develop/concepts/permission-warnings?hl=en) and [side panel API](https://developer.chrome.com/docs/extensions/reference/api/sidePanel) show why simply installing an extension is insufficient. New permissions need a visible explanation. The results are below. Treat store access, branding, licensing and redistribution as separate release checks.

### Results with other extensions

`tests/extensions/run.py` does the same steps in Sennit and in plain Firefox of the same version and lists every difference (DLY-03). The packages come from Mozilla’s store and are checked against `tests/extensions/extensions.json`.

| Kind | Extension | What was seen in both |
| --- | --- | --- |
| Ad blocker, lighter version | uBlock Origin Lite 2026.1228.1533 | Two addresses from its lists are stopped, and another one loads |
| Password manager | Bitwarden 2026.11.3 | Its window and its sidebar open with their content |
| Translator | TWP 10.2.1.0 | It offers languages, has a button in the address bar and an entry in the menu of a page |
| Screen aid | Dark Reader 4.9.138 | A page turns dark, its key turns that off and on, and it still works after a restart |
| Developer tool | React Developer Tools 8.0.1 | It is in the page, and the tools for developers open |
| Sidebar | Sidebery 5.7.0 | It lists the open tabs, and a click there opens one |

For each of them: Sennit asks first and lists what the extension may do, the signature of Mozilla is checked, the button can stay in the bar, the same keys are set, it is there after a restart, and it can be removed without a trace in the window.

- **Result on 31 December 2026:** no difference, in Firefox for Linux and in Windows (build 20261231084757). At the end of the Windows run plain Firefox did not close in time, which is no step of the list.
- **Untested:** everything that needs the maker’s server, such as signing in to Bitwarden or translating a page, because the browsers in this test reach only invented pages. The same goes for programs outside the browser, such as Bitwarden’s desktop app.
- **Chrome’s store** is not for Sennit. Extensions come from Mozilla’s.

[Personalization boundaries](resilience.md) apply to every tool. Setup uses explicit, temporary selections. No suggestion grants permissions.

## Privacy choices that a user can verify

| Area | Proposed default | Counterexample to test |
| --- | --- | --- |
| Tracking | Use maintained engine protections. Explain cross-site isolation and per-site exceptions. | Login or payment embeds break. Offer a narrow exception and a way to revoke it, as illustrated by [Firefox’s breakage guidance](https://support.mozilla.org/en-US/kb/total-cookie-protection-and-website-breakage-faq). |
| Identity | Persistent profile, clearly labeled container and separate private session | Sign in twice to one test domain. Check cookies, site storage, service workers, sign-out and reopened tabs independently. |
| Search | Local results first for notes, saved work and bookmarks. Show the destination before web search. | A typed private task reaches a suggestion provider or appears in another profile. |
| New tab | Local cards only until enabled. No sponsored shortcuts or automatic news requests. | Empty Home still fetches icons, fonts or suggestions externally. Audit startup traffic by purpose. |
| Permissions | Origin visible, one-time grants where supported, camera and microphone indicators, searchable revocation | A background panel obtains access using the foreground tab’s identity. |
| Private browsing | Use blank [private Home and new tabs](home.md) without personal cards, inherited destinations, persistent Sennit notes, task suggestions or widget caches. Explain downloaded files and limits of private browsing. | Normal Home reveals a private title, or private Home exposes a normal profile note. |
| Network privacy | Expose resolver and proxy choices, managed settings and fallback behavior. Explain [secure DNS options](https://support.mozilla.org/en-US/kb/dns-over-https). | A captive portal, VPN or workplace network stops working without an explanation. |
| Protection services | Keep maintained phishing and malware warnings. Explain which checks contact providers, using [Safe Browsing’s disclosures](https://support.google.com/chrome/answer/13844634?co=GENIE.Platform%3DDesktop&hl=en) as a comparison. | A theme can imitate, dismiss or cover a security warning. |
| Diagnostics | No page contents or personal notes in analytics. Separate crash reports, optional metrics and operational updates. Ask before sending each crash report and show its contents. Collect no usage metrics in the beta. Built: every 6 hours Sennit asks GitHub for a new version, with an address that is the same for everybody ([releases](engineering/releases.md)). Sennit sends no report. A person can open a new issue on GitHub with a short text that they see and can change first. | Reports contain query strings, profile names or file paths. Inspect actual payloads before rollout. |
| Optional AI | Off by default. One switch removes entry points. Disclose provider and exact selected context before sending anything. | A disabled feature contacts a service or reads another Space. See [opt-in feedback](https://connect.mozilla.org/t5/ideas/make-ai-features-opt-in-make-disabling-ai-features-simple/idc-p/144968/highlight/true). |
| Sync | Local-only initial prototype. Future sync by category with clear recovery and deletion rules. | Deletion resurrects on reconnect or an old device overwrites a new note. Compare [Firefox Sync categories](https://support.mozilla.org/en-US/kb/sync). |

## Release conditions

See [layout recovery and import tests](field-tests.md). Treat layout files as data. Allow only documented controls and ranges. Keep trusted browser UI outside widget and theme content. Start with built-in cards. Review any third-party widget runtime separately before offering one.

Use the maintained engine’s sandbox, certificate handling, credential storage and site protections. Keep secrets out of layout exports. Document local data paths, retention, backup contents, reset, export, uninstall and the difference between clearing history and deleting personal records. A private window does not conceal traffic from every network observer.

[Peek](product.md) loads a page exactly as a tab would, with the same protections, container and private state. It loads nothing before the click and never previews a link on hover.

Before a public build, assign an update owner, test signed distribution and urgent patches, independently review isolation and notification handling, and publish known limitations. Stop the release for a cross-profile disclosure, a bypassable identity indicator, silent data loss or an unsupported engine. These are proposed requirements and still need verification.
