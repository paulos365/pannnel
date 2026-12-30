/* The training plan inside the Training section, and the window that opens for one session, a weekly check-in or a question.
   app.js hands over its helpers in `x`. The rules are in training.js. */
const PlanView = x => {
  const { h, L, D, $, put, guard, show, toast, fmt, DM } = x, T = Training, open = new Set();
  let at = null; // what the window shows: { t: 'session' | 'week' | 'ask', id }
  const plan = () => D.plan.current, set = p => put('plan', 'current', p), today = () => x.today();
  const n1 = v => String(v), read = e => { const t = e.value.trim().replace(',', '.'); return t === '' || isNaN(t) ? null : +t; };
  const btn = (t, f, c = '') => h('button' + c, { type: 'button', onclick: guard(f) }, t);
  const dates = w => fmt(w.monday, DM) + ' to ' + fmt(L.add(w.monday, 6), DM);
  const minSec = s => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  const amount = e => `${e.sets} x ${e.hi && e.hi !== e.lo ? e.lo + ' to ' + e.hi : e.lo}${e.unit ? ' ' + e.unit : ''}${e.each ? ' ' + e.each : ''}`;
  const find = key => T.sessions(plan()).find(s => s.key === key);

  /* Sessions as schedule items. A session that is in Google Calendar shows as that event, so it never shows twice.
     plan.events links a session name to the ids of its calendar events. */
  function merge(ALL, waiting) {
    const p = plan(); if (!p) return; const taken = new Set(), all = T.sessions(p), of = {}; for (const [id, l] of Object.entries(p.events || {})) for (const g of l) of[g] = id;
    for (const b of Object.values(ALL)) if (b.g && of[b.g]) { const s = all.find(s => s.id === of[b.g] && s.monday === L.mon(b.date)); b.sec = 'training'; if (s) { b.plan = s.key; taken.add(s.key); } }
    for (const s of all) if (!taken.has(s.key) && !(p.events?.[s.id]?.length && waiting(s.date))) ALL['p:' + s.key] = { title: s.title, sec: 'training', date: s.date, start: s.start, end: s.end, until: null, skip: [], plan: s.key, only: true };
  }
  const mark = key => D.train[key]?.done ? '✓ ' : '';

  /* ---- in the Training section ---- */
  const fold = (k, title, ...body) => h('details.fold', { open: open.has(k), ontoggle: e => { e.target.open ? open.add(k) : open.delete(k); } }, h('summary', { 'data-k': 'f' + k }, title), body);
  const text = l => l.map(t => h('p.pt', {}, t));
  const grid = (head, rows) => h('div.tw', {}, h('table', {}, h('thead', {}, h('tr', {}, head.map(t => h('th', { scope: 'col' }, t)))), h('tbody', {}, rows.map(r => h('tr' + (r.now ? '.now' : ''), {}, (r.cells || r).map((t, i) => h(i ? 'td' : 'th', i ? {} : { scope: 'row' }, t)))))));
  function row(s) {
    const st = T.state(s, D.train, today()), l = D.train[s.key];
    return h('button.ses.' + st, { 'data-k': 's' + s.key, onclick: () => show1('session', s.key) }, h('span', {}, (s.date === today() ? 'Today' : fmt(s.date, { weekday: 'short', ...DM })) + ', ' + s.start), h('b', {}, s.title), h('small', {}, st === 'done' ? '✓ Done' : l?.skipped ? 'Skipped' : st === 'missed' ? 'Missed' : s.kind === 'run' ? T.adjust(plan(), s, D.train, D.checks).cycles + ' cycles' : Math.round(s.mins) + ' min'));
  }
  const ACT = { repeat: f => [btn('Repeat week ' + f.n, () => shift(f.monday, f.n), '.pri'), btn('Carry on instead', () => shift(f.monday, T.weeks(plan()).find(w => w.monday === f.monday)?.n ?? -1))] };
  const shift = (m, n) => { const old = plan(); set({ ...old, shifts: { ...old.shifts, [m]: n } }); toast('Plan updated', () => set(old)); };
  function card() {
    const p = plan(); if (!p) return null;
    const t = today(), c = T.consistency(p, D.train, t), m = L.mon(t), ill = (p.pauses || []).find(q => !q.b), now = c.rows.find(w => w.monday === m), w = now || c.rows.find(r => r.monday > m) || c.rows[c.rows.length - 1];
    const count = p.weeks.filter(r => !r.optional).length, wt = T.weight(p, D.checks), asks = (p.questions || []).filter(q => !q.answer), prev = L.add(m, -7), late = c.rows.some(r => r.monday === prev) && !D.checks[prev] && L.dt(t).getUTCDay() === 1;
    const lone = T.alone(p, D.train, t, x.busy);
    const best = Object.values(Object.fromEntries(Object.values(p.cards).flatMap(b => Object.values(b)).flat().filter(e => e.jump).map(e => [e.k, e]))).map(e => ({ e, r: T.progress(p, e, D.train) })).filter(b => b.r.last);
    return h('div.plan', {}, h('div.r.bt', {}, h('div', {}, h('h3', {}, p.name), h('p', {}, ill ? 'Paused since ' + fmt(ill.a, DM) + '.' : !w ? 'No weeks in this plan.' : `${now ? '' : w.monday > m ? 'Starts ' + fmt(w.monday, DM) + '. ' : 'Finished. '}Week ${w.n}${w.optional ? ', optional' : ` of ${count}`}${w.deload ? ', easy week' : ''}. ${dates(w)}.`)),
        h('div.r', {}, ill ? btn('Start again', () => { const old = plan(), next = T.resume(old, today()); set(next); toast('The plan starts again on ' + fmt(next.pauses[next.pauses.length - 1].b, { weekday: 'long', ...DM }), () => set(old)); }, '.pri') : [now && btn('Weekly check-in', () => show1('week', late ? prev : m), late ? '.pri' : ''), btn('I am ill', () => { const old = plan(); set(T.pause(old, today())); toast('The plan is paused', () => set(old)); })])),
      p.draft && h('p.note', {}, p.draft),
      T.flags(p, D.train, D.checks, t).map(f => h('div.flag.r.bt', { role: 'note' }, h('p', {}, f.text), ACT[f.k] && h('div.r', {}, ACT[f.k](f)))),
      lone.length > 0 && h('p.flag', {}, `No class or shift found on ${lone.map(s => `${fmt(s.date, { weekday: 'short', ...DM })} (${s.title})`).join(', ')}. Ask Claude to move ${lone.length === 1 ? 'it' : 'them'}, or skip.`),
      asks.map(q => h('div.note.r.bt', {}, h('p', {}, q.text, q.info && h('small', { style: 'display:block' }, q.info)), btn('Answer', () => show1('ask', q.id)))),
      w && !ill && h('div.sess', {}, w.list.map(row)), p.daily && h('p.s', {}, p.daily),
      h('div.stats', {}, [[c.done + ' of ' + c.planned, 'sessions done'], [c.pct == null ? 'None yet' : c.pct + '%', 'kept so far'], ...(wt ? [[n1(wt.now) + ' kg', wt.change == null ? 'body weight' : `${wt.change > 0 ? '+' : ''}${n1(wt.change)} kg since week 1`]] : [])].map(([a, b]) => h('div', {}, h('b', {}, a), h('small', {}, b)))),
      fold('weeks', 'All weeks', grid(['Week', 'Starts', 'Strength', ...Object.values(p.sessions).filter(s => s.kind === 'run').map(s => s.title), 'Done'], c.rows.map(r => ({ now: r === now, cells: [String(r.n), fmt(r.monday, DM), r.deload ? 'Half the sets' : 'Block ' + r.block, ...Object.entries(p.sessions).filter(([, s]) => s.kind === 'run').map(([id]) => r.runs[id] + ' cycles'), `${r.done} of ${r.planned}${r.pct == null ? '' : ', ' + r.pct + '%'}`] })))),
      best.length > 0 && fold('best', 'Weights', grid(['Exercise', 'Last', 'Best', 'Next'], best.map(({ e, r }) => [e.name, r.last.kg == null ? '' : n1(r.last.kg) + ' kg', r.best == null ? '' : n1(r.best) + ' kg', r.ready ? 'Ready: add ' + e.jump : r.low ? 'Keep or lower' : 'Same weight']))),
      p.gate && fold('gate', 'Ready for the next phase?', T.gate(p, D.train, D.checks, t).map(g => h('p.pt', {}, (g.ok == null ? '○ ' : g.ok ? '✓ ' : '✕ ') + g.text)), p.gate.then && h('p.s', {}, p.gate.then)),
      (p.info || []).map((s, i) => fold('i' + i, s.title, s.items && text(s.items), s.head && grid(s.head, s.rows.map(r => r.c)))),
      (p.questions || []).some(q => q.answer) && fold('asked', 'Answered questions', p.questions.filter(q => q.answer).map(q => h('div.r.bt', {}, h('p.pt', {}, q.text + ' ' + q.answer), btn('Change', () => show1('ask', q.id))))));
  }
  // One line for the To do today row.
  const chip = () => { const p = plan(), s = p && T.sessions(p).find(q => q.date === today()); return s ? h('button.trn', { c: 'training', 'data-k': 'today-s', onclick: () => show1('session', s.key) }, h('i'), `${mark(s.key)}${s.title}, ${s.start}`) : null; };

  /* ---- the window ---- */
  const field = (label, e) => h('div', {}, h('label', { htmlFor: e.id }, label), e);
  const inp = (id, v, p = {}) => h('input', { id, value: v == null ? '' : typeof v === 'number' ? n1(v) : v, autocomplete: 'off', ...p });
  const scale = (id, v, a, b) => h('select', { id }, h('option', { value: '' }, 'Choose'), Array.from({ length: b - a + 1 }, (_, i) => h('option', { value: String(a + i), selected: v === a + i }, String(a + i))));
  const val = id => { const e = $(id); return e ? (e.tagName === 'SELECT' ? (e.value === '' ? null : +e.value) : read(e)) : null; };
  const bad = (id, t) => { $('pM').textContent = t; $(id).focus(); return null; };
  const number = (id, max, name) => { const v = val(id); return $(id)?.value.trim() && (v == null || v < 0 || v > max) ? bad(id, `Check the number for ${name}.`) ?? NaN : v; };

  function session(key) {
    const p = plan(), s = p && find(key); if (!s) return null; const a = T.adjust(p, s, D.train, D.checks), l = D.train[key] || {}, run = s.kind === 'run', wk = p.weeks.find(w => w.n === s.week);
    const why = [s.deload && !run && 'Easy week: half the sets, same weights.', a.back && (run ? 'Half the cycles, because your back hurt after the last run.' : 'Half the sets and no added weight, because your back hurt after the last strength session.'), a.tired && 'One set less on each exercise, because you slept under 6 hours on average last week.', wk?.note?.[s.id]].filter(Boolean);
    const ex = (e, i) => { const r = T.progress(p, e, D.train, s.date), was = l.sets?.[e.k] || {}, lastT = r.last && [r.last.kg != null && n1(r.last.kg) + ' kg', r.last.reps].filter(Boolean).join(', ');
      return h('div.ex', {}, h('p', {}, h('b', {}, `${i + 1}. ${e.name}`), h('span', {}, amount(e) + (e.rest ? `, rest ${e.rest}` : ''))), e.note && h('p.s', {}, e.note), e.alt && h('p.s', {}, 'Or: ' + e.alt), lastT && h('p.s', {}, `Last time: ${lastT}. `, r.ready && !a.keep ? h('strong', {}, `Ready to add ${e.jump}, if you had 2 reps left.`) : r.low ? h('strong', {}, 'Keep this weight or go lower.') : ''),
        !e.finisher && h('div.g2', {}, !e.body && field('Weight in kg', inp('kg-' + e.k, was.kg, { inputMode: 'decimal', maxLength: 6 })), field(({ s: 'Seconds', m: 'Metres' }[e.unit] || 'Reps') + ' per set', inp('re-' + e.k, was.reps, { placeholder: Array.from({ length: Math.min(e.sets, 5) }, () => e.hi || e.lo).join('/'), maxLength: 40 })))); };
    const home = (p.home || []).filter(q => run ? q.run : a.list.some(e => e.k === q.k || q.also?.includes(e.k)));
    return { title: s.title, sub: `${fmt(s.date, { weekday: 'long', ...DM })}, ${s.start} to ${s.end}. Week ${s.week}${s.optional ? ', optional' : ''}.`, ok: l.done ? 'Save' : 'Save as done', body: [
      why.map(t => h('p.flag', {}, t)), p.before?.[s.id] && h('p.note', {}, p.before[s.id]),
      run ? [h('div.big', {}, h('b', {}, a.cycles + ' cycles'), h('span', {}, `${minSec(p.run.on)} run, then ${minSec(p.run.off)} walk. ${Math.round(a.cycles * (p.run.on + p.run.off) / 60)} min, plus ${p.run.easy} min easy walk before and after.`)), text(p.run.card || []), p.run.notes?.[s.id] && h('p.pt', {}, p.run.notes[s.id])]
        : [p.warm && h('p.pt', {}, h('b', {}, 'Warm-up. '), p.warm), p.effort && h('p.pt', {}, h('b', {}, 'Effort. '), s.light && p.effortLight || p.effort), a.list.map(ex), p.cool && h('p.pt', {}, h('b', {}, 'Cooldown. '), p.cool)],
      s.test && h('div', {}, h('h3.ft', {}, 'Fitness test'), h('p.s', {}, p.test), h('div.g2', {}, field('1 km row, min:sec', inp('t-row', l.test?.row, { maxLength: 8 })), field('5 km run, min:sec', inp('t-run', l.test?.run, { maxLength: 8 })), field('Most push-ups', inp('t-push', l.test?.push, { inputMode: 'numeric', maxLength: 4 })), field('How you ran the 5 km', h('select', { id: 't-how' }, [['', 'Choose'], ['walk', 'With walk breaks'], ['full', 'Without stopping']].map(([v, t]) => h('option', { value: v, selected: (l.test?.how || '') === v }, t)))))),
      home.length > 0 && h('details.fold', {}, h('summary', {}, 'No gym today?'), home.map(q => h('p.pt', {}, h('b', {}, q.from + ': '), q.to))),
      h('h3.ft', {}, 'How it went'), h('div.g2', {}, run ? [field(`Cycles done, of ${a.cycles}`, inp('w-cyc', l.cycles, { inputMode: 'numeric', maxLength: 3 })), field('Distance in km', inp('w-km', l.km, { inputMode: 'decimal', maxLength: 6 })), field('Effort, 1 to 10', scale('w-eff', l.effort, 1, 10))] : [field('Start time', inp('w-at', l.start || s.start, { type: 'time' })), field('Minutes', inp('w-min', l.mins, { inputMode: 'numeric', maxLength: 3 }))],
        field(run ? 'Pain, 0 to 10' : 'Back pain, 0 to 10', scale('w-pain', l.pain, 0, 10)), run && field('Where', h('select', { id: 'w-where' }, h('option', { value: 'back', selected: l.where !== 'leg' }, 'Back'), h('option', { value: 'leg', selected: l.where === 'leg' }, 'Leg')))),
      field('Notes (optional)', inp('w-note', l.notes, { maxLength: 500 }))],
      more: [!l.done && !l.skipped && btn('Skip this session', async () => { at = null; $('pD').close(); if (await put('train', key, { ...D.train[key], id: s.id, date: s.date, week: s.week, done: false, skipped: true, at: Date.now() })) toast('Skipped. The plan says not to catch it up.', () => put('train', key, Object.keys(l).length ? l : null)); }), (l.done || l.skipped) && btn('Not done after all', () => { at = null; $('pD').close(); put('train', key, { ...D.train[key], done: false, skipped: false }); })],
      read: done => { const o = { ...(D.train[key] || {}), id: s.id, date: s.date, week: s.week, at: Date.now() }, sets = {};
        if (run) { o.planned = a.cycles; o.cycles = number('w-cyc', 60, 'cycles'); o.km = number('w-km', 100, 'distance'); o.effort = val('w-eff'); o.where = $('w-where').value; }
        else { for (const e of a.list) if (!e.finisher) { const kg = e.body ? null : number('kg-' + e.k, 500, e.name), t = $('re-' + e.k).value.trim(), r = T.reps(t); if (t && !r) return bad('re-' + e.k, `Type the numbers for ${e.name} like 10/9/8.`); if (kg != null || r) sets[e.k] = { kg, reps: r ? r.join('/') : '', n: e.sets }; if (Number.isNaN(kg)) return null; }
          o.sets = sets; o.start = $('w-at').value; o.mins = number('w-min', 600, 'minutes'); o.deload = a.keep; }
        if ([o.cycles, o.km, o.mins].some(Number.isNaN)) return null;
        if (s.test) { const push = number('t-push', 500, 'push-ups'); if (Number.isNaN(push)) return null; o.test = { row: $('t-row').value.trim(), run: $('t-run').value.trim(), push, how: $('t-how').value }; }
        o.pain = val('w-pain'); o.notes = $('w-note').value.trim(); if (done) { if (o.pain == null) return bad('w-pain', 'Choose a pain score first, 0 if nothing hurt. The plan adjusts the next session from it.'); if (run && o.cycles == null) return bad('w-cyc', 'Fill in how many cycles you did.'); o.done = true; o.skipped = false; }
        return o; },
      save: o => put('train', key, o), said: 'Session saved' };
  }
  function check(m) {
    const p = plan(), w = p && T.weeks(p).find(q => q.monday === m), l = D.checks[m] || {}; if (!w) return null; const c = T.consistency(p, D.train, today()).rows.find(q => q.monday === m);
    return { title: 'Week ' + w.n + ' check-in', sub: `${dates(w)}. ${c.done} of ${c.planned} sessions done.`, ok: 'Save', body: [h('div.g2', {}, field('Average sleep, in hours', inp('c-sleep', l.sleep, { inputMode: 'decimal', maxLength: 5 })), field('Morning back pain, 0 to 10', scale('c-back', l.back, 0, 10)), field('Energy, 1 to 5', scale('c-en', l.energy, 1, 5)), field('Body weight in kg', inp('c-kg', l.kg, { inputMode: 'decimal', maxLength: 6 }))), h('p.s', { style: 'margin-top:8px' }, 'Weigh in on the same morning each week, before eating.')], more: [],
      read: () => { const o = { sleep: number('c-sleep', 24, 'sleep'), back: val('c-back'), energy: val('c-en'), kg: number('c-kg', 400, 'weight'), at: Date.now() }; return Number.isNaN(o.sleep) || Number.isNaN(o.kg) ? null : o; }, save: o => put('checks', m, o), said: 'Check-in saved' };
  }
  function answer(id) {
    const q = plan()?.questions?.find(o => o.id === id); if (!q) return null;
    return { title: 'Open question', sub: q.text, ok: 'Save answer', body: [q.info && h('p.note', {}, q.info), field('Your answer', inp('q-a', q.answer, { maxLength: 200 }))], more: [], read: () => ({ a: $('q-a').value.trim() }), save: o => set({ ...plan(), questions: plan().questions.map(r => r.id === id ? { ...r, answer: o.a || null } : r) }), said: 'Answer saved' };
  }
  const make = () => at && { session, week: check, ask: answer }[at.t](at.id);
  let win = null, dirty = false;
  function fill() { win = make(); if (!win) return false; dirty = false; $('pH').textContent = win.title; $('pS').textContent = win.sub; $('pB').replaceChildren(...win.body.flat(3).filter(Boolean)); $('pM').textContent = ''; $('pR').replaceChildren(h('button.pri', {}, win.ok), h('button', { type: 'button', onclick: () => $('pD').close() }, 'Close'), ...win.more.filter(Boolean)); return true; }
  const show1 = guard((t, id) => { at = { t, id }; if (fill()) { show('pD'); $('pD').scrollTop = 0; } });
  $('pB').addEventListener('input', () => { dirty = true; });
  // In the gym the phone locks between sets, so what is typed is kept as it is typed, before the session is marked as done.
  const keep = () => { if (!dirty || at?.t !== 'session' || !win) return; const o = win.read(false); $('pM').textContent = o ? '' : $('pM').textContent; if (o) { dirty = false; win.save(o); } };
  $('pB').addEventListener('change', keep); $('pD').addEventListener('close', () => { keep(); at = null; });
  $('pF').onsubmit = async e => { e.preventDefault(); const w = win, o = w.read(true); if (!o) return; dirty = false; $('pD').close(); if (await w.save(o)) toast(w.said); };
  return { merge, card, chip, mark, open: (t, id) => show1(t, id), session: key => show1('session', key), now: () => at, folds: open };
};
