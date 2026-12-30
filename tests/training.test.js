// Run with: TZ=Europe/Paris node --test tests/*.test.js
const test = require('node:test'), A = require('node:assert'), eq = A.strictEqual, L = require('../app/logic.js'), T = require('../app/training.js');
// A made-up plan. 2030-01-07 is a Monday.
const card = [{ k: 'squat', name: 'Squat', sets: 3, lo: 8, hi: 10, jump: '1 kg' }, { k: 'hold', name: 'Hold', sets: 4, lo: 20, hi: 30 }];
const plan = { start: '2030-01-07', gain: true, run: { on: 300, off: 60, easy: 2 },
  sessions: { S: { title: 'Lift', kind: 'strength', day: 1, start: '08:00', mins: { 1: 45, 2: 50 }, at: { 2: '07:55' } }, U: { title: 'Lift two', kind: 'strength', day: 3, start: '08:00', mins: { 1: 45, 2: 50 } }, R: { title: 'Run', kind: 'run', day: 6, start: '10:00' } },
  cards: { 1: { S: card, U: card }, 2: { S: card, U: card } },
  weeks: [{ n: 0, block: 1, optional: true, runs: { R: 2 } }, { n: 1, block: 1, runs: { R: 3 } }, { n: 2, block: 1, deload: true, runs: { R: 2 } }, { n: 3, block: 2, runs: { R: 5 } }],
  gate: { need: 6, back: 2, run: { week: 3, id: 'R', cycles: 5, effort: 5 } } };
const log = (date, id, x) => ({ [date + '_' + id]: { date, id, done: true, ...x } }), by = (p, k) => T.sessions(p).find(s => s.key === k);
test('sessions fall on the right day with the right length', () => {
  eq(T.sessions(plan).length, 12); const s = by(plan, '2030-01-29_S'); eq(s.week, 3); eq(s.start, '07:55'); eq(s.end, '08:45');
  const r = by(plan, '2030-02-03_R'); eq(r.cycles, 5); eq(r.end, '10:34');
});
test('one calendar week can use other days, also when the table moves', () => {
  const p = { ...plan, dates: { '2030-01-28': { day: { S: 0, U: null }, at: { S: '12:00' } } } }; eq(by(p, '2030-01-28_S').start, '12:00'); eq(T.sessions(p).length, 11);
  eq(by({ ...p, shifts: { '2030-01-21': 1 } }, '2030-01-28_S').week, 2);
});
test('a strength day without a class or shift is reported, unless that is not known', () => {
  const p = { ...plan, pair: true }, f = v => T.alone(p, {}, '2030-01-14', () => v).length; eq(f(false), 4); eq(f(null), 0); eq(f(true), 0); eq(T.alone(plan, {}, '2030-01-14', () => false).length, 0);
});
test('an easy week halves the sets and rounds up', () => A.deepStrictEqual(T.adjust(plan, by(plan, '2030-01-22_S'), {}, {}).list.map(e => e.sets), [2, 2]));
test('back pain halves the next session of the same kind only', () => {
  const l = log('2030-01-15', 'S', { pain: 4 }); eq(T.adjust(plan, by(plan, '2030-01-17_U'), l, {}).list[0].sets, 2); eq(T.adjust(plan, by(plan, '2030-01-20_R'), l, {}).cycles, 3);
  const l2 = { ...l, ...log('2030-01-17', 'U', { pain: 1 }) }; eq(T.adjust(plan, by(plan, '2030-01-29_S'), l2, {}).list[0].sets, 3);
  eq(T.adjust(plan, by(plan, '2030-01-27_R'), log('2030-01-20', 'R', { pain: 5 }), {}).cycles, 1); eq(T.adjust(plan, by(plan, '2030-01-27_R'), log('2030-01-20', 'R', { pain: 5, where: 'leg' }), {}).cycles, 2);
});
test('two painful sessions in a row ask for a physiotherapist', () => {
  const has = l => T.flags(plan, l, {}, '2030-01-18').some(f => f.k === 'physio');
  eq(has({ ...log('2030-01-15', 'S', { pain: 4 }), ...log('2030-01-17', 'U', { pain: 6 }) }), true); eq(has({ ...log('2030-01-15', 'S', { pain: 4 }), ...log('2030-01-17', 'U', { pain: 3 }) }), false);
});
test('short sleep takes one set off the next week', () => { eq(T.adjust(plan, by(plan, '2030-01-29_S'), {}, { '2030-01-21': { sleep: 5.9 } }).list[0].sets, 2); eq(T.adjust(plan, by(plan, '2030-01-29_S'), {}, { '2030-01-21': { sleep: 6 } }).list[0].sets, 3); });
test('two missed sessions offer to repeat the week, and optional weeks never do', () => {
  eq(T.flags(plan, {}, {}, '2030-01-12').some(f => f.k === 'repeat'), false);
  const f = T.flags(plan, {}, {}, '2030-01-21').find(x => x.k === 'repeat'); eq(f.n, 1); eq(f.monday, '2030-01-21');
  const p = { ...plan, shifts: { '2030-01-21': 1 } }; eq(by(p, '2030-01-22_S').week, 1); eq(by(p, '2030-02-05_S').week, 3); eq(T.flags(p, {}, {}, '2030-01-21').some(x => x.k === 'repeat'), false);
});
test('illness stops the plan and restarts one week earlier', () => {
  const p = T.pause(plan, '2030-01-23'); eq(by(p, '2030-01-22_S').week, 2); eq(by(p, '2030-01-24_U'), undefined); eq(by(p, '2030-01-29_S'), undefined);
  const r = T.resume(p, '2030-01-31'); eq(by(r, '2030-01-31_U'), undefined); eq(by(r, '2030-02-05_S').week, 1); eq(by(r, '2030-02-12_S').week, 2);
});
test('more weight only when every planned set reaches the top', () => {
  const g = (reps, x) => T.progress(plan, card[0], log('2030-01-15', 'S', { sets: { squat: { kg: 12.5, reps, n: 3 } }, ...x }));
  eq(g('10/10/10').ready, true); eq(g('10/10/9').ready, false); eq(g('10/10').ready, false); eq(g('10/10/10', { pain: 4 }).ready, false); eq(g('10/7/8').low, true); eq(g('10/10/10').best, 12.5);
  A.deepStrictEqual(T.reps('10, 9 8'), [10, 9, 8]); eq(T.reps('ten'), null);
});
test('consistency leaves out optional weeks and days to come', () => {
  const c = T.consistency(plan, log('2030-01-15', 'S'), '2030-01-18'); eq(c.planned, 9); eq(c.done, 1); eq(c.pct, 50); eq(c.rows[0].pct, 0);
});
test('weight change and the snack hint', () => {
  const w = T.weight(plan, { '2030-01-14': { kg: 70 }, '2030-02-11': { kg: 70 } }); eq(w.change, 0); eq(w.snack, true); eq(T.weight(plan, { '2030-01-14': { kg: 70 }, '2030-02-11': { kg: 70.5 } }).snack, false);
});
test('the gate fails only when it can no longer be met', () => {
  eq(T.gate(plan, {}, {}, '2030-01-14')[0].ok, null); eq(T.gate(plan, {}, {}, '2030-02-01')[0].ok, false);
  eq(T.gate(plan, log('2030-02-03', 'R', { week: 3, cycles: 5, effort: 5, pain: 0 }), {}, '2030-02-04')[2].ok, true);
});
