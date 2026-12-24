# What people need from a browser

[Overview](../README.md) · Background for the [broader Windows research](perspectives.md)

See [layout research](layouts.md) for conflicting preferences about width and hover, and [field tests](field-tests.md) for how to evaluate them on Windows.

For the new comparison of onboarding, specialist tools and task-centered browser studies see [identity research](identity.md).

## What makes someone switch?

The best reason to try a browser may be a new capability. The reason to stay may be as ordinary as finding an old bookmark on the first try.

In [Verian’s UK mobile browser study, figure 6.5](https://assets.publishing.service.gov.uk/media/66b47c8afc8e12ac3edb0c3e/Verian_Mobile_Browsers_Research_Final_Report.pdf#page=47), familiarity (65%) and ease of use (62%) led stated reasons for preference. Around four in ten cited each of brand trust, device sync and continuity of saved data. This was a phone survey. Treat it as a reason to test migration on Windows, without assuming the percentages transfer.

**Implication.** Let people try Sennit alongside their existing browser. Keep familiar shortcuts, offer a reversible import and let them choose when to make it the default. Ask which essential extension or phone workflow they would miss before adding more features.

## What breaks during everyday use?

| Evidence | What it suggests for Sennit | What remains uncertain |
| --- | --- | --- |
| [Carnegie Mellon research on tab overload](https://www.cmu.edu/news/stories/archives/2021/may/overcoming-tab-overload.html) found that tabs serve as reminders and people fear losing the effort spent finding information. | Save the reason for returning with the pages. Make saved work easy to find. | Will people bother to write a note? |
| [Mozilla Connect discussions](https://connect.mozilla.org/t5/ideas/idb-p/ideas/label-name/tabs?attachment-id=321) include requests for reusable groups and control of tab placement. [Browser community replies](https://www.reddit.com/r/browsers/comments/1yoik6v/what_is_the_single_most_important_thing_a_browser/) also describe frustration with sidebars taking up space. | Offer a familiar default and a reversible layout choice. | Forum contributors self-select. These requests cannot establish market share. |
| [WebAIM survey 10](https://webaim.org/projects/screenreadersurvey10/) found 71.6% of respondents used multiple desktop or laptop screen readers. | Test the same task with multiple Windows assistive technologies and keyboard alone. | Actual behavior in a custom browser interface needs direct testing. |
| [Pew research on online privacy](https://www.pewresearch.org/internet/2023/10/18/how-americans-protect-their-online-data/) documents steps people take to limit data use and skepticism about privacy notices. | Show what stays on the device at the moment of saving. Make deletion easy to verify. | US attitudes do not settle willingness to use cloud sync elsewhere. |
| [Browser switching discussion](https://www.reddit.com/r/browsers/comments/1yoik6v/what_is_the_single_most_important_thing_a_browser/) raises resource use, blockers, extension support and sync. | Test on modest hardware with real extension workflows. | Enthusiasts and vendors participate. Treat this as an interview guide. |

## Where existing tools already help

- [Edge Workspaces](https://support.microsoft.com/en-gb/edge/getting-started-with-microsoft-edge-workspaces) groups related sites and files. Compare against an organized workspace as well as an ordinary tab strip.
- [Vivaldi Sessions](https://help.vivaldi.com/desktop/panels/sessions-panel/) lets people save, inspect and edit sets of tabs. Saving and restoring a group alone offers little differentiation.
- [Workona](https://workona.com/help/workona-tasks-notes/) already connects tasks, notes and resources. Test whether one optional next step at closing time saves effort for people who dislike maintaining a project dashboard.
- [Chrome Memory Saver](https://support.google.com/chrome/answer/12929150?hl=en-GB) accounts for active media and other activity. Test calls, forms and uploads before claiming memory savings.
- [Firefox Sync](https://support.mozilla.org/en-US/kb/sync) and [profiles](https://support.mozilla.org/en-US/kb/profile-management) illustrate two separate needs. People want continuity across devices and boundaries between identities.

The proposed difference is how little organizing a person has to do before leaving and how few pages they need to reopen. Competitor documentation establishes available features. It cannot tell us which experience wins.

## Gaps to investigate

This review covers public English-language sources. No original interviews or Windows benchmarks have been conducted. Recruit beyond browser forums, including people with low bandwidth, shared computers, assistive technology, managed work accounts and multilingual workflows.

Ask people to describe the last time they lost a page, abandoned a browser switch or recovered from an unexpected restart. Ask what they did next and what it cost them. Let them demonstrate with invented examples. Record whether the problem recurs, what already works and what would rule out Sennit. Avoid collecting personal URLs or screenshots.
