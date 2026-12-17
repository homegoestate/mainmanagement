import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
// 2026-12-17 Claude：依職位顯示系統、行情與貸款評估、土地坪效權限、離職同仁不出現。只用合成資料。
const src = readFileSync(new URL('../index.html', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const land = readFileSync(new URL('../land/index.html', import.meta.url), 'utf8');
const loan = readFileSync(new URL('../loan-eval/index.html', import.meta.url), 'utf8');
const fragment = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i + 1); assert(i >= 0 && j > i, a); return src.slice(i, j); };
const items = () => {
  const ctx = vm.createContext({ currentSession: null });
  vm.runInContext(fragment('const CASE_ROLES =', 'let currentSession = ') + ';this.DASHBOARD_ITEMS=DASHBOARD_ITEMS;this.canOpenItem=canOpenItem;', ctx);
  return ctx;
};

test('一般人員看不到案件管理與作業台，其他職位都看得到', () => {
  const ctx = items();
  const visible = role => ctx.DASHBOARD_ITEMS.filter(x => x.inMenu !== false && ctx.canOpenItem(x, { roleCode: role })).map(x => x.module);
  assert.ok(!visible('STAFF').includes('case') && !visible('STAFF').includes('desk'));
  for (const r of ['CEO', 'MANAGER', 'SENIOR', 'ACCOUNTING', 'OPS']) assert.ok(visible(r).includes('case') && visible(r).includes('desk'), r);
  assert.ok(ctx.canOpenItem(ctx.DASHBOARD_ITEMS.find(x => x.module === 'case'), { roleCode: 'STAFF', isCEO: true }));
  assert.equal(ctx.canOpenItem(ctx.DASHBOARD_ITEMS.find(x => x.module === 'case'), null), false);
});

test('銀行條件與問行情併入「行情與貸款評估」，原模組仍保留為分頁', () => {
  const ctx = items();
  const g = ctx.DASHBOARD_ITEMS.filter(x => x.group === 'loan');
  assert.equal(JSON.stringify(g.map(x => x.module).sort()), JSON.stringify(['ai', 'bankConditions', 'loanEval']));
  assert.equal(JSON.stringify(g.filter(x => x.inMenu !== false).map(x => x.module)), JSON.stringify(['loanEval']));
  assert.match(src, /if \(item\.inMenu === false \|\| !canOpenItem\(item\)\) return;/);
  assert.match(src, /if \(idx !== -1 && !canOpenItem\(DASHBOARD_ITEMS\[idx\]\)\)/, '直接呼叫 loadPage 也擋');
});

test('綜合評估只套用仍有效的銀行條件更正（撤回後回到銀行原答）', () => {
  const ctx = vm.createContext({});
  vm.runInContext(fragment('function loanEvalApplyCorrections(', "window.addEventListener('message', async event => {\n  const m = event.data;\n  if (event.origin !== location.origin || m?.type !== 'LOAN_EVAL_READ'"), ctx);
  const feed = { generatedAt: 'g', sourceAsOf: 's', coverage: { currentVerified: false }, windows: [
    { windowKey: 'aaaaaa', bank: 'A', branch: 'x', status: 'ok', fields: [{ key: 'first', label: '首購', value: '3%起' }] },
    { windowKey: 'bbbbbb', bank: 'B', branch: 'y', status: 'ok', fields: [{ key: 'first', label: '首購', value: '2.9%起' }] }] };
  const out = ctx.loanEvalApplyCorrections(feed, [
    { id: '1', windowKey: 'aaaaaa', fieldKey: 'first', kind: 'set', value: '2.5%起', correctionDate: '2026-12-10' },
    { id: '2', windowKey: 'aaaaaa', fieldKey: 'maxLtv', kind: 'set', value: '最高8成', correctionDate: '2026-12-10' },
    { id: '3', windowKey: 'bbbbbb', fieldKey: 'first', kind: 'set', value: '1%', correctionDate: '2026-12-10' },
    { id: '4', windowKey: 'bbbbbb', fieldKey: 'first', kind: 'cancel', targetId: '3', correctionDate: '2026-12-11' }]);
  assert.equal(out.windows[0].fields.find(f => f.key === 'first').value, '2.5%起');
  assert.equal(out.windows[0].fields.find(f => f.key === 'maxLtv').value, '最高8成');
  assert.equal(out.windows[1].fields.find(f => f.key === 'first').value, '2.9%起');
  assert.equal(out.currentVerified, false);
});

test('職位與銀行條件只回給 ERP 內容框裡指定路徑的本站頁面', () => {
  assert.match(src, /const LAND_PATHS = \['\/mainmanagement\/land\/', '\/mainmanagement\/land\/index\.html'\];/);
  assert.match(src, /m\?\.type !== 'LOAN_EVAL_READ' \|\| typeof m\.id !== 'string' \|\| m\.id\.length > 64 \|\| !erpFrameIs\(event\.source, 'loanEval', LOAN_EVAL_PATHS\)/);
  assert.match(src, /source\.location\.origin === location\.origin && paths\.includes\(source\.location\.pathname\)/);
});

test('土地坪效、我的試算、完整評估報告只給執行長、主管、地政士', () => {
  assert.match(land, /const Y_PAGES=\[8,9,10\],Y_ROLES=\['CEO','MANAGER','SENIOR'\]/);
  assert.match(land, /\.filter\(i=>!Y_PAGES\.includes\(i\)\|\|yieldAllowed\(\)\)/);
  assert.match(land, /Y_PAGES\.includes\(ix\)&&!yieldAllowed\(\)\?yLocked\(\)/);
  assert.match(land, /if\(window\.parent===window\)\{hgRole='';return\}/, '不在 ERP 內不開放');
});

test('新頁面有成員門禁，且銀行條件只向 ERP 外框讀取', () => {
  assert.match(loan, /<script src="\/mainmanagement\/member-gate\.js"/);
  assert.match(loan, /window\.parent\.postMessage\(\{ type: "LOAN_EVAL_READ", id \}, location\.origin\)/);
  assert.match(loan, /e\.source !== window\.parent \|\| e\.origin !== location\.origin/);
});

test('離職同仁不在 ERP 預設名單', () => {
  assert.ok(!src.includes('呂蕙蓁'));
  assert.match(src, /const list = window\.hgShowInactiveStaff \? all : all\.filter\(e => e\.isActive !== false\);/);
});
