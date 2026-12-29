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
- **Glass look for controls only.** Schedules sit on solid cards so they stay readable.

## Open

- The final look, once the design screenshots are in.
