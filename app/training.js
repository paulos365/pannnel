/* Rules for a training plan: which session falls on which day, and what changes after pain, poor sleep, missed sessions or illness.
   No page code and no plan here. The plan itself is private data, in lists/plan. Its shape is described in README.md. */
const Training = (() => {
  const L = typeof Logic !== 'undefined' ? Logic : require('./logic.js');
  const PAIN = 4, SLEEP = 6; // back pain from here halves the next session, and sleep below this takes a set off
  const avg = a => a.length ? a.reduce((t, x) => t + x, 0) / a.length : null;
  const num = v => typeof v === 'number' && !isNaN(v);

  // The table of weeks laid out on the calendar. plan.shifts restarts the table at another week from a given Monday,
  // and plan.pauses ({a, b}) stops it: a is the first ill day, b the Monday it starts again. While b is empty, nothing is planned.
  function weeks(plan) {
    const out = [], rows = plan.weeks || [], stop = plan.pauses || [];
    for (let m = plan.start, i = 0, n = 0; n < 120; m = L.add(m, 7), n++) {
      const to = plan.shifts?.[m], j = to == null ? -1 : rows.findIndex(r => r.n === to); if (j >= 0) i = j;
      if (stop.some(p => !p.b && m >= p.a)) break;
      if (stop.some(p => m >= p.a && m < p.b)) continue;
      if (i >= rows.length) break;
      out.push({ ...rows[i++], monday: m });
    }
    return out;
  }
  const clock = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
  function inWeek(plan, w) {
    // plan.dates holds what is different in one calendar week, by its Monday: another day, another time, or a day of null to leave a session out.
    const own = plan.dates?.[w.monday] || {}, day = (id, s) => own.day && id in own.day ? own.day[id] : s.day;
    return Object.entries(plan.sessions).filter(([id, s]) => day(id, s) != null).map(([id, s]) => {
      const date = L.add(w.monday, day(id, s)), start = own.at?.[id] || w.at?.[id] || s.at?.[w.block] || s.start, cycles = w.runs?.[id];
      const mins = s.kind === 'run' ? cycles * (plan.run.on + plan.run.off) / 60 + 2 * (plan.run.easy || 0) : w.mins?.[id] || s.mins[w.block];
      return { key: date + '_' + id, id, kind: s.kind, title: s.title, date, start, end: clock(Math.min(1439, L.mins(start) + Math.round(mins))), mins, cycles, week: w.n, monday: w.monday, block: w.block, deload: !!w.deload, optional: !!w.optional, light: !!w.light, test: w.test === id, fine: !!own.fine?.includes(id) };
    }).filter(s => !(plan.pauses || []).some(p => s.date >= p.a && (!p.b || s.date < p.b))).sort((a, b) => a.date < b.date ? -1 : 1);
  }
  const sessions = plan => weeks(plan).flatMap(w => inWeek(plan, w));

  const logged = logs => Object.values(logs).filter(x => x.done && x.date).sort((a, b) => a.date < b.date ? -1 : 1);
  const backPain = x => num(x.pain) && x.pain >= PAIN && x.where !== 'leg';
  const kindOf = (plan, x) => plan.sessions[x.id]?.kind;

  // What is different about this session, and the sets or cycles that are left. Halving happens once, also when two rules ask for it.
  function adjust(plan, s, logs, checks) {
    const before = logged(logs).filter(x => x.date < s.date && kindOf(plan, x) === s.kind).pop(), back = !!before && backPain(before);
    const sleep = checks[L.add(s.monday, -7)]?.sleep, tired = s.kind === 'strength' && num(sleep) && sleep < SLEEP, half = s.kind === 'strength' ? s.deload || back : back;
    return { back, tired, half, keep: s.deload || back, cycles: s.cycles && (back ? Math.ceil(s.cycles / 2) : s.cycles),
      list: (plan.cards?.[s.block]?.[s.id] || []).filter(e => !(s.test && e.finisher)).map(e => ({ ...e, planned: e.sets, sets: e.finisher ? e.sets : Math.max(1, (half ? Math.ceil(e.sets / 2) : e.sets) - (tired ? 1 : 0)) })) };
  }

  // "10/9/8", "10, 9, 8" or "10 9 8" as numbers, or null if it is something else.
  const reps = t => { const a = String(t || '').trim().split(/\s*[/,\s]\s*/).filter(Boolean); return a.length && a.every(x => /^\d{1,3}$/.test(x)) ? a.map(Number) : null; };

  // How an exercise went last time before a date, the best weight so far, and whether it is time for more weight.
  function progress(plan, e, logs, before) {
    let last = null, best = null;
    for (const x of logged(logs)) { const r = x.sets?.[e.k]; if (!r || (before && x.date >= before)) continue;
      if (num(r.kg)) best = Math.max(best ?? 0, r.kg); last = { ...r, date: x.date, pain: backPain(x), deload: !!x.deload }; }
    const a = last && reps(last.reps), full = a && a.length >= (last.n || e.sets);
    return { last, best, ready: !!(e.jump && full && !last.pain && !last.deload && a.every(n => n >= e.hi)), low: !!(e.jump && a && a.some(n => n < e.lo)) };
  }

  // Strength sessions in the next two weeks on a day with nothing else to travel for. busy says whether a day has a class or a shift, or null if that is not known.
  const alone = (plan, logs, today, busy) => !plan.pair ? [] : sessions(plan).filter(s => s.kind === 'strength' && !s.fine && s.date >= today && s.date <= L.add(today, 14) && !logs[s.key]?.done && !logs[s.key]?.skipped && busy(s.date) === false);

  const state = (s, logs, today) => { const x = logs[s.key]; return x?.done ? 'done' : x?.skipped || s.date < today ? 'missed' : 'ahead'; };
  // Done and planned per week. Percent looks only at sessions whose day has come. Optional weeks are left out of the total.
  function consistency(plan, logs, today) {
    const pct = l => { const due = l.filter(s => state(s, logs, today) !== 'ahead'); return due.length ? Math.round(due.filter(s => logs[s.key]?.done).length / due.length * 100) : null; };
    const rows = weeks(plan).map(w => { const l = inWeek(plan, w); return { ...w, list: l, planned: l.length, done: l.filter(s => logs[s.key]?.done).length, missed: l.filter(s => state(s, logs, today) === 'missed').length, pct: pct(l) }; });
    const real = rows.filter(w => !w.optional); return { rows, planned: real.reduce((t, w) => t + w.planned, 0), done: real.reduce((t, w) => t + w.done, 0), pct: pct(real.flatMap(w => w.list)) };
  }

  const weighed = checks => Object.entries(checks).filter(([, c]) => num(c.kg)).sort(([a], [b]) => a < b ? -1 : 1).map(([d, c]) => ({ d, kg: c.kg }));
  function weight(plan, checks) {
    const all = weighed(checks), first = weeks(plan).find(w => !w.optional)?.monday, from = all.find(x => x.d >= first), now = all[all.length - 1];
    if (!now) return null; const old = all.filter(x => x.d <= L.add(now.d, -28)).pop();
    return { now: now.kg, change: from && from !== now ? Math.round((now.kg - from.kg) * 10) / 10 : null, snack: !!plan.gain && !!old && now.kg <= old.kg };
  }

  // Everything the plan wants to warn about today.
  function flags(plan, logs, checks, today) {
    const out = [], all = logged(logs).filter(x => x.date <= today), two = all.slice(-2), m = L.mon(today);
    if (two.length === 2 && two.every(backPain)) out.push({ k: 'physio', text: 'See a physiotherapist. Back pain was 4 or higher in two sessions in a row.' });
    for (const [kind, text] of [['strength', 'Your next strength session has half the sets and no added weight.'], ['run', 'Your next run has half the cycles.']]) { const x = all.filter(y => kindOf(plan, y) === kind).pop(); if (x && backPain(x)) out.push({ k: 'back-' + kind, text: `Back pain was 4 or higher after your last ${kind === 'run' ? 'run' : 'strength session'}. ${text}` }); }
    const w = consistency(plan, logs, today).rows.filter(w => !w.optional && w.missed >= 2 && L.add(w.monday, 7) >= m && plan.shifts?.[L.add(w.monday, 7)] == null).pop();
    if (w) { const next = L.add(w.monday, 7); out.push({ k: 'repeat', n: w.n, monday: next, text: `You missed ${w.missed} sessions in week ${w.n}. The plan says to repeat week ${w.n} ${next === m ? 'this week' : 'next week'}.` }); }
    const s = checks[L.add(m, -7)]?.sleep; if (num(s) && s < SLEEP) out.push({ k: 'sleep', text: 'You slept under 6 hours on average last week. Each exercise has one set less this week.' });
    if (weight(plan, checks)?.snack) out.push({ k: 'snack', text: 'Your weight has not gone up in 4 weeks. Add one snack per day.' });
    return out;
  }

  // The checks before the next phase. ok is null while there is nothing to judge yet.
  function gate(plan, logs, checks, today) {
    const g = plan.gate; if (!g) return []; const c = consistency(plan, logs, today), pains = Object.entries(checks).filter(([d, x]) => num(x.back) && c.rows.some(w => !w.optional && w.monday === d)).map(([, x]) => x.back), p = avg(pains);
    const left = c.rows.filter(w => !w.optional).flatMap(w => w.list).filter(s => state(s, logs, today) === 'ahead').length;
    const run = logged(logs).filter(x => x.week === g.run.week && x.id === g.run.id).pop(), recent = logged(logs).filter(x => x.date > L.add(today, -14) && x.date <= today);
    return [
      { text: `At least ${g.need} of ${c.planned} sessions done (${c.done} so far)`, ok: c.done >= g.need ? true : c.done + left < g.need ? false : null },
      { text: `Average morning back pain ${g.back} or lower` + (p == null ? '' : ` (now ${Math.round(p * 10) / 10})`), ok: p == null ? null : p <= g.back },
      { text: `${plan.sessions[g.run.id].title} of week ${g.run.week}: ${g.run.cycles} cycles at effort ${g.run.effort} or lower`, ok: run ? run.cycles >= g.run.cycles && num(run.effort) && run.effort <= g.run.effort : null },
      { text: 'No back pain of 4 or higher in the last 2 weeks', ok: recent.length ? !recent.some(backPain) : null }];
  }

  // Illness: stop from today, and later start again on a Monday, one week earlier in the table than where it stopped.
  const pause = (plan, day) => ({ ...plan, pauses: [...(plan.pauses || []), { a: day, b: null }] });
  function resume(plan, today) {
    const p = (plan.pauses || []).find(x => !x.b); if (!p) return plan;
    const b = L.mon(today) === today ? today : L.add(L.mon(today), 7), open = { ...plan, pauses: plan.pauses.filter(x => x !== p) };
    const all = weeks(open), at = all.filter(w => w.monday <= p.a).pop() || all[0], rows = plan.weeks, i = rows.findIndex(r => r.n === at?.n);
    return { ...open, pauses: [...open.pauses, { a: p.a, b }], shifts: { ...plan.shifts, [b]: rows[Math.max(0, i - 1)].n } };
  }
  return { weeks, inWeek, sessions, adjust, alone, reps, progress, state, consistency, weight, flags, gate, pause, resume, backPain };
})();
if (typeof module !== 'undefined') module.exports = Training;
