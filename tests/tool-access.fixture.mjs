// 2.3 版的每人工具權限。VM 只載入頁面片段，不啟動網路、正式登入或真實資料庫。
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const page = readFileSync(new URL('../index.html', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
function cut(a, b) {
  const start = page.indexOf(a), end = page.indexOf(b, start + a.length);
  assert.ok(start >= 0 && end > start, '缺少入口片段 ' + a);
  return page.slice(start, end);
}

// 沿用原身分比對，只把合成環境的姓名常數改為虛構值。略過正式名冊和連線設定。
const identity = cut('const safeKey =', 'async function seedDefaultEmployees(')
  .replace(/(function isCEOName\(name\) \{ return normalizeName\(name\) === )"[^"]+"/, '$1"fixture-owner"');
assert.ok(identity.includes('=== "fixture-owner"'));
const production = new vm.Script([
  cut('let mine27 = null,', 'const NEWS_API_URL ='),
  cut('const ROLE_META =', 'const DEFAULT_EMPLOYEES ='),
  cut('const CASE_ROLES =', 'let currentSession ='),
  cut('const officeField23 =', 'let employeesCache ='),
  identity,
  cut('function sessionFromEmployee(', 'function erpStorageWrite('),
  cut('function renderDashboardUI()', 'async function caseData27()'),
  cut('function syncRights27()', '$("pm-fields").addEventListener'),
  cut('function rightsIssues27()', '$("rights27-check").addEventListener'),
  cut('function setActive(el)', '// Only the exact allocation launcher'),
  cut('function lockBankFrame()', "window.addEventListener('message',async event=>"),
  cut('function allocationFrameIsCurrent(', "window.addEventListener('message',async event=>"),
  cut('window.loadPage = function(idx, el)', 'function renderEmployeeTable()'),
  cut('function accountState(p)', 'function accountButton'),
  cut('function updateAdminBadge(n)', 'async function refreshAdminBadge('),
  cut('const when = v =>', 'function homeOptions('),
  cut('async function signOutEmployeeSystem()', 'function pwFeedback('),
  cut('function escapeHtml(v)', 'window.logout = logout;'),
  cut('const LIST27 =', '$("btnGoTools27").addEventListener'),
  // 取用 enterDashboard 中啟動工具及個別權限監聽的原始順序。
  'function enterTools(session) {',
  cut('  renderDashboardUI();\n  officeField23.watch();', '  checkSharedLogin(session);'),
  '}',
  'globalThis.catalog = DASHBOARD_ITEMS;'
].join('\n'), {filename:'portal-tools-from-index.js'});

// 只模擬測試所需的 DOM API，記錄真正產生的選單、設定列及自訂連結。
function dom() {
  const ids = new Map();
  function element(tag = 'div') {
    const parts = new Map(), listeners = new Map(), classes = new Set();
    let html = '';
    return {
      tagName:tag.toUpperCase(), children:[], style:{}, dataset:{}, classList:classes,
      set innerHTML(value) { html=value; parts.clear(); this.children=[]; },
      get innerHTML() { return html; },
      append(...nodes) {
        for (const node of nodes) {
          if (typeof node === 'object') { node.parentElement=this; if(node.id) ids.set(node.id,node); }
          this.children.push(node);
        }
      },
      replaceChildren(...nodes) { this.innerHTML=''; this.append(...nodes); },
      insertAdjacentHTML(where,value) { assert.equal(where,'beforeend');html+=value; },
      insertBefore(child,before) { assert.equal(before,null);this.append(child); },
      setAttribute(key,value) { this[key]=value; },
      removeAttribute(key) { delete this[key]; },
      addEventListener(event,fn) { listeners.set(event,fn); },
      removeEventListener(event) { listeners.delete(event); },
      remove() { const p=this.parentElement;if(p) p.children=p.children.filter(x=>x!==this); },
      closest(selector) { return selector.toUpperCase()===this.tagName ? this : this.parentElement?.closest(selector); },
      querySelector(sel) {
        if (!['.entry-name','.entry-desc','ul'].includes(sel)) return null;
        if (!parts.has(sel)) parts.set(sel,element('span'));
        return parts.get(sel);
      }
    };
  }
  const $=id=>{ if (!ids.has(id)) ids.set(id,element());return ids.get(id); };
  const document={
    createElement:element, getElementById:id=>ids.get(id)??null, body:element('body'),
    querySelector(sel) { return this.querySelectorAll(sel)[0]??null; },
    querySelectorAll(sel) {
      const both=[...$('grid-cards-container').children,...$('sidebar-nav-links').children];
      if (sel==='[data-own27]') return both.filter(x=>x.dataset.own27);
      if (sel.includes('[data-office-field]')) return both.filter(x=>x.dataset.officeField!==undefined||x.dataset.app==='officeDesign');
      return [];
    }
  };
  return {document,$};
}

export function portal(role='STAFF') {
  const {document,$}=dom(), inputs=new Map(), listeners=new Map(), authEvents=[],writes=[],alerts=[],opened=[];
  const auth={},shared={},location={origin:'https://fixture.invalid',href:'https://fixture.invalid/',reload(){this.reloaded=true;}};
  const snapshot=value=>({val:()=>value});
  function publish(key,value) {
    inputs.set(key,value);
    for (const listener of [...(listeners.get(key)||[])]) listener.next(snapshot(value));
  }
  function onValue(key,next,error) {
    if (!listeners.has(key)) listeners.set(key,new Set());
    const bucket=listeners.get(key),record={next,error};
    bucket.add(record);
    if (inputs.has(key)) next(snapshot(inputs.get(key)));
    return ()=>bucket.delete(record);
  }
  const memory=()=>({deleted:[],removeItem(k){this.deleted.push(k);}});
  const x=vm.createContext({
    document,$,location,URL,URLSearchParams,innerWidth:1280,db:{},auth,onValue,
    ref:(_,key)=>key,get:async key=>snapshot(inputs.get(key)),
    update:async (key,values)=>writes.push({key,values:structuredClone(values)}),
    onAuthStateChanged:(a,run)=>{assert.equal(a,auth);authEvents.push(run);},
    signOut:async a=>{a.currentUser=null;},sharedEmployeeAuth:()=>shared,
    alert:s=>alerts.push(s),confirm:()=>true,open:url=>opened.push(url),
    landMobile26:{open:()=>opened.push('land'),close:()=>{location.closed=true;}},
    localStorage:memory(),sessionStorage:memory(),addEventListener(){},removeEventListener(){},
    setTimeout:()=>1,clearTimeout(){},clearInterval(){},setInterval:()=>1,
    currentFrameItem:null,currentSession:null,currentAccess:null,DEFAULT_EMPLOYEES:[],EMPLOYEE_ALIAS_MAP:{},
    myDeviceId:'fixture',currentUser:null,caseIdx9:1,jump9:null,openQueue6:false,
    rows9:null,link27:{},portalNavigationSequence:0,portalFrameSendTimer:null,
    accountOverview:{version:4,people:[],joins:[],requests:[]},staffNote:'',staffList:null,personView:null
  });
  x.window=x;
  production.runInContext(x);
  const read=expr=>vm.runInContext(expr,x);
  const uid='first';
  const key=id=>'toolAccess27/people/'+id;
  function switchAuth(id) {
    auth.currentUser=id?{uid:id}:null;
    for (const cb of authEvents) cb(auth.currentUser);
  }
  function start(nextRole,id,owner=nextRole==='CEO') {
    switchAuth(id);
    const name=owner?'fixture-owner':'fixture-'+id;
    x.currentAccess={account:id,employee:name,active:true,admin:nextRole==='CEO'};
    inputs.set('access/'+id,x.currentAccess);
    const row={roleCode:nextRole,name,isActive:true,chairUid26:id};
    inputs.set('employees/'+name,row);
    const session=x.sessionFromEmployee(row,'login',id);
    x.bindStudio(auth.currentUser,session);
    x.currentSession=session;
    x.enterTools(session);
    return session;
  }
  start(role,uid);
  const item=module=>x.catalog.find(t=>t.module===module);
  const grid=()=>$('grid-cards-container');
  const custom=()=>grid().children.filter(t=>t.dataset.app==='own27');
  const modules=()=>[...grid().innerHTML.matchAll(/data-app="([^"]+)"/g)].map(m=>m[1]).sort();
  const checks=()=>Object.fromEntries(($('pm-tools27').children[1]?.children||[]).map(r=>[r.dataset.k,r.children[0]]));
  const grant=g=>publish(key(auth.currentUser.uid),g);
  // 只傳入頁面期待的合成發行狀態。沒有下載任何工具。
  async function releaseOffice() {
    const [,folder,digest]=page.match(/const folder='(officeDesignERP\/[^']+)', digest='([^']+)'/);
    publish('.info/connected',true);
    publish(folder+'release',{enabled:true,sha256:digest});
    await new Promise(resolve=>setImmediate(resolve));
  }
  return {x,$,read,grant,inputs,listeners,writes,alerts,opened,checks,modules,custom,releaseOffice,
    switchAuth,start,publish,item,allowed:k=>x.canOpenItem(item(k)),load:k=>x.loadPage(x.catalog.indexOf(item(k))),
    subscribed:()=>[...listeners].filter(([,bucket])=>bucket.size>0).map(([path])=>path).sort()};
}
