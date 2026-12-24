# What broke when we challenged Sennit

[Review index](../README.md) · Review of the design and offline demos

**Update, 24 December 2026.** The product was called Skein when this review was written. The owner has since chosen Gecko and a full-featured first beta built in [milestones](beta.md). The findings below still apply to it.

**Decision at the time of review. Proceed to a small Windows prototype. Hold a daily browser release.** Repeated testing reproduced faults in the offline demos, the written rules and a working persistence prototype. The evidence below separates them. There is no production browser here to test.

## What the database proves

Imagine pressing Save, losing the browser before the confirmation appears and pressing Save again. The question is whether you get one complete item, two reminders or a broken bookmark. Words alone cannot answer it. The isolated Python prototype uses SQLite to persist a sample link, note, callback registration and operation receipt. The callback represents an alert that might arrive later. The test never sends a Windows notification.

Run `python3 checks/storage.py` on the extracted package. All files are temporary. No real browsing history or account is used. SQLite is a test implementation. Choosing production storage remains a separate decision.

| Round | Demonstrated failure | Change and retest |
| --- | --- | --- |
| 1. Replays | Retrying a deleted save returned a phantom success. Reusing its ID with a different note acknowledged the wrong draft. An old backup accepted a callback. | Compare typed input with the original operation. Reject reused IDs with different content and deleted targets. Require a separate local registration for every active callback. |
| 2. Missing state | Removing the registry broke the callback lookup. Dismissing an already dismissed alert changed the task. | Missing registrations return no content. A second dismissal fails without advancing the revision. |
| 3. Restore and type errors | A stale window could delete a restored record after revisions coincided. SQLite accepted a boolean as revision one. | Change the profile lifetime on restore. Reject stale handles and validate types at the API boundary. Only fictional HTTPS origins are accepted in this fixture. |
| 4. Failure during recovery | A forced database error during alert cleanup allowed a subsequent normal open. Future database versions accepted writes. | Mark restore pending before copying, block normal opens until cleanup commits and reject unknown versions before schema edits. |

The suite exits child processes abruptly after writing a task, registration, receipt and after commit. Each uncommitted exit must leave zero visible task, alert and receipt rows. After commit there must be exactly one of each, including after a retry. Eight concurrent retries must produce one task ID. Two competing edits against one revision must produce exactly one successful change.

The 18 storage checks include negative controls. See `checks/before-after.txt` for recorded failures against earlier temporary versions and `checks/results.txt` for the current run. The package includes the corrected source and tests. Historical snapshots are not included.

**Limits.** These are process exits at selected boundaries, not power cuts during disk writes. The restore protocol assumes an offline copy with no active writers. Call `Library.begin_restore(path)` before copying and reopen with `restoring=True`. Copying both databases behind the running app’s back can bypass this protocol. The tests do not establish file confidentiality, backup authenticity, scheduling accuracy, or engine integration.

## Try to break the preview

| Do this | What happened in the original | Required behavior now |
| --- | --- | --- |
| Type “Where is the passage?” into the opening question. Change the interest to travel. Save. | Home showed the train question instead. The other draft still existed, but the wrong action was saved. | Editing pins the tool until a deliberate switch. Home shows the typed question. |
| Save a sample and press Pick up here. | The result replaced the source label. | Source, question and result stay visible together. |
| Save a sample, return to setup, type a different draft and skip. | The previous saved sample disappeared. | Discard the unsaved draft and preserve the last committed sample for this session. |
| Choose Follow suggestions or undo the last edit by keyboard. | Focus stayed on a hidden or disabled button. | Move focus to the selected tool or the tab-position control first. |
| Switch a selected last tab from a vertical list to a narrow horizontal row. | The active tab could be clipped in the simulated strip. | Scroll the strip to reveal the selection and recheck on resize. |

Repeat the first two cases on the [original review at commit 93b504c](https://github.com/SAKTHIVEL280/sennit/blob/93b504c907627fbf890e348ef3e1a60478ffd875/Skein-review.html) and on the revised file. Download each HTML file for local use. The checks below execute inline JavaScript with simulated controls. They cannot assess real browser rendering, focus behavior or screen readers.

## Attack the rules before writing the browser

| Scenario | Why the first answer fails | Rule after retesting |
| --- | --- | --- |
| A saved work tab has the same address as personal mail. | A profile can contain multiple signed-in sessions. Even one container can change accounts. | Resolve the destination first. Hide unrelated sessions. When the account is uncertain, ask. Never identify a person solely by a container label. |
| A tab navigates while the save dialog is open. | The bookmark can commit successfully while the tab now contains an unrelated draft. | Recheck the specific tab, navigation, content and context at close time. If unverifiable, leave it open. |
| A reminder fires after the record was deleted and recreated. | Checking “armed” misses edits. Adding a revision check still fails when a new record starts at the same revision. | Reject a click unless the accessible record, lifetime, occurrence, revision and armed state all match. Invalidate before cleanup. OS text stays generic even if cancellation loses the race. |
| Window A applies left tabs. B chooses right, then left. A fails. | A blind rollback loses B’s edit. Comparing the current value also fails because B chose the same final value. | Use per-field revisions. Then test destruction and recreation of the Space. Even the revision can repeat. Include the Space lifetime in the atomic check. |
| A finished bookmark has a pending reminder. | One chapter treated completion as archival. Another allowed a separate alert to outlive the completed task. | Done and archive are separate, both invalidate outstanding alerts. Reopening requires explicit rearming. Dismissal alone leaves the task open. |

See [navigation](product.md), [closing](design.md), [reminders](home.md), [record lifecycle](resilience.md) and [layout recovery](field-tests.md) for the resulting rules.

## What the independent checks found after the first fixes

**A hidden draft could close with another Space.** The first decision table allowed closing the window when Study became empty even though Work still held a draft. The corrected [Home tables](home.md) consider tabs across the entire window. The checker parses the Markdown directly. It checks 168 combinations and 16 close-command outcomes, and requires 82 deliberately broken variants to fail.

**Two failed renders can revive a failed edit.** Start at top. A writes left and B writes right. A fails first. B then fails and restores left, which was never a successful layout. Revision checks alone missed this. Stage proposals individually and choose the newest confirmed submission. Two SQLite connections exercise 264 ordered schedules with 1,296 intermediate checks, 120 restarts and 528 duplicate or contradictory replies. These are controlled event orders, not parallel rendering.

**A correct review can still close the wrong page.** Replace a tab after the warning reply but before the dispatched close. The final engine operation must revalidate and close as a single serialized action. Otherwise leave closing manual. The model exercises 152 timing and consent cases.

## Evidence you can rerun

From the extracted review package run `python3 checks/review.py` with Python 3 and Node.js on the path. The suite uses temporary databases and needs no network. Run only against trusted review files because the preview checker executes their JavaScript. To compare the previous demo, run `node checks/preview.cjs path/to/old-review.html`. The original should fail at least the first two checks.

- The preview suite covers 48 explicit selection paths, 24 layout configurations, all 552 distinct ordered layout changes and nine saved versus edited tool combinations. Focus and geometry are simulated.
- The model enumerates 512 same-address contexts and 128 combinations of close conditions. Its booleans describe known inputs. If actual engine state cannot establish a condition, require confirmation or leave the tab open.
- Breadth-first exploration visits 3,078 reminder states across 9,206 transitions to depth nine and 294 layout states across 516 transitions to depth seven. A transition is one modeled event. Counts do not represent independent user trials.
- The original eight weaker rules, two additional timing rules and one overlapping-render scenario must each produce a counterexample. The checker fails if a weak rule survives or a corrected model fails. The variants illustrate possible mistakes. They were never deployed.
- The link check covers local references, chapter presence and four retired phrases. It cannot interpret arbitrary changes to prose or verify external evidence.

The reminder model represents one item, one in-flight request and a queued and delivered slot. It checks stale clicks, not guaranteed delivery or cleanup. It treats lifetime IDs as unique. Test restoring an old backup on a real machine with a new registration namespace before allowing alerts. The layout model covers one field in two windows. It does not prove cross-field transaction recovery.

## Reasons to reject the product even if every check passes

1. **Setup costs more than it saves.** Compare immediate browsing, a task-only suggestion and the role-plus-interest flow. Let users skip. Measure time to the first correct action and useful features still enabled after a week. If roles add friction without sustained benefit, remove the role question from first launch.
2. **The new feature is another inbox.** Compare plain bookmarks, bookmarks with a next-step note and the same note with a return action. Measure total setup plus return effort, source accuracy and unfinished backlog after four weeks. Drop the extra action if it does not earn its place.
3. **People cannot tell which account will open.** Ask users to predict the destination before touching a link, especially after moving a tab. A confirmed cross-account exposure stops the pilot. If wrong predictions recur, simplify the model before adding features.
4. **The project cannot keep up with upstream.** Rebuild across an actual engine update, recheck extension behavior, migrate a disposable profile and rehearse a failed signed update. Pause public distribution if this cannot be repeated safely.

No study participants, Windows builds, OS alert deliveries or extension installations were tested here. Every future change to these rules should add a failing example first and keep it after the fix.
