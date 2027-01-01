# Sennit

A Windows browser that keeps projects and accounts apart and helps people return to unfinished work.

## Language

### Places

**Profile**:
A separate local library with its own settings, passwords and browsing data.
_Avoid_: Account, user

**Space**:
A named project view inside a profile, with its own tabs and layout. It is not a privacy boundary.
_Avoid_: Workspace, tab group

**Container**:
A separate set of website logins within a profile. People create their own.
_Avoid_: Identity, account, session

**Home**:
The local page shown when the current Space has no open tab. Spaces use the same Home unless given their own.
_Avoid_: New tab page, dashboard, start page

**Card**:
One item on Home, such as the clock or notes. It shows records and never owns them.
_Avoid_: Widget (in the interface), tile

**Timer**:
The one count of minutes that all Timer cards show. A countdown is something else: the days until a date.
_Avoid_: Countdown, stopwatch

**Ground**:
The one color, blend and pattern behind every part of the window, except web pages.
_Avoid_: Frame, background, tint

**Shelf**:
The bookmarks as tiles, opened from the ribbon beside the Spaces. Sennit has no bookmarks bar.
_Avoid_: Bookmarks bar, favorites, library

**Ribbon**:
The button with a bookmark on it that opens the shelf and saves a tab dropped on it.
_Avoid_: Bookmark button

**One column**:
The layout where the address, its buttons and the tabs share one column at the side.
_Avoid_: Single toolbar, sidebar mode

**Floating address bar**:
The address bar opened large in the middle of the window, over the lightly shaded browser.
_Avoid_: URL bar, omnibox, command bar

**Setup**:
The questions Sennit asks before the browser starts for the first time. They fill its first window.
_Avoid_: Onboarding, wizard, welcome screen

### Pages

**Tab**:
One open page, awake or sleeping, in one window and Space.

**Essential**:
A saved page tied to a container and shown as an icon in every Space that uses that container.
_Avoid_: Favorite, shortcut

**Pin**:
A saved page tied to one Space.
_Avoid_: Pinned Essential

**Bookmark**:
A long-lived saved address in the profile library, with an optional reason.
_Avoid_: Favorite

**Collection**:
A named set of bookmarks. One bookmark can be in several.
_Avoid_: Folder, when it can hold shared bookmarks

**Reading list**:
Every bookmark marked unread.
_Avoid_: Reading queue, read later list

**Group**:
A named run of neighboring tabs in one Space and window.
_Avoid_: Folder, Space

**Split view**:
Two to four pages of one Space seen beside each other, with one of them in front.
_Avoid_: Split screen, pane (in the interface)

**Side panel**:
The part beside the page that shows one list at a time: bookmarks, reading list, history, downloads or notes.
_Avoid_: Sidebar (that is the one of an extension), drawer

**Gesture**:
A move of the mouse on a page with the right button held, which does something when the button is let go.
_Avoid_: Swipe (that is a finger or a touchpad), stroke

**Sleeping tab**:
A tab that is still open but has freed its memory.
_Avoid_: Unloaded, discarded, suspended

**Peek**:
A linked page opened over the page that links to it, without a new tab.
_Avoid_: Glance, preview, pop-up (in the interface)

### Returning to work

**Pick up here**:
The action that saves a page together with its next step and brings both back.
_Avoid_: Save for later, resume

**Next step**:
The short instruction a person leaves for themselves.
_Avoid_: Note, to-do

**Task**:
Something to finish, with an optional due date. A due date alone creates no alert.
_Avoid_: Reminder

**Reminder**:
A request to be alerted at a time. Dismissing it does not complete its task.
_Avoid_: Task, alarm, notification

**Time block**:
A time that is kept for something, with a beginning and an end. It may end after midnight and may repeat. It creates no alert and completes no task.
_Avoid_: Event, appointment, meeting

### Appearance

**Layout**:
The position, visibility and spacing of browser controls.
_Avoid_: Theme

**Saved layout**:
A layout a person gave a name. It also holds the letters, the buttons of the bar and the colors of the Space it was saved in, and it can be written to a file.
_Avoid_: Preset, profile, template

**Theme**:
Colors, letters and the picture behind the window.
_Avoid_: Layout, skin

**Blend**:
Two or three colors a person mixes into each other for a Space or for Home.
_Avoid_: Gradient (in the interface)

**Space theme**:
The colors, strength, pattern, picture and light or dark choice of one Space. It colors the tab strip, and Home if the person wants.
_Avoid_: Space skin, workspace color

**Compact mode**:
A setting that hides the tabs, the top bar, both, or only the tab titles until they are needed. It is separate from spacing.
_Avoid_: Dense mode

**Spacing**:
Comfortable, dense or touch sizing of controls.
_Avoid_: Compact, density (in the interface)

**Focus**:
A temporary state that hides distractions and restores the layout afterward.
_Avoid_: Do not disturb, zen mode
