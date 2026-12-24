# Other reasons people choose or leave a browser

[Review index](../README.md) · Evidence and candidate requirements

The rows below describe situations to investigate. A community post establishes that someone experienced a problem. Vendor documentation establishes that an approach exists. Neither tells us how many people want it. Priorities here reflect consequences and dependencies, with no claim of market ranking.

## At the moment of switching

| Report or precedent | What to ask | Candidate response |
| --- | --- | --- |
| [Browser Choice Alliance Windows survey](https://browserchoicealliance.org/the-browser-choice-gap-the-disparity-between-what-users-want-and-what-users-experience/) reports strong interest in simpler default selection. The sponsor advocates for browser choice. | Can people try Sennit without reorganizing Windows? | Open alongside the default browser. Explain HTTP, HTTPS and PDF associations separately. Offer one route to Windows settings and no repeated prompts. |
| [An account of switching back](https://www.reddit.com/r/browsers/comments/1yq35qq/i_tried_really_hard_to_leave_chrome_im_back_on/) mentions sign-outs, a missing extension and PDF friction. | Which one missing tool would make you leave within a day? | Run a migration preview listing unsupported extensions and skipped data. Test restart, SSO, PDF opening, print and default password manager. |
| [Android and Windows requests](https://www.reddit.com/r/browsers/comments/1l745os/looking_for_the_best_browser_across_android/) combine sync, blocking and compatibility. | Is sending a link sufficient, or must the phone have full continuity? | Keep Windows scope honest. Test copy-link, QR handoff with a sensitivity warning and export before promising a second client. |
| [Windows profile icon requests](https://connect.mozilla.org/t5/ideas/separate-taskbar-icons-for-firefox-profiles-on-windows/idc-p/142761/highlight/true) | Can people distinguish work and personal contexts from the taskbar? | Use accessible names, icons and optional separate launch shortcuts. Test external links and multiple monitors. |
| [Enterprise policies](https://learn.microsoft.com/en-us/deployedge/configure-microsoft-edge?source=recommendations) | Is installation or sign-in controlled by an employer? | Identify managed settings, required certificates, proxies and extension policy. Keep unsupported corporate scenarios out of launch claims. |

## During a long session

| User concern | Candidate features | Test that might change the priority |
| --- | --- | --- |
| [Fan noise and memory pressure](https://www.reddit.com/r/browsers/comments/1s9iynk/what_is_the_lightest_and_most_secure_browser/) | Tab sleep controls, per-site keep-alive, energy mode and task manager with CPU and memory by tab or extension | Measure on a modest laptop while conferencing and sharing a screen. Preserve calls, checkout forms, uploads and active tools. |
| [People want different restore behavior](https://connect.mozilla.org/t5/discussions/restore-previous-session/m-p/24278) | Ask, resume, or start clean. Offer recently closed windows, groups, search, dated snapshots and selective restore. | Close windows in an unexpected order and interrupt an update. Can someone recover just one project without loading all sites? |
| [Lost sent tabs](https://connect.mozilla.org/t5/ideas/send-tabs-log/idc-p/15746) | Outbox with destination, retry and short local retention, optional clear immediately | Put the receiving device offline. Never tell users an item arrived without acknowledgement. |
| [Search shortcuts](https://connect.mozilla.org/t5/ideas/promote-and-enhance-user-made-quot-search-engine-quot-bookmarks/idi-p/520) | Custom engines, site keywords, one-off private engine, find-in-page count, search within tabs, history, downloads and settings | Type a work phrase and inspect where it goes. Resolve keyword collisions without accidentally sending it. |
| [Download manager requests](https://connect.mozilla.org/t5/ideas/feature-request-integrated-download-manager-like-idm/idi-p/76091) | Choose destination, queue, retry, resume when supported, bandwidth control, open folder and clear list separately from files | Lose connectivity mid-download. If the server cannot resume, explain restart and avoid duplicate files. |
| [Desktop web app requests](https://connect.mozilla.org/t5/ideas/bring-back-pwa-progressive-web-apps/idi-p/35/page/16) | Installable sites, separate windows, taskbar icons, link handling and permission management | Remove an app and check remaining data, shortcuts and notification grants. |
| [Split view requests](https://connect.mozilla.org/t5/ideas/split-screen-tab-in-tab-feature-view-more-than-one-tab-at-once/idc-p/122310/highlight/true) | Side-by-side sites, pane swap, optional linked scrolling and independent zoom | Can someone tell which pane owns a microphone request or download? |
| [Browser compatibility guidance](https://developer.mozilla.org/en-US/blog/baseline-unified-view-stable-web-features/) | Developer tools, responsive preview, network inspection, source viewing, localhost permissions and extension debugging | Test real local development, keyboard conflicts and feature support before promoting a developer edition. |

## While reading, watching or navigating with assistive tools

- [Low-vision research](https://webaim.org/blog/low-vision-survey2-results/) supports testing multiple contrast preferences. Offer per-site zoom, text scaling, editable fonts, reduced animation, visible focus, Windows contrast themes and a way to enlarge just the browser controls.
- [Screen-reader survey results](https://webaim.org/projects/screenreadersurvey10/) motivate testing more than one combination. Verify names, roles, focus movement, window titles, live status messages and keyboard alternatives to drag and hover. Avoid announcing a timer every second.
- [Reading mode and read aloud](https://support.microsoft.com/en-us/edge/use-immersive-reader-in-microsoft-edge) give a basis for testing adjustable line length, spacing, speed and voice. Include keyboard pause, resume and preserved reading position. Disclose any remote voice processing.
- [PDF translation requests](https://connect.mozilla.org/t5/ideas/translations-in-pdf-viewer/idi-p/55087) point to selection translation and source comparison. Test mixed languages, right-to-left layout, input methods, non-Latin URLs and print. Separate text PDFs from scans that require OCR.
- [Picture-in-picture caption feedback](https://connect.mozilla.org/t5/ideas/customize-picture-in-picture-pip-subtitles/idc-p/21344) suggests testing caption size, contrast and placement. Also test per-tab mute, audio indicators, media keys, casting demand, hardware acceleration and protected playback. List unsupported services explicitly.

## Where requests conflict

Compare [horizontal width requests and vertical hover feedback](layouts.md) before choosing defaults. Test both layouts with people who usually keep the browser unchanged.

| One preference | Another preference | Smallest test |
| --- | --- | --- |
| Restore everything | Never show yesterday’s work on launch | Ask once with a preview. Test private-window exclusion. |
| A clean address bar | Search every source instantly | Offer local search scopes with visible provider labels. |
| Strong filtering | Every payment and login works | Reproduce breakage and let people undo one narrowly scoped exception. |
| Reminders everywhere | No interruptions during focus | Provide a quiet inbox with a separate opt-in for alerts. |
| Automatic organization | Never move my tabs | Suggest a group, preview and undo. Keep automation disabled until selected. |
| Rich widgets | Instant blank page | Load only enabled modules after typing is available. |
| Custom everything | A browser family members can learn | Keep a conventional preset and an obvious reset, and test both with new users. |

## What this research still misses

These sources lean toward English-speaking enthusiasts and vendors. Recruit Windows users who stayed with defaults, people who abandoned a switch, users of assistive technology, people with unreliable connections and those on shared or managed machines. Include non-English speakers and Windows users who rely heavily on phones. Ask participants to rank actual dealbreakers and demonstrate their last frustrating task with sample data. Record contrary evidence alongside enthusiastic requests.
