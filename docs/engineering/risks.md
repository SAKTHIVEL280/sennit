# Risk register

Review at the start of every milestone. Remove a risk only with a link to the evidence that settled it.

| ID | Risk | Likelihood | Impact | Response | Early sign | Settled in |
| --- | --- | --- | --- | --- | --- | --- |
| R-01 | Firefox security updates outpace the project | High | Severe | Few small patches, rehearsed upgrades, 72-hour target | A point release takes more than a day to merge | M0, then ongoing |
| R-02 | Everything in one beta delays outside feedback | High | High | Owner accepts each milestone. Show milestone builds to a few trusted people if the owner agrees. | A milestone is accepted late or skipped | Every milestone |
| R-03 | A Windows build cannot be made from the Linux development machine | Medium | High | Prove it first in M0. Fall back to a Windows machine or Windows build server. | The cross-build steps fail on the current ESR | M0 |
| R-04 | An animation cannot hold 60 FPS on the 8 GB laptop | Medium | High | Compositor-only motion, one page resize, ship without animation if needed | Repeated layouts in a profile | M1 |
| R-05 | A page opens in the wrong account | Medium | Severe | Routing rules, visible container labels, prompts when unsure | Testers predict the wrong destination | M3 |
| R-06 | Saved work is lost | Low | Severe | One transaction per save, fault drills, backups before migration | Any failed drill | M4 |
| R-07 | Windows misses or duplicates reminders | High | Medium | Never promise alarms. Keep a missed list and check on every wake. | Alerts differ from the database | M0 trial, M6 |
| R-08 | A theme or layout hides a security signal | Medium | Severe | Protected surfaces outside theme reach | An imported file changes the address area | M8 |
| R-09 | Unsigned or unknown installer triggers Windows warnings | High | Medium | Obtain signing early and test on a clean PC | SmartScreen warning on the test build | M9 |
| R-10 | Protected video does not play | High | Medium | Decide on licensing and publish the limit | Test streaming site fails | M9 |
| R-11 | “Pick up here” becomes another neglected list | Medium | High | Compare with plain bookmarks during M5 | Items are saved and never reopened | M5 |
| R-12 | One person holds all knowledge and access | High | High | Written build steps, backups, documented owners | A step works on only one machine | M0, M9 |
