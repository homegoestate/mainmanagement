// 2026-12-16 Claude（楊總要求）：ERP 所有網頁僅限 ERP 成員使用。
// 2026-12-17 起，員工、案件、收據、報價、問行情用自己的登入核對，不再載入 member-gate.js；沒有自己登入的頁面才由它把關。
// 2026-12-24 Claude：land 舊網址現在只剩說明文字，沒有程式也沒有資料，不需要把關，改在最後一項確認它維持這樣。
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const gate = read('member-gate.js');
test('gated ERP pages lock the page before loading member-gate.js, and stay locked if it fails to load', () => {
  for (const p of ['osha-tainan/index.html', 'news.html', 'loan-eval/index.html']) {
    const s = read(p), head = s.slice(0, s.search(/<\/head>/i));
    const at = head.indexOf('HG_MEMBER_GATE');
    assert.ok(at >= 0 && at < 400, p + ': gate must be at the very top of <head>');
    assert.match(head, /classList\.add\('hg-locked'\)<\/script>/, p);
    assert.match(head, /<script src="\/mainmanagement\/member-gate\.js" onerror="document\.documentElement\.classList\.add\('hg-gate-error'\)"><\/script>/, p);
    assert.match(head, /html\.hg-gate-error body\{visibility:hidden!important\}/, p);
  }
});
test('member check uses the shared ERP login and the server-verified access record', () => {
  assert.match(gate, /'hg-shared'/);
  assert.match(gate, /access\/' \+ t\.uid/);
  assert.match(gate, /a\.active !== true/);
  assert.match(gate, /employees\/' \+ encodeURIComponent\(emp\) \+ '\/isActive'/);
  assert.match(gate, /redirect: 'error'/);
  assert.doesNotMatch(gate, /localStorage\.setItem|sessionStorage\.setItem/, 'gate must not store tokens');
});
test('land module now lives inside the ERP and the old LINE gate is gone', () => {
  const s = read('land/index.html');
  assert.doesNotMatch(s, /gasAuthUrl|nexus-auth-gate|nexus_auth/);
  assert.doesNotMatch(s, /<script|<iframe|<form|\son\w+=/i, 'the old address stays a plain notice');
  assert.match(read('index.html'), /url: "https:\/\/homegoestate\.github\.io\/mainmanagement\/land\/", module: "land"/);
});
