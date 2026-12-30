# Build log

## 2026-12-29

- Read the plan and the earlier Life planner.
- Built version 1: glass panel, work-hours bar, first four sections, week and month, ideas, sorting, end-of-day note, summary email, notebook and settings.
- Work-hour rules: the automatic checks pass.
- Added a today view, and reading from and adding to Google Calendar.
- Moved section names and the weekly limit out of the code and into Settings, because this repo is public.
- Changed the sections to School, Work, Projects, Training and Life.
- Tried the buttons in a test browser with made-up data and stand-ins for Claude's sorting and Gmail. Checked the layout at laptop, tablet and phone widths.
- Tested from the project that Claude can write, read and update the panel's saved data.
- First test by the owner: adding a calendar event, sorting and the summary email work.
- The summary email now fills in a usual address, saved in Settings. Another address can be typed for one send.
- Sort, End day and Notebook change colour while they are open.
- Connected the shift and timetable calendars, and shortened long timetable titles.
- Shrank the work hours to a button that opens a bar split by employer. Employers are added in Settings.
- Merged the first set of changes after the owner's tests.

### Where it stands

Working, and tried by the owner: adding a calendar event, sorting ideas, and the end-of-day email.
Working in the test browser: the work-hours button, employers, section settings, and the today, week and month views.

### Problems found and fixed

- The hours bar took too much room, so it became a button.
- A one-time email address used to replace the saved one. Now it is used once and forgotten.
- Timetable titles were too long to read, so the panel shortens them.
- Open buttons looked the same as closed ones. Now they change colour.

### Second brain

- Made a Google Sheet with an overview page and a list of ideas.
- End day now starts with Claude's suggestions for new ideas. After an OK they are added to the sheet, and the summary email lists them.
- If the sheet can't be reached, ideas stay in the panel and can be added later without doubles.
- Found in testing: adding rows the usual way pushed them under the header and moved the overview's formulas. The panel now writes to the first empty row.
- Tested against the real sheet from the project, and in the test browser with a stand-in. The owner's first real idea was filed and reached the sheet.

- Added a nightly backup for End day. The panel notes when a day was closed and when its email was sent, so nothing is done twice.

### Green glass look

- Applied the chosen design: dark frosted panel, glowing section icons, a lighter font, and a ring for the hours worked.
- Added a background choice in Settings, with five pictures.
- Each section now shows how many of its tasks are done. Today's tasks moved out of the week view into their own row.
- Checked in a test browser with made-up data at five widths, from a small phone to a laptop: every view and window, all five backgrounds, saving, sorting, filing and the summary email.

- After the owner's first look: days of the week in columns on anything wider than a phone, a cleaner week header, and Settings moved from the Notebook to a gear at the top.
- Added the week number to the week header. The owner approved this as the end of version 1.

## 2026-12-29, version 2

- Added an email button, questions to the second brain with the source notes shown, and links between related ideas.
- Tested in a test browser with made-up data and stand-ins for Gmail, the sheet and Claude.

- Added a microphone button to the idea box, the question box and the end-of-day line. Tested with a stand-in for the microphone.

- Added a home button that closes everything open and goes back to this week.

## 2026-12-30

- Renamed the panel to pannnel, the same as this repo.
- Added an X at the top right of every section, window and pop-up.
- Added a training plan to the Training section, with session cards, logging, a weekly check-in and the plan's own rules. Tested with made-up calendar data on laptop, tablet and phone sizes.
- After the owner's first look: a week can use other days, strength sessions stay on days with a class or a shift, and one that doesn't gets a warning.
- The email button now counts only Gmail's Primary tab, without purchases.
- Added Discard, with Undo, to each idea while sorting.

### Next

- The owner tries the new look on a laptop, a phone and a tablet.
