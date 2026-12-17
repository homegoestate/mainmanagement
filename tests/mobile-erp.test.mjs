import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8').replace(/\r\n/g,'\n');
const cut=(a,b)=>{const start=html.indexOf(a),end=html.indexOf(b,start);assert(start>=0&&end>start);return html.slice(start,end)};
test('mobile login and navigation have names and reserve their own space',()=>{
  for(const id of ['login-user','login-pass']) assert.ok(html.includes('label for="'+id+'"'));
  assert.match(html,/aria-label="系統選單"/);
  const style=cut('<style id="hg-mobile-layout">','</style>');
  assert.match(style,/#iframeToolbar\s*\{[^}]*position:static/);
  assert.match(style,/\.main-content\s*\{[^}]*flex-direction:column/);
  assert.match(style,/#content-frame\s*\{[^}]*min-height:0/);
  assert.match(style,/#groupTabs\s*\{[^}]*flex:1 0 100%/);
});
const production=[
  cut('const ROLE_META =','const DEFAULT_EMPLOYEES ='),
  cut('const CASE_ROLES =','let currentSession ='),
  cut('const safeKey =','async function seedDefaultEmployees('),
  cut('function getDeviceType()', 'function deviceLabel('),
  cut('function sessionFromEmployee(', 'function erpStorageRead('),
  cut('async function getEmployee(', 'function enterDashboard('),
  cut('function renderDashboardUI()', 'function updateSessionSummary()'),
  cut('function sameAccount(', 'async function repairShared('),
  cut('async function signInEmployeeSystem(', 'function pwFeedback('),
  cut('window.loadPage = function(', 'window.showAdminPanel ='),
  'globalThis.items=DASHBOARD_ITEMS;'
].join('\n');
for(const role of ['STAFF','OPS','MANAGER','ACCOUNTING','SENIOR','CEO']){
  for(const mobile of [true,false]) test(role+' '+(mobile?'mobile':'desktop')+' simulated dual login, menus and all routes',async()=>{
    const nodes={}, alerts=[], auth={}, shared={authStateReady:async()=>{}}, calls=[];
    const $=id=>nodes[id]||={style:{},classList:{contains:()=>false},insertAdjacentHTML(_,s){this.innerHTML+=s},prepend:n=>nodes[n.id]=n};
    const rows={'loginIndex/test':'test@example.invalid','loginIndex/測試':'test@example.invalid','access/demo1234':{active:true,admin:role==='CEO',account:'TEST',employee:'測試'},
      'employees/測試':{name:'測試',roleCode:role,primaryLogin:'TEST',loginAliases:['TEST'],isActive:true},'users/TEST':{}};
    const context={$,auth,db:{},window:{innerWidth:mobile?360:1366},document:{createElement:()=>({style:{},setAttribute(){}}),querySelector:()=>null},
      navigator:{userAgent:mobile?'iPhone Mobile':'Windows'},myDeviceId:'fixture',DEFAULT_EMPLOYEES:[rows['employees/測試']],EMPLOYEE_ALIAS_MAP:{test:'測試'},
      initializeErpDeviceIdentity:async()=>{},ref:(_,p)=>p,get:async p=>({exists:()=>p in rows,val:()=>rows[p]}),
      update:async(p,r)=>{assert.equal(p,'users/TEST');assert.equal(r.lastDeviceType,mobile?'mobile':'desktop')},
      browserLocalPersistence:'local',browserSessionPersistence:'session',setPersistence:async(a,p)=>assert.equal(p,mobile?'session':'local'),
      signInWithEmailAndPassword:async(a,email,pw)=>{assert.equal(email,'test@example.invalid');assert.equal(pw,'fixture');calls.push(a===auth?'erp':'shared');return {user:a.currentUser={email,uid:'demo1234',getIdToken:async()=>'fixture'}}},
      sharedEmployeeAuth:()=>shared,showLoading(){},storeSession(){},enterDashboard:s=>{context.currentSession=s;context.renderDashboardUI()},
      alert:t=>alerts.push(t),portalNavigationSequence:0,portalFrameSendTimer:null,lockBankFrame(){},sessionParams:url=>url,setActive(){},escapeHtml:String,console};
    vm.runInNewContext(production,context);
    $('login-user').value=mobile?'測試':'TEST';$('login-pass').value='fixture';$('keep-login').checked=!mobile;
    await context.login();
    assert.deepEqual(calls,['erp','shared']);assert.equal(context.currentSession?.roleCode,role);
    await context.checkSharedLogin(context.currentSession);
    assert.equal($('sharedNotice').hidden,true);assert.equal($('login-pass').value,'');
    assert.equal(($('grid-cards-container').innerHTML.match(/class="dashboard-card"/g)||[]).length,role==='STAFF'?8:10);
    for(const [i,item] of context.items.entries()){
      const blocked=role==='STAFF'&&['case','desk'].includes(item.module);
      const before=alerts.length; context.window.loadPage(i);
      assert.equal(alerts.length-before,blocked?1:0,item.module);
      if(blocked) continue;
      assert.equal($('content-frame').src,item.url);
      assert.equal($('iframeToolbar').style.display,'flex');
      assert.equal($('btnSendSession').style.display==='none',['bankConditions','loanEval','fenping','oshaTainan'].includes(item.module));
      context.window.loadPage(-1);assert.equal($('dashboard-grid-view').style.display,'block');
      assert.equal($('iframeToolbar').style.display,'none');
    }
  });
}
