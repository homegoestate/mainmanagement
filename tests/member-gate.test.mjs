// 2026-12-16 Claude（楊總要求）：ERP 所有網頁僅限 ERP 成員使用。
// 其他 repo（Employee-management、case、receipts、quotation、market-ask、inherit）的頁面也在 <head> 最前面載入同一支 member-gate.js。
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const gate = read('member-gate.js');
test('gated ERP pages lock the page before loading member-gate.js, and stay locked if it fails to load', () => {
  for (const p of ['osha-tainan/index.html', 'news.html', 'land/index.html']) {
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
  assert.match(read('index.html'), /url: "https:\/\/homegoestate\.github\.io\/mainmanagement\/land\/", module: "land"/);
});
