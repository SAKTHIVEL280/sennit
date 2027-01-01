# Leak prevention

A leak is anything that ends up somewhere it should not be. Each kind below has a test and blocks a release when it fails.

| Kind | Example | How it is caught | From |
| --- | --- | --- | --- |
| Between accounts | A work page’s title appears in Personal | Two test accounts in separate profiles, containers and private windows. Search, Home, alerts, exports and undo must show nothing from the other. | M3 |
| To the network | Home fetches an icon, or a note reaches a search provider | Capture all traffic from first launch, an idle hour, Home and local search. Every request needs a listed purpose. | M0 baseline, then every release |
| Into alerts, logs and crash reports | A task title on the lock screen | Fill every field with a unique marker word, then search alerts, logs, reports and exports for it | M4 |
| After deletion | A deleted note returns from an index or backup | Delete the marked records, restart and search every file Sennit controls | M4 |
| Memory | A closed window or tab stays in memory | Firefox’s debug-build browser tests report windows that were never released. Also open and close 100 tabs, change Space 100 times and compare memory with the start. | M0 baseline, then every milestone |
| Into this repository | A password, personal path or real browsing data | `checks/repo.py` before each commit, GitHub secret scanning and push protection | Now |

## Rules for code

1. Every read of saved data names its profile. A query without one is a bug.
2. Private windows never receive a Library or Scheduler handle.
3. Everything a window starts, such as listeners, observers and timers, is stopped when that window closes. The code that starts it also stops it.
4. Log event names and codes. Titles, notes, addresses and account names stay out.
5. A new network request needs an owner decision and a row in the traffic list.

**If a secret is committed,** revoke it first, then tell the owner. Removing it from Git history does not make it safe again.

**Status on 31 December 2026.**

| Kind | Test |
| --- | --- |
| Between accounts | `profiles.js` and `profiles.other.js`, `private.js`, `containers.js`, `accounts.js` and `sign-in.js` |
| To the network | `tests/windows/network.ps1`, last on 31 December. What it saw is in [M0 results](m0-results.md). |
| Into logs, and after deletion | `markers.js` writes one word into every field, reads the logs and a private window, deletes everything, restarts and reads every file of the profile. The address of a deleted bookmark stays in Firefox’s `places.sqlite` until Firefox cleans it, once a day when nobody uses the computer. |
| Into alerts and crash reports | An alert says only “Time for a reminder”. What a crash report holds is shown under **Your data → Crashes**. Nothing sends it. “Report on GitHub” shows a short text first, made only of what stopped, when, the reason without addresses and paths, and the versions of Sennit, Firefox and Windows (`crash-reports.js`, `tell`). It never holds the address of a page or the memory file. No test searches one for the word yet. |
| Memory | `tests/released.py` uses and closes nine windows: Sennit held none. `released.js` closes 100 tabs and changes Space 100 times: no tab stayed, and less than 1 MB. In Windows 1,400 changes of Space took half a megabyte (31 December 2026). Firefox’s own debug build was not made. |
| Into this repository | `checks/repo.py` |
