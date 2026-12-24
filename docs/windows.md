# Windows development and testing

[Overview](../README.md) · Proposed plan for a fresh start

## Build on Linux, prove on Windows

Windows 11 x64 is the test environment, and only results from Windows count as evidence. Everything is downloaded and built on the owner’s Linux PC, by owner decision. Windows only installs and tests the finished app. GitHub’s free machines are too small for a browser build and run the repository checks only. See [where each job runs](engineering/architecture.md). Keep dependencies pinned. Decide older Windows and ARM64 support separately.

Start with the [Windows integration and field plan](field-tests.md), including the 96 base layout states. Measure default and customized windows separately.

## Optional study after the core layout prototype

Build a clickable prototype with fictional pages and local sample data. Compare it with participants’ existing method, including saved groups or workspaces if they use them. Use equivalent tasks and alternate which tool each participant tries first.

1. Recruit eight people for an exploratory round, including keyboard and screen-reader users, people who keep few tabs and people who keep dozens.
2. Give each person two comparable planning tasks. Interrupt them after they identify two options and an unanswered question. Record the time spent preparing to leave.
3. Return the following day. Time the first correct next action, count irrelevant pages reopened and ask what they thought was saved.
4. Repeat with a broken link, a failed write and an unsaved form. Observe whether people understand the recovery choices.
5. Compare each person’s total preparation and return time. Review errors and comments alongside the median. Report individual outcomes without personal browsing data.

**Proposed decision rule.** Continue if at least six of eight resume unaided, median combined time improves versus their usual method, and nobody loses work or exposes private data. This small sample guides iteration. It cannot establish population-wide demand. If writing a note costs more than it saves, test a version with only a selected return page.

## Engine options considered

**Decided on 24 December 2026.** The owner chose the Firefox-based build. The table and comparison method remain as the record of the alternatives.

| Candidate | Reason to try it | Evidence required |
| --- | --- | --- |
| Windows shell with WebView2 Evergreen | Quick way to test native controls and embedded browsing. Microsoft documents [runtime distribution and updates](https://learn.microsoft.com/en-us/microsoft-edge/webview2/concepts/distribution). | Verify [differences from Edge](https://learn.microsoft.com/en-us/microsoft-edge/webview2/concepts/browser-features), extension workflows, profiles, downloads, accessibility and update behavior. |
| Chromium-based browser build | Explore deeper control of tabs, browser UI and extension behavior. | Reproduce a clean [Windows build](https://chromium.googlesource.com/chromium/src/+/main/docs/windows_build_instructions.md), measure resources and rehearse an upstream update. Verify distribution rights separately. |
| Firefox-based browser build | Explore adapting an existing browser interface and add-on system. | Follow [Mozilla’s Windows build guide](https://firefox-source-docs.mozilla.org/setup/windows_build.html), measure patch maintenance and verify required add-ons and sign-in flows. |

Run the same scenario on viable candidates. Reject any option that cannot meet essential compatibility, update or isolation requirements. Among remaining candidates favor the smallest ongoing maintenance cost. A fast prototype alone cannot settle this decision.

## Record results on Windows

- Test the two reference setups in [motion](motion.md), then a borrowed 8 GB PC before the beta. Record OS, engine build, power mode, display scaling and extension set.
- Run cold launch and warm launch separately. Repeat five times with 1, 20 and 100 sample tabs. Record time to usable address bar, peak working set across processes, idle CPU and resume latency.
- Compare against Edge using identical pages and profiles with equivalent settings. Report ranges and failures. Avoid claims about battery life until measured unplugged under matched conditions.
- Record frame rates for every animation in the [motion catalog](motion.md) on both reference setups. A missed frame while plugged in is a failure, and so is any flutter on battery.
- Test keyboard only, Narrator, NVDA and, where available, JAWS. Check screen-reader announcements, reduced motion, high contrast, snapped windows and mixed-DPI monitors.
- Before real browsing, review permissions, origin display, sandboxing, profile storage, update delivery and the handling of sensitive addresses. Keep sample data until these checks pass.

Follow the [delivery sequence](delivery.md) for the core project. The M0 checks in the [beta scope](beta.md) must pass before interface work depends on the engine.
