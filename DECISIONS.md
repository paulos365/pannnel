# Decisions

## 2026-12-29

- **Runs inside Claude, not on a separate website.** No hosting fee and less to maintain.
- **One master agent.** Claude in the project reads and updates the panel. There is no agent per section.
- **Data stays out of this repo.** It is in the panel's private storage.
- **Work-hour rules come from the earlier Life planner.** Overlapping shifts count once, night shifts are split at midnight, and holidays are counted apart.
- **This repo is public, as a portfolio piece.** So the code holds only general names and made-up data. Real section names and the weekly limit are typed into Settings and stay in the panel.
- **Work hours stay out of the way.** A small button shows the total, and the bar opens on a tap. A shift that overlaps another counts once, for the one that began first.
- **Google Calendar stays the source for its own events.** The panel reads them live and saves only which section they belong to. It can add events, but it cannot change or delete them.
- **Five sections:** School, Work, Projects, Training and Life. Training holds exercise and language learning. Life holds family and appointments.
- **It opens on the week,** with a switch to today and month.
- **Claude suggests, a person files.** Sort never files an idea without a check.
- **One Google Sheet is the second brain.** It needs no extra app, and it can be searched, filtered and given more columns. Ideas are captured only in the panel.
- **Filing is part of End day, with a quick OK.** It can become automatic later.
- **The panel writes only what it filed.** Changing an idea in the panel updates its own row. The status and notes typed in the sheet are never overwritten.
- **The End day buttons come first, with a nightly backup.** If they were not pressed by 23:30, a scheduled task moves unfinished tasks and emails the summary. It never files ideas, because those need an OK.
- **Final look: Green glass.** One dark frosted panel over a picture, with glowing icons and dark trays that keep schedules readable. It replaces the first look, which used glass for controls only.
- **Dark only.** Text is mostly regular weight. Bold is kept for what is selected and for small headings.
- **The background is a setting.** Five pictures, saved as one value, so a new one can be added without changing the design.
- **Motion is short and free.** It is all in the page's own styles, and it stays off when the device asks for less motion.
- **Answers come only from saved notes, with the notes shown.** So an answer can always be checked.
- **Links between ideas are suggested, then approved.** They follow the same rule as sorting.
- **The email button only counts.** It looks at Gmail's Primary tab for the last 7 days, so promotions and old unread emails don't keep it lit. Purchases are left out by name, because Gmail can show them in Primary. Claude's Gmail connector reads one account, so a second account counts its own emails with a small script.
- **The microphone uses Claude's own dictation.** The panel gets only the words, never the sound. Where it isn't offered, such as the panel installed as its own app or the Claude phone app, the button is hidden and the device's own dictation is suggested.
- **Today's tasks have their own row.** The Idea, Sort, End day and Notebook buttons stay in sight at the bottom of the screen.

## 2026-12-30

- **The training plan is data, not code.** The app knows only the rules. The plan, the logs and everything about health stay in private storage.
- **A plan starts as a draft.** Its sessions show in the week with a dashed edge, next to classes and shifts, before anything goes in Google Calendar.
- **A session that is already in the calendar is linked, not copied.** So a weekly run that is there already never shows twice.
- **The app adjusts sets by itself, but asks before it moves weeks.** Repeating a week or carrying on is one tap, with an undo.
- **Back pain halves the next session of the same kind,** strength or run, not only the next one with the same name. That is the careful reading.
- **What is typed in a session is saved as it is typed,** because a phone locks between sets.
- **Strength sessions are paired with a class or a shift.** A trip only for the gym is easy to skip, so a session on a day without either gets a warning. Runs can be anywhere.
