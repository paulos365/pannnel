# pannnel

A private dashboard to open every morning and run the day from. It is also the place where ideas go, so that Claude can sort them and work from them.

The panel runs inside Claude. You sign in to Claude on a laptop, phone or tablet and open the panel's link. The link is not written here.

## What version 1 does

| Part | What it does |
| --- | --- |
| Paid work button | Shows this week's worked and planned hours. It opens into a bar split by employer, against a weekly limit you set. Holidays are counted apart. |
| School, Work, Projects, Training, Life | Tap a tile to open its schedule and tasks. Tap again to close it. |
| Today, week and month | Everything together, shown when all sections are closed. It opens on the week. |
| Google Calendar | Shows events from the calendars you choose. New items can be saved to Google Calendar. |
| Idea | Saves a thought. Type it, or tap the microphone and speak. |
| Sort | Claude suggests where each idea goes. You check it, then file it or discard it. |
| Second Brain | Filed ideas go to one Google Sheet you choose, with area, type, topic and status. |
| Ask | Type a question in the Notebook. Claude answers only from the saved ideas and shows which ones it used. |
| Related ideas | While sorting, Claude suggests links to earlier ideas. The Notebook shows them on both ideas. |
| Training plan | Shows a plan inside Training: this week's sessions, a card with the exercises for each one, and a log. It adjusts sets after back pain or poor sleep, offers to repeat a week after two missed sessions, and can pause for illness. |
| Weekly check-in | Sleep, morning back pain, energy and body weight, once a week. |
| Email button | Shows how many unread emails came in the last 7 days in Gmail's Primary tab. Purchases, promotions and social emails don't count. It clears once they are read. |
| End day | Checks new ideas first, then shows what is done and moves unfinished tasks to tomorrow. Can email a summary that lists the ideas filed. If it wasn't pressed, a nightly scheduled task in Claude does both. |
| Background | Five pictures to choose from in Settings. The panel's tint follows the picture. |
| Notebook | Sorted ideas, lists, instructions for Claude, and past days. |
| Close | Every open section, window and pop-up has an X at the top right. |
| Home | One tap closes every open section and the Notebook, and goes back to this week. |
| Settings | The gear at the top right: background, names, limit, summary email, employers, calendars and holidays. |

## Never save these in this repo

This repo is public.

- The real schedule, work hours, tasks or ideas
- The real training plan, training logs or anything about health
- Names of employers, schools, clients or partners
- Email addresses, and the links to the panel and the sheet
- Passwords, keys, ID numbers, bank or card details

They live only in the panel's own private storage, and filed ideas also in the owner's Google Sheet. Tests here use made-up data.

## What is in here

- `app/index.html`: the page
- `app/styles.css`: the look. Colours are at the top.
- `app/bg/`: the background pictures, one wide and one tall version of each
- `app/logic.js`: date and work-hour rules
- `app/training.js`: rules for a training plan
- `app/plan-view.js`: the plan in the Training section and its window
- `app/app.js`: buttons, saving and drawing
- `extras/second-inbox.gs`: optional script that counts emails in a second Gmail account
- `tests/`: checks for the work-hour and training rules
- `DECISIONS.md`: what was chosen, and why
- `BUILD_LOG.md`: what was done, by date

## For whoever changes the code

There is no build step. Publish everything in `app/` to the existing Claude artifact, so that its saved data stays.
It uses these artifact capabilities: `db`, `user`, `sample`, `downloads`, `dictation`, and `mcp` with Gmail (`send_message`, `search_threads`), Google Calendar (`list_calendars`, `list_events`, `create_event`) and Google Sheets (`get_values`, `update_values`, `append_values`).
The sheet needs a tab named `Ideas` with these columns in A to I: Added, Idea, Area, Type, Topic, Status, Original note, My notes, Ref. Its link is typed into Settings.
Each person's data is under `data/users/<id>/`: `settings`, and `lists/blocks`, `lists/tasks`, `lists/ideas`, `lists/notes` and others. Section names, the weekly limit and the background (`bg`) are in `settings`.

To add a background, put `<name>-wide.svg` and `<name>-tall.svg` in `app/bg/`, add the name to `BGS` in `app/app.js`, and add its picture and tint in `app/styles.css`.

A training plan is one document, `lists/plan/current`. Without it, Training looks as before. Its main fields:

- `start`: the first Monday. `weeks`: the table, one row per week with `n`, `block`, `runs` (cycles per run), and optionally `deload`, `optional`, `light`, `test`.
- `sessions`: by name, with `title`, `kind` (`strength` or `run`), `day` (0 is Monday), `start` and `mins` per block.
- `cards`: exercises per block and session, with `k`, `name`, `sets`, `lo`, `hi`, `rest`, `alt`, and `jump` for the smallest step up in weight.
- `run`: seconds running (`on`) and walking (`off`). `gate`, `questions`, `info`: the checks for the next phase, open questions, and reading.
- `dates`: what is different in one calendar week, by its Monday: `day` (null leaves a session out), `at`, and `fine` for a day that needs no class or shift.
- `pair`: true warns when a strength session is on a day without a class or a shift.
- `events`: Google Calendar event ids per session, so a session in the calendar is not shown twice. `shifts` and `pauses` are written by the app.

Session logs are in `lists/train`, and weekly check-ins in `lists/checks`.

Run the checks with `TZ=Europe/Paris node --test tests/*.test.js`.
