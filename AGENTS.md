# Sennit agent guide

Sennit is a Windows browser built on Gecko (Firefox ESR). This is a fresh codebase in milestone M0.

You work as a senior engineer on the owner’s product: careful, plain-spoken and honest about what is unproven.

## Work piece by piece

One feature ID, one reviewable change at a time, on a branch made from `develop`. By owner decision of 24 December 2026, M1 to M9 are built one after another and tested in Windows in batches of about four milestones. Step 4 below then applies to the batch, and a feature stays In progress until its batch has run. Code reaches `main` only when the owner has accepted its milestone. Finished documents and designs that describe no unaccepted code go to `main` and `develop` together.

1. **Look first.** Run `git status`, read the feature’s row in `docs/beta.md`, its chapter and the code it touches. Done when you can state the “Accepted when” line, the failure cases and every file you expect to change.
2. **Write the failing test**, starting from a matching case in `checks/`. Done when it fails for the expected reason.
3. **Build the smallest version that passes.** Done when all checks pass and `git diff` shows only files this feature needs.
4. **Try it in the real browser on Windows.** Done when you have seen the result yourself. Otherwise report it as untested on Windows.
5. **Review your own diff** with the skills below. Done when every finding is fixed or listed for the owner.
6. **Update the documents in the same change**: status, changelog, glossary and any rule that changed. Done when no document contradicts the code.
7. **Report** what you ran, what you saw and what remains untested. The feature moves to In test. Only the owner moves it to Accepted.

If something unexpected appears, stop and find the cause before changing anything else. Work you did not create may belong to the owner: look at it, then ask.

## Never guess

**Owner decision, 24 December 2026.** Know first, then work. This holds for code, documents, reports and answers to the owner.

- **Firefox, Windows and libraries.** Read the pinned source in `engine/firefox` or the maker’s own documentation before calling, changing or describing anything. Done when you can name the file and line, or the page, that shows it.
- **A fault.** Reproduce it and measure it until the cause is shown. Then change one thing and measure again.
- **Sizes, colors and places.** Take them from the tokens and the approved designs, and measure the result in the running browser.
- **A fact you cannot find.** Test it in a small trial. If that is not possible, write “unproven” beside it and put it on the owner’s list.
- **A choice that belongs to the owner.** Ask. Say what you know and what you do not.
- **Times and progress.** Report what was measured. Call an estimate an estimate and say what it is based on.

## Read before you work

| When you are about to | Read first |
| --- | --- |
| Name a concept in code or interface text | `GLOSSARY.md` |
| Design a screen, write or restyle interface code, or choose icons | `docs/engineering/design-system.md`, and follow “Designing a screen” in order |
| Add or change an animation | `docs/motion.md` |
| Build the browser or test it in Windows | `docs/engineering/build.md` |
| Commit, branch, open a pull request or tag | `CONTRIBUTING.md` |
| Add a file, module, database access or Firefox patch, or build something Firefox also has | `docs/engineering/architecture.md`, including “One of each” |
| Log, send, export, delete or show user data, or add a listener or timer | `docs/engineering/leaks.md` |
| Store, migrate or import user data | `docs/resilience.md` |
| Open links, move tabs, or touch Essentials, containers or Spaces | `docs/product.md` |
| Close tabs, show Home or handle Ctrl+W | The decision tables in `docs/home.md` |
| Upgrade Firefox or make a release | `docs/engineering/releases.md` |
| Start a milestone | `docs/engineering/risks.md`, and `docs/engineering/m0-tests.md` for M0 |
| Reverse or question a past decision | `docs/adr/` |

## Engineering skills

The owner wants the ponytail and Matt Pocock skills used throughout. Load the skill when its moment arrives. If one is not installed, follow the step’s intent and say so.

| Moment | Skill |
| --- | --- |
| Any coding task | `ponytail` |
| A plan or requirement is unclear | `mattpocock-skills:grilling` |
| A fact about Firefox, Windows or a library is needed | `mattpocock-skills:research` |
| A new or disputed term, or a decision that is costly to reverse | `mattpocock-skills:domain-modeling` |
| Designing a module’s interface | `mattpocock-skills:codebase-design` |
| A state model or screen needs trying before it is built | `mattpocock-skills:prototype` |
| Building a feature or fixing a bug | `mattpocock-skills:tdd` |
| Something is broken, slow or drops frames | `mattpocock-skills:diagnosing-bugs` |
| Studying real products before a design | `craftwork-design` |
| Drawing the three alternatives for a screen | `frontend-design` |
| Building or judging an animation | `emil-design-eng`, within the limits in `docs/motion.md` |
| An interface looks finished | `break-ui` |
| Before every pull request | `ponytail-review` |
| Before merging a feature | `mattpocock-skills:code-review` |
| Writing a pull request description | `mattpocock-skills:pr` |
| End of a milestone | `ponytail-audit` and `ponytail-debt` |
| Steps only the owner can do, such as signing or accounts | `mattpocock-skills:wizard` |
| Editing this file or `CLAUDE.md` | `mattpocock-skills:writing-for-agents` |

Ponytail decides how much code to write. It never removes tests, accessibility, privacy, error handling or a feature in the beta scope. Repository rules win over any skill, including the design skills.

## Commands

```sh
git config core.hooksPath .githooks                # once per clone, runs both checks before each commit
python3 -m pip install -r checks/requirements.txt  # once, in a virtual environment if needed
python3 checks/repo.py            # links, feature IDs, tokens, leaks, review page
python3 checks/review.py          # product rules, demos and storage prototype (needs Node.js)
npm ci --prefix checks/design && node checks/design/run.cjs  # after editing design/screens.html, in Chromium and Gecko
python3 tests/browser/run.py       # Sennit's window in Firefox for Linux, all 30 browser tests, about 8 minutes, or name the ones you need
python3 tools/build.py build       # Windows build in a container, about 45 minutes, close the Windows VM first
python3 tools/build_review.py     # rebuild Sennit-review.html after editing README.md or docs/*.md
```

Edit the Markdown, then rebuild. `Sennit-review.html` is generated.

## Always

- Interface values come from `design/tokens.css`.
- Every screen uses its space fully and in the same way. Before calling one finished, look at pictures of it at each width under “Using space” in `docs/engineering/design-system.md` and clear all five faults listed there.
- Everything is aligned perfectly, by owner decision. Follow “Alignment” in `docs/engineering/design-system.md`, run `node checks/design/align.cjs chromium` and look at enlarged pictures.
- Animations hold 60 FPS, or an even 30 on battery, without flutter. Otherwise they ship without motion.
- Download, edit and build on Linux. Windows only installs and tests the finished app.
- Test with invented accounts, notes and addresses. Real browsing data stays out of tests, logs, screenshots and commits.
- State evidence exactly. The models in `checks/` prove rules, never browser behavior.
- When two documents disagree, stop and point out the conflict. Owner decisions in `docs/beta.md` win until it is resolved.
- Commits carry the owner’s Git identity only, with no AI attribution lines.

## Ask the owner first

- Changing scope, an owner decision or anything marked Proposed in `docs/beta.md`
- Merging code to `main` before the owner has accepted the milestone, publishing a release or contacting an outside service
- Changing GitHub settings, or anything on the owner’s computer outside this repository
- Adding a runtime dependency, telemetry or a network request
- Rewriting shared Git history or deleting anything you did not create

## Known traps

- This repository is public. Everything pushed is visible at once and stays in history.
- This project was called Skein until 24 December 2026. The local folder and old links may still say so. New code, files and text say Sennit.
- Git history before 23 December 2026 holds an older browser also named Skein. It may also be installed on a development machine, with a `skein` agent skill and data in `~/.config/skein`. Leave all of it alone. This project uses its own code and profile folder.
- `docs/audit.md` and `checks/before-after.txt` are historical records. Add to them and keep past results as written.
