# M0 test steps

How each M0 feature is proven. What happened is in the [results](m0-results.md). Record the date, Git commit, build ID and result of every run, and keep failures.

## Order of work

1. Prepare the [build environment](architecture.md), then build Firefox ESR unchanged and open it in Windows. Until this works, change nothing.
2. Add the name, icon and profile folder, and turn off Mozilla’s usage reports, studies, crash uploads and sponsored content. Build again.
3. Test extensions, containers and notifications in that build.
4. Rehearse an upgrade last, when there are real patches to carry.

**Stop and tell the owner** if the Linux build still fails after Mozilla’s documented fixes, less than 20 GB of disk is free, full uBlock Origin fails, or two containers share a login.

## Steps

| ID | Steps | Expected result |
| --- | --- | --- |
| ENG-01 | Download the source in `engine.json` and compare its SHA-256. In a clean container, follow only the written steps. Install the result in the Windows VM. Repeat from an empty folder. | The checksum matches. Both builds start, open ten sites and report the same Firefox version. Build time and disk use are written down. |
| ENG-01, failure | Change one character of the checksum and run the build | It refuses to unpack the source |
| ENG-02 | Install next to Firefox in a VM snapshot. Open both. Search the installed files, windows, installer and Task Manager for “Firefox”, “Mozilla” and “Nightly”. | Each browser keeps its own profile, taskbar icon and default-app entry. Remaining matches are listed, and each is a license notice or an internal name nobody sees. |
| ENG-02, failure | Uninstall Sennit | Firefox and its profile still work |
| ENG-03 | Take the next ESR point release, expected on 12 January 2027. Update `engine.json`, reapply every patch, rebuild and open the old profile. | Every patch applies or its conflict is explained. Tabs, containers and extensions survive. The time taken is written down. |
| ENG-04 | Run each operation in the [extension test](../privacy.md) here and in stock Firefox with the same uBlock Origin version | Every operation passes in both. A difference is a failure. |
| ENG-05 | Sign two test accounts into one site in two containers. Restart. Check cookies, site storage and service workers. Sign out of one. | Each container shows its own account before and after the restart. The other stays signed in. |
| ENG-06 | Schedule an alert for two minutes ahead. Repeat after closing the browser, after canceling, with notifications off, and with the PC asleep past the time. | It appears once when allowed and never after canceling. Results for closed and asleep are recorded as found, because Windows makes no promise there. |
| ENG-07 | Open a pull request with a broken link, then one with an invented token. Run the one build command on a clean checkout. | GitHub refuses both. The command ends with an installable build or a clear error. |
| ENG-08 | View the app icon at 16, 24, 32, 48 and 256 pixels on light and dark taskbars, at 100%, 150% and 200% scaling | The mark is sharp and recognizable at every size. The owner accepts it. |

## Baselines to record

Later milestones are compared with these.

| Baseline | How |
| --- | --- |
| Network | Capture all traffic from first launch and one idle hour. Name the owner and purpose of every address. Nothing may go to Mozilla’s usage, study, crash or advertising services. |
| Outside services | List phishing protection, location, translation, extension updates, crash reports and remote settings. For each, record who runs it, whether we may use it and whether it needs our own key. See R-18 in the [risk register](risks.md). |
| Memory | Open and close 100 tabs, wait one minute and compare with the start |
| Speed | Start-up time, five runs, next to stock Firefox on the same PC |

M0 is finished when every row has a recorded result and the owner has tried the build.
