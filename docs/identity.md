# What should people remember about Sennit?

[Review index](../README.md) · Product proposal and competitive research

**“I can close this and come back knowing exactly what to do.”** That is the sentence to test. A recognizable browser needs a repeated action people value even when the sidebar, colors and widgets look completely different.

## The signature interaction

Imagine finding a promising train connection while planning a hike. Choose **Pick up here** on the timetable. Leave one line, “Check the last train after sunset”, and attach the trail map. Close the pages when ready. On Saturday, Home shows the question with the two sources. **Compare** opens the pair in the intended Space. **Done** clears the prompt and leaves the map bookmarked.

A developer can use the same control on a bug report to save a failing viewport width and the expected result. A student can leave a question on a paragraph and return to the source. People can write their own instruction or keep a suggested one. Preserve the visible source alongside the next step. The suggested next action changes with the work.

**Interaction rule.** Use a single bookmark record for the source, an optional next step for intent and a small, typed action for the return. A simple bookmark still takes one action. No required project, folder, date or generated summary. Saving never closes the current tab. Existing [saved sets](design.md) become a way to attach several links to this record. Do not create another inbox.

**Visual identity.** Use a continuous line with two open endpoints beside the words “Pick up here”. The first endpoint marks the source. The second marks the next action. Reuse it in the bookmark editor, Home and search results. Keep the text label available at every scale. A monochrome version and explicit state text must work without color or motion. Avoid adopting another browser’s signature sidebar geometry. Test recognition with the name and logo hidden.

**Built so far.** The button beside the address and the entry in the menu open a small form. It asks “What will you do next?” and offers the other pages of the same tab group. In the menu of a tab the same entry saves all chosen tabs together, with the clicked one first. Enter saves, and Undo takes back the step and every bookmark it made. When saving fails, the words stay in the form and nothing is left behind. With Peek open it saves the page in Peek. Home shows the step with its pages, also after a restart. Private windows have neither the button nor the entry. Opening a step from Home brings its words back in a note beside the page, the [second design](../design/coming-back.html), which the owner chose on 26 December 2026. The answer is written there and saves itself. With two pages they stand beside each other, and the note lists what to compare, with an answer for each. A window under 1240 pixels shows one page at a time with a switch, and a page with less than 440 pixels beside the note has it underneath. A page that does not open is named, and its address stays saved. The note belongs to the tabs of its step: it is not there in other tabs, in full screen or after a restart, when Home opens it again. If another window changed the answer, both texts stay and the note says so. The form also offers the words that are marked on the page and the width of the page. On return Firefox’s search marks the words again, and the note says so when they are gone. The page takes its saved width, with a switch to all the room, and the note says so when the window has less. The [review of tabs to close](design.md) after saving is not built, and its look waits for the owner (PUH-04). Sennit never closes a tab here. The form, the note, its answer and two pages beside each other were seen in Windows on 26 December 2026. Marked words and a saved width were seen in Firefox for Linux only.

## What other products and studies change about the proposal

| Evidence | Consequence for Sennit |
| --- | --- |
| [Vivaldi offered three setup layouts](https://vivaldi.com/blog/vivaldi-4-0/). [VS Code profiles](https://code.visualstudio.com/docs/configure/profiles) bundle tools and settings for different tasks. | A profession picker is easy to imitate. Let users borrow individual tools without replacing their setup. |
| [Workona templates](https://workona.com/help/space-templates/) can prepare whole project environments. [Tabs.do research](https://lxieyang.github.io/assets/files/pubs/tabsdo-uist-2021/tabsdo-uist-2021.pdf#page=1) explored grouping pages by task. | Compete on the effort needed to leave and return to one unfinished decision. Compare with a strong existing workflow using organized tabs. |
| [Raindrop highlights](https://help.raindrop.io/highlights) support annotated passages. [Zotero](https://www.zotero.org/support/adding_items_to_zotero) captures web sources. | Keep a route back to the evidence and offer export. Avoid claiming a bookmark is a reliable citation or permanent copy. |
| [Polypane](https://polypane.app/docs/intro-to-panes/) has synchronized viewports. [Chrome DevTools](https://developer.chrome.com/docs/devtools/workspaces?hl=en) can save changes to local files. [Figma](https://help.figma.com/hc/en-us/articles/15023193382935-Compare-changes-in-Dev-Mode) compares design revisions. | A compact developer tool should preserve a reproducible check and hand it to the specialist tool. Do not promise a second IDE. |
| [Chrome shopping tools](https://support.google.com/chrome/answer/11625545?hl=en) provide price tracking. [Microsoft describes migrating Collections](https://support.microsoft.com/en-us/edge/organize-your-ideas-with-collections-in-microsoft-edge). | Capture the exact variant and decision criteria the user cares about. Provide a local export from day one so a discontinued feature cannot strand their work. |

The [Tabs.do authors](https://lxieyang.github.io/assets/files/pubs/tabsdo-uist-2021/tabsdo-uist-2021.pdf#page=1) reported that seven of ten participants continued daily use for over ten weeks after their study. They also described open questions about accumulated tasks, clipping and connecting saved pages to specialized work. That small sample warrants a follow-up experiment. It does not show that Sennit will succeed.

A [controlled menu experiment](https://www.cs.ubc.ca/labs/edapt/papers/findlater2004.pdf#page=1) found static menus faster than menus that reorganized automatically. User-configured menus also outperformed automatic ones under some presentation orders. It studied split menus, not modern browsers. The practical hypothesis is to keep positions stable and make suggestions in a predictable place. Test this separately from the visual style.

## Test whether Sennit earns a distinct identity

1. Recruit people who use plain bookmarks, workspaces, specialist tools and no organization system. Include people who regularly abandon browser setup. Compare against the method each already uses.
2. Give each person two comparable decisions. Counterbalance the order. Interrupt them midway and have them finish the following day. Record total preparation plus return time, correct source, choice accuracy, abandoned steps and duplicate records.
3. Compare three variants with the same visual treatment. A offers ordinary bookmarks, B adds a next-step note, C adds the return action. If C increases effort without improving completion over B, keep B.
4. After a week, remove all branding from a short interaction and ask what product they remember and why. Ask for an unaided explanation before showing names. If participants recall only “a sidebar” or the questionnaire, the identity hypothesis failed.
5. At four weeks ask users to find a forgotten item, clear stale items and export their work. Count accidental resurfacing and reminders ignored. Separate novelty from durable usefulness.

Track each outcome by task and device. Treat these as directional tests until recruitment and sample size justify broader claims. No interviews, uniqueness audit, trademark review or performance benchmarks have been completed. For rollout and safety see [implementation checks](resilience.md).
