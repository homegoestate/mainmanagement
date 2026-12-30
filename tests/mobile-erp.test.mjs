import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
// 2026-12-24 Claude：改成跑現行的登入、選單與開啟程式。七個職位、手機與電腦各跑一次；
// 帳號、姓名都是合成的，不連線。職位或系統有增減時，先改下面的 MENU，再改程式。
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8').replace(/\r\n/g,'\n');
const cut=(a,b)=>{const start=html.indexOf(a),end=html.indexOf(b,start);assert(start>=0&&end>start,a);return html.slice(start,end)};
test('mobile login and navigation have names and reserve their own space',()=>{
  for(const id of ['login-user','login-pass']) assert.ok(html.includes('label for="'+id+'"'));
  assert.match(html,/aria-label="系統選單"/);
  const style=cut('<style id="hg-mobile-layout">','</style>');
  assert.match(style,/#iframeToolbar\s*\{[^}]*position:static/);
  assert.match(style,/\.main-content\s*\{[^}]*flex-direction:column/);
  assert.match(style,/#content-frame\s*\{[^}]*min-height:0/);
  assert.match(style,/#groupTabs\s*\{[^}]*flex:1 0 100%/);
});

const all=['employee','loanEval','receipts','quotation','oshaTainan','officeGuide'], office=[...all,'case','desk'], senior=[...office,'fenping'];
const MENU={STAFF:all,OPS:office,ACCOUNTING:office,SENIOR:senior,MANAGER:senior,CHAIR:senior,CEO:[...senior,'land','hgStudio','stockLearn']};
const SUMMARY=['CEO','CHAIR','MANAGER'];                       // 在辦案件日期盤點：不在選單，由首頁按鈕進入
const TABS=['bankConditions','ai','inherit'];                  // 不在選單，由分頁或辦案助手進入
const NO_SEND=['bankConditions','loanEval','fenping','oshaTainan','officeGuide','caseSummary','stockLearn'];
const READ_ONLY=['case','desk','receipts','quotation'];        // 董事長開這四個時，工具列要寫明唯讀

const production=[
  cut('const ROLE_META =','const DEFAULT_EMPLOYEES ='),
  cut('let mine27 = null,','const ERP_SESSION_KEY ='),
  cut('const CASE_ROLES =','let currentSession ='),
  cut('const safeKey =','async function seedDefaultEmployees('),
  cut('function getDeviceType()','function deviceLabel('),
  cut('function sessionFromEmployee(','function erpStorageRead('),
  cut('async function getEmployee(','function enterDashboard('),
  cut('function renderDashboardUI()','function updateSessionSummary()'),
  cut('const sopPortal23=','// Only the exact allocation launcher'),
  cut('function sameAccount(','async function repairShared('),
  cut('async function signInEmployeeSystem(','function pwFeedback('),
  cut('window.loadPage = function(','window.showAdminPanel ='),
  'isCEOName=name=>name===ceoName;',
  'globalThis.items=DASHBOARD_ITEMS;'
].join('\n');

function company(role,mobile){
  const nodes={}, alerts=[], opens=[], auth={}, shared={authStateReady:async()=>{}}, calls=[];
  const element=()=>({style:{},dataset:{},children:[],innerHTML:'',classList:{contains:()=>false,add(){},remove(){},toggle(){}},
    insertAdjacentHTML(_,s){this.innerHTML+=s},setAttribute(k,v){this[k]=v},removeAttribute(){},addEventListener(){},querySelector:()=>null,querySelectorAll:()=>[],after(){},remove(){},
    append(...xs){for(const x of xs){this.children.push(x);if(x&&x.id)nodes[x.id]=x}},prepend(x){this.append(x)},replaceChildren(...xs){this.children=[];this.append(...xs)}});
  const $=id=>nodes[id]||=element();
  const person={name:'測試',roleCode:role,primaryLogin:'TEST',loginAliases:['TEST'],isActive:true,...(role==='CHAIR'?{chairUid26:'demo1234'}:{})};
  const rows={'loginIndex/test':'test@example.invalid','loginIndex/測試':'test@example.invalid',
    'access/demo1234':{active:true,admin:role==='CEO',account:'TEST',employee:'測試'},'employees/測試':person,employees:{'測試':person},'users/TEST':{}};
  const location={origin:'https://homegoestate.github.io',href:'https://homegoestate.github.io/mainmanagement/',hostname:'homegoestate.github.io'};
  const inside=name=>({scope:()=>true,show(){opens.push(name)},open(){opens.push(name)},close(){},clear(){}});
  const context={ceoName:role==='CEO'?'測試':'',$,auth,db:{},URL,location,document:{createElement:element,querySelector:()=>null,querySelectorAll:()=>[],getElementById:id=>nodes[id]||null,body:element()},
    window:{innerWidth:mobile?360:1366,location,addEventListener(){},removeEventListener(){},landMobile26:inside('land'),open:(url,target,features)=>{opens.push('hgStudio');assert.match(features,/noopener,noreferrer/);assert.equal(target,'_blank')}},
    ownerLand23:inside('land'),navigator:{userAgent:mobile?'iPhone Mobile':'Windows NT 10.0',platform:mobile?'iPhone':'Win32',maxTouchPoints:mobile?5:0},
    myDeviceId:'fixture',DEFAULT_EMPLOYEES:[],EMPLOYEE_ALIAS_MAP:{},usersCache:{},currentSession:null,currentAccess:null,currentFrameItem:null,
    initializeErpDeviceIdentity:async()=>{},ref:(_,p)=>p,get:async p=>({exists:()=>p in rows,val:()=>rows[p]}),
    onAuthStateChanged(){},onValue:(p,next)=>{next({val:()=>rows[p]??null});return()=>{}},
    update:async(p,r)=>{assert.equal(p,'users/TEST');assert.equal(r.lastDeviceType,mobile?'mobile':'desktop')},
    browserLocalPersistence:'local',browserSessionPersistence:'session',setPersistence:async(a,p)=>assert.equal(p,mobile?'session':'local'),
    signInWithEmailAndPassword:async(a,email,pw)=>{assert.equal(email,'test@example.invalid');assert.equal(pw,'fixture');calls.push(a===auth?'erp':'shared');return{user:a.currentUser={email,uid:'demo1234',getIdToken:async()=>'fixture'}}},
    signOut:async a=>{calls.push('signOut');a.currentUser=null},sharedEmployeeAuth:()=>shared,showLoading(){},storeSession(){},
    enterDashboard:s=>{context.currentSession=s;context.renderDashboardUI()},
    alert:t=>alerts.push(t),portalNavigationSequence:0,portalFrameSendTimer:null,stopHealth23:null,frameHealth23:()=>()=>{},lockBankFrame(){},
    rows9:null,refresh9(){},link27:{},jump9:null,caseIdx9:-1,openQueue6:null,sendSessionToFrame(){},toggleSidebar(){},setActive(){},escapeHtml:String,
    setTimeout:()=>1,clearTimeout(){},setInterval:()=>1,clearInterval(){},console};
  vm.runInNewContext(production,context);
  return {context,nodes,$,alerts,opens,auth,shared,calls,rows,
    signIn:async()=>{$('login-user').value=mobile?'測試':'TEST';$('login-pass').value='fixture';$('keep-login').checked=!mobile;await context.login()}};
}

for(const role of Object.keys(MENU)) for(const mobile of [true,false]) test(role+' '+(mobile?'mobile':'desktop')+' simulated dual login, menus and all routes',async()=>{
  const c=company(role,mobile),{context,$,alerts,opens}=c;
  await c.signIn();
  assert.equal($('login-feedback').textContent,undefined,'登入訊息');
  assert.deepEqual(c.calls,['erp','shared']);assert.equal(context.currentSession?.roleCode,role);
  assert.equal(context.currentSession.caseReadOnly,role==='CHAIR');
  await context.checkSharedLogin(context.currentSession);
  assert.equal($('sharedNotice').hidden,true);assert.equal($('login-pass').value,'');

  const grid=$('grid-cards-container');
  assert.deepEqual([...grid.innerHTML.matchAll(/data-app="([^"]+)"/g)].map(m=>m[1]).sort(),[...MENU[role]].sort(),'首頁卡片');
  assert.deepEqual(grid.children.map(b=>b.dataset.locked).filter(Boolean).sort(),['fenping','land'].filter(m=>!MENU[role].includes(m)),'鎖頭卡片');
  assert.equal([...$('sidebar-nav-links').innerHTML.matchAll(/data-idx="/g)].length,MENU[role].length,'側欄');

  const frame=$('content-frame');
  for(const [i,item] of context.items.entries()){
    const allowed=MENU[role].includes(item.module)||TABS.includes(item.module)||(item.module==='caseSummary'&&SUMMARY.includes(role));
    const before=alerts.length,last=frame.src,opened=opens.length;
    context.window.loadPage(i);
    assert.equal(alerts.length-before,allowed?0:1,item.module);
    if(!allowed||['land','hgStudio'].includes(item.module)){
      assert.equal(frame.src,last,item.module+' 不可載入內容框');
      assert.deepEqual(opens.slice(opened),allowed?[item.module]:[],item.module);
      continue;
    }
    const url=new URL(frame.src);
    assert.equal(url.origin,context.location.origin,item.module);
    assert.doesNotMatch(decodeURIComponent(url.search+url.hash),new RegExp('測試|TEST|demo1234|fixture|'+role),item.module+' 網址不可帶身分');
    assert.equal($('iframeToolbar').style.display,'flex');
    assert.equal($('btnSendSession').style.display==='none',NO_SEND.includes(item.module),item.module);
    assert.equal(c.nodes['case-readonly-note26'].hidden,!(role==='CHAIR'&&READ_ONLY.includes(item.module)),item.module+' 唯讀標示');
    context.window.loadPage(-1);
    assert.equal($('dashboard-grid-view').style.display,'block');
    assert.equal($('iframeToolbar').style.display,'none');
  }
});

test('董事長帳號核對不符時不放行，而且兩邊都登出',async()=>{
  for(const change of [r=>{r['employees/測試'].chairUid26='other'},r=>{delete r['employees/測試'].chairUid26},r=>{r['access/demo1234'].employee='別人'},r=>{r['access/demo1234'].admin=true}]){
    const c=company('CHAIR',true);change(c.rows);await c.signIn();
    assert.equal(c.context.currentSession,null);assert.match(c.$('login-feedback').textContent,/董事長帳號與在職身分不符/);
    assert.equal(c.auth.currentUser,null);assert.equal(c.shared.currentUser,null);
  }
});

test('帳號或員工主檔停用時，任何職位都進不來',async()=>{
  for(const role of Object.keys(MENU)) for(const change of [r=>{r['access/demo1234'].active=false},r=>{delete r['access/demo1234']},r=>{r['employees/測試'].isActive=false}]){
    const c=company(role,false);change(c.rows);await c.signIn();
    assert.equal(c.context.currentSession,null,role);assert.equal(c.auth.currentUser,null,role);assert.ok(c.$('login-feedback').textContent,role);
  }
});
