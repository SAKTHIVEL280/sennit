# Skein agent guide

Skein is a Windows browser built on Gecko (Firefox ESR). It is a fresh codebase at the documentation stage. Feature status lives in `docs/beta.md`.

## Read before you work

| When you are about to | Read first |
| --- | --- |
| Start or finish any feature | Its row in `docs/beta.md` and the chapter that row or its milestone links to |
| Write or restyle interface code | `docs/engineering/design-system.md` |
| Add or change an animation | `docs/motion.md` |
| Commit, branch, open a pull request or tag | `CONTRIBUTING.md` |
| Add a file, module, database access or Firefox patch | `docs/engineering/architecture.md` |
| Store, migrate, import or delete user data | `docs/resilience.md` |
| Open links, move tabs or handle accounts | “Resolve competing rules predictably” in `docs/product.md` |
| Close tabs, show Home or handle Ctrl+W | The decision tables in `docs/home.md` |
| Upgrade Firefox or make a release | `docs/engineering/releases.md` |
| Reverse or question a past decision | `docs/adr/` |

## How to do a piece of work

1. **Pick one feature ID** from the current milestone and set it to In progress. Done when you can state its “Accepted when” line and the failure cases its chapter lists.
2. **Write the failing test**, starting from any matching case in `checks/`. Done when it fails for the expected reason.
3. **Build the smallest version that passes.** Done when all checks pass and unrelated files are unchanged.
4. **Try it in the real browser on Windows.** Done when you have seen the result yourself. If no Windows machine is available, report the feature as untested on Windows.
5. **Update the documents in the same change**: status, changelog and any rule that changed. Done when no document contradicts the code.
6. **Report** what you ran, what you saw and what remains untested. A feature moves to In test here. Only the owner moves it to Accepted.

## Commands

```sh
python3 checks/review.py          # product rules, demos and storage prototype (needs Node.js)
python3 checks/repo.py            # links, feature IDs, design tokens, review page (needs markdown-it-py)
python3 tools/build_review.py     # rebuild Skein-review.html after editing README.md or docs/*.md
```

Run both checks before every commit. Edit the Markdown, then rebuild. `Skein-review.html` is generated.

## Always

- Interface values come from `design/tokens.css`.
- Animations hold 60 FPS or ship without motion.
- Test with invented accounts, notes and addresses. Real browsing data stays out of tests, logs, screenshots and commits.
- State evidence exactly. The models in `checks/` prove rules, never browser behavior.
- When two documents disagree, stop and point out the conflict. Owner decisions in `docs/beta.md` win until it is resolved.

## Ask the owner first

- Changing scope, an owner decision or anything marked Proposed in `docs/beta.md`
- Pushing, publishing, releasing or contacting an outside service
- Adding a runtime dependency, telemetry or a network request
- Rewriting shared Git history or deleting user data

## Known traps

- An older, unrelated browser also named Skein may be installed on a development machine, with a `skein` agent skill and data in `~/.config/skein`. Leave all of it alone. This project uses its own profile folder.
- `docs/audit.md` and `checks/before-after.txt` are historical records. Add to them and keep past results as written.
