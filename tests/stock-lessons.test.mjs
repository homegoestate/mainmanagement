import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { annualGoal, mountLessons, positionSize, resolveQuestion } from '../stock-learn/lesson.js';

const source = readFileSync(new URL('../stock-learn/lesson.js', import.meta.url), 'utf8');
const css = readFileSync(new URL('../stock-learn/lesson.css', import.meta.url), 'utf8');
const data = JSON.parse(source.match(/^const HISTORY = (.+);$/m)[1]);
const years = JSON.parse(source.match(/^const YEARS = (.+);$/m)[1]);
const digest = obj => createHash('sha256').update(JSON.stringify(obj)).digest('hex');
const approx = (a, b) => assert.ok(Math.abs(a - b) < 1e-12, `${a} vs ${b}`);

test('the complete fixed price and annual return samples match the original teaching page', () => {
  // Frozen fingerprints allow running this suite without shipping the superseded HTML.
  assert.equal(digest(data), '33cf8f8011f7bc0ff5ed0bc829b0d49a0857d16e6154d02d77037b834ef64535');
  assert.equal(digest(years), 'ec11d9fa089388672ef45b0b78e71cc4e9a4eb710e5c11357027b7e1f3ffa4fa');
  assert.equal(data.d.length, 7227);
  assert.equal(data.p.length, data.d.length);
  assert.ok(data.d.every(d => Number.isInteger(d) && d > 0));
  assert.ok(data.p.every(p => Number.isFinite(p) && p > 0));
  let day = Date.UTC(1997, 0, 1);
  const dates = data.d.map(d => new Date(day += d * 86400000).toISOString().slice(0, 10));
  assert.equal(dates[0], '1997-07-02');
  assert.equal(dates.at(-1), '2026-12-29');
  assert.equal(data.p.at(-1), 38774);
  assert.equal(data.p.at(-1) - data.p.at(-2), 904);
  assert.equal(years.length, 23);
  assert.equal(years.filter(([, r]) => r >= 40).length, 1);
  assert.equal(years.filter(([, r]) => r >= 20).length, 9);
  assert.equal(years.filter(([, r]) => r < 0).length, 5);
  const growth = years.reduce((factor, [, r]) => factor * (1 + r / 100), 1);
  assert.equal(((growth ** (1 / years.length) - 1) * 100).toFixed(1), '12.5');
});

test('reproduce the historical trend examples using only the embedded closes', () => {
  let time = Date.UTC(1997, 0, 1);
  const months = data.d.map(d => new Date(time += d * 86400000).toISOString().slice(0, 7));
  const p = data.p;
  const avg = (i, n) => p.slice(i + 1 - n, i + 1).reduce((a, b) => a + b, 0) / n;
  const above = i => p[i] > avg(i, 60);
  const sample = [[0, 0], [0, 0]];
  for (let i = months.indexOf('1998-01'); i < p.length - 60; i++) {
    const group = sample[Number(above(i))];
    group[0]++;
    if (Math.min(...p.slice(i + 1, i + 61)) * 100 < 92 * p[i]) group[1]++;
  }
  assert.deepEqual(sample, [[2774, 1206], [4270, 1041]]);
  assert.equal(Math.round(avg(p.length - 1, 240)), 40596);
  assert.equal(Math.round(avg(p.length - 1, 60) / 10) * 10, 42330);
  const ends = months.map((_, i) => i).filter(i => months[i] !== months[i + 1]);
  function returnsSince(start, until) {
    const dates = ends.filter(i => months[i] >= start && months[i] < until);
    let growth = 1, invested = false;
    for (let j = 0; j < dates.length - 1; j++) {
      const i = dates[j];
      if (above(i)) {
        if (!invested) growth *= 0.99615;
        growth *= p[dates[j + 1]] / p[i];
      }
      invested = above(i);
    }
    const cagr = factor => ((factor ** (12 / (dates.length - 1)) - 1) * 100).toFixed(1);
    return [cagr(growth), cagr(p[dates.at(-1)] / p[dates[0]] * 0.99615)];
  }
  assert.deepEqual(returnsSince('2009-12', '2027-01'), ['5.1', '9.6']);
  for (const y of [2000, 2008]) {
    const [trend, hold] = returnsSince((y - 1) + '-12', (y + 1) + '-01');
    assert.ok(Number(trend) > Number(hold));
  }
});

test('independent check of all 6,748 start dates × 4 stop rules, including gaps and day 60', () => {
  let cases = 0, gaps = 0, lastDay = 0;
  const p = data.p;
  for (let i = 419; i <= p.length - 61; i++) {
    const future = p.slice(i + 1, i + 61);
    const net = price => (price * 0.99615 - p[i]) / p[i];
    for (const stop of [0, 5, 8, 12]) {
      const found = stop ? future.findIndex(v => v * 100 <= p[i] * (100 - stop)) : -1;
      const exit = found < 0 ? 59 : found;
      const answer = resolveQuestion(i, stop);
      assert.equal(answer.exit, i + 1 + exit);
      assert.equal(answer.hit, found >= 0);
      approx(answer.result, net(future[exit]));
      approx(answer.baseline, net(future[59]));
      approx(answer.move, (future[59] - p[i]) / p[i]);
      approx(answer.low, (Math.min(p[i], ...future) - p[i]) / p[i]);
      if (found >= 0 && future[exit] < p[i] * (1 - stop / 100) * 0.99) gaps++;
      if (found === 59) lastDay++;
      cases++;
    }
  }
  assert.equal(cases, 26992);
  assert.ok(gaps > 0 && lastDay > 0);
  for (const [i, stop] of [[418, 0], [7167, 0], [419.5, 0], [420, 7], [NaN, 8]]) {
    assert.throws(() => resolveQuestion(i, stop), RangeError);
  }
});

test('position size and annual goal respect the capital cap, cost caveats, and invalid inputs', () => {
  assert.deepEqual(positionSize(100, 1, 100, 92),
    { shares: 1250, amount: 125000, weight: 0.125, loss: 10000 });
  assert.equal(positionSize(1, 10, 10, 9.99).shares, 1000);
  assert.equal(positionSize(1, 1, 30, 27).shares, 33);
  assert.equal(positionSize(0.01, 1, 100, 92).shares, 0);
  for (const args of [[1, 1, 2, 2], [1, 1, 2, 3], [1, 0, 2, 1], [1, 101, 2, 1], [Infinity, 1, 2, 1]]) {
    assert.equal(positionSize(...args), null);
  }
  const example = annualGoal(40, 45, 2, 1);
  assert.equal(example.trades, 115);
  approx(example.expected, 0.35);
  approx(example.fiveLosses, 0.0490099501);
  assert.equal(annualGoal(25, 50, 2, 1).trades, 50);
  assert.equal(annualGoal(25, 50, 1, 1).trades, null);
  assert.equal(annualGoal(25, 0, 2, 1).trades, null);
  assert.equal(annualGoal(25, 100, 10, 100).trades, 1);
  for (const args of [[0, 1, 2, 3], [1, -1, 2, 3], [1, 101, 2, 3], [1, 0, 0, 1], [1, 80, 1, NaN]]) {
    assert.equal(annualGoal(...args), null);
  }
});

// This minimal stand-in exercises event wiring and persistence without a browser or any backend.
function container() {
  const nodes = new Map();
  let html;
  return {
    get innerHTML() { return html; },
    set innerHTML(value) {
      html = value;
      nodes.clear();
      for (const [tag, id] of value.matchAll(/<[^>]*\bid="(lesson-[\w-]+)"[^>]*>/g)) {
        assert.ok(!nodes.has(id), 'duplicate id ' + id);
        const events = new Map();
        nodes.set(id, {
          value: tag.match(/\bvalue="([^"]*)"/)?.[1] ?? '',
          hidden: /\bhidden\b/.test(tag),
          addEventListener(name, call) { events.set(name, call); },
          emit(name) { events.get(name)(); },
          setAttribute(name, val) { this[name] = val; },
          scrollIntoView() { this.scrolled = true; }
        });
      }
    },
    querySelector(selector) { return nodes.get(selector.slice(1)); }
  };
}

function installStorage(t, storage = new Map()) {
  const before = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', {
    value: {
      getItem(key) { return storage.get(key) ?? null; },
      setItem(key, value) { storage.set(key, value); }
    }, configurable: true
  });
  t.after(() => {
    if (before) Object.defineProperty(globalThis, 'localStorage', before);
    else delete globalThis.localStorage;
  });
  return storage;
}
function lesson(prefix = '') {
  const practice = container(), learn = container();
  mountLessons(practice, learn, prefix);
  const get = id => practice.querySelector('#lesson-' + id) || learn.querySelector('#lesson-' + id);
  return { get, practice, learn };
}
const storageKey = 'stockLearn.lesson.v1';
const seed = { i: 419, n: 0, did: null, stop: 8, me: 0, all: 0 };

test('hidden dates, reveal, single score, comparison, resume, next question, reset and progress', t => {
  const storage = installStorage(t);
  storage.set(storageKey, JSON.stringify(seed));
  const { get } = lesson();
  assert.equal(get('next').hidden, true);
  assert.equal(get('n').textContent, '0');
  assert.doesNotMatch(get('say').textContent, /\d{4} 年/);
  assert.doesNotMatch(get('chart').innerHTML, /class="le-future"|class="le-exit/);
  const pricePath = get('chart').innerHTML.match(/class="le-price"[^>]* d="([^"]+)"/)[1];
  assert.equal((pricePath.match(/L/g) || []).length, 180);
  get('stop').value = '0';
  get('stop').emit('change');
  get('buy').emit('click');
  get('skip').emit('click');
  assert.equal(get('n').textContent, '1');
  assert.match(get('say').textContent, /\d{4} 年.*沒設停損/);
  assert.match(get('chart').innerHTML, /class="le-future"/);
  assert.match(get('chart').innerHTML, /class="le-exit le-dot"/);
  assert.equal(get('me').textContent, '+20.7%');
  assert.equal(get('all').textContent, get('me').textContent);
  assert.equal(get('progress').value, 1);
  assert.equal(get('buy').disabled, true);
  assert.equal(get('next').hidden, false);
  const again = lesson().get;
  assert.equal(again('say').textContent, get('say').textContent);
  assert.equal(again('stop').value, '0');
  again('next').emit('click');
  assert.notEqual(JSON.parse(storage.get(storageKey)).i, seed.i);
  assert.equal(again('chart').scrolled, true);
  assert.equal(again('buy').disabled, false);
  assert.doesNotMatch(again('say').textContent, /\d{4} 年/);
  again('skip').emit('click');
  assert.equal(again('n').textContent, '2');
  assert.match(again('say').textContent, /您沒進場/);
  assert.doesNotMatch(again('chart').innerHTML, /class="le-exit/);
  assert.equal(again('me').textContent, '+10.4%');
  again('reset').emit('click');
  assert.equal(again('progress').value, 0);
  assert.equal(again('me').textContent, '—');
  assert.equal(lesson().get('n').textContent, '0');
});

test('calculations react to inputs, never save amounts, and isolate prefixed practice scores', t => {
  const storage = installStorage(t);
  const { get } = lesson('one/');
  assert.match(get('r1').innerHTML, /1,250 股/);
  assert.match(get('r2').innerHTML, /115 筆/);
  get('cap').value = '14.385';
  get('cap').emit('input');
  assert.match(get('r1').innerHTML, /179 股/);
  get('out').value = '150';
  get('out').emit('input');
  assert.match(get('r1').innerHTML, /停損價要低於/);
  get('win').value = '';
  get('win').emit('input');
  assert.match(get('r2').innerHTML, /請填入/);
  assert.equal(storage.size, 0);
  get('skip').emit('click');
  const saved = JSON.parse(storage.get('one/' + storageKey));
  assert.deepEqual(Object.keys(saved).sort(), Object.keys(seed).sort());
  assert.equal(lesson('one/').get('n').textContent, '1');
  assert.equal(lesson('two/').get('n').textContent, '0');
  assert.equal(lesson('one/').get('cap').value, '100');
});

test('bad and inaccessible storage do not crash or inject markup', t => {
  const storage = installStorage(t);
  for (const payload of ['{', 'null', JSON.stringify({ ...seed, i: 0 }),
    JSON.stringify({ ...seed, n: '<img>' }), JSON.stringify({ ...seed, did: 'buy' }),
    JSON.stringify({ ...seed, i: 419.01 }), JSON.stringify({ ...seed, stop: -1 })]) {
    storage.set(storageKey, payload);
    assert.equal(lesson().get('n').textContent, '0');
  }
  storage.get = storage.set = () => { throw new Error('storage blocked'); };
  const { get } = lesson();
  assert.equal(get('storage').hidden, false);
  get('buy').emit('click');
  assert.equal(get('n').textContent, '1');
});

test('teaching content is self-contained, dated, and needs no service, remote font or global events', t => {
  installStorage(t);
  const { learn, practice } = lesson();
  const html = learn.innerHTML;
  assert.equal((html.match(/class="le-group"/g) || []).length, 3);
  assert.equal((html.split('id="lesson-data"')[1].split('id="lesson-questions"')[0].match(/<details>/g) || []).length, 15);
  assert.equal((html.match(/class="le-track"/g) || []).length, 23);
  assert.equal((html.split('id="lesson-quiz"')[1].split('id="lesson-research"')[0].match(/<details>/g) || []).length, 3);
  for (const text of ['進出場四問', '展望三句話', '2027 年學習進度', '全年停手線', '2026 年 12 月 29 日']) {
    assert.ok(html.includes(text));
  }
  assert.match(practice.innerHTML, /虛構例題/);
  assert.doesNotMatch(source + css, /window\.|document\.|@import|@font-face|fetch\(|XMLHttpRequest|<iframe|<script/i);
  assert.doesNotMatch(learn.innerHTML + practice.innerHTML, /\bsrc\s*=|on\w+\s*="[^"]*\(/i);
  assert.doesNotMatch(css, /font-size:\s*(?:1[0-6]|\d)px\b/);
});
