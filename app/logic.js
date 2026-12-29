/* Date and work-hour rules. No page code here, so it can be tested on its own.
   The work-hour rules come from the earlier Life planner. */
const Logic = (() => {
  const iso = d => d.toISOString().slice(0, 10);
  const dt = s => new Date(s + 'T00:00:00Z');
  const add = (s, n) => { const d = dt(s); d.setUTCDate(d.getUTCDate() + n); return iso(d); };
  const today = (n = new Date()) => iso(new Date(Date.UTC(n.getFullYear(), n.getMonth(), n.getDate())));
  const mon = s => add(s, -((dt(s).getUTCDay() + 6) % 7));
  const mins = t => +t.slice(0, 2) * 60 + +t.slice(3);
  const hrs = m => Math.round(m / 6) / 10 + ' h';
  const isHol = (S, d) => (S.hol || []).some(h => d >= h.a && d <= h.b);

  // Does block b start on day d? Blocks can repeat weekly until a date, with single days removed.
  const starts = (b, d) => !(b.skip || []).includes(d) &&
    (b.date === d || (!!b.until && d > b.date && d <= b.until && (dt(d) - dt(b.date)) % 6048e5 === 0));

  // Pieces of blocks that fall on day d, including shifts that ran past midnight from the day before.
  function segs(blocks, d) {
    const out = [];
    for (const [id, b] of Object.entries(blocks)) {
      const s = mins(b.start), e = mins(b.end);
      if (starts(b, d)) { out.push(b.allDay ? { id, b, day: d, s: 0, e: 0 } : { id, b, day: d, s, e: b.point ? s : e > s ? e : 1440 }); if (b.allDay || b.point) continue; }
      const p = add(d, -1);
      if (e < s && e > 0 && starts(b, p)) out.push({ id, b, day: p, s: 0, e, late: true });
    }
    return out.sort((x, y) => x.s - y.s || x.e - y.e);
  }

  // The calendar week number used in Europe: week 1 holds the year's first Thursday.
  const weekNo = d => { const t = add(mon(d), 3); return 1 + Math.floor((dt(t) - dt(t.slice(0, 4) + '-01-01')) / 864e5 / 7); };

  // Only the Work section counts as paid work, and single items there can be left out.
  const paid = b => b.sec === 'work' && !b.unpaid;

  // Paid minutes on a day, up to a minute of that day if one is given. Overlapping work is counted once, for the shift that began first.
  function workMin(blocks, d, until = 1440, each) {
    let t = 0, m = 0;
    for (const x of segs(blocks, d)) if (paid(x.b)) { const e = Math.min(x.e, until), n = Math.max(0, e - Math.max(x.s, t)); m += n; t = Math.max(t, e); if (n && each) each(x.b, n); }
    return m;
  }

  // This week's paid minutes per employer: planned, and worked up to now. Employers that are not in the list go under ''.
  function byEmployer(blocks, S, monday, now, nowMin) {
    const ids = (S.emps || []).map(e => e.id), out = {}, row = b => { const k = ids.includes(b.emp) ? b.emp : ''; return out[k] = out[k] || { id: k, term: 0, all: 0, done: 0 }; };
    for (let i = 0; i < 7; i++) { const d = add(monday, i), hol = isHol(S, d);
      workMin(blocks, d, 1440, (b, n) => { const r = row(b); r.all += n; if (!hol) r.term += n; });
      if (d <= now) workMin(blocks, d, d < now ? 1440 : nowMin, (b, n) => { row(b).done += n; }); }
    return [...ids, ''].filter(k => out[k]).map(k => out[k]);
  }

  function week(blocks, S, monday) {
    let term = 0, hol = 0, holDays = 0;
    for (let i = 0; i < 7; i++) {
      const d = add(monday, i), m = workMin(blocks, d);
      if (isHol(S, d)) { hol += m; holDays++; } else term += m;
    }
    const allHol = holDays === 7, limit = (S.limit || 0) * 60; // no limit unless one is set in Settings
    return { term, hol, holDays, allHol, limit, level: allHol || !limit ? 'ok' : term > limit ? 'over' : term >= limit * .85 ? 'near' : 'ok' };
  }

  // One row for the Second Brain sheet: added, idea, area, type, topic, status, original note, my notes, ref.
  // The leading apostrophe keeps text as text, so a note such as "1/2" or "=1+1" is never turned into a date or a sum.
  function sheetRow(id, i, area, kinds) {
    const t = x => x ? "'" + x : '', d = new Date(i.at), p = n => String(n).padStart(2, '0');
    return [`${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`, t(i.title || i.text), t(area), t(kinds[i.kind]), t(i.list || i.topic), t(i.kind === 'task' ? 'In the panel' : 'New'), t(i.text), '', t(id)];
  }

  // The end-of-day note: what was finished today, and what is still open and due.
  function dayEnd(tasks, day) {
    const all = Object.entries(tasks);
    return {
      done: all.filter(([, t]) => t.done && t.doneOn === day),
      open: all.filter(([, t]) => !t.done && t.due && t.due <= day)
    };
  }
  // One Google Calendar event as one or more blocks, in this device's own time. Long events get a block per day.
  const two = n => String(n).padStart(2, '0'), hhmm = d => two(d.getHours()) + ':' + two(d.getMinutes());
  // Timetable exports pack codes into the title, as in ": Course, Class: codes, Lecture". Keep the course and the type.
  const tidy = t => { const m = /^:?\s*(.+?), Class: .*?([^,]+)$/.exec(t); return m ? m[1] + ', ' + m[2].trim() : t; };
  function fromEvent(ev, sec, unpaid) {
    const base = { title: tidy(ev.summary || 'Busy'), sec, unpaid: !!unpaid, until: null, skip: [], g: ev.recurringEventId || ev.id, link: ev.htmlLink || '' }, out = [];
    if (ev.start?.date) { for (let d = ev.start.date, n = 0; (d < (ev.end?.date || add(d, 1))) && n < 60; d = add(d, 1), n++) out.push({ ...base, date: d, allDay: true, start: '00:00', end: '00:00' }); return out; }
    const a = new Date(ev.start?.dateTime), z = new Date(ev.end?.dateTime || ev.start?.dateTime);
    if (isNaN(a) || isNaN(z)) return out;
    const d1 = today(a), d2 = today(z), s = hhmm(a), e = hhmm(z);
    if (z <= a) return [{ ...base, date: d1, start: s, end: s, point: true }];
    if (d1 === d2 || (d2 === add(d1, 1) && e < s)) return [{ ...base, date: d1, start: s, end: e }];
    out.push({ ...base, date: d1, start: s, end: '00:00' });
    for (let d = add(d1, 1), n = 0; d < d2 && n < 60; d = add(d, 1), n++) out.push({ ...base, date: d, start: '00:00', end: '00:00' });
    if (e !== '00:00') out.push({ ...base, date: d2, start: '00:00', end: e });
    return out;
  }
  // Time log totals for the week and the month that hold this day.
  function logged(log, day) {
    const m = mon(day), e = add(m, 6), sum = f => Object.values(log).filter(x => x.date && f(x.date)).reduce((t, x) => t + x.mins, 0);
    return { week: sum(d => d >= m && d <= e), month: sum(d => d.slice(0, 7) === day.slice(0, 7)) };
  }
  return { weekNo, iso, dt, add, today, mon, mins, hrs, isHol, starts, segs, paid, workMin, week, byEmployer, sheetRow, dayEnd, logged, fromEvent };
})();
if (typeof module !== 'undefined') module.exports = Logic;
