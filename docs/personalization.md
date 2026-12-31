# Suggestions people can skip, change or combine

[Review index](../README.md) · [Try the suggestions example](../Sennit-review.html#setup)

## From installation to a useful first page

The installer installs Sennit. A [setup window](product.md) then asks ten short questions and starts the browser. Its last question lets a person write a first task and choose what Home shows. Setup never returns by itself.

**Proposed.** Role and interest suggestions are not part of setup, which is long enough. The prompts below open from **Find tools for me** in Settings, whenever the person wants them.

[Apple’s onboarding guidance](https://developer.apple.com/design/human-interface-guidelines/onboarding) favors brief, optional, hands-on experiences. [GOV.UK’s question design](https://design-system.service.gov.uk/patterns/question-pages/) calls for a reason behind each question. A [Firefox user’s complaint](https://connect.mozilla.org/t5/ideas/setup-nagging-quot-finish-setup-quot-message/idc-p/100482) describes a persistent setup reminder for an import they did not want. These support a simple rule. Skipping is a finished state.

**Built so far (CUS-08).** **Sennit Settings → Home → Find tools for me** asks three questions on one page, each with answers to press. It shows at most three tools and why, and **Show all tools** lists every one. **Add to Home** and **Add to the bar** only mark a place. A line at the end says exactly what would change, **Put them there** does it, and one Undo takes it back. **Try it** opens a tool at once. Answers live only as long as the page is open: they are not stored, sent or guessed. The list is `Tools.sys.mjs`, and `tests/tools.mjs` checks its order. Sample pages and changes for a single Space beyond its own Home are not built.

| Prompt | What it changes | How to decline or revise |
| --- | --- | --- |
| “What do you do here?” | Optional role examples include development, study, design and everyday planning. Match a relevant example in the tool list. | Choose as many as fit, select something else or leave blank. No employer or other identifiers. |
| “What do you enjoy?” | Reading, making, travel, photography, music or another interest can bring a different suggestion into view. | Skip, choose a task directly or remove any suggestion. No automatic feeds. |
| “What would help today?” | Explicit goals such as compare, pick up a tutorial or check a website take priority. | Show all tools with examples, including tools unrelated to earlier answers. |
| “Where should it appear?” | Offer command only, a current-Space shortcut or a Home card. Show the exact change. | Default to command only. Leave all other settings untouched. |
| “Try it with sample pages” | Demonstrate one action and the resulting saved item. | Back keeps the current choices in memory. Skip discards uncommitted edits only. No account, sync, import or default-browser prompt. |

Roles and interests are hints for this one session. Keep only chosen tools and placements. Never infer a role from visited sites, names, email domains, installed software or other profiles. No role should lock a capability, set a privacy level, switch identity or choose the side of the tab strip. Keep **All tools** in the same location.

The offline example simplifies the flow to one role, one interest and one sample action. Save the sample, go back, edit the text and skip. The last committed sample remains visible for this session and the unsaved edit disappears. Reload clears all demo data. In the product, skipping setup never deletes a saved bookmark or task. The proposed product also supports multiple selections, placement controls and an empty selection.

## Tool catalog to validate

Every row is available to everyone. The left column names a situation in which to demonstrate it. The middle column is the smallest useful action. The last column limits scope and identifies the trap to test.

| Situation | What a person can do | Failure or limit to handle |
| --- | --- | --- |
| Developer reproducing a bug | Save an issue, test page, viewport width and expected behavior. Reopen the check and copy a plain-text reproduction note. | Never capture cookies, headers, console logs or credentials. A resized desktop page cannot establish mobile compatibility. |
| Student studying a paper | Save a selected claim and a question. Return to the passage and reveal your own answer after recall. | If the text changed, show the saved excerpt beside the source and mark the match unverified. |
| Researcher comparing findings | Put two claims, dates, source locations and caveats alongside one another. Export links and notes. | Keep contradictory findings visible. Do not invent missing authors, dates or citations. |
| Designer handing off feedback | Attach a small user-selected region and expected change to a page and viewport. Compare with a later capture. | Defer capture until redaction and preview are tested. Start with typed descriptions. |
| Writer checking facts | Keep a statement with its primary source and an “unverified” flag. Filter unfinished checks before publishing. | A live URL does not establish that the claim is true. |
| Teacher opening a lesson | Prepare an ordered set of links with private presenter notes. Open just the next link. | Show a sharing preview that omits notes and other Spaces. Do not share automatically. |
| Person planning a project | Link an agenda item to one source and a next decision. Reopen the relevant pair before a meeting. | A local reminder should never send invitations or reveal confidential titles on the lock screen. |
| Traveler planning a route | Compare a timetable and map, attach a local departure time and revisit before leaving. | Clearly label saved times. Require fresh verification of schedules. |
| Shopper choosing between products | Record variant, unit price, return period and capture date. Highlight unanswered questions. | No silent scraping, purchase, affiliate substitution or comparison across incompatible units. |
| Musician or learner following a video | Save a practice point with an explicit timestamp, difficult passage and next exercise. | Fall back to time text if seeking is unavailable. Never download protected media. |
| Photographer collecting references | Save a source, creator credit, usage note and intended shot. Review references side by side. | Availability on the web grants no assumed reuse rights. |
| Home cook or maker | Save the next instruction with a timer. Return to the exact step after interruption. | A timer is advisory. Keep the original instructions visible and preserve progress when a card is hidden. |
| Person who wants quiet | Use ordinary browsing, a blank Home and command search only. | Check that updates do not repopulate cards or display a setup badge. |

**Shared features.** All users retain [Home and widgets](home.md), [tab and toolbar controls](layouts.md), [Spaces, pins, containers and Focus](product.md), [privacy and extensions](privacy.md) and [ordinary browser functions](requirements.md). Accessibility is part of every workflow. The [W3C familiarity pattern](https://www.w3.org/WAI/WCAG2/supplemental/patterns/o8p04-interface/) supports a route back to a known interface.

## Recommendation rules and edge cases

1. Use a bundled, reviewed catalog with stable identifiers. Show the stated task first, then interest matches, then role matches. Break ties by fixed catalog order. Merge duplicates, preserve manual choices and cap suggestions at three. Provide a reason beside each one. Typing in a sample counts as a manual choice. Changing answers cannot silently switch an edited sample. Keep separate drafts until explicit discard or session end.
2. Keep existing preferences when several tools request the same location. Show a placement conflict and offer command-only access. A person choosing “blank Home” always wins over a suggested card.
3. Store selections per profile. Allow Space-level overrides. A developer who plays music can use both tools in one Space or put practice in Personal. Switching Spaces never transports a signed-in session.
4. If a tool is unavailable, explain why and offer a local alternative. Skip unavailable items when applying changes only after the person accepts the revised preview. An update cannot silently activate a previously unavailable feature.
5. Keep onboarding offline. Use system language and accessibility preferences without profiling. Reopen after a crash in the last working layout. Never restart the questionnaire automatically.
6. Removing a tool leaves its ordinary bookmarks and notes accessible. Explain which scheduled items remain. Offer separate deletion with confirmation. Export a layout without any personal content.

## What to build first

Implement just three experiments sharing one record format. A developer can reopen a check, a reader can recover a question, and a planner can compare two sources. Test each against the person’s current method. Add another tool only when users demonstrate a repeated problem and the existing tools cannot express it simply.
