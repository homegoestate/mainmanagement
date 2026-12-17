import {test} from 'node:test';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {readFileSync, existsSync} from 'node:fs';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const portal=readFileSync(new URL('../portal-news.mjs',import.meta.url),'utf8');
const newsHtml=readFileSync(new URL('../news.html',import.meta.url),'utf8');
const reader=readFileSync(new URL('../news-reader.mjs',import.meta.url),'utf8');
test('ERP primary news entry is native same-tab navigation, not a JS-dependent button',()=>{
  assert.match(html, /<a\b[^>]*id="btnOpenNews"[^>]*href="\.\/news\.html\?source=portal"/);
  assert.doesNotMatch(html, /id="btnOpenNews"[^>]*target="_blank"/);
  assert.doesNotMatch(html, /\$\("btnOpenNews"\)\.addEventListener/);
  assert.match(html, /id="btnOpenNewsInline"/);
  assert.match(html, /\$\("btnOpenNewsInline"\)\.addEventListener\("click", \(\) => fetchNews\(\{ force: true \}\)\)/);
});
// 2026-12-16 Claude（楊總要求：ERP 所有內容僅限成員）：新聞中心改為成員門禁，登入頁不再有免登入入口。
test('news center is members-only and still linked inside the ERP',()=>{
  assert.doesNotMatch(html, /開啟新聞新知中心（不需先登入）/);
  assert.match(html, /id="newsSourceLink" href="\.\/news\.html"/);
  assert.match(newsHtml, /HG_MEMBER_GATE[\s\S]*src="\/mainmanagement\/member-gate\.js"/);
});
test('news center HTML and its feed reader and data paths are present',()=>{
  assert.ok(existsSync(new URL('../news.html',import.meta.url)));
  assert.ok(existsSync(new URL('../news-reader.mjs',import.meta.url)));
  assert.ok(existsSync(new URL('../news/latest.json',import.meta.url)));
  assert.match(newsHtml, /id="cards"/);
  assert.match(newsHtml, /type="module" src="\.\/news-reader\.mjs"/);
  assert.match(reader, /fetch\('\.\/news\/latest\.json\?t='/);
  assert.match(reader, /time\(row\.date\)/);
});
test('ticker full news fallback also navigates in the same tab',()=>{
  assert.match(portal,/more\.href='\.\/news\.html'/);
  assert.match(portal,/more\.target='_self'/);
});
test('preserve original styling and eight other system entries',()=>{
  const modules=html.slice(html.indexOf('const DASHBOARD_ITEMS = ['),html.indexOf('let currentSession = '));
  assert.equal([...modules.matchAll(/module: "/g)].length,12); // 2026-12-08: + osha-tainan; 2026-12-17: + loanEval
  assert.match(html,/--navy:#0f2e46/);
  assert.match(html,/--gold:#c5a065/);
});

test('login and restore only refresh headlines, opening the reader requires an explicit click',async()=>{
  const startup=html.slice(html.indexOf('function enterDashboard('),html.indexOf('function renderDashboardUI('));
  assert.deepEqual(startup.match(/fetchNews\([^;]*\);/g),['fetchNews();']);
  assert.doesNotMatch(html,/今天登入不再自動跳出|hg_news_seen_/);
  const bridge=html.slice(html.indexOf('async function fetchNews('),html.indexOf('function escapeHtml('));
  const opened=[];
  const context={window:{},currentSession:{},portalNewsModule:{refresh:({open})=>opened.push(open)}};
  vm.runInNewContext(bridge,context);
  await context.fetchNews();
  await context.fetchNews({auto:true});
  await context.fetchNews({force:true});
  context.currentSession=null;
  await context.fetchNews({force:true});
  assert.deepEqual(opened,[false,false,true,false]);
  assert.match(html,/onclick="closeNewsModal\(\)">關閉新聞，返回 ERP/);
});
test('news CSP permits only the local feed and the member verification endpoints',()=>{
  const sources=newsHtml.match(/\bconnect-src\s+([^;"]+)/)[1].trim().split(/\s+/);
  assert.deepEqual(sources.sort(),[
    "'self'",
    "https://securetoken.googleapis.com/v1/token",
    "https://homego-system-default-rtdb.firebaseio.com/access/",
    "https://mainmanagement-1f3d2-default-rtdb.firebaseio.com/access/",
    "https://mainmanagement-1f3d2-default-rtdb.firebaseio.com/employees/"
  ].sort());
  assert.match(newsHtml,/script-src 'self';/);
  assert.match(newsHtml,/href="\.\/index\.html" target="_top"/);
});
