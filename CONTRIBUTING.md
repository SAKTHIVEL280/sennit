# Contributing

How changes get into Sennit. Applies to people and agents.

## Set up a clone

```sh
git config core.hooksPath .githooks
python3 -m pip install -r checks/requirements.txt
python3 checks/repo.py && python3 checks/review.py
```

The first line runs both checks before every commit. Python 3 and Node.js are required. GitHub repeats the checks on every pull request.

Contributions are accepted under the [Mozilla Public License 2.0](LICENSE).

## Branches

| Branch | Holds | Changes when |
| --- | --- | --- |
| `main` | The settled documents and designs, and every milestone the owner has accepted | A document is settled, or a milestone is accepted |
| `develop` | The milestone being built | A finished feature is merged |

Work happens on short-lived branches made from `develop` and merged back into it, ideally within a few days. Documents that describe code travel with that code.

**Finishing a milestone.** After the owner accepts it, open a pull request from `develop` to `main` and merge it with a merge commit. Squashing or rebasing here would make the two branches drift apart. If any feature is not accepted, `main` stays as it is.

**Documents and designs on their own.** By owner decision of 24 December 2026 they do not wait for a milestone. Branch from `main`, merge into `main`, then merge `main` into `develop`. Code never goes this way.

Names for short-lived branches:

| Branch | For |
| --- | --- |
| `feat/lay-01-tab-position` | A feature, starting with its ID from the [beta scope](docs/beta.md) |
| `fix/short-description` | A bug fix |
| `docs/…`, `build/…`, `test/…`, `refactor/…` | Work without product changes |
| `engine/153.10.0` | A Firefox upgrade, always on its own |
| `hotfix/0.1.1` | An urgent fix branched from a released tag, merged into both `main` and `develop` |

Update a private branch by rebasing on `develop`. Never rewrite `main`, `develop`, a tag or a branch someone else uses.

## Commits

Use [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/). One logical change per commit, and each commit passes the checks.

```text
feat(layout): move tabs to any window edge

Render one active strip per window so changing edge never reloads a page.

Refs: LAY-01
```

- **Type:** `feat`, `fix`, `docs`, `design`, `perf`, `test`, `build`, `refactor`, `chore` or `engine`.
- **Subject:** what the change does, in the present tense, 72 characters or fewer.
- **Body:** why, when the reason is not obvious.
- **Author:** the person’s own Git account. No AI co-author or “generated with” lines in commits or pull requests.

Keep Firefox upgrades, formatting and product changes in separate commits.

**Never commit** Firefox source, build output, signing keys, passwords, real browsing data or personal screenshots.

## Pull requests

One feature or fix each. Aim for fewer than 400 changed lines, excluding generated files. The [template](.github/pull_request_template.md) lists what reviewers need. While one person maintains Sennit, that person reviews the full diff before merging. Squash small branches. Keep separate commits when each one is useful on its own.

Review in this order: data loss and privacy, correct behavior, accessibility, motion and speed, then clarity.

## Definition of done

- [ ] The “Accepted when” line in the beta scope is met and shown
- [ ] A test fails without the change and passes with it
- [ ] `python3 checks/review.py` and `python3 checks/repo.py` pass
- [ ] Failure, empty and long-content cases are handled
- [ ] The [leak rules](docs/engineering/leaks.md) are followed
- [ ] The diff was reviewed and every finding is fixed or listed
- [ ] Keyboard use works. Names are correct in a screen reader.
- [ ] Interface changes follow the [design system](docs/engineering/design-system.md)
- [ ] Animations meet the [motion requirement](docs/motion.md)
- [ ] Tried in a real Windows build, or clearly marked untested
- [ ] Beta status, changelog and affected documents are updated

## Bugs

Report a security problem as described in [SECURITY.md](SECURITY.md), never in a public issue.

Record the build ID, steps with invented data, expected result, actual result and severity.

| Severity | Meaning | Response |
| --- | --- | --- |
| S1 | Data loss, privacy leak, security problem or no launch | Stop other work. Blocks every release. |
| S2 | A main task is broken with no workaround | Fix within the milestone |
| S3 | Broken with a workaround, or a visible flaw | Fix before the beta or record as known |
| S4 | Minor polish | Schedule when convenient |

Every S1 and S2 fix includes a test that reproduces it.

## Decisions

Write a short record in `docs/adr/` when a choice is costly to reverse. Number it, and give context, options, decision and consequences. Replace an old decision with a new record that links to it.

## Releases

Versions, tags and Firefox upgrades follow [the release guide](docs/engineering/releases.md).

This sentence links to a [page that does not exist](docs/nowhere.md).
