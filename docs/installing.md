# Installing Sennit

For testers. Sennit is an early version: keep another browser, and keep a copy of what matters to you.

## Windows will warn you

Sennit has no paid signature, so Windows does not know who made it. When you open the downloaded installer, a blue window says **Windows protected your PC**, and that Microsoft Defender SmartScreen stopped an unrecognized app. The browser you download it with may warn too.

1. Continue only if the file came from the place the owner named to you. The warning cannot tell a real Sennit from a changed one.
2. Choose **More info**. The window then names the file and says **Unknown publisher**.
3. Choose **Run anyway**. Windows then asks whether the app may make changes to this PC, because Sennit is installed for everyone who uses it.

If you are unsure, choose **Don’t run** and ask. Nothing has been installed at that point.

## What installing changes

- Sennit stands in the Start menu and on the desktop. Your default browser and the programs that open your files stay as they are, until you change them yourself.
- Your other browsers and their data are not touched. Bookmarks and more come over only when you ask for it in **Sennit Settings → Your data → From another browser**.
- Nothing is sent to us. Every 6 hours, and when you open Settings, Sennit asks GitHub whether there is a new version, and GitHub sees your internet address then. A new version loads by itself, unless you chose **Ask me first** in setup or in **Engine Settings → About**. Windows asks for permission before it is put in place. Your tabs, Spaces and settings stay.
- Versions up to alpha 12 do not look for updates. Install the newer one over them once.

## Removing it

Open **Settings → Apps → Installed apps** in Windows, find Sennit and choose **Uninstall**. The program goes. What you made in it stays in `%APPDATA%\Sennit` and `%LOCALAPPDATA%\Sennit`, so installing it again brings everything back. Delete these two folders if you want nothing to stay.

Seen in Windows 11 on 31 December 2026. The words can differ in other versions of Windows.
