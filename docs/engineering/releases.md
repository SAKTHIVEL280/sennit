# Releases and Firefox upgrades

## Versions

| Version | Meaning |
| --- | --- |
| `0.1.0-alpha.N` | Milestone build for the owner |
| `0.1.0-beta.N` | Beta for invited testers, after M10 |
| `0.1.N` | Fixes after the beta |

Each build records its Sennit version, Git commit and Firefox ESR version, and About shows them, such as “Version 0.1.0 alpha 3 + 17 changes (f9b3c9b)” and “Built on Firefox 153.9.0esr” (`version()` in `tools/build.py`). A tag never moves and a published version is never rebuilt.

**Two kinds of signing.** Windows code signing stops the installer warning and is used only if it is free. Update signing proves that an update came from us. It uses our own key, is required for every build that can update itself, and has no fee. Neither key ever enters this repository.

## Updates

**Owner decision, 1 January 2027.** Sennit asks GitHub for updates. It looks at one address, the value `updates` in `engine.json`: `update.xml` of the latest public release. GitHub gives that address only to releases that are neither a draft nor marked as a pre-release, so **a version reaches everybody when its release is published without the pre-release mark, and nobody before**. As long as there is no such release, the address answers with an error and Sennit stays as it is.

It looks every 6 hours and when Settings open, as Firefox does. People choose in setup, or in **Engine Settings → About**, whether a new version loads by itself or Sennit asks first. A version that is ready shows a sign on the menu, after a day a question, and is put in place at the next start. After it, one line names the new version and leads to what is new. This is Firefox’s own updater, which Zen uses too.

Versions of Sennit often share one version of Firefox. The updater then goes by the build: an older build is never an update (`patches/0022`). Firefox alone would take any other build of the same version, also an older one.

An update is one signed file and `update.xml`, which names it. Sennit asks for `update.xml` as it is, so the request says nothing about the person or the PC beyond what every request carries. Windows asks before each update is put in place, because the service that does it silently needs a paid signature.

1. Done on 1 January 2027: `python3 tools/updates.py keys <folder outside this repository>`, and the two `.der` files are in `sennit/updates/`. They are public. The owner keeps `first.pem` in the secrets of this repository on GitHub, by decision of that day. GitHub never shows a secret again, so a copy stays outside it. `spare.pem` belongs in another place, never beside the first. **Whoever has one of them can send every person an update. If both are lost, nobody can be updated any more.**
2. Done on 1 January 2027: `updates` in `engine.json`.
3. For each release: build, then `SENNIT_UPDATE_KEYS=<folder> python3 tools/updates.py pack https://github.com/SAKTHIVEL280/sennit/releases/download/<tag> <folder>`. Put both files into the release, beside the installer. A later release without them takes the update away from everybody, because the address always leads to the latest one. Without a public release GitHub answers 404, and Sennit takes that for “nothing new”. So a forgotten `update.xml` shows nowhere: open its address once after each public release.

The way over GitHub itself is unproven until the first public release. The rehearsal goes through two redirects, as GitHub answers.

Without `sennit/updates/`, a build trusts a pair made for tests in `engine/`. Such a build must not go to people. This is true of every build up to `v0.1.0-alpha.9`, so none of them can be updated to a later one. Testers install the later one over it once.

**Rehearsal**, before each release: `python3 tests/windows/updates.py keep` after building the older version, and `run` after building the new one. It installs a good update, offers one that was changed on the way, one of a stranger and an older build, then puts the older version back over the new one. Both builds need the same keys, and `SENNIT_UPDATE_KEYS` names the folder with the private one.

An older version opens the profile of a newer one as long as both stand on the same Firefox ESR (`CompareCompatVersions` in `nsAppRunner.cpp`). Across two of them it offers only a new profile, so there the backup is the way back.

## A free signature for Windows

Read on 1 January 2027. A signature of our own, such as the update key, does not stop the Windows warning. Windows wants one from a company that it trusts.

- **SignPath Foundation** gives free signatures to open-source projects. [Its conditions](https://signpath.org/terms) include: an open-source license, a project that is already released in the form to be signed, a build that is made from the public source in a verifiable way, two-step login for everybody, a page named “Code signing policy”, and, for a changed version of another project, a visible fork of it. So it can be asked for after the first public release, and the build has to run on a public build service first. Whether the free machines of GitHub are large enough for a Firefox build is unproven. Windows would show SignPath Foundation as the maker.
- **Microsoft Store** signs for free, and [its rule 10.2.1](https://learn.microsoft.com/en-us/windows/apps/publish/store-policies) asks for an engine that is at most two versions behind. Firefox was at 162 and our base is 153, so a browser on the long-term version does not fit.

Until then testers are told about the warning, see [installing](../installing.md).

## The key for dangerous websites

It is free, and [for non-commercial use only](https://developers.google.com/safe-browsing/reference/Appropriate.Usage). If Sennit ever earns money, Google asks for its paid service. Only the owner can do these steps.

1. Open [console.cloud.google.com](https://console.cloud.google.com/) with a Google account and make a new project named Sennit. If it asks for payment details, stop: then something here has changed. The names of the menus may differ a little.
2. Choose **APIs & Services → Library**, search for **Safe Browsing API** and press **Enable**.
3. Choose **APIs & Services → Credentials → Create credentials → API key**. Under **API restrictions**, allow only the Safe Browsing API.
4. Save the key as one line in `engine/google-safebrowsing.key`. That folder never reaches Git. Do not write it into a chat, an issue or a document.

The build then gets `--with-google-safebrowsing-api-keyfile` (`toolkit/moz.configure`), the sentence about it in `settings.js` goes, and a test page of Google shows whether the warning comes. As in Firefox, the key can be read in the finished browser, which is why step 3 limits it.

## Milestone build

1. Every feature in the milestone is **In test** in the [beta scope](../beta.md), on `develop`.
2. All checks pass on the exact commit being tagged.
3. `CHANGELOG.md` describes the changes in plain language.
4. The build is installed on a Windows PC and the main tasks are tried by hand.
5. The [leak checks](leaks.md) pass.
6. The commit is tagged and the owner receives the build, a list of things to try and the known problems.
7. After the owner accepts every feature, `develop` is merged into `main`. See [branches](../../CONTRIBUTING.md).

Done when `main` holds the accepted milestone. If something is wrong, it is fixed on `develop` and tested again first.

## Firefox upgrades

The base is the current Firefox ESR. On 24 December 2026 that was [153.9.0](https://whattrainisitnow.com/release/?version=esr), released on 8 December. The same schedule shows the next two point releases on 12 and 26 January 2027.

| Event | Date | Consequence |
| --- | --- | --- |
| ESR 175 begins | 29 June 2027 | Start the upgrade branch |
| ESR 153 ends | 21 September 2027 | Sennit must already ship on ESR 175 |

Recheck these dates before planning around them.

**Point release, proposed target of 72 hours once Sennit has testers.**

1. Update `engine.json` on an `engine/` branch and verify the SHA-256. It also names Mozilla’s speed profile. The one for a release is at `https://firefox-ci-tc.services.mozilla.com/api/index/v1/task/gecko.v2.mozilla-esr153.revision.<revision>.firefox.win64-profile/artifacts/public/build/profdata.tar.xz`, with the revision from `sourcestamp.txt` in the source. A profile of another version makes the build slower, not wrong.
2. Reapply each patch. Fix conflicts by understanding the upstream change, and drop patches that are no longer needed.
3. Run every check plus the uBlock Origin, container and profile-upgrade tests.
4. Release. Publish known problems.

## Security problem in Sennit

Keep the details private until a fix ships. Branch from the released tag, make the smallest fix, add a test that fails without it, run the full checks and release. Then merge the fix back.

## Release blockers

Any one of these stops a release:

- lost or silently changed user data
- a page, title or note shown in the wrong profile, container or private window
- a hidden or imitated security warning
- an essential task that cannot be done with the keyboard
- an unsupported Firefox base or a failed update rehearsal
- an animation that flutters, or runs below 60 FPS plugged in or 30 on battery, on a reference setup

A failed update is recovered by reinstalling the last good version and restoring the profile backup. Going back to an older version never reverses a data migration. See [resilience](../resilience.md).
