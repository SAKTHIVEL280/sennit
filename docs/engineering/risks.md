# Risk register

Review at the start of every milestone. Remove a risk only with a link to the evidence that settled it.

| ID | Risk | Likelihood | Impact | Response | Early sign | Settled in |
| --- | --- | --- | --- | --- | --- | --- |
| R-01 | Firefox security updates outpace the project | High | Severe | Few small patches, rehearsed upgrades, 72-hour target | A point release takes more than a day to merge | M0, then ongoing |
| R-02 | Everything in one beta delays outside feedback | High | High | Owner accepts each milestone. Show milestone builds to a few trusted people if the owner agrees. | A milestone is accepted late or skipped | Every milestone |
| R-03 | A Windows build cannot be made from the Linux development machine | Medium | High | Prove it first in M0. Fall back to building in the dual-boot Windows, which follows Mozilla’s documented route. GitHub’s free machines are too small. | The cross-build steps fail on the current ESR | M0 |
| R-04 | An animation cannot hold 60 FPS on the modest setup | Medium | High | Compositor-only motion, one page resize, ship without animation if needed | Repeated layouts in a profile | M1 |
| R-05 | A page opens in the wrong account | Medium | Severe | Routing rules, visible container labels, prompts when unsure | Testers predict the wrong destination | M3 |
| R-06 | Saved work is lost | Low | Severe | One transaction per save, fault drills, backups before migration | Any failed drill | M4 |
| R-07 | Windows misses or duplicates reminders | High | Medium | Never promise alarms. Keep a missed list and check on every wake. | Alerts differ from the database | M0 trial, M6 |
| R-08 | A theme or layout hides a security signal | Medium | Severe | Protected surfaces outside theme reach | An imported file changes the address area | M8 |
| R-09 | No free code signing, so Windows warns about the installer | High | Low for 20 friends, high for the public | Apply to [SignPath Foundation](https://signpath.org/terms) once eligible. It asks for a released project, automated builds from source and, for modified software, a visible fork of the original. Otherwise tell testers about the warning. | Application refused | M9 |
| R-10 | Protected video does not play | High | Medium | Decide on licensing and publish the limit | Test streaming site fails | M9 |
| R-11 | “Pick up here” becomes another neglected list | Medium | High | Compare with plain bookmarks during M5 | Items are saved and never reopened | M5 |
| R-12 | One person holds all knowledge and access | High | High | Written build steps, backups, documented owners | A step works only in one folder or on one machine | M0, M9 |
| R-13 | Personal data or a password is published in the public repository | Medium | Severe | Local checks before each commit, GitHub push protection, invented test data | A check or GitHub blocks a push | Ongoing |
| R-14 | Disk space runs out during a build | Medium | Medium | Keep 20 GB free, one build folder, no second build inside the VM | Less than 20 GB free | M0 |
| R-15 | The name Sennit conflicts with another product | Medium | High | Web searches on 24 December 2026 found two small software firms called Sennit, in Brazil and Belgium, and no browser. Search the official registers before a public release. Keep the name in one place in the code so it can change. | A letter, or a matching mark for software | Before a public release |
| R-16 | One laptop is both the build machine and the main test machine | High | Medium | Push work to GitHub before every restart. Batch Windows tests. Confirm smoothness on testers’ PCs. | A result nobody can reproduce elsewhere | M1, M10 |
| R-17 | The logo resembles a registered mark | Low | High | The first version was altered to move away from Chevron’s logo. Run a reverse image search and an official design-mark search before a public release. | A tester says it reminds them of another brand | M9 |
| R-18 | Services that Firefox gets from Mozilla or Google do not work in our build, such as phishing warnings, location, translation downloads and extension updates | High | High | List every such service in M0 with who provides it, whether we may use it and whether it needs our own key. [Safe Browsing needs a valid key](https://bugzilla.mozilla.org/show_bug.cgi?id=1531176). Keep keys out of this repository. Say plainly what is missing. | Update errors in the browser console | M0 list, M9 |
| R-19 | The key that signs updates is lost or stolen | Low | Severe | Firefox checks [signed update files](https://wiki.mozilla.org/Software_Update:MAR_Signing_and_Verification), separately from Windows code signing. Create our own key offline, keep two backups and rehearse replacing it. | Nobody can say where the backups are | M9 |
