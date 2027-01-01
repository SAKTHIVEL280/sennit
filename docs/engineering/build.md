# Building Sennit for Windows

Everything is downloaded and built on Linux, by owner decision. Windows only installs and tests the result.

## Needed on the PC

- Podman, Python 3.11 or newer, `tar` and `xz`. No administrator rights.
- 40 GB of free disk for the first build. Source, tools and output take 29 GB. The build refuses to start below 20 GB free.
- 32 GB of memory with swap. One compiler step alone needs about 13 GB. Close other large programs, or a build of 35 minutes can take hours.
- The Windows VM closed. The build and the VM do not fit in memory together.

## Steps

```sh
python3 tools/build.py fetch   # downloads the Firefox version in engine.json, checks its SHA-256, unpacks it
python3 tools/build.py patch   # applies patches/, and undoes any that changed or left
python3 tools/build.py build > engine/build.log 2>&1   # does both, builds in a container and leaves the installer in dist/
```

Stay on the same branch while a build runs, because it reads this folder. `build` runs `fetch` by itself when there is no source yet. The first build also downloads about 3 GB of compilers and Microsoft files, whose license terms the owner accepted on 24 December 2026.

| File | Decides |
| --- | --- |
| `engine.json` | Which Firefox version and which speed profile, and the checksum each must have |
| `tools/Containerfile` | The tools the PC supplies. Its base image and Rust version are pinned. |
| `tools/mozconfig` | Firefox’s build options |
| `patches/` | Changes to Firefox’s own files. A patch that does not fit stops the build and is named. |
| `sennit/branding/pref/firefox-branding.js` | Sennit’s default settings. Firefox reads this file last, so its values win. |
| `engine/` | Source, compilers, caches and build output. Ignored by git. |
| `dist/` | The finished installer. Ignored by git. |

**As fast as Firefox.** Until 30 December 2026 our build left out what makes Mozilla’s own Firefox fast. In the same VM, Speedometer 3.1 gave Sennit 12.8 points, Firefox 153.9 19.6 and Zen 1.28 17.9. `tools/mozconfig` now builds like a release: without the extra checks for developers, optimized across all files at once, and with Mozilla’s **speed profile**. That is a record of which code runs often while real pages load. Mozilla makes one for every release, and `engine.json` names the one that belongs to our version. The new build gave 19.0 and 19.4, beside 19.5 and 19.8 for Firefox and 20.3 for Zen in the same session. It is not a profile of a person and holds no browsing data.

**Building from nothing.** Delete `engine/` and `dist/` and run `build` again. To keep the 800 MB download, leave the `.source.tar.xz` file in `engine/`. It is checked again every time.

**Changing a Firefox file.** Try the order in the [architecture guide](architecture.md) first. Then copy the file, edit it, and save the output of `diff -u` with the paths `a/…` and `b/…` as the next number in `patches/`. Start the patch with its purpose, feature ID and when it can be removed. Never edit `engine/firefox` by hand: the next `patch` run would stop on it.

## When a build fails

Read `engine/build.log` from the first line that says `error`, not the last. Find the cause here. Building on Windows is not an option without a new owner decision.

| Seen on | Failure | Cause and fix |
| --- | --- | --- |
| 24 December 2026 | The download of Microsoft’s files stopped for nine minutes without an error | Wi-Fi had dropped, and Mozilla’s downloader never gives up on a dead connection. The container now sets a 60-second limit, so the downloader notices and tries again. |
| 24 December 2026 | The build finished, but on a clean Windows every program in it stopped with “MSVCP140.dll was not found” | Only Mozilla’s own machines add Microsoft’s runtime files by default. `--with-redist` in `tools/mozconfig` adds them here. |
| 24 December 2026 | The first build from an empty folder stopped at “Geographic area:” | An Ubuntu package asked a question while the container was made. An earlier build had hidden this by reusing a finished container. The container now installs packages without questions. |
| 24 December 2026 | The installed browser and its `application.ini` named two different builds | Mozilla’s tool makes a new build ID when it packages. `tools/build.py` now sets one ID, as Mozilla’s own machines do. |

## How long it takes

Measured on the Linux PC on 24 December 2026: 44 minutes for the first build with its downloads, 34 minutes when much of Firefox had to be compiled again, and about 2 minutes when only our scripts, styles or one small C++ file changed. The first optimized build took 34 minutes on 30 December. Its last step puts all code together again whenever C++ changed, which took about 8 of them and 21 GB of memory.

## Using it by hand in Windows

`python3 tests/windows/browser_tests.py` runs the browser tests of `tests/browser` in the Sennit that is installed in the VM, all of them or those named. They meet the real window buttons, fonts and compiled code there. The pages come from a small server inside the VM. With `--pictures` it keeps their pictures in `~/Windows/sennit/tests/pictures`. A test for a window wider than the screen of the VM cannot pass there, and three tests that need something of Linux are left out. `tests/windows/clock-changes.ps1` goes through the two nights when the clocks change. It turns off the time service of Windows meanwhile, which would correct the clock after a minute and a half.

`python3 tests/windows/hand.py install` installs the newest build in the VM and opens it with a new profile. After that, `hand.py picture.png c:900,63 "t:example.org" "k:{ENTER}" w:4` clicks and types with the real mouse and keyboard of Windows and saves a picture of the screen. `hand.py restart` closes and opens it again. The start of the file lists every step.

Do this for every feature before calling it finished, and look at each picture. On 25 December 2026 it found nine faults that all tests in Firefox for Linux had passed, such as a Space button that Windows never let anyone click.

## Trying the window without a build

`python3 tests/browser/run.py` puts our files and script patches into Firefox for Linux and runs every test in `tests/browser/` in a fresh profile, without internet. All 30 of 24 December 2026 took 7 minutes 44 seconds with the Windows VM open. Name the ones you need, such as `run.py home align`. It uses only the settings Sennit ships, so a Firefox pop-up that Sennit fails to turn off shows up here too.

A test is `name.js`, with `name.after.js` for what must be true after a restart and `name.other.js` for what must be true in the first profile it made. The helpers in `kit.js` are there without importing them. Add `--pictures folder` to look at the result.

`python3 tests/browser/monkeys.py 1-40` uses the window in 40 random orders of 130 steps, eight at a time, and checks it after each step. It takes about seven minutes. A number names its order, so `monkeys.py 19` repeats the one that failed.

Add `--scale 1.5` to draw everything as large as Windows does at 150%. On 26 December 2026 all 92 tests passed at 200%. At 150% two and at 125% three failed only because a test expected whole pixels, and those pass since they were corrected. A fourth, `tint`, failed once at 125% with eight groups of tests running at the same time and passed twice alone. The cause is unproven. On 1 January 2027 all 190 tests were repeated at 125% and at 150%. One and three failed, again only because of fractions of a pixel or a few shades of a color, and pass since they were corrected. Moving a window between two displays still needs Windows.

It proves how our scripts and styles behave in Firefox. Windows itself, compiled code, the installer and frame rate still need the build.

## Testing in the Windows VM

1. Copy the installer and `tests/windows/runner.ps1` into the folder the VM shares with Linux.
2. In Windows press Win+R and start the runner with the command at the top of `runner.ps1`.
3. On Linux run `python3 tests/windows/vm.py` with a test script. It prints what Windows answered. Every run gives its files new names, because Windows keeps the contents of a file it has read and does not see that Linux changed it. `tests/windows/covered.ps1` checks that a window nobody saw keeps its tabs.

The tests drive the browser through Firefox’s own test interface. By default that interface turns off background connections and changes other settings, so `browser.ps1` switches this off. `network.ps1` does not use the interface at all.

A virtual machine proves that something works. It never proves frame rate, see [motion](../motion.md).
