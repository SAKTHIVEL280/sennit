# M0 results

What happened when the [M0 test steps](m0-tests.md) were run. Failures stay on the page. Add rows and keep old ones as written.

The Windows VM is Windows 11 Pro, build 26200, with 8 GB of memory, on the Linux PC. It proves that something works. It never proves frame rate.

## ENG-01 Repeatable Windows build

| Date | Commit | Build ID | What was run | Result |
| --- | --- | --- | --- | --- |
| 24 December 2026 | Before the first commit of ENG-01 | None | First build of unchanged Firefox 153.9.0 ESR | **Failed.** Wi-Fi dropped and the download of Microsoft’s files waited forever. Fixed in the container. |
| 24 December 2026 | Before the first commit of ENG-01 | 20261224094149 | The same build again, then installed in the VM | **Failed in Windows.** The build finished in 44 minutes, downloads included. In a clean Windows its programs stopped with “MSVCP140.dll was not found”. Fixed with a build option. |
| 24 December 2026 | The first commit of ENG-01 | 20261224100120 | Rebuilt with the option, installed in the VM, ten sites opened with `tests/windows/eng-01.ps1` | **Passed.** It reports Firefox 153.9.0, and all ten sites opened. Wikipedia and OpenStreetMap were looked at in screenshots. The rebuild took 34 minutes. Source, tools and output use 29 GB. |
| 24 December 2026 | The first commit of ENG-01 | None | `checks/build.py`, which changes one character of the checksum of a small sample archive | **Passed.** The source was not unpacked. |
| 24 December 2026 | `6ebcf95` | None | Clean build: a fresh clone, no container image, no compilers, no source | **Failed.** Making the container stopped to ask for a time zone. Fixed in `tools/Containerfile`. |
| 24 December 2026 | `15023f0` | 20261224104434 | Clean build again: a fresh clone, no container image, no compilers, no source. Then `tests/windows/eng-01.ps1` in the VM. | **Passed.** The two written commands ended with an installer, and ten of ten sites opened. It took 3 hours 20 minutes on the clock, through a power cut and while other programs used the memory. |
| 24 December 2026 | `15023f0` | 20261224104434 | The same installed build, after adding a check that all its parts carry one build ID | **Failed.** The program said 20261224104434 and its `application.ini` 20261224134952. `tools/build.py` now fixes the ID before the build starts. |
| 24 December 2026 | `77c491b` | 20261224142204 | The Sennit build, installed in the VM, then `tests/windows/eng-01.ps1` | **Passed.** The program and its `application.ini` carry the same build ID, and ten of ten sites opened. |

## ENG-02 Name, icon and own profile

This build holds the name, the icon and the settings of M0. The new look, Spaces and Home are not in it.

| Date | Commit | Build ID | What was run | Result |
| --- | --- | --- | --- | --- |
| 24 December 2026 | `77c491b` | 20261224142204 | `tests/windows/eng-02.ps1`, stock Firefox 153.9.0 installed first, both opened, then Sennit removed | **Failed**, 1 of 15 checks. Websites are told “Firefox/153.0 Sennit/153.9.0” instead of only “Firefox/153.0”. The setting we use adds Firefox’s name but keeps ours, see `nsHttpHandler.cpp`. The other checks pass: own profile folder, own entries under Installed apps and Default apps, no reports, studies, crash reports or updater in the build, and Firefox with its profile unchanged after Sennit is removed. |
| 24 December 2026 | `77c491b` | 20261224142204 | Pictures of a clean installation | **Failed.** The taskbar shows Sennit’s own icon beside Firefox’s, and Sennit opens without a terms window. The About window says “Sennit is designed by Sennit, a global community” and its links for donations, taking part, terms and privacy lead to Mozilla. |
| 24 December 2026 | `77c491b` | 20261224142204 | `tests/names.py` on the installer | **Failed.** 155 places still name Firefox, Mozilla or Nightly. Many are internal names, but people can meet some, such as “Try other protection tools from Mozilla” in the menu. They are not sorted yet. |
| 24 December 2026 | `77c491b` | 20261224142204 | Sennit removed nine times: after clean installations, after one over another, and after three | **Passed** nine times. Once before, “Sennit Private Browsing” stayed in the Start menu. The cause is unknown and it did not happen again. |

Two earlier runs of `eng-02.ps1` stopped because of the test itself: the installer updated the copy that `eng-01.ps1` had left in another folder, and the test closed Firefox through a process that had already ended. Both are fixed in the script.

## ENG-04 uBlock Origin

| Date | Commit | Build ID | What was run | Result |
| --- | --- | --- | --- | --- |
| 24 December 2026 | `77c491b` | 20261224142204 | uBlock Origin 1.78.2 with its 143,486 network rules in Sennit and in stock Firefox 153.9.0, 14 checks each | **Passed**, 14 of 14 in both. Earlier runs failed in stock Firefox only, because of the test: Firefox’s terms window blocks changing tabs, and the test server still offered the list changed in the run before. |

The script comes into the repository with the branch of ENG-04.

## ENG-05 Containers

| Date | Commit | Build ID | What was run | Result |
| --- | --- | --- | --- | --- |
| 24 December 2026 | `77c491b` | 20261224142204 | Two invented accounts on one local test site in two containers: cookies, site storage, databases and service workers, a restart, then one signed out | **Passed**, 9 of 9 checks in Sennit. |

The script comes into the repository with the branch of ENG-05.

## Not run yet

ENG-03 waits for the next Firefox release. ENG-06, ENG-07, ENG-08 and the baselines for network, outside services, memory and speed have no result here yet.
