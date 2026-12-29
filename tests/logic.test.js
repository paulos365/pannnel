// Run with: TZ=Europe/Paris node --test tests/logic.test.js
const test = require('node:test'), eq = require('node:assert').strictEqual, L = require('../app/logic.js');
// 2030-01-07 is a Monday. All data here is made up.
const B = (sec, date, start, end, x) => ({ sec, date, start, end, title: 'x', ...x });
test('monday of a week, also from a Sunday', () => { eq(L.mon('2030-01-13'), '2030-01-07'); eq(L.mon('2030-01-07'), '2030-01-07'); });
test('reaching the limit is allowed, passing it is over', () => {
  const b = {}; for (let i = 0; i < 4; i++) b[i] = B('work', L.add('2030-01-07', i), '10:00', '15:00');
  let w = L.week(b, { limit: 20 }, '2030-01-07'); eq(w.term, 1200); eq(w.level, 'near');
  b.x = B('work', '2030-01-12', '10:00', '10:30'); eq(L.week(b, { limit: 20 }, '2030-01-07').level, 'over'); eq(L.week(b, {}, '2030-01-07').level, 'ok');
});
test('overlapping shifts count once', () => eq(L.workMin({ a: B('work', '2030-01-07', '10:00', '14:00'), b: B('work', '2030-01-07', '12:00', '15:00') }, '2030-01-07'), 300));
test('a Sunday night shift is split between two weeks', () => {
  const b = { a: B('work', '2030-01-13', '22:00', '02:00') };
  eq(L.week(b, {}, '2030-01-07').term, 120); eq(L.week(b, {}, '2030-01-14').term, 120);
});
test('weekly repeat stops at its end date and skips removed days', () => {
  const b = { a: B('work', '2030-01-07', '10:00', '12:00', { until: '2030-01-21', skip: ['2030-01-14'] }) };
  eq(L.workMin(b, '2030-01-14'), 0); eq(L.workMin(b, '2030-01-21'), 120); eq(L.workMin(b, '2030-01-28'), 0);
});
test('holiday hours are kept apart from study days', () => {
  const b = { a: B('work', '2030-01-07', '08:00', '18:00'), b: B('work', '2030-01-09', '08:00', '10:00') };
  const w = L.week(b, { hol: [{ a: '2030-01-07', b: '2030-01-07' }] }, '2030-01-07'); eq(w.term, 120); eq(w.hol, 600);
});
test('only the Work section counts as paid work', () => {
  for (const sec of ['school', 'projects', 'training', 'life']) eq(L.workMin({ a: B(sec, '2030-01-07', '08:00', '10:00') }, '2030-01-07'), 0);
  eq(L.workMin({ a: B('work', '2030-01-07', '08:00', '10:00', { unpaid: true }), b: B('work', '2030-01-07', '09:00', '11:00') }, '2030-01-07'), 120);
});
test('time log adds up by week and month', () => {
  const r = L.logged({ a: { date: '2030-01-07', mins: 45 }, b: { date: '2030-01-13', mins: 30 }, c: { date: '2030-01-14', mins: 60 }, d: { date: '2029-12-31', mins: 5 } }, '2030-01-09');
  eq(r.week, 75); eq(r.month, 135);
});
test('day end lists finished and unfinished tasks', () => {
  const r = L.dayEnd({ a: { done: true, doneOn: '2030-01-07' }, b: { done: false, due: '2030-01-06' }, c: { done: false, due: '2030-01-08' }, d: { done: false } }, '2030-01-07');
  eq(r.done.length, 1); eq(r.open.length, 1); eq(r.open[0][0], 'b');
});
test('calendar events become blocks in local time', () => {
  const f = (a, z) => L.fromEvent({ id: 'e', start: { dateTime: a }, end: { dateTime: z } }, 'work');
  let r = f('2030-01-07T10:00:00+01:00', '2030-01-07T12:30:00+01:00'); eq(r.length, 1); eq(r[0].start, '10:00'); eq(L.workMin(r, '2030-01-07'), 150);
  r = f('2030-01-07T22:00:00+01:00', '2030-01-08T02:00:00+01:00'); eq(r.length, 1); eq(L.workMin(r, '2030-01-07') + L.workMin(r, '2030-01-08'), 240);
  r = f('2030-01-07T22:00:00+01:00', '2030-01-08T00:00:00+01:00'); eq(L.workMin(r, '2030-01-07'), 120); eq(L.workMin(r, '2030-01-08'), 0);
  r = f('2030-01-07T12:00:00+01:00', '2030-01-09T12:00:00+01:00'); eq(L.workMin(r, '2030-01-07') + L.workMin(r, '2030-01-08') + L.workMin(r, '2030-01-09'), 2880);
});
test('all-day events show but add no hours, and the end day is not included', () => {
  const r = L.fromEvent({ id: 'e', start: { date: '2030-01-07' }, end: { date: '2030-01-09' } }, 'work');
  eq(r.length, 2); eq(L.workMin(r, '2030-01-07'), 0); eq(L.segs(r, '2030-01-08').length, 1); eq(L.segs(r, '2030-01-09').length, 0);
});
test('long timetable titles are shortened, others are left alone', () => {
  const t = summary => L.fromEvent({ id: 'e', summary, start: { date: '2030-01-07' }, end: { date: '2030-01-08' } }, 'school')[0].title;
  eq(t(': Painting, Class: ABC1234-X1, Programme A, Programme B, Lecture, Seminar'), 'Painting, Seminar'); eq(t('Lunch, with Kim'), 'Lunch, with Kim');
});
test('hours split by employer, planned and worked so far', () => {
  const S = { emps: [{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }] };
  const b = [B('work', '2030-01-07', '10:00', '14:00', { emp: 'a' }), B('work', '2030-01-07', '13:00', '16:00', { emp: 'b' }), B('work', '2030-01-08', '10:00', '12:00', { emp: 'b' }), B('work', '2030-01-09', '10:00', '11:00', { emp: 'gone' }), B('work', '2030-01-09', '12:00', '13:00', { emp: 'a', unpaid: true })];
  const r = L.byEmployer(b, S, '2030-01-07', '2030-01-08', 11 * 60);
  eq(JSON.stringify(r.map(x => [x.id, x.all, x.done])), JSON.stringify([['a', 240, 240], ['b', 240, 180], ['', 60, 0]]));
  eq(r.reduce((t, x) => t + x.term, 0), L.week(b, S, '2030-01-07').term);
  eq(L.byEmployer(b, { ...S, hol: [{ a: '2030-01-07', b: '2030-01-07' }] }, '2030-01-07', '2030-01-06', 0)[0].term, 0);
});
test('a Second Brain row keeps text as text', () => {
  const r = L.sheetRow('i1', { text: '=1+1', title: '1/2', kind: 'task', topic: 'T', at: new Date(2030, 0, 7, 23, 30).getTime() }, 'Life', { task: 'Task' });
  eq(JSON.stringify(r), JSON.stringify(['2030-01-07', "'1/2", "'Life", "'Task", "'T", "'In the panel", "'=1+1", '', "'i1"]));
});
test('week numbers follow the European calendar', () => {
  for (const [d, n] of [['2026-12-29', 53], ['2027-01-03', 53], ['2027-01-04', 1], ['2024-12-30', 1], ['2025-06-18', 25], ['2023-01-01', 52]]) eq(L.weekNo(d), n);
});
