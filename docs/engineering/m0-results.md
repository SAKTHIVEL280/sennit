# M0 results

What happened when the [M0 test steps](m0-tests.md) were run. Failures stay on the page. Add rows and keep old ones as written.

The Windows VM is Windows 11 Pro, build 26200, with 8 GB of memory, on the Linux PC. It proves that something works. It never proves frame rate.

## ENG-01 Repeatable Windows build

| Date | Commit | Build ID | What was run | Result |
| --- | --- | --- | --- | --- |
| 24 December 2026 | Before the first commit of ENG-01 | None | First build of unchanged Firefox 153.9.0 ESR | **Failed.** Wi-Fi dropped and the download of Microsoft’s files waited forever. Fixed in the container. |
| 24 December 2026 | Before the first commit of ENG-01 | 20261224094149 | The same build again, then installed in the VM | **Failed in Windows.** The build finished in 44 minutes, downloads included. In a clean Windows its programs stopped with “MSVCP140.dll was not found”. Fixed with a build option. |
| 24 December 2026 | The first commit of ENG-01 | 20261224100120 | Rebuilt with the option, installed in the VM, ten sites opened with `tests/windows/eng-01.ps1` | **Passed.** It reports Firefox 153.9.0, and all ten sites opened. Wikipedia and OpenStreetMap were looked at in screenshots. The rebuild took 34 minutes. Source, tools and output use 29 GB. |
| 24 December 2026 | The first commit of ENG-01 | None | `checks/build.py`, which changes one character of the checksum of a small sample archive | **Passed.** The source was not unpacked. |
| 24 December 2026 | `6ebcf95` | None | Clean build: a fresh clone, no container image, no compilers, no source | **Failed.** Making the container stopped to ask for a time zone. Fixed in `tools/Containerfile`. |
| 24 December 2026 | `15023f0` | 20261224104434 | Clean build again: a fresh clone, no container image, no compilers, no source. Then `tests/windows/eng-01.ps1` in the VM. | **Passed.** The two written commands ended with an installer, and ten of ten sites opened. It took 3 hours 20 minutes on the clock, through a power cut and while other programs used the memory. |
| 24 December 2026 | `15023f0` | 20261224104434 | The same installed build, after adding a check that all its parts carry one build ID | **Failed.** The program said 20261224104434 and its `application.ini` 20261224134952. `tools/build.py` now fixes the ID before the build starts. |
| 24 December 2026 | `77c491b` | 20261224142204 | The Sennit build, installed in the VM, then `tests/windows/eng-01.ps1` | **Passed.** The program and its `application.ini` carry the same build ID, and ten of ten sites opened. |
| 24 December 2026 | `6f30008` | 20261224164807 | The first build with Spaces, Peek, Home and the new look, installed in the VM, then `tests/windows/eng-01.ps1` | **Passed.** Ten of ten sites opened, and the parts carry one build ID. An earlier build of the same code stopped at a compile error in the alerts code, fixed in `918c5ff`. |
| 24 December 2026 | `046d5dc` | 20261224175309 | A build after small changes, then `tests/windows/eng-01.ps1` | **Passed.** Ten of ten sites opened. The build took 1 minute 52 seconds, because only scripts had changed since the one before. |
| 25 December 2026 | `ae2cd63` | 20261224212738 | A build with the fixes of the night, then `tests/windows/eng-01.ps1` | **Passed.** Ten of ten sites opened. The build took 84 seconds. |
| 25 December 2026 | `5b6b208` | 20261225020539 | The ten sites of `tests/windows/eng-01.ps1` in the installed copy, without its installation step | **Passed.** Ten of ten sites opened. |

## ENG-02 Name, icon and own profile

The builds of 24 December hold the name, the icon and the settings of M0. The new look, Spaces and Home are only in later ones.

| Date | Commit | Build ID | What was run | Result |
| --- | --- | --- | --- | --- |
| 24 December 2026 | `77c491b` | 20261224142204 | `tests/windows/eng-02.ps1`, stock Firefox 153.9.0 installed first, both opened, then Sennit removed | **Failed**, 1 of 15 checks. Websites are told “Firefox/153.0 Sennit/153.9.0” instead of only “Firefox/153.0”. The setting we use adds Firefox’s name but keeps ours, see `nsHttpHandler.cpp`. The other checks pass: own profile folder, own entries under Installed apps and Default apps, no reports, studies, crash reports or updater in the build, and Firefox with its profile unchanged after Sennit is removed. |
| 24 December 2026 | `77c491b` | 20261224142204 | Pictures of a clean installation | **Failed.** The taskbar shows Sennit’s own icon beside Firefox’s, and Sennit opens without a terms window. The About window says “Sennit is designed by Sennit, a global community” and its links for donations, taking part, terms and privacy lead to Mozilla. |
| 24 December 2026 | `77c491b` | 20261224142204 | `tests/names.py` on the installer | **Failed.** 155 places still name Firefox, Mozilla or Nightly. Many are internal names, but people can meet some, such as “Try other protection tools from Mozilla” in the menu. They are not sorted yet. |
| 24 December 2026 | `77c491b` | 20261224142204 | Sennit removed nine times: after clean installations, after one over another, and after three | **Passed** nine times. Once before, “Sennit Private Browsing” stayed in the Start menu. The cause is unknown and it did not happen again. |
| 24 December 2026 | `6f30008` | 20261224164807 | The two failed points again, by script and picture | **Passed.** Websites are told only “Firefox/153.0”. The About window names no global community and has no Mozilla links. The full `eng-02.ps1` is not repeated yet. |
| 25 December 2026 | `9c13842` | 20261224223738 | The full `tests/windows/eng-02.ps1`, with pictures of the first window and of About | **Passed**, no check failed. Firefox, its profile and its Windows entries were the same before Sennit came and after it was removed. |
| 25 December 2026 | `5b6b208` | 20261225020539 | `tests/names.py` on the installer again, and its matches sorted | **Partly passed.** 154 matches. 89 are registry paths, window classes and similar names inside programs, 4 are license notices, and 26 are texts whose part is switched off or replaced, or that nothing in the source asks for. The other 35 can appear or were not ruled out: 10 in tools for developers, the maker “Mozilla.org” in the list of security devices, and 24 on pages such as add-ons, certificates and about:telemetry. Many state something true about Mozilla, such as whose list of certificate issuers is used. The test allows only license notices and names nobody sees, so whether they may stay is the owner’s choice. The certificate page no longer says that Sennit is backed by Mozilla, and the theme “Firefox Alpenglow” is now “Alpenglow”. Reading the source for each name also showed that sign-up forms could still offer Firefox Relay. It is switched off after this build. |

Two earlier runs of `eng-02.ps1` stopped because of the test itself: the installer updated the copy that `eng-01.ps1` had left in another folder, and the test closed Firefox through a process that had already ended. Both are fixed in the script.

## ENG-04 uBlock Origin

| Date | Commit | Build ID | What was run | Result |
| --- | --- | --- | --- | --- |
| 24 December 2026 | `77c491b` | 20261224142204 | uBlock Origin 1.78.2 with its 143,486 network rules in Sennit and in stock Firefox 153.9.0, 14 checks each | **Passed**, 14 of 14 in both. Earlier runs failed in stock Firefox only, because of the test: Firefox’s terms window blocks changing tabs, and the test server still offered the list changed in the run before. |
| 24 December 2026 | `6f30008` | 20261224164807 | The same 14 checks in both browsers | **Passed**, 14 of 14 in both. |
| 25 December 2026 | `ae2cd63` | 20261224212738 | The same 14 checks in both browsers | **Passed**, 14 of 14 in both. |
| 25 December 2026 | `5b6b208` | 20261225020539 | The same 14 checks in both browsers | **Passed**, 14 of 14 in both. |

## ENG-05 Containers

| Date | Commit | Build ID | What was run | Result |
| --- | --- | --- | --- | --- |
| 24 December 2026 | `77c491b` | 20261224142204 | Two invented accounts on one local test site in two containers: cookies, site storage, databases and service workers, a restart, then one signed out | **Passed**, 9 of 9 checks in Sennit. |
| 24 December 2026 | `6f30008` | 20261224164807 | The same 9 checks | **Failed**, 1 of 9, because of the test. It used container number 1. Without Firefox’s example containers that number belongs to Firefox’s own container for page pictures, which Firefox wipes when it closes (`sanitizeNewTabSegregation` in `Sanitizer.sys.mjs`). Containers that people make start at number 2. |
| 24 December 2026 | `6f30008` | 20261224164807 | The same 9 checks in containers made the way the New Space form makes them | **Passed**, 9 of 9. |
| 25 December 2026 | `ae2cd63` | 20261224212738 | The same 9 checks | **Passed**, 9 of 9. |
| 25 December 2026 | `5b6b208` | 20261225020539 | The same 9 checks | **Passed**, 9 of 9. |

## ENG-06 Alerts from Windows

| Date | Commit | Build ID | What was run | Result |
| --- | --- | --- | --- | --- |
| 24 December 2026 | `6f30008` | 20261224164807 | `tests/windows/eng-06.ps1`, first run | **Failed.** Windows answers “Element not found” (0x80070490) when it is asked about an app that has never shown an alert, and Sennit passed that on as an error. Windows still answers “off” when alerts are off for every app, so the error only means that nobody turned Sennit’s off. Fixed after this build. |
| 24 December 2026 | `6f30008` | 20261224164807 | The same test again, with alerts for Sennit switched off by an experiment before it | **Failed**, because of the test. It proved the case “off”: Sennit reported that alerts are not allowed and Windows showed none. Scheduling, replacing, canceling and refusing bad input passed. No alert has been seen on the screen yet. |
| 25 December 2026 | `ae2cd63` | 20261224212738 | The same test | **Failed**, 3 checks, because of the test. It switched alerts on in the registry, and Windows does not follow that. The switch in Windows Settings does change what Windows tells Sennit, measured four times. The test now flips that switch. |
| 25 December 2026 | `ae2cd63` | 20261224212738 | The corrected test | **Passed**, 15 of 15. Alerts appear with Sennit open and closed, one per tag, never early, never after canceling and never while they are off. Not tried: a PC that sleeps, which needs a real one. |

## ENG-07 Automatic checks and scripted builds

| Date | Commit | Build ID | What was run | Result |
| --- | --- | --- | --- | --- |
| 24 December 2026 | Pull requests 13 and 14, closed without merging | None | One with a broken link, one with an invented token | **Partly passed.** The check failed on both, with “broken link docs/nowhere.md” and “possible access token”. GitHub marks them as failed and would still let them be merged, because the branches are not protected. Protecting them is a GitHub setting, so it is on the owner’s list. |
| 24 December 2026 | `15023f0` | 20261224104434 | The build command on a clean checkout, see ENG-01 | **Passed.** It ended with an installable build. |

## ENG-08 App icon

| Date | Commit | Build ID | What was run | Result |
| --- | --- | --- | --- | --- |
| 25 December 2026 | `cf6b31f` | 20261225014115 | The icon taken out of `sennit.exe` at 16, 24, 32, 48 and 256 pixels on light and dark, and the real taskbar in both, at 100% | **Failed.** The mark is recognizable at every size, but blurred at the sides at 32 pixels. The darker green `#0f6a4c` has a contrast of 2.47 to 1 on `#202020`, below 3 to 1. |
| 25 December 2026 | `5b6b208` | 20261225020539 | The same sizes again | **Partly passed.** 32 pixels is sharp now. The two greens are as before, because they are the owner’s decision. `#127a57` for the darker one would reach 4.79 to 1 on `#f3f3f3` and 3.06 to 1 on `#202020`. Not tried: 150% and 200%, because Windows does not change the scaling in a remote session. |

## Seen in Windows beyond M0

These features belong to later milestones. Nothing here counts as their test.

| Date | Commit | Build ID | What was seen |
| --- | --- | --- | --- |
| 24 December 2026 | `6f30008` | 20261224164807 | The window with tabs on top and on the left, in Segoe UI, without script errors. A new profile **failed**: it started on an empty tab instead of Home, and in a window that is not maximized the Space’s icon stood 41 pixels to the right of the Back button. Both are fixed after this build and not yet seen in Windows. |
| 24 December 2026 | `046d5dc` | 20261224175309 | A new profile starts on Home with the cursor in the address bar, with and without the test driver. The Space’s icon stands above the Back button in a maximized window and in a smaller one. With tabs on the left a second Space showed its own three tabs and color, and none of Firefox’s sidebar buttons. |
| 25 December 2026 | `1478b2c` | 20261224190829 | Used by hand with the real mouse and keyboard, a new profile each time, as in all rows below. The Space button and the menus work. A Space was made and an address typed at once. After a restart the Space’s tab was gone: **failed**. |
| 25 December 2026 | `464fa41` | 20261224191555 | The same restart: the Space, its tab and the page are back. Dusk colors the strip, the top bar, the column and Home. Look, Window, Spaces and Home, and Your data open in Settings. Tabs at the bottom, on the left and in one column, and the floating address bar, work. **Failed:** with tabs at the bottom the window buttons were at the bottom too, and a click on the address bar showed trending searches. |
| 25 December 2026 | `5bc2a4e` | 20261224192828 | No trending searches. Edit Home, a pattern, two tasks and a note work, and Shift+click opens Peek. **Failed:** Esc did not close Peek, and a private window showed the History panel of the window it was made from. |
| 25 December 2026 | `957c544` | 20261224193912 | Both are right. Ctrl+D, Containers, Your data, dark mode and compact mode work. **Failed:** in compact mode the bars vanished under a pointer held still at the top edge. |
| 25 December 2026 | `9e53d24` | 20261224195044 | The bars stay under a still pointer. |
| 25 December 2026 | `fb9a397` | 20261224200448 | The window buttons stand on top with tabs at the bottom. Settings use two columns, and Links, tab groups, an Essential, Ctrl+D, the list of bookmarks and its import screen work. **Failed:** compact mode with tabs at the bottom hid only the address. Firefox’s “Customize sidebar” panel opened from the tab column, and its own menus for density, toolbars and themes from Customize Toolbar. |
| 25 December 2026 | `7de8f1b` | 20261224215155 | Compact mode hides and shows every bar with tabs on the left and at the bottom. The new choices in Settings work, and a dark Space makes its websites dark. **Failed:** started the normal way with a profile from the evening before, the window first looked like Firefox for about 100 ms, and the page stayed empty instead of showing Home. An Essential with a gray icon was nearly invisible with “Site color”. |
| 25 December 2026 | `647d639` | 20261224221757 | The first frame with content has the color, name and button of the Space, seen in pictures taken about every 100 ms. Home follows about 0.6 seconds after the start, also with the old profile. A page was saved and stands on the new downloads page. **Failed:** “Reset the window” in Settings left the toolbar as it was, and a second Ctrl+J opened the downloads page twice. |
| 25 December 2026 | `35eafdf` | 20261224225450 | “Reset the window” brought the Home button back in the profile of the evening before. Tabs on the left, the menu of a tab, the History panel, the bookmarks page, close buttons on “Always” and the screen for toolbar buttons work. **Failed:** the tick at “Home button” stayed empty after the reset. |
| 25 December 2026 | `7876396` | 20261224230309 | Ctrl+D saves, the bookmarks bar shows what was saved, and Move before and after name the tab beside. A private window saves nothing. **Failed:** “Import bookmarks…” opened an empty Settings page, and in private windows the address field and the mask were purple. |
| 25 December 2026 | `b50c98d` | 20261224232704 | The import opens over Your data and lists Edge. A private window has Sennit’s colors, also while typing. **Failed:** the chosen row under the address was still Firefox’s purple-gray. |
| 25 December 2026 | `76b6ce2` | 20261224233536 | A Space in the look “Dark” with the blend “Dusk” has readable tabs, address list, main menu, Settings and Home, and the row under the pointer is visible in each. |
| 25 December 2026 | `7448d25` | 20261225003942 | Home with its clock in Hanken Grotesk, tasks and a note, the flat History panel, the note about dangerous websites in Settings, the add-ons page, a new Space with its own container, one column and the Layout menu work. **Failed:** the menu bar after Alt was gray, and in one column the page covered it. The dashboard of blocked trackers was purple. A tab with a container had Firefox’s pink stripe, and in one column the container’s name covered the address. A button of Firefox moved a tab out of its Space into the taskbar. |
| 25 December 2026 | `53c3b6c` | 20261225011550 | All of the above is gone. The menu bar has the color and the lines of the window in both layouts tried. The list of containers, the sections of Customize, a reason saved with Enter, the search field of the bookmarks and an Essential added by keyboard work. Text typed into a form came back after another command had closed it. Peek opens over an Essential. **Failed:** Escape in that Peek led to Home instead of the page under it. Two builds in between had shown the Space’s icon 5 px beside its line after Reset layout, and a Home section in Customize without a way back. |
| 25 December 2026 | `65328bd` | 20261225013534 | Escape in Peek goes back to the Essential under it. 24 more tabs, the arrows of the strip, full screen and a second window were tried in the build before. **Failed:** with close buttons on “Always”, the mark of a sleeping tab pushed its button 24 px out of line. |
| 25 December 2026 | `cf6b31f` | 20261225014115 | Started the normal way with the profile of the evening before: its tabs are back, the close buttons stand in one line, and Home opens. All 48 browser tests passed on this commit in Firefox for Linux. |
| 25 December 2026 | `2fc197e` | 20261225024310 | Four builds in a row, each with the fault of the one before put right, by hand with a normal start. **Failed before, right now:** the menu of a tab restored after a start had two commands without a name. With the black contrast theme of Windows (`hcblack.theme`) the window kept the color of the Space, then the selected tab and the open Home button could not be read. The form for a new Space showed a lone 0 under containers that no Space uses. Not tried: the other three contrast themes. All 48 browser tests passed on this commit in Firefox for Linux. |

## Speed and memory

`tests/windows/speed.ps1` on 25 December 2026, commit `9c13842`, build 20261224223738, next to stock Firefox 153.9.0 in the same virtual machine. Each value is the middle of five starts. These numbers compare the two browsers. They are not the speed on a real PC.

| What | Sennit | Firefox |
| --- | --- | --- |
| Ready to use after the start | 514 ms | 483 ms |
| First paint | 461 ms | 174 ms |
| Memory before opening tabs | 420 MB | 526 MB |
| Memory with 100 tabs | 1,200 MB | 1,285 MB |
| Memory one minute after closing them | 448 MB | 554 MB |

**Why Firefox paints first.** From its second start on, Firefox puts up a placeholder window 33 to 57 ms after the start, before the browser itself is loaded (`mozglue/misc/PreXULSkeletonUI.cpp`). It shows Firefox’s toolbar. Its very first start has no placeholder and painted after 436 ms, as Sennit does. Sennit leaves the placeholder out, because it would show the wrong colors and the tabs in the wrong place.

**Closed and opened again, beside Zen and Firefox.** `tests/windows/reopen.ps1` in the same virtual machine on 31 December 2026, on the build of `v0.1.0-alpha.4`. A YouTube Short stood in front, and YouTube, Wikipedia, GitHub and Stack Overflow were open too. The browser was closed and opened again, and ten seconds later the other tabs were clicked one after another. Three rounds by turns, middle values, public sites over the real network.

| | Sennit, 16 GB or more | Sennit, 8 GB | Zen | Firefox 153.9.0 |
| --- | --- | --- | --- | --- |
| The Short in front is shown | 1,462 ms | 1,474 ms | not in front | 1,592 ms |
| The Short plays | 1,732 ms | 1,767 ms | | 1,841 ms |
| A click on another tab shows its page | **19 ms** | 184 ms | 313 ms | 373 ms |
| Slowest such click | 334 ms | 2,042 ms | 1,887 ms | 1,855 ms |

With 16 GB five tabs load ahead, so all four were ready. The virtual machine has 8 GB, where two do, and the first column was made with the setting for more memory. Zen opened with another tab in front, and its Short needed 662 and 677 ms after a click. The start itself is as fast as Firefox’s and not three times faster than anyone’s: most of it is the network and the page.

**Beside Edge and Firefox.** The same measurement as in `Sennit-smoothness.cmd`, in the same virtual machine on 31 December 2026, on the build of `v0.1.0-alpha.4`, each with an empty profile. It is one run, and the reference setups are still to come (DLY-08).

| | Sennit | Firefox 153.9.0 | Edge |
| --- | --- | --- | --- |
| Start until the page has its title, middle of five | 600 ms | 524 ms | 293 ms |
| Memory with ten small pages, 45 seconds after the start | 595 MB | 660 MB | 322 MB |
| Work of the processor in one idle minute after that | 0.33 s | 1.06 s | 1.95 s |

Edge starts faster and needs less memory. Most of that distance is Firefox’s own. Of the start, 76 ms are Sennit’s. An earlier run on the same day gave Sennit 618 ms, 571 MB and 0.22 s, and Edge 305 ms, 332 MB and 0.08 s, so the idle work differs from run to run.

## Network

`tests/windows/network.ps1` on 25 December 2026, commit `76b6ce2`, build 20261224233536: a new profile, its first launch and 60 minutes without anyone touching it. Windows itself reported the names and connections. **Nothing went to Mozilla’s usage, study, crash or advertising services.** All first requests came within 30 seconds of the start.

| Address | Owner | Purpose |
| --- | --- | --- |
| `firefox.settings.services.mozilla.com`, `firefox-settings-attachments.cdn.mozilla.net`, `content-signature-2.cdn.mozilla.net` | Mozilla | Remote settings: certificate, tracking and extension block lists, and the signatures that protect them |
| `push.services.mozilla.com` | Mozilla | An open line for messages from websites the person allowed, and for news of remote settings. It is there even when no website uses it. |
| `detectportal.firefox.com` | Mozilla | Is there a sign-in page of a hotel or café in the way? |
| `example.org`, `cloudflare-dns.com`, `ipv4only.arpa` | IANA, Cloudflare | Names that are only looked up, to see whether the connection works (`NetworkConnectivityService.cpp`) |
| `services.addons.mozilla.org` | Mozilla | Facts about the installed extensions |
| `aus5.mozilla.org`, `ciscobinary.openh264.org` | Mozilla, Cisco | The H.264 part for video calls |
| `update.googleapis.com`, `dl.google.com` | Google | The Widevine part for protected video. It is fetched 21 seconds after the first start, **without asking**. |

`mozilla.map.fastly.net` and `d156sk07toobyl.cloudfront.net` were also looked up. They are names of delivery networks, not further services. Connections shorter than 0.7 seconds can be missing from the list of connections, but their names are not.

The same capture on 31 December 2026, build 20261231013253 of `10edf24`, now with icons of websites and the first launch: the same names, and Google’s part for protected video came from `edgedl.me.gvt1.com` instead of `dl.google.com` (`widevinecdm.json`). The last new name was asked for 30 seconds after the start.

**For the owner:** Widevine reaches Google before anyone plays a protected video. It can wait until a website asks, which also puts off the licensing question in R-10.

## Outside services

Read on 25 December 2026 in the pinned source and in the finished build (`AppConstants.sys.mjs`). “Permission” is what the provider’s own pages say. Mozilla’s pages that were read do not say whether a browser made from Firefox may use its servers. That is **unproven**, and the owner has to ask Mozilla before the beta.

| Service | Who runs it | In our build | Permission and key |
| --- | --- | --- | --- |
| Warnings about phishing and dangerous downloads | Google | **Off.** The build has no key, and `SafeBrowsing.sys.mjs` skips Google’s lists without one. Settings says so in plain words. | Needs our own key. Google allows [non-commercial use only](https://developers.google.com/safe-browsing/v4/usage-limits), meaning “not for sale or revenue generating purposes”, and wants people [told about its limits](https://developers.google.com/safe-browsing/terms). |
| Tracking protection lists | Mozilla, through remote settings | On, no key needed | Unproven |
| Location for websites | Windows. Google’s service is left out of Windows builds (`all.js`). | On, asks for each website | No key needed |
| Page translation | Mozilla, through remote settings. The translation itself runs on the PC. | On, fetches a language when it is first used | No key needed, permission unproven |
| Extension updates and the block list for harmful extensions | Mozilla (`versioncheck.addons.mozilla.org`, remote settings) | On | No key needed, permission unproven |
| Remote settings, which also carry certificate lists | Mozilla | On | No key needed, permission unproven |
| Check for a network’s sign-in page | Mozilla (`detectportal.firefox.com`) | On | No key needed, permission unproven |
| Video with copy protection (Widevine) and the H.264 part for calls | Google and Cisco, found through `aus5.mozilla.org` | On, not tried with a paid video service | Permission unproven |
| Crash reports | Mozilla | **Left out** of the build | Our own server is planned for M9 |
| Browser updates | Mozilla | **Left out** of the build | Our own place is planned for M9 |
| Usage reports and studies | Mozilla | **Left out** of the build or off | None |

## Not run yet

ENG-03 waits for the Firefox release expected on 12 January 2027. On 25 December 2026 no ESR newer than 153.9.0 was published. As a small trial all 11 patches were applied to the source of 153.8.0, and each fitted. That says little, because none of the 41 files they change differs between 153.8.0 and 153.9.0, and nothing was built from it. These need a real Windows PC: an alert while the PC sleeps (ENG-06), the icon at 150% and 200% (ENG-08) and every frame rate, which belongs to M1.
