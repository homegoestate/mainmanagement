import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import './tool-access.cases.mjs';
// 2026-12-17 Claude：依職位顯示系統、行情與貸款評估、土地坪效權限、離職同仁不出現。只用合成資料。
const src = readFileSync(new URL('../index.html', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const land = readFileSync(new URL('../land/index.html', import.meta.url), 'utf8');
const loan = readFileSync(new URL('../loan-eval/index.html', import.meta.url), 'utf8');
const fragment = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i + 1); assert(i >= 0 && j > i, a); return src.slice(i, j); };
// Exercise the actual binding, menu, guard and tab code with synthetic identities.
// No real sign-in, popup, network or persistent storage is available in this fixture.
const items = (roleCode = 'STAFF') => {
  const nodes = new Map(), watched = new Map(), alerts = [], opens = [];
  const element = () => ({
    children: [], dataset: {}, style: {}, innerHTML: '',
    append(...xs) { this.children.push(...xs); },
    insertAdjacentHTML(where, html) { assert.equal(where, 'beforeend'); this.innerHTML += html; },
    querySelector() { return null; }, setAttribute() {}, removeAttribute() {},
    click() { this.onclick({ preventDefault() {} }); }
  });
  const $ = id => { if (!nodes.has(id)) nodes.set(id, element()); return nodes.get(id); };
  const currentSession = { roleCode, employeeName: 'synthetic-owner', isCEO: roleCode === 'CEO', isAdmin: roleCode === 'CEO' };
  const currentAccess = { active: true, admin: roleCode === 'CEO', account: 'sample', employee: currentSession.employeeName };
  const auth = { currentUser: { uid: 'sample-main', email: 'sample@example.invalid' } };
  const employee = { currentUser: { uid: 'sample-staff', email: 'SAMPLE@example.invalid' } };
  const window = { innerWidth: 1000, addEventListener() {}, removeEventListener() {},
    open(url) { opens.push(url); return { closed: false, postMessage() {}, close() { this.closed = true; } }; } };
  const ctx = vm.createContext({ currentSession, currentAccess, auth, window, $, alerts, opens, watched, employee,
    document: { createElement: element, querySelectorAll: () => [], getElementById: $, body: element() },
    escapeHtml: String, isCEOName: s => s === 'synthetic-owner', sharedEmployeeAuth: () => employee,
    setInterval: () => 1, setTimeout: () => 1, clearTimeout() {}, clearInterval() {},
    alert: message => alerts.push(message), db: {}, ref: (_, p) => p, safeKey: String,
    onAuthStateChanged() {}, onValue(p, next) { watched.set(p, next); return () => watched.delete(p); }
  });
  vm.runInContext([
    fragment('let mine27 = null,', 'const ERP_SESSION_KEY ='),
    fragment('const CASE_ROLES =', 'let currentSession = '),
    fragment('function renderDashboardUI() {', 'function updateSessionSummary() {'),
    fragment('const sopPortal23=', 'function sessionParams('),
    fragment('const ownerLand23=', 'const LAND_PATHS ='),
    fragment('window.loadPage = function(idx, el) {', 'window.showAdminPanel ='),
    'this.DASHBOARD_ITEMS=DASHBOARD_ITEMS; this.guide=sopPortal23; this.landGate=ownerLand23;'
  ].join('\n'), ctx);
  ctx.item = module => ctx.DASHBOARD_ITEMS.find(x => x.module === module);
  ctx.index = module => ctx.DASHBOARD_ITEMS.findIndex(x => x.module === module);
  ctx.bound = () => ctx.bindStudio(auth.currentUser, currentSession);
  ctx.allowed = module => ctx.canOpenItem(ctx.item(module));
  ctx.draw = () => { ctx.renderDashboardUI(); return { grid: $('grid-cards-container'), nav: $('sidebar-nav-links') }; };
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
  const { grid, nav } = ctx.draw();
  assert.match(grid.innerHTML, /data-app="loanEval"/);
  assert.match(nav.innerHTML, new RegExp('data-idx="' + ctx.index('loanEval') + '"'));
  for (const child of ['bankConditions', 'ai']) {
    assert.ok(!grid.innerHTML.includes('data-app="' + child + '"'));
    assert.ok(!nav.innerHTML.includes('data-idx="' + ctx.index(child) + '"'));
  }
  ctx.renderGroupTabs(ctx.index('loanEval'));
  const tabs = ctx.$('groupTabs').innerHTML;
  assert.equal((tabs.match(/role="tab"/g) || []).length, 3);
  for (const item of g) assert.ok(tabs.includes('loadPage(' + ctx.index(item.module) + ')'), item.module);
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

test('土地效益評估與剪輯只允許完成身分綁定的執行長，舊網址不載入試算', () => {
  assert.match(land, /限執行長本人登入 ERP 後/);
  assert.match(land, /href="\/mainmanagement\/"/);
  assert.doesNotMatch(land, /<script\b|<iframe\b|<form\b|http-equiv\s*=\s*["']?refresh|Y_PAGES|yieldAllowed|localStorage|indexedDB/i);
  for (const role of ['STAFF', 'OPS', 'ACCOUNTING', 'SENIOR', 'MANAGER']) {
    const ctx = items(role);
    ctx.bound();
    assert.equal(ctx.allowed('land'), false, role);
    assert.equal(ctx.allowed('hgStudio'), false, role);
    ctx.window.loadPage(ctx.index('land'));
    ctx.window.loadPage(ctx.index('hgStudio'));
    assert.equal(ctx.alerts.length, 2);
    assert.deepEqual(ctx.opens, []);
    const { grid } = ctx.draw();
    assert.doesNotMatch(grid.innerHTML, /data-app="(?:land|hgStudio)"/);
    const locked = grid.children.find(b => b.dataset.locked === 'land');
    assert.match(locked.innerHTML, /執行長專用/);
    const visits = [];
    ctx.window.loadPage = i => visits.push([i, ctx.guide.hash()]);
    locked.click();
    assert.deepEqual(visits, [[ctx.index('officeGuide'), '#s23-rights']]);
  }
  const ctx = items('CEO');
  assert.equal(ctx.allowed('land'), false, 'role alone is not a live binding');
  ctx.bound();
  assert.equal(ctx.allowed('land'), true);
  assert.equal(ctx.allowed('hgStudio'), true);
  assert.equal(ctx.canOpenItem(ctx.item('land'), { ...ctx.currentSession }), false);
  const { grid } = ctx.draw();
  assert.match(grid.innerHTML, /data-app="land"/);
  assert.match(grid.innerHTML, /data-app="hgStudio"/);
  assert.equal(ctx.landGate.scope({}, () => ctx.employee.currentUser), false, 'other window');
  // 2026-12-24：電腦也直接在 ERP 內開啟，不再等本機服務；電腦版改成試算畫面右上角的按鈕。
  let inside = 0;
  ctx.window.landMobile26 = { open() { inside++; }, close() {} };
  ctx.window.loadPage(ctx.index('land'));
  assert.equal(inside, 1, 'opens inside the ERP');
  assert.deepEqual(ctx.opens, [], 'no pop-up to the local service');
  const staff = () => ctx.employee.currentUser;
  ctx.employee.currentUser.email = 'different@example.invalid';
  assert.equal(ctx.landGate.show(ctx.window, staff, () => {}), false, 'different employee login');
  assert.deepEqual(ctx.opens, []);
  ctx.employee.currentUser.email = 'SAMPLE@example.invalid';
  assert.equal(ctx.landGate.show(ctx.window, staff, () => {}), true);
  assert.deepEqual(ctx.opens, ['http://127.0.0.1:18743/open']);
  ctx.watched.get('employees/synthetic-owner')({ val: () => ({ isActive: false, roleCode: 'CEO' }) });
  assert.equal(ctx.allowed('land'), false);
  assert.equal(ctx.allowed('hgStudio'), false);
  assert.equal(ctx.watched.size, 0);
});

test('執行長權限需同時符合目前帳號、員工、任職、角色與管理授權', () => {
  for (const change of [
    c => { c.currentAccess.active = false; }, c => { c.currentAccess.admin = false; },
    c => { c.currentAccess.account = 'other'; }, c => { c.currentSession.employeeName = 'other'; },
    c => { c.currentSession.isCEO = false; }, c => { c.currentSession.isAdmin = false; },
    c => { c.currentSession.roleCode = 'MANAGER'; }, c => { c.auth.currentUser = { uid: 'other' }; },
    c => { c.watched.get('access/sample-main')({ val: () => ({ ...c.currentAccess, active: false }) }); },
    c => { c.watched.get('employees/synthetic-owner')({ val: () => ({ isActive: true, roleCode: 'SENIOR' }) }); }
  ]) {
    const ctx = items('CEO');
    ctx.bound();
    assert.equal(ctx.allowed('land'), true);
    change(ctx);
    assert.equal(ctx.allowed('land'), false);
    assert.equal(ctx.allowed('hgStudio'), false);
  }
});

test('正式分坪限三種在職角色，其餘同仁由首頁及側欄開啟分坪練習', () => {
  for (const role of ['CEO', 'MANAGER', 'SENIOR', 'ACCOUNTING', 'OPS', 'STAFF', 'UNKNOWN']) {
    const ctx = items(role);
    ctx.bound();
    const enabled = ['CEO', 'MANAGER', 'SENIOR'].includes(role);
    assert.equal(ctx.allowed('fenping'), enabled, role);
    assert.equal(ctx.canOpenItem(ctx.item('fenping'), null), false);
    const { grid, nav } = ctx.draw();
    assert.equal(grid.innerHTML.includes('data-app="fenping"'), enabled, role);
    assert.equal(nav.innerHTML.includes('data-idx="' + ctx.index('fenping') + '"'), enabled, role);
    const locked = grid.children.filter(b => b.dataset.locked === 'fenping');
    assert.equal(locked.length, enabled ? 0 : 1, role);
    if (enabled) {
      ctx.currentAccess.active = false;
      assert.equal(ctx.allowed('fenping'), false, 'disabled access');
    } else {
      assert.equal(ctx.canOpenItem(ctx.item('fenping'), { roleCode: role, isCEO: true }), false);
      ctx.window.loadPage(ctx.index('fenping'));
      assert.equal(ctx.alerts.length, 1, 'direct access refused');
      assert.match(locked[0].innerHTML, /分坪練習/);
      const link = nav.children.flatMap(li => li.children).find(a => a.innerHTML.includes('分坪練習'));
      assert.ok(link, 'practice entry in sidebar');
      const visits = [];
      ctx.window.loadPage = i => visits.push([i, ctx.guide.hash()]);
      locked[0].click(); link.click();
      const target = [ctx.index('officeGuide'), '#s23-allocation'];
      assert.deepEqual(visits, [target, target]);
      assert.equal(ctx.guide.hash(), '', 'practice focus reset after navigation');
    }
  }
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
