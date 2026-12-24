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
