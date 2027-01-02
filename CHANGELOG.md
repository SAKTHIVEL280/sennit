# Changelog

Notable changes in plain language, newest first. Format based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## Unreleased

### Changed

- `Sennit-smoothness.cmd` keeps the display and the PC on while it measures, and also measures the top bar that comes over the tabs and the address that opens in the middle. Sennit itself is the same as in alpha 14. (DSN-03, LAY-09, LAY-12)

## 0.1.0-alpha.14, 2 January 2027

Tag `v0.1.0-alpha.14`. Alpha 13 with the two faults that its tests in Windows found.

### Fixed

- **What matters most** showed no choice as chosen on Windows, because Firefox already runs pages in the background in the efficiency mode there. A balance keeps that, and only Speed turns it off. (CUS-07, DLY-08)
- As long as no version is public, each look for updates counted as failed, and after ten of them Sennit would have said that it cannot update. Now there is simply nothing new. (DLY-10)

## 0.1.0-alpha.13, 1 January 2027

Tag `v0.1.0-alpha.13`. A click on a pin at the top of the hidden tabs is followed by no surprise.

### Changed

- The tabs you used last load at the same time after a start, no longer one after the other. (SPC-09)
- Setup asks twelve questions. The new ones are how Sennit stays up to date and what matters most: speed, a balance, or battery and memory. The second one is also in Sennit Settings under Tabs. (CUS-07, DLY-08)
- Around the address in the middle of the window lies only a light shade now, so the page behind it can still be read. It was dark and had the color of the theme. Asked for by the owner. (LAY-12)

### Added

- **Today** is a card for Home. It shows the plan of the day as a list, as blocks or only what is next, and how many tasks are due. (HOM-11, TIM-04)
- **Your day**: a repeat can have a last day, one day of a repeat can be changed alone, and reminders can be moved with the pointer or the arrow keys. (TIM-04)
- **Your data** has **Import**. It reads the file that **Export** wrote, shows first what is in it, and adds it without changing what you have. Undo takes it back. (HOM-08)
- Sennit updates itself. It asks GitHub for a new version, loads it by itself or asks first, and says which version it is after an update. An older version is never taken for a new one. Works from the first public release on. (DLY-10)
- **Engine Settings → About** leads to what is new, to reporting a problem, to the source code and to the page where people can support Sennit. (DLY-10)

### Fixed

- With tabs at the side and the top bar both hidden, a click on a pin at the top brought the address at once, and Back lay under the pointer. A second click would have gone back a page. The bar now waits until the pointer has left that place. The top edge still brings it. (LAY-09)

## 0.1.0-alpha.12, 1 January 2027

Tag `v0.1.0-alpha.12`. The name of the Space stands in line with the tabs under the pointer too.

### Fixed

- The color behind the name of the Space, when the pointer is on it, reached the edge of the window and touched the button beside it. It is now exactly as wide as the row of New Tab, in every layout and spacing. Reported by the owner. (DSN-01, LAY-02)

## 0.1.0-alpha.11, 1 January 2027

Tag `v0.1.0-alpha.11`. The hidden top bar comes over the hidden tabs again.

### Changed

- With tabs at the side and the top bar both hidden, the top edge brings the bar everywhere, also above the tabs, and the bar lies over them. Since alpha.6 it ended beside the tabs, and their top did not bring it. Asked for by the owner. (LAY-09)

### Fixed

- When the tabs came or left while the top bar was still sliding, the bar jumped back and began again. It now goes on from where it is. (LAY-09, DSN-03)
- The bar lay under the tabs while its address lay over them. Both are above the tabs now. (LAY-09)

## 0.1.0-alpha.10, 1 January 2027

Tag `v0.1.0-alpha.10`. Every part was attacked with what should not happen: damaged files, a full disk, odd words and pages, and actions that interrupt each other. What that found is fixed.

### Added

- Your day: a block may end after midnight, and it can come again every day, workday, week, month or year. One day can be left out. Tasks with a date stand above their day and can be ticked there. (TIM-04)
- Focus with two pages that you choose, also without a split view. With tabs on top, a button leads to the other page. (FOC-01)
- Focus works in private windows, and nothing of it is saved. (FOC-01, SPC-10)
- A crash can be reported on GitHub. You see the text first and can change it. No address of a page is in it. (DLY-11)
- The keys that a real update must be signed with. Sennit still asks nowhere for updates. (DLY-10)

### Fixed

- Undo after deleting a Space brought a split view back as single tabs. The same happened when **Pick up here** closed pages, when a page in a group was pinned, and when a split view with a pin in it went to another Space. (FOC-04)
- When the disk was full, the next try to save the Spaces wrote over the only good copy of them, so all Spaces and pins could have been lost. Sennit now leaves that copy alone, says that it could not save, and tries again by itself. (SPC-01, SPC-05)
- **Your day**, asked for twice in a row or closed at once, and Focus, started twice, left something running that reported errors. (TIM-04, FOC-01)
- In a private window **Open beside this page** in Peek, and dropping one tab on another, did nothing but report an error. Split view works there now. (SPC-10, FOC-04, SPC-13)
- In a small window a white strip stood beside the list of downloads instead of a scroll bar. (DSN-01)
- After the disk had been full twice, only the first time was told. (SPC-05)
- When the disk was busy, **Your day**, **Your data** and **All notes** could go back to what was there before the last change, until something else changed. (TIM-04, HOM-05, HOM-08)
- A picture that could not be saved was not spoken of. Sennit says so now. (CUS-09)
- A note longer than 200,000 characters was never saved, although it said “Sennit tries again”. The field now takes what can be saved, and says when the note is full. (HOM-05, HOM-08)
- One damaged reminder in the library could stop all reminders. It is left out now. (TIM-02)
- Of two pins with the same number in a damaged file, one was never shown. (SPC-05)
- A tab or split view with damaged details in the saved session stopped with an error while it came back. (SPC-08)
- Undo after **Add to Essentials** put the page first in the list. It now goes back to its place, its group, its split view and its Space. (SPC-04)
- Undo after closing a page in Peek, pressed in another Space, showed that page among the tabs of the wrong Space. It now goes back to its own. (SPC-13)
- After Undo of a deleted Space, a tab that was still asleep could sometimes not be pinned or kept as an Essential. (SPC-04, SPC-05)
- The note and the buttons at the end of the forms for a time block and for Focus stood twice as far apart as the fields. (DSN-01)

## 0.1.0-alpha.9, 1 January 2027

Tag `v0.1.0-alpha.9`. Enter that is held a little too long counts as one.

### Fixed

- Enter held on **Delete** in a list, for example under **Your data**, deleted one entry after the other, and Undo brought back only the last. It now presses a button once until it is let go. This holds for every button of Sennit. (HOM-07)
- Enter held in the first launch ran through the questions. (CUS-07)
- Enter held in the name of a new layout saved it many times, and with 40 saved layouts it seemed to save one more and did not. (CUS-06)

### Added

- The browser tests can run at the display scales of laptops, on Linux with `--scale 1.5` and in Windows with `--scale=1.5`. (LAY-08)

## 0.1.0-alpha.8, 1 January 2027

Tag `v0.1.0-alpha.8`. Faults found by reading the rest of Sennit's own code, each shown by a failing test first.

### Fixed

- A double click on **Continue** in the first launch skipped the next question. (CUS-07)
- A double click on **Done** or **Remind me tomorrow** in the list of missed reminders did the same to the next reminder. (TIM-05)
- A color point in Customize that was pressed and let go without moving kept following the mouse. (CUS-09)
- In a comparison of two pages, a point added after one of the pages was closed named the other page “undefined” for screen readers. (PUH-02)
- When Windows held a file, **Delete old copies** and deleting a crash report did nothing and said nothing. Sennit now says so, and deletes the others. (HOM-07, DLY-11)
- When bookmarks from another browser could not be taken back, the button stayed gray without a word. (DLY-01)

## 0.1.0-alpha.7, 1 January 2027

Tag `v0.1.0-alpha.7`. A double click never does more than one click meant.

### Fixed

- A double click on **Done** in the Tasks card finished the next task too, because that one had moved under the pointer. The same happened with next steps, the reading list on Home and in the side panel, the records under **Your data**, saved layouts, crash reports, bookmarks deleted outside Sennit, and names taken off a list in Edit Home. (HOM-06, BKM-02, CUS-05)
- When a button was pressed twice before the first change was saved, the message “This was changed in another window” took the place of the first one and its Undo. (HOM-07)
- **Save changes**, pressed twice in a bookmark with a new collection, made that collection twice. (BKM-02)
- Of several days of a habit marked quickly one after the other, only the first was kept. (HOM-12)

## 0.1.0-alpha.6, 1 January 2027

Tag `v0.1.0-alpha.6`. Hidden tabs and the hidden top bar no longer lie over each other, and faults found by using the window in hundreds of random orders are gone.

### Fixed

- With tabs at the side and the top bar both hidden, the top bar came when the pointer was at the top of the tabs, and slid away across them. It now stays beside the tabs in every frame, and the top of the tabs no longer brings it. Reported by the owner. (LAY-09)
- When a hidden bar came or left, the address stood still at its place while its bar moved. It now moves with the bar, in every layout. (DSN-03)
- Pins in a tab group froze the window. They got there when a group was dragged above them, or when pins and tabs were chosen together for a new group. Pins now stay out of groups and keep their order. (SPC-05)
- When the other half of a split view closed while Peek was open, no tab could be opened any more in that window. (SPC-13)
- A page that stood in a split view and in a tab group left the window empty when it was pinned. (SPC-06)
- One page of a split view, sent to another Space, stayed visible beside the page it left. The split view now goes as a whole, because it belongs to one Space. (SPC-06)
- **Move to another Space** and **Pin** took only one tab when several were chosen. Now all of them go, and one Undo brings them back. (SPC-05)
- Undo for a closed Peek brought back a page that nobody could see when its tab had been closed meanwhile. It now opens as a tab. (SPC-13)
- The key for a split view, pressed while Peek was open, left the window without a page. It now puts the page in Peek beside the one under it, like the button in Peek. (SPC-13)
- Asked twice to delete the same Space, for example with two quick clicks while its pages still answered, Sennit deleted it once but its Undo no longer worked. (SPC-01)
- Sennit Settings and Customize were partly empty in a private window. They now show what belongs to the whole browser, and say that Spaces, Home and your data are in a normal window. (SPC-10)
- **Your day**, left open past midnight, still called the day before “Today”. (TIM-04)
- Sennit Settings, moved into a window of its own, went on following the Space of the old window. (CUS-01)
- A change made while the Library’s safety copy was being written was missing in that copy until the next one. And deleting two things for good at the same moment could report a failure although both were gone. (HOM-07)

### Added

- A test uses the window in a random order, 130 steps at a time, and looks after each step whether each tab has its Space, the right tabs are visible and a page or Home is there. It found eight of the faults above.

## 0.1.0-alpha.5, 31 December 2026

Tag `v0.1.0-alpha.5`. The tabs you used last are ready after a start on battery too, and dragging, movement and reopening are measured.

### Changed

- On battery the two tabs used last load ahead after a start. Until now none did, so a laptop without its plug gained nothing. (DLY-08)

### Added

- A test closes and opens Sennit, Zen and Firefox by turns with the same five sites. With 16 GB of memory a click on a tab from before shows its page after 19 ms in Sennit, 313 ms in Zen and 373 ms in Firefox. The [table](docs/engineering/m0-results.md) also says what is not faster. (DLY-08)
- The movements were measured on the main test laptop’s own 144 Hz display, with Firefox for Linux and Sennit’s scripts. The [results](docs/motion.md) name the one frame that was too long. (DSN-03)

## 0.1.0-alpha.4, 31 December 2026

Tag `v0.1.0-alpha.4`. Every part of the beta is built: split view, the side panel, your own keys and gestures, saved layouts, moving in from another browser, and updates that wait for a place to come from.

### Added

- A test opens 26 public websites in Sennit and in Firefox and compares them. None refused Sennit. The [list and its limits](docs/field-tests.md) are published. (DLY-04)
- About says which Sennit this is, with its commit, so that a report about a fault can name it. Below stands the Firefox it is built on. Its lines begin at one edge. (DLY-10, ENG-07)
- [Installing Sennit](docs/installing.md) tells testers in advance about the warning of Windows, what installing changes and how to remove it. (DLY-09)
- Sennit can update itself, and is asleep about it: until there is a place for updates it asks for nothing and shows nothing. An update must carry the signature of Sennit’s own key. Tested in Windows: one that was changed on the way and one signed by somebody else are refused, a good one keeps everything, and the older version can be put back. (DLY-10)
- **Sennit Settings → Your data → Crashes** lists what was recorded when something stopped, shows what is in each report and deletes it. A report stays on the computer, nothing sends it. After a crash of the whole browser a window says so and starts Sennit again. Tested in Windows. (DLY-11)
- A test compares six well-known extensions in Sennit and in Firefox step by step. No difference, also in Windows. The [list](docs/privacy.md) says what was seen and what is untested. (DLY-03)
- **From another browser**, in **Sennit Settings → Your data**: before anything is copied it says what will come and what stays behind, with names and reasons, and afterwards what did come. Bookmarks that are here already are not doubled. Passwords can also come from a file. It takes the place of Firefox’s import window. Tested in Windows with an invented profile. (DLY-01)
- **Sennit Settings → Home → Find tools for me**: say what you do or enjoy, and see up to three parts of Sennit that fit, each with its reason. Nothing changes before you say so, and your answers are not kept. Tested in Windows. (CUS-08)
- One window can have its own layout: **Sennit Settings → Tabs → Only this window**, or **View → Layout → Only in this window**. What is changed there stays in that window and comes back with it. Everything else follows the other windows. Tabs on top or at the side, movement and letters are the same in all windows. Tested in Windows. (LAY-06)
- Layouts can be saved with a name and used again with one click in **Sennit Settings → Look**. One can be exported to a file for someone else. A file from someone shows what it would change first, and each part can be left out. It can never turn on compact mode, and nothing in it is run. Tested in Windows. (CUS-06)
- A picture of your own can lie behind the window, for each Space: **Sennit Settings → Look → Picture behind the window**. The color of the Space lies over it, and Sennit shows less of the picture where words would be hard to read. It never leaves the computer. Tested in Windows. (CUS-03)
- Letters: everything Sennit draws can be set in one of seven other typefaces of Windows. Tested in Windows. (CUS-03)
- The buttons of the bar can be arranged in a list in **Sennit Settings → Address**: move them, put them behind the », take them out or add others, with the mouse, the keyboard or a finger. The address and the Extensions button always stay. Tested in Windows. (CUS-01)
- Every shortcut can be changed in **Sennit Settings → Keys**. If the keys are taken, the line says by what and asks first. Each one can be reset, and Sennit’s own commands, such as Next Space or Focus, can have a key too. Tested in Windows. (CUS-04)
- Gestures: hold the right button on a page and move left, right, up or down for Back, Forward, New tab and Close the tab, or for what you choose. They are off until you turn them on. The wheel over the tabs and a double click on a tab can be set there too. (CUS-04)
- Side panel: bookmarks, the reading list, history, downloads and notes stand beside the page, on the left or on the right. Open it with **Side panel** in the main menu, with Ctrl+B or with Ctrl+H, pull its edge to make it wider, and find it again after a restart. Tested in Windows. (CUS-05)
- Split view: up to four pages side by side, one above the other or as a grid. Drag a tab onto a page or onto another tab, use the menu of a tab, or press **Open beside this page** in Peek. The lines between the pages can be pulled, and the tools of a page come when the pointer reaches its top. Tested in Windows. (FOC-04, SPC-13)

### Fixed

- The name of a deleted Space stayed in the copy of the Spaces file until something else changed. It goes with the next start. (DLY-08)
- Shortcuts and the reading list on Home open a page with the container it was saved with, as the list of bookmarks does. Until now they took that of the Space, which could mean another account. A reminder about a page remembers the container too. (SPC-02, HOM-12, TIM-02)
- When that container was deleted, Sennit asks where the page should open. It took that of the Space without a word. (HOM-07, SPC-02)
- With Home in front, Tab and F6 went into the blank page beneath it, where a screen reader has nothing to read. F6 goes to Home now and says so. The page under Peek is out of reach as well. (DLY-07)
- In the first launch, Tab stopped at the last button, and the keyboard was lost when the list of browsers or search engines came late. (CUS-07)
- **Load again** brings back a page that crashed within seconds after it was opened. It came back empty, or as the page before. The page that says so has Sennit’s colors and plain words. (DLY-11, DSN-01)
- Pages that could not be loaded say what happened in plain words, without “Hmm” and “Oops”. (ENG-02)
- Removing Sennit takes the shortcut for private windows and its shared folder in ProgramData along, also after an earlier Sennit. (DLY-09)
- A finger or a pen can pull hidden tabs and a hidden top bar in from their edge. Until now only a mouse could bring them back. In a window that fills the screen a finger may start further in, because Windows keeps the outermost strip for its Widgets. (LAY-09, LAY-08)
- With the keyboard, the ring around a drawn choice in the settings was a narrow line at its left edge. It goes around the whole drawing now. (CUS-02)
- Undo of a layout change takes back only what that change did. What was changed in another window since then stays. (LAY-07)
- **Choose a picture** did not answer the pointer or a press as other buttons do. (DSN-01)
- The button beside the name of the Space hides the tabs in one smooth movement. The tabs vanished for a moment and came back while they slid away, and the page jumped to its new place. Now page, tabs, bar and address glide together, both ways, and the row of Spaces below stays still. Tested in Windows. (DSN-03, LAY-02)
- In compact mode with the tabs on the left, the address lay over that button when the tabs and the bar were both in view. (LAY-02)
- The side panel’s button had no picture. (CUS-05)
- In a Windows contrast theme an open button in the toolbar, such as the main menu, was a black square without its icon. (DSN-01)
- The main menu and the tooltips named the old key after a shortcut was changed, until a new window was opened. (CUS-04)

### Changed

- The two switches for the Home and Pick up here buttons are gone from the settings. The new list has both. (CUS-01)
- Ctrl+B opens the bookmarks in the side panel. It opened the whole list before, which is still there with Ctrl+Shift+O. Ctrl+H opens Sennit’s own list of history instead of Firefox’s. (CUS-05)
- Letting a tab go on another tab opens both beside each other. It made a group before. Groups are made in the menu of the selected tabs, and a tab can still be dragged into one. (FOC-04)

## 0.1.0-alpha.3, 31 December 2026

Tag `v0.1.0-alpha.3`. Every change of a view is soft now, the first launch opens in the middle of the screen, and the keyboard reaches everything again.

### Added

- A button beside the name of the Space hides the tabs, or whatever compact mode hides for you, and shows them again. It was in **View → Layout** and in the settings only. Tested in Windows. (LAY-02)

### Changed

- The first launch opens in the middle of the screen, 1280 by 800 pixels at most, and stands there from its first frame on. It opened in the upper left corner, or filled a small screen. There the browser fills the screen after the last question. Any other window without a place of its own opens in the middle too. (CUS-07)
- Whatever a click closes now fades away instead of vanishing: every small window, New Space, Customize, Bookmarks, the notes and the reminders. Edit Home slides out to its side. (DSN-03)
- The tabs of a group fade in when it is opened by a click, and what stands below slides. Home fades in with a Space that has no tabs. (DSN-03)

### Fixed

Found by looking for what still jumps:

- A tab changes its color softly again when it is chosen or pointed at. That was lost on 26 December. (DSN-03)
- The find bar no longer makes the page lay itself out ten times while it opens and closes. The page makes room once, and the bar fades. (DSN-03)

Found by running every browser test in the installed Windows build:

- The panels of Firefox, such as the main menu, the downloads and the site panel, open in Sennit's way: they grow from the click and only fade after a key. In Windows they slid down with a motion of their own. A question of a website is there at once.
- The rows of every menu are as high as other controls. In Windows they were 2 pixels higher.
- The address has the text size of the words around it, and its hint is no longer cut in a narrow column.
- The menus that Alt brings no longer cover the top of the column.
- The site panel begins on one line in Windows too.
- No white strip stands beside a list that scrolls, as in the questions of the first launch in a low window.
- “Remind me” no longer closes by itself right after the window changed. Windows reports the size of the window up to two seconds late. (TIM-02)

Found by walking through the window with the keyboard alone:

- With everything in the tab column, Tab reaches Reload, Home, the address, Pick up here and the extensions again. It went from the menu straight to the tabs. (DLY-07)
- Tab reaches the search of all tabs beside New Tab, which shows the same ring as every other button. (DLY-07)
- Tab goes on after the last button of a panel, a form or a board. It stayed there, and in Your day it began there, so Earlier, Later, Day and Week were reached only backwards. The cause is in Firefox and is mended in Sennit’s copy. Tested in the Windows build. (DLY-07)

Found by installing and removing Sennit in Windows:

- The list of default apps in Windows describes Sennit in its own words. It showed Firefox’s sentence. (DLY-09)

## 0.1.0-alpha.2, 31 December 2026

Tag `v0.1.0-alpha.2`. It replaces 0.1.0-alpha.1, whose window could not be moved by its upper edge with the address in the bar.

### Changed

- After a start the tabs you used last load ahead, so a click shows them at once: five with 16 GB of memory, two with 8 GB, none on battery. **Load recent tabs ahead** in Sennit Settings turns it off. In Windows a click on five such tabs showed the page after 11 to 30 ms, and after 13 to 966 ms without it. (DLY-08)
- The darker green of the app icon is lighter, so it can be seen on a dark taskbar. (ENG-08)
- Sennit is built as Mozilla builds its own releases: optimized across all its files, with Mozilla’s record of which code runs often. In the same VM Speedometer 3.1 gave 12.8 points before, where Firefox had 19.6. Now it gives 19.0 and 19.4, beside 19.5 and 19.8 for Firefox. (ENG-01)
- One turn of the wheel or one swipe on a touchpad moves one step where a page asks for it, such as one video in YouTube Shorts. A long swipe moved Firefox seven steps. Tested in Windows with the wheel and touchpad events. (DLY-04)

### Added

- The first launch. Ten questions, one at a time, beside a small live picture of your own window that changes with every answer: tabs, hidden bars, color, another browser, daily sites, ads, search, links, default browser and a first task. Back keeps every answer, skipping keeps those already given, and it opens by itself only once. **Set up Sennit again** stands under Look in Sennit Settings and in View → Layout. Used by hand in Windows on 31 December 2026, with history from Microsoft Edge, uBlock Origin and the default browser. (CUS-07)
- The menu of a card closes when Edit Home closes, also when the keyboard goes to another Space. It stayed open over Home. (HOM-05)
- With several tabs chosen, their menu says “Add to Essentials” like that of a single tab, and one Undo takes all of them back. (SPC-05)
- After “Pick up here” saved several tabs, a small list asks which of them to close. Tabs with unsent text, sound or running work are not ticked, and Undo opens the closed ones again. Used by hand in Windows on 31 December 2026. (PUH-04)
- Lengths with a name for the timer, such as “Tea, 4 min”, made in the options of its card in Edit Home. While it runs, the tab column shows its name and what is left. Used by hand in Windows on 31 December 2026. (TIM-01)
- **Full** under Movement: Sennit moves even when Windows shows no animations. A note offers it once, and smooth scrolling and websites follow it. (DSN-04)
- What a click opens grows from that place, screens such as New Space come up as they appear, and so do the sections of the settings. Before, they only faded for a tenth of a second or changed at once. A message fades out too. (DSN-03)

### Fixed

- The search of the settings knows everyday words, such as animation, sidebar, dark mode, wallpaper, speed and backup, and scrolls to the first line it found. (CUS-02)
- Among the tabs, Windows no longer draws its picture of the page over the words that say what letting go will do. It comes back when the pointer leaves them. (SPC-05)
- While there are no Essentials yet, the area for the first one is as large as it will be and covers no words. It lay over the name of the Space, under the dragged tab, and said the same twice. (SPC-05)
- A tab goes to the place among the Essentials where you let it go, and out of them to the place in the list. A line shows that place, the dragged tab no longer covers the Essentials, and it settles from the pointer. Before, it always became the last one, or the first in the list, at once. (SPC-05)
- With the address in the bar the window can be moved by its upper edge again. Since 26 December, also in 0.1.0-alpha.1, an invisible layer of the address field covered the whole window and held it in place. Tested in Windows with a real pull, tabs on top and on the left. (LAY-10)
- The frame above the page moves the window also when it is not maximized. All of it resized the window before, and with a long list of tabs nothing was left to move it by. Tested in Windows. (LAY-10)
- A click on the tab in front leads back to its page from Your day, Bookmarks, Your data and New Space. (TIM-04)
- The week in Your day shows every day and date also beside a wide tab column, and its buttons stay together. (TIM-04)
- The search of the settings leaves no empty bar behind when it is cleared, and “Need help? Visit” without a link is gone. (CUS-02)

## 0.1.0-alpha.1, 30 December 2026

The first version the owner called usable. Tag `v0.1.0-alpha.1`.

### Added

- With everything in the tab column the page reaches the top. The window buttons wait behind a curved line in the corner, which follows the round corner of the page, and come as soon as the pointer is on the frame there, never from the page. A note says so the first time, and **Always visible** keeps the strip. With the spacing for touch they are always visible. (LAY-10)
- Three clickable designs for the empty strip along the top when everything stands in the tab column, in `design/top-strip.html`. The owner chose the second. (LAY-10)
- Separate profiles, for example for work and for the family: each has its own bookmarks, notes, passwords and Spaces, and its name stands on its windows. Deleting one first counts what will be gone. Seen in Windows. (SPC-07)
- Focus: only what belongs to the work, with the time and a way out always in view. It asks before sites you name, and its end brings back the window as it was. Seen in Windows. (FOC-01, FOC-02, FOC-03)
- Your day: a board of hours for today and tomorrow or a week, with time blocks and reminders. Blocks move by mouse or arrow keys, and two at the same time say so. Seen in Windows. (TIM-04)
- Remind me: a task, a page or a bookmark comes back in 1 hour, this evening, tomorrow morning, next Monday or at any time, once or again and again. Windows shows an alert too, also while Sennit is closed. (TIM-02, TIM-03)
- What came due stands in one quiet list, in the tab column or beside a bell. Each line opens its page, waits until tomorrow or is done. Seen in Windows. (TIM-05)
- Opening a next step from Home shows its words in a note beside the page, with room for the answer. Two pages stand beside each other with a list of what to compare. Words that were marked are found again, and a page can come back at the width it was saved at. Seen in Windows. (PUH-02)
- The search of the settings also finds the buttons of the window. It says where one is, shows it, and puts back one that was taken out. Seen in Windows. (CUS-02)
- Three clickable designs each for setting a reminder, for the day and the week, and for missed reminders, in `design/reminders.html`. (TIM-02, TIM-03, TIM-04, TIM-05)
- The rules for when a reminder is due, over clock changes, journeys and a long sleep. (TIM-03)
- A timer on Home, as digits, a ring or a bar. It is the same one in every window, goes on during sleep and after a restart, and tells once when it is over. Windows shows an alert too. Real sleep is untested. (TIM-01)
- Three clickable designs for how a next step comes back and for closing tabs after saving, in `design/coming-back.html`. Nothing of it is built yet. (PUH-02, PUH-04)
- The page for passwords and the search in Engine Settings look like the rest: a lifted card without lines, rounded rows and Sennit's lettering. In a small window every button of a password stays in view, which Firefox does not manage. Seen in Firefox for Linux, not yet in Windows. (CUS-10)
- Pick up here in the menu of a tab saves all chosen tabs as one next step. No tab is closed. Seen in Windows. (PUH-04)
- Pick up here opens a page with the login it was saved with, also when the same address is open with another one, and asks before it opens fifteen pages or more. (PUH-01)
- Pick up here: save a page with what you will do next, alone or with other pages of its tab group. Home shows the step with its pages, also after a restart, and opens them again. Deleting a bookmark says which next steps belong to it. Seen in Windows. (PUH-01, PUH-03)
- Three clickable designs for separate profiles, for the owner to choose from. Nothing in the browser changed. (SPC-07)
- Every control answers the pointer, a press and the keyboard in the same way on every screen, also in a contrast theme. A bookmark no longer turns into an empty white box there, fields show the keyboard again, and the globe of a site without an icon can be seen in the dark. Tested in Firefox for Linux, not yet in Windows. (DSN-02)
- A check that records the frames of each animation and catches one that is slow on purpose. It runs in Firefox for Linux and not yet on a Windows PC. (DSN-05)
- Tabs glide aside for a new one and close the gap of an old one, in the column and in the row, and the tabs of another Space slide in from its side. Only a click moves them. What you do with the keyboard shows at once. Tested in Firefox for Linux. No frame rate has been measured yet. (DSN-03)
- A choice for less movement, under Look in Sennit Settings and in View → Layout. Sennit also follows Windows. Hidden tabs and the top bar no longer slide then, buttons keep their size when pressed, and every fade is short. Tested in Firefox for Linux, not yet in Windows. (DSN-04)
- A new look for everything Sennit draws. Buttons, sliders, switches and chosen options have the color of the Space instead of black. Settings that look different are chosen by a small picture. Rows lie together on lifted cards without lines, and the picture in Sennit Settings stands on the Space’s color with the sections below it. Every list has the same rows, also an empty one, and a test measures that all screens use the same sizes, gaps and corners. Seen in Firefox for Linux, not yet in Windows. (CUS-09, CUS-10, DSN-01)
- A ribbon beside the Spaces opens the shelf: bookmarks as tiles in the colors of their sites, with search and collections. It replaces the bookmarks bar. Used by hand in Windows on 25 December 2026. (LAY-11)
- Customize is a small window above the Spaces with a field of colors to drag in. Used by hand in Windows on 25 December 2026. (CUS-10)
- Sennit Settings shows the browser as a small picture. A click on a part opens its settings beside it. Used by hand in Windows on 25 December 2026. (CUS-10)
- Three designs for Home to choose from: Tiles, Open and Joined. Used by hand in Windows on 25 December 2026. (HOM-15)
- Two settings pages with a link between them: Sennit Settings and Engine Settings. Customize is small now and has only color, light or dark, the side of the tabs and the place of the address. Edit Home is a panel of its own. Seen in Firefox for Linux, not yet in Windows. (CUS-10)
- Cards on Home go anywhere: drag one by its name or its handle, use the arrow keys on the handle, or the buttons in its menu. Gaps stay, cards never overlap, and a dashed outline shows where a card will land. Seen in Firefox for Linux, not yet in Windows. (HOM-02)
- Tab column and top bar look the same, and Home is a little lighter, in a rounded card as a web page has. In the dark it is a little darker. The color, blend and pattern run through all of them. (CUS-10)
- A page with three clickable designs each for Home, settings and Customize, for the owner to choose from: `design/choices.html`. The owner chose all three for Home and the third for settings and Customize, and they are built.
- New Space offers every color, blend and pattern that Customize has, and the whole window shows the choice before the Space is made. Used by hand in Windows on 25 December 2026.
- The width of the tab column can be dragged from the whole room beside the tabs, 8 pixels wide, and no line stays behind. In Windows only 2 pixels worked. (LAY-01)
- The buttons in the tab column stay in one row. In a narrow column the last ones wait behind a », which opens a small popup. Used by hand in Windows on 25 December 2026 (LAY-10).
- In the tab column the address shows only the site, as in Zen. A click or Ctrl+L opens it large in the middle with all of the address in it. A button beside the star copies it. The shield, the site’s name, the buttons and the mark of a container stand on the same lines as the tabs. Used by hand in Windows on 25 December 2026, except the mark of a container (LAY-10, LAY-12).
- With a Windows contrast theme the whole window uses the colors of Windows, and the selected tab, the open Home button and the cards of Home can be told apart. Used by hand in Windows on 25 December 2026 with one of the four contrast themes (DSN-01).
- More to choose in Customize and Settings: light or dark for each Space, three looks for Essentials and their names, the close button on tabs, and the Home and other toolbar buttons. Used by hand in Windows on 25 December 2026 (CUS-09, CUS-10).
- Customize in the main menu: a panel beside the page that changes colors, blends, patterns, light or dark, corners, spacing, the place of tabs and address, and Peek. Each change shows at once and can be undone. Used by hand in Windows on 25 December 2026 (CUS-09, CUS-10).
- Move before, Move after and Move to another open window in the menu of a tab, so nothing needs dragging. The menu holds the same commands in all five modes. The menu was seen in Windows on 25 December 2026, moving to another window only in Firefox for Linux (LAY-05).
- One settings page. Sennit’s sections come first, Firefox’s switches for the same things are gone, and settings, add-ons and downloads have Sennit’s colors. Used by hand in Windows on 25 December 2026 (CUS-10).
- Large text on Home and the headings of Sennit’s sheets are set in Hanken Grotesk, as in the approved designs. The font was only named until now, so Windows showed its own. Used by hand in Windows on 25 December 2026 (HOM-15).
- The History panel is a flat part of the window beside the page, no longer a rounded card on gray. Used by hand in Windows on 25 December 2026 (LAY-01).
- The menu bar that Alt brings has the color of the Space, stands on the lines of the window and can be seen in every layout, also in one column. Used by hand in Windows on 25 December 2026 (CUS-09, LAY-01).
- Customize keeps its sections in view, also at Home, and has the color of the Space. Used by hand in Windows on 25 December 2026 (CUS-10).
- Text typed into a form is not lost when another command closes it, and Enter saves the reason of a bookmark. Used by hand in Windows on 25 December 2026 (BKM-01).
- Settings says plainly that Sennit does not warn about dangerous websites and downloads yet, instead of showing switches that do nothing. Used by hand in Windows on 25 December 2026 (CUS-10).
- A list of containers. Each can be named, given an icon and a color, and deleted after its Essentials, open tabs and Spaces were listed. The address bar shows the container’s own icon. Used by hand in Windows on 25 December 2026. Deleting one was tried only in Firefox for Linux (SPC-02).
- Home with its cards, their styles, sizes and backgrounds, the look of Home, a blank Home, a Home for one Space and the Home button. The first screen was seen in Windows, everything else in Firefox for Linux. The timer, Today, Pick up here and the reading list come with their milestones (HOM-01 to HOM-06, HOM-09 to HOM-15).
- Reset layout also brings back removed toolbar buttons and offers Undo. It can be reached with Alt, V, L, R in every layout, and Troubleshoot Mode starts with the usual layout. Seen in Windows on 26 December 2026 (LAY-07).
- A site can always open with one account. Any other tab stops before it opens the site, names both accounts and asks. Seen in Windows on 26 December 2026 (SPC-03).
- Private windows show no bookmarks, history or old searches of normal windows, also not in the address bar, and save no bookmarks. Opened and used by hand in Windows on 25 December 2026, every rule checked in Firefox for Linux (SPC-10).
- The floating address bar: in one column the address opens in the middle of the darkened window by click, Ctrl+L or typing. Used by hand in Windows on 25 December 2026. The list before typing and the name of the container are not built (LAY-12).
- Peek opens links that ask for a new tab, and any link with Shift+click, over the page. Opened and closed by hand in Windows on 25 December 2026. Opening it beside the page and its settings are not built (SPC-13).
- Unused tabs sleep after two hours and busy ones stay awake (SPC-09).
- Tab groups that belong to a Space, move to another one whole and come back in order with Undo (SPC-06).
- Undo takes back only its own change, a broken file of Spaces is restored from the save before, and a window with 40 Spaces opens tabs without delay (SPC-01, SPC-04, SPC-05).
- Spaces with their own tabs, logins, pins and color, and Essentials for each container. Seen in Firefox for Linux, also after a restart and in a second window, not yet in Windows (SPC-01, SPC-04, SPC-05, SPC-12).
- Sennit's own look in the browser window, with tabs on any of the four edges, one column, compact mode and a View → Layout menu. Seen in Firefox for Linux, not yet in Windows (DSN-01, LAY-01, LAY-02, LAY-09 to LAY-11).
- The tab column can be dragged wider or narrower, from 200 to 360 pixels, also with the arrow keys (LAY-01)
- [Clickable designs](design/screens.html) of the browser window, Home, New Space and first launch, approved by the owner on 24 December 2026. One offline page, with the directions that were not chosen. Tabs can be dragged or right-clicked to pin them or make them Essentials.
- Peek: a link that would open a new tab opens over the page instead, as in Zen (SPC-13)
- Hidden tabs and top bar that come back on hover or keyboard focus (LAY-09), with a decision record on hiding the address
- A layout with the address and everything else in the tab column and only bookmarks on top, as in Zen (LAY-10), and a bookmarks bar for the other layouts (LAY-11)
- A floating address bar that opens in the middle of the window, on by default in one column (LAY-12)
- Browser checks of the clickable designs, run with one command in Chromium and Gecko
- A proposed decision that Firefox keeps the bookmarks and Sennit adds to them
- Bookmarks with a reason, collections, tags and folders, one list with search, and import and export with Undo. Firefox’s own windows and sidebar for bookmarks no longer open. Import, export and saving with a reason were seen in Windows (BKM-01 to BKM-04).
- “Your data” in the menu of Spaces lists, exports and deletes what Sennit itself keeps. Seen in Firefox for Linux, not yet in Windows (HOM-08).
- The top bar, the selected tab and Home take the color of the Space, lighter than the tab strip. Seen in Firefox for Linux, not yet in Windows (CUS-09).
- M0 now turns off Mozilla’s usage reports, studies, crash uploads and sponsored content
- Rules for using space, in the design system and the agent guide
- Alignment rules, and a check that measures them in the clickable designs in Chromium and Gecko
- A theme for each Space, and one Customize panel for the window, Home and links (CUS-09, CUS-10)
- Fifteen Home cards with up to three styles, any size and five backgrounds each, and a Home button (HOM-11 to HOM-14)
- A look for Home: colors, blends, a picture, patterns, lettering and spacing (HOM-15)
- Blends of up to three colors for Spaces and Home, always drawn so that text stays readable
- Setup is a window of its own that asks ten questions, shows the browser taking shape beside them, and then starts it
- Role and interest suggestions moved from setup to Settings as CUS-08
- A check that the clickable designs use the current tokens and load nothing from the network
- Requirement that every interface animation runs at 60 FPS or better with smooth curves
- Full first-beta scope with milestones and acceptance checks
- Design system, architecture, release, risk and contribution guides
- Generator for the offline review page
- Owner decisions on first launch, Essentials, containers, Home, ad blocking, licensing, signing, crash reports and testers
- “Ready to build” checklist, design direction, reference test setups and a warning about the product name
- Sennit logo in light, dark, one-color and 16-pixel versions
- Test steps for every M0 feature, a security policy and a bug report form
- Risks for browser services that need their own keys and for the update signing key
- Rules for tab groups, sleeping tabs and the reading list
- Build environment, read from Mozilla’s ESR 153 source. It needs 70 GB free, not 60.
- Glossary, leak-prevention guide and engineering skills for agents
- Checks that run before each commit and on GitHub, including a scan for secrets and personal paths
- Mozilla Public License 2.0 for Sennit’s own code
- Pinned Firefox ESR version and checksum
- A command that builds Firefox for Windows on Linux, in a container, from the pinned and checked source (ENG-01)
- Tests that install a build in the Windows VM and use it
- Sennit has its own name, icon, installer, profile folder and default settings, and can be installed beside Firefox (ENG-02)
- Mozilla’s usage reports, studies, crash uploads, installer reports, uninstall survey, sponsored content and promotions are off or left out of the build (ENG-02)

### Fixed

- Translate works from the tab column. Its window closed as soon as it opened, and Firefox's own offer to translate a page was never seen there. (DLY-05, LAY-10)
- A small window such as Remind me also leaves when the layout changes, instead of standing beside a button that has moved. (DSN-02)
- The Focus window, the shelf, Remind me, Pick up here, Profiles and the window for a time block leave as soon as another page, Home, Settings or another Space comes, and only one of them is open at a time. Words typed into Focus, Remind me or a time block and not saved can be opened again. (DSN-02)
- The window buttons work while the address is open in the middle. Before, the first click on Close only closed the address. (LAY-10)
- Settings and Customize belong to the Space in front. Settings in the background could show another Space after something was saved, until it was reloaded, and a color picked there went to the wrong Space. Asking for Settings, Downloads or Extensions no longer jumps to another Space where that page was open: it comes to you. (SPC-01, CUS-10)
- While the window buttons are hidden, Windows no longer looks for them on the page. In compact mode a click in the upper corner of a page still counted as one on Close, Maximize or Minimize there. (LAY-09)
- A hidden column throws one shadow along its whole height when it comes, not only beside the tabs. (LAY-09)
- A hidden bar stays the whole 300 ms after the pointer left it. It could leave at once. (LAY-09)
- Saving the form of a Space or a container writes only what was changed in it. What another window changed meanwhile stays, and one that was deleted meanwhile is not called changed. (SPC-01, SPC-02)
- A form stays open, with its words, while something is saved elsewhere, for example in a second window. The same holds for a color code that is half typed in Settings or Customize. (SPC-01, ENG-02)
- A click beside a note, a task or the address field takes the cursor and its ring away. Escape closes every form also after a click on its words. Forms and small windows leave with the page they belong to. (DSN-02)
- Every sign a tab or the address field can show was brought out and measured in every layout: the language of a translated page, “Not secure”, blocked and granted permissions, camera and place, sound, a crash, a tab that asks for attention. Letters are centered, gaps are equal, and in the tab column one sign stands for all permissions, so the address keeps its room. In the spacing for touch the icons of tabs were 2 px off. (DSN-02, LAY-05, DLY-05)
- All words in the window stand on the same line as the icons beside them. In Windows they were 1 px too low: tab titles, groups, menus and “Pick up here”. Measured in Windows. (DSN-02)
- The address bar after a search stands on the same lines as everywhere: the words begin where they do on Home, and a container shows its sign first and then its name, in the size of the buttons beside it. Seen in Windows. (DSN-02, SPC-08)
- A page in reader view is still that page: its star stays full, and “Save this page” and “Pick up here” work there. Seen in Windows. (BKM-01, PUH-01)
- Hiding tab titles works with tabs along the top or bottom: only the tab in front keeps its title, the others are icons. Until now only the name of the Space went away. Seen in Windows. (LAY-02, LAY-05)
- A link or a copy of a tab opens beside its tab, and tabs make room while one is dragged, also when Essentials of other logins are hidden. Firefox counted those as if they stood in the row, so everything landed too far on. (SPC-04, LAY-05)
- "Move before" and "Move after" in the menu of a tab have a letter, as every other command there. (LAY-05)
- A split view leaves no empty place among the tabs of another Space. Along the top or bottom it was as wide as a tab and answered the pointer.
- The developer console evaluates what is typed into it again. A default setting of Firefox was missing.
- Ctrl+Alt+R no longer restarts Sennit without a question. It was an entry for people who build Firefox, also in the File menu. (DSN-01)
- In the shelf and among Essentials, a site whose icon has several colors gets the plain tile. They added up to a dark gray that looked selected. (BKM-01, SPC-04)
- A page that changes its own address keeps its icon when it is saved, in the shelf, on Home and in the reading list. (BKM-01, HOM-09)
- "Add to shortcuts on Home" works for a page with a name and password in its address, and leaves both out. It said that it could not save. (HOM-09)
- The calendar shows its week in columns, each number right under its letter, and cards beside each other start on the same line whatever their background is. (HOM-11)
- Home stays where it was when a card changes near its end. It jumped up by a row when a card needed more height than it was given. (HOM-14)
- The Home button and Alt+Home show Home also when Your data, a form or another screen of Sennit stands over it. (HOM-01)
- Your data draws its lists again after Undo and after a change in another window, and the keyboard goes on to the next line after a deletion. (HOM-08)
- The small window for a task, a countdown or a habit has one filled button like every other form, its other actions in pairs, and Delete in red beside the main button. (HOM-12)
- A page with the logins of another container still cannot become an Essential here, but the message now offers to add it with the right logins. It opens fresh, and no login moves. (SPC-04)
- The sign of a container stands in the middle of the address field with tabs and address on the side. (SPC-02)
- An Essential that is removed while it sleeps shows the sleep sign, and “Keep this site awake” is in the menu of a tab nobody opened since the restart. (SPC-04, SPC-09)
- A sleeping Essential or pin keeps the icon of its site after a restart, instead of a globe. (SPC-04, SPC-05)
- “Remove from Essentials” in the menu of a tab removes it. With more than one Essential it did nothing, because saving the new order brought the icon back. (SPC-04)
- A tab that cannot be an Essential goes back to its place, from the menu and after dragging, instead of moving to the top. (SPC-04)
- A page opened from Home comes last in the list, like every new tab, also when tabs were opened behind Home. (HOM-01)
- The name of a Space also shows when the keyboard reaches its icon, not only under the mouse. (SPC-12)
- Tabs are no longer lost when Sennit starts maximized behind another window and is closed without being seen. Firefox had not read the last session yet and saved an empty one over it after about 18 seconds. Firefox 153.9 does the same when it is set to restore tabs. (SPC-06)
- The arrow keys go through the collection of icons, Down leads into it from its search and Up leads back. Before, each of its icons was one stop for Tab. (SPC-11)
- “Always open this site with…” says what it did and offers Undo. When a site then opens with its login, an empty tab from Ctrl+T no longer stays behind. (SPC-03)
- With many Spaces the filled icon stands exactly in its place, and the ring of the keyboard shows on it. The name of a new container keeps its distance from the choice above it. (SPC-12, DSN-01)
- With tabs on top or at the bottom a tab group shows its color too, on the arrow before its name, and half a tab's height is free before and after a group on every edge. Before, nobody could see there which tabs belonged to it. Seen in Firefox for Linux, not yet in Windows. (SPC-06)
- The row of Spaces keeps its place when you press an icon near its end. Before, the icon jumped away from under the pointer. The mouse wheel moves the row. Seen in Firefox for Linux, not yet in Windows. (SPC-12)
- After Undo in Edit Home the message about that change goes away. Before, it offered the same Undo again, which then said that Home had changed since. (HOM-02)
- The import of bookmarks speaks of one bookmark as one. (BKM-04)
- The board of your day has the same margins as every other page. (TIM-04)
- A click on an alert of Windows opens the profile that set the reminder, and brings its window to the front with the list. Before it opened the profile that is used normally. (TIM-02, SPC-07)
- During Focus Ctrl+Tab goes through the pages of the work only, and an open list of missed reminders no longer covers the address. (FOC-01)
- The fields in the questions of websites look like every other field, and a message no longer covers the find bar. (DSN-02)
- With tabs on top, Focus hid the buttons that minimize, enlarge and close the window. Found in Windows on 26 December 2026. (FOC-01)
- Going on with Focus after a restart forgot which pages belonged to it. (FOC-03)
- A reminder that came due while you were in another program showed no alert in Windows, because Sennit took it back in the same moment. It works while Sennit is closed. Found in Windows on 26 December 2026. (TIM-02)
- In the tab column the site stays readable when the reader, the zoom and other buttons stand in the address field. Before, they pushed it out completely in a narrow column. Seen in Firefox for Linux, not yet in Windows. (LAY-12, DLY-05)
- The list of a field on a page has the same roomy rows as every other menu. In Windows Firefox makes them tighter. Seen in Windows. (DSN-01)
- Notices such as “this page wanted to open a new window” can be read in every layout. Before, compact mode hid them with the bar, the tab column squeezed them between the tabs, and with the tabs below they were 2 pixels wide. They are as wide as the page now and have Sennit’s colors. Seen in Firefox for Linux, not yet in Windows. (LAY-05, LAY-09)
- The questions of websites show their text again. A margin above the box hid one line of it, so a short alert was empty and only its buttons were left. Compared with Firefox without Sennit. Seen in Windows. (DSN-02)
- The questions of websites, Clear history and the small windows of the settings have Sennit’s colors, buttons and corners. Before, they were white with a bright blue button. Seen in Firefox for Linux, not yet in Windows. (DSN-01, DSN-02)
- The second button of a question, the signs for the size of the page and the find bar have Sennit’s grays and corners, as the settings have. Before, they kept Firefox’s. Seen in Windows. (DSN-01, DSN-02)
- The list of downloads and its button have the colors, corners and text of the Downloads page. The bar of a file on its way has the color of the Space, there and on the page, and stands still when Windows asks for less motion. Seen in Firefox for Linux, not yet in Windows. (DSN-01, DSN-04)
- The list of downloads opens when the address is in the tab column. Before, neither a new download nor a click opened it. In compact mode the hidden bar now comes with it. Seen in Firefox for Linux, not yet in Windows. (LAY-09)
- When the timer ends while you are in another program, Sennit no longer takes back the alert that Windows may be about to show. Tested with an invented clock only. (TIM-01)
- The field of an empty Tasks or Habits card stands 8 pixels below the words, as everywhere else. Tested in Firefox for Linux. (HOM-12)
- The rows of every menu are as high as the other controls and follow the spacing you choose: 28, 32 or 44 pixels. The shadow of menus is no longer cut off. The spacings were seen in Windows on 26 December 2026. (LAY-03, DSN-01)
- The clock in words is never cut, also at twenty-five past eleven. Tested in Firefox for Linux. (HOM-14)
- In a Windows contrast theme every card, tray and field has a line again, the chosen option a stronger one, the colors to choose from show their colors, and the name of the selected tab and the icon of the Space can be seen. Seen in Firefox for Linux with its own contrast mode, not yet in Windows. (DSN-01)
- Faults that a careful test by hand in Windows found on 25 December 2026. Tested in Firefox for Linux, and most of them seen right in Windows on the same day. Among them: the address in the column never stays open, gray or cut. Split view no longer opens an empty half. The screen for toolbar buttons stands in the place of the page. Firefox's fox is gone from the shield, the passwords page and error pages. Menus have one size, one way of writing and an uncut shadow. (LAY-09, LAY-12, HOM-15, CUS-10)
- Settings no longer scroll sideways, and found words are marked in the colors of the page, not in yellow. Tested in Firefox for Linux.
- Buttons without room stand behind the » as equal rows, and an open Home no longer has a square behind its icon. Seen in Windows on 25 December 2026. (LAY-12)
- Found by hand in Windows and tested in Firefox for Linux: Sennit’s mark on tabs and in the address bar has its light version in dark windows, a Space’s own color keeps its ring in the dark, and the words over the picture in Sennit Settings no longer stick half under the search. (DSN-01, CUS-10)
- The search for a Space’s icon no longer prints the word “false” under what it finds, and in the panel behind the shield the arrow of “Clear cookies” stands at the end and the name of a site without an icon begins on the line of the words below. Tested in Firefox for Linux. (SPC-01, DSN-01)
- A tab dropped among the pins becomes a pin in that place, and a pin dropped below a tab is unpinned. Both offer Undo. Used by hand in Windows on 25 December 2026. Words beside the pointer now say what letting go will do, such as “Pin to Personal” or “Unpin”. Both areas are outlined meanwhile, and the first pin of a Space can be dropped on the Space’s name, or on its button where the name does not show. The words and outlines are tested in Firefox for Linux, not yet in Windows. (SPC-05)
- Settings, Extensions and Downloads show the blend of a Space instead of one flat color. Tested in Firefox for Linux, not yet in Windows. (CUS-10)
- When two windows wrote in one note at the same moment, the field in one of them could change to the other window’s copy while someone was typing. The note under a cursor now stays. Tested with two windows in Firefox for Linux, not yet in Windows. (HOM-05)
- World clock shows a city and its time on one line where both fit, and a new one is high enough for its three cities. Tested in Firefox for Linux, not yet in Windows. (HOM-12)
- The dial of the clock stays inside a card of one row, with the date beside it. A test now looks at every style of every card at up to six sizes in all three designs for cut words. Firefox for Linux, not yet in Windows. (HOM-11)
- With the address in the tab column, minimize, maximize and close stand in the middle of their strip and on the line of the Back button. They hung 4 pixels too low. Tested in Firefox for Linux, not yet in Windows. (LAY-10)
- Escape on an unused new note brings the note before it back. Tested in Firefox for Linux, not yet in Windows. (HOM-05)
- Ctrl+Shift+T brings back the group of a tab too when the group had closed with it, with its last name and color. Used by hand in Windows on 25 December 2026. (SPC-06)
- Peek and split view no longer call a page of this computer not secure, as the shield never did. Every other page keeps its warning. Tested in Firefox for Linux. (SPC-13)
- Two pages beside each other share one ground in the icon rail, without Firefox’s dark line, and all icons stand over each other. A narrow window has the short hint too. Tested in Firefox for Linux. (LAY-02, LAY-12)
- The popup behind the » is only as wide as its words. The bookmark ribbon stays dark while its shelf is open, also under the mouse. The column has the short hint “Search or address”, which is never cut. Themes of Firefox, which would change nothing, are gone from the add-ons page and from every menu. Seen in Windows on 25 December 2026.
- A slider in Customize or Settings no longer stops the panel from showing later changes. (CUS-10)
- Undo after “Reset the window” brings everything back in one step and never the reset itself. (CUS-10)
- The button that changes a task shows three dots instead of a person.
- A line ends the pins, so everyone sees which tabs are pinned. Nothing showed it before. Seen in Firefox for Linux, not yet in Windows (SPC-05).
- Edit Home says when a color was drawn weaker so that text stays readable. The message was never shown (HOM-15).
- Cards on Home can be moved, resized and removed only in Edit Home, and the way into it stays in view when Home is longer than the window. Used by hand in Windows on 25 December 2026 (HOM-02, HOM-14).
- The window buttons end in the corner of the window in every layout, where a gap of 6 pixels was. In one column the menu no longer covers Back, Forward, Reload or Home, and all icons there stand under each other. Used by hand in Windows on 25 December 2026 (LAY-10).
- The menu of a tab restored after a start shows the names of all its commands. Two were empty, because Firefox knows only the address of a tab that was not opened yet. Seen in Windows on 25 December 2026 (SPC-09).
- Email fields no longer offer Firefox Relay, a service of Mozilla. Checked in Firefox for Linux, not tried on a sign-up form in Windows (ENG-02).
- The app icon is sharp at 32 pixels, and a changed icon now reaches the program. Seen in the built program on 25 December 2026 (ENG-08).
- A new window has its final look from the first frame. Before, Firefox’s own window was visible for about a tenth of a second and everything then jumped into place. Measured in six layouts in Firefox for Linux, not yet seen in Windows (DSN-01).
- `about:home`, also from an old session, shows Home instead of an empty page (HOM-01).
- In one column the address stands in the middle, 8 pixels from both edges. It was 4 pixels too wide on the right (LAY-10).
- The downloads page has a heading, the width of Settings and plain rows (CUS-10).
- In the dark look, what the pointer is on and the chosen section in Settings are clearly visible. Both had nearly the color of what they lie on (DSN-01).
- The address field keeps the color of the Space while someone types. It turned white, and purple-gray in dark Spaces and private windows. The mask of a private window is no longer purple (DSN-01, CUS-09).
- “Import bookmarks…” and “Import from another browser” opened an empty Settings page. Both open the import window again, and no command can end on a section Sennit took out (CUS-10).
- An empty bookmarks bar says which folder fills it, and the screen for toolbar buttons no longer offers Firefox’s “Recent browsing” (LAY-11, CUS-10).
- “Home button” in Settings is ticked again after a reset, and the handle that resizes a card follows its round corner (CUS-10, HOM-02).
- With many tabs in the column, the search stands beside New Tab again, the white stripe beside the tabs is gone, and the icons at both ends share their lines in every spacing. Tried with 100 tabs in eight layouts and two window sizes in Firefox for Linux (LAY-04, DSN-01).
- “Reset the window” in Settings and “Reset” under Your data also bring back toolbar buttons, as Reset layout in the menu does. Ctrl+J goes back to an open downloads page (LAY-07, CUS-10).
- The History panel shows its days as plain rows, with every edge under the search field (CUS-10).
- Compact mode with tabs at the bottom hid only the address and left both bars standing. Every bar now hides and comes back on every edge, also the bookmarks bar, and the address moves with its bar (LAY-09, LAY-11).
- The bookmarks bar has the color of the bar above it and follows the spacing, and its first icon stands under Back. With touch spacing every toolbar button is 44 pixels (LAY-11, DSN-01).
- Firefox’s “Customize sidebar” panel, its density, toolbar and theme menus, its buttons for the sidebar and library, and the help and feedback pages of Mozilla no longer appear. Restore Defaults for toolbar buttons leaves the layout alone (CUS-10, LAY-07).
- The entry “Always open this site with No container” is gone where there are no containers, and says “without a container” elsewhere (SPC-03).
- Every Space comes back with its tabs after a restart. Sennit had kept Firefox’s default of one empty tab, and the tests hid it (SPC-01, SPC-08).
- The Space button above the tabs can be clicked in Windows, which had taken the click for dragging the window (SPC-01).
- A private window made from a window with History open showed that history. It opens no side panel of Firefox’s any more (SPC-10).
- In compact mode a bar stays while the pointer is held still at the edge, and turning it on says which edge to use, with Undo (LAY-09).
- Esc closes Peek while the website has the focus (SPC-13).
- The window buttons stay on top when the tabs are at the bottom (LAY-01).
- A new Space is ready for typing an address (SPC-01).
- A click on the address bar no longer asks the search engine for trending searches.
- Firefox’s menu entries for vertical tabs and the bookmarks bar are gone, and Ctrl+Shift+B changes Sennit’s layout (LAY-11).
- Every screen opens at its heading, also in a small window, and Your data says plainly what is kept (HOM-08).
- Firefox’s sidebar buttons no longer appear under the tabs when they move from the top to a side (LAY-01).
- Asking whether Windows allows alerts no longer fails before Sennit has shown its first one (ENG-06).
- The tab column no longer moves by 4 pixels when the next Space has no Essentials (SPC-04).
- A file of Spaces that is damaged right after its first save is restored too (SPC-01).
- Sennit starts on Home. The first Windows build showed an empty tab, because Firefox starts on a blank page of its own that Home did not know. The tests now start the way Sennit does (HOM-01).
- With tabs on top the icon of the Space stands exactly above the Back button, also when the window is not maximized (LAY-02).
- Ctrl+L works while the address is hidden in compact mode (LAY-09).
- Full-screen pages fill the whole window with tabs on the left, right or bottom (LAY-01).

### Changed

- The calendar that a page opens for a date has larger days, Sennit’s colors and no red weekends, like the calendar on Home. Seen in Windows. (DSN-01)
- The window is one piece in the color of the Space: tab column, bars and Home share one ground, mixed into white or near-black, without lines between them. The open tab, cards, fields, menus, Customize and settings match it, and only web pages stay out. The page is a rounded card with the color around it. Seen in Firefox for Linux, not yet in Windows (CUS-09, DSN-01).
- With the floating address bar, Ctrl+T and the plus open the bar at once, and the tab comes with Enter. Escape leaves no empty tab behind. Used by hand in Windows on 25 December 2026 (LAY-12).
- The clickable designs are aligned. With tabs on top, everything in the bar shares one line and the selected tab touches its page again. Close, pin and search share one column, colors start under their heading, and New Space has the same margins as Home.
- Settled documents and designs go to `main` at once. Code still waits for the milestone.
- Building may begin. The owner approved the designs and gave the go-ahead on 24 December 2026.
- Animations may run at a steady 30 FPS on battery, and flutter is defined and never allowed
- Everything is built on Linux. The backup plan of building on Windows is gone.
- Essentials fill their rows with at most four in each, and Spaces are a row of icons at the bottom instead of a list (SPC-04, SPC-12)
- Design system version 1: nine rules of Sennit’s own, steps for designing any screen and six tests before the owner sees it. The checks now block common generated-looking effects.
- New neutral colors, a calmer main button in dark mode and Windows text sizes. The clock is no longer the largest text on Home.
- The plan is settled. Building happens on `develop`, and `main` receives a milestone after the owner accepts it.
- Profile, Space and window layouts (LAY-06) moved from M2 to M3, because they need Spaces. Checks that reach into a later milestone are now listed.
- Pre-beta hardware tests use borrowed PCs, so no build leaves the project early.
- The product is now called Sennit. It was called Skein.
- The accent color is the logo’s green.
- Builds are made on Linux and tested on Windows. Earlier chapters said to work entirely from Windows.
- “Pick up here” is the one name for saving pages with a next step. One chapter called it “Save for later”.
- Gecko is the chosen engine. Earlier chapters listed it as an open question.
- Essentials belong to containers, as in Zen, instead of being profile-wide shortcuts.
- The Home style once called Essentials is now called Shortcuts.
