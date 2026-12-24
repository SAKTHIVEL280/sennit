# Building Sennit for Windows

Everything is downloaded and built on Linux, by owner decision. Windows only installs and tests the result.

## Needed on the PC

- Podman, Python 3.11 or newer, `tar` and `xz`. No administrator rights.
- 40 GB of free disk for the first build and 16 GB of memory. The build refuses to start below 20 GB free.
- The Windows VM closed. The build and the VM do not fit in memory together.

## Steps

```sh
python3 tools/build.py fetch   # downloads the Firefox version in engine.json, checks its SHA-256, unpacks it
python3 tools/build.py build > engine/build.log 2>&1   # builds in a container and leaves the installer in dist/
```

`build` runs `fetch` by itself when there is no source yet. The first build also downloads about 3 GB of compilers and Microsoft files, whose license terms the owner accepted on 24 December 2026.

| File | Decides |
| --- | --- |
| `engine.json` | Which Firefox version, and the checksum it must have |
| `tools/Containerfile` | The tools the PC supplies. Its base image and Rust version are pinned. |
| `tools/mozconfig` | Firefox’s build options |
| `engine/` | Source, compilers, caches and build output. Ignored by git. |
| `dist/` | The finished installer. Ignored by git. |

**Building from nothing.** Delete `engine/` and `dist/` and run `build` again. To keep the 800 MB download, leave the `.source.tar.xz` file in `engine/`. It is checked again every time.

## When a build fails

Read `engine/build.log` from the first line that says `error`, not the last. Find the cause here. Building on Windows is not an option without a new owner decision.

| Seen on | Failure | Cause and fix |
| --- | --- | --- |
| 24 December 2026 | The download of Microsoft’s files stopped for nine minutes without an error | Wi-Fi had dropped, and Mozilla’s downloader never gives up on a dead connection. The container now sets a 60-second limit, so the downloader notices and tries again. |
| 24 December 2026 | The build finished, but on a clean Windows every program in it stopped with “MSVCP140.dll was not found” | Only Mozilla’s own machines add Microsoft’s runtime files by default. `--with-redist` in `tools/mozconfig` adds them here. |
| 24 December 2026 | The first build from an empty folder stopped at “Geographic area:” | An Ubuntu package asked a question while the container was made. An earlier build had hidden this by reusing a finished container. The container now installs packages without questions. |

## Testing in the Windows VM

1. Copy the installer and `tests/windows/runner.ps1` into the folder the VM shares with Linux.
2. In Windows press Win+R and start the runner with the command at the top of `runner.ps1`.
3. On Linux run `python3 tests/windows/vm.py` with a test script. It prints what Windows answered.

A virtual machine proves that something works. It never proves frame rate, see [motion](../motion.md).
