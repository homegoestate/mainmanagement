// 由 portal-news.yml 已列出的 roles-loan-eval.test.mjs 載入。預期表獨立於頁面的設定。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { portal } from './tool-access.fixture.mjs';

const common=['employee','loanEval','receipts','quotation','oshaTainan','officeGuide'];
const office=[...common,'case','desk'], senior=[...office,'fenping'];
const defaults={
  STAFF:common, OPS:office, ACCOUNTING:office, SENIOR:senior, MANAGER:senior, CHAIR:senior,
  CEO:[...senior,'land','hgStudio','stockLearn']
};
const group={loanEval:['bankConditions','ai'],officeGuide:['inherit'],case:['caseSummary']};
const screens=[...defaults.CEO,'caseSummary','bankConditions','ai','inherit'];
const grants=['employee','case','desk','caseSummary','land','hgStudio','loanEval','receipts',
  'quotation','fenping','officeDesign','officeDesignHome','oshaTainan','officeGuide'];
const flags=value=>Object.fromEntries(grants.map(k=>[k,value]));
const tool=(title='合成工具')=>({title,desc:'合成說明',url:'https://fixture.invalid/tool'});
const keys=obj=>Object.keys(obj).sort();
const sorted=values=>[...values].sort();
const hasOffice=p=>p.$('grid-cards-container').children.some(x=>x.dataset.app==='officeDesign');

for(const [role,menu] of Object.entries(defaults)){
  const base=[...menu,'bankConditions','ai','inherit'];
  if(['CEO','MANAGER','CHAIR'].includes(role))base.push('caseSummary');
  test('2.3 defaults '+role,async()=>{
    const p=portal(role);
    assert.deepEqual(p.modules(),sorted(menu));
    assert.deepEqual(sorted(p.x.catalog.map(x=>x.module)),sorted(screens));
    for(const k of screens) assert.equal(p.allowed(k),base.includes(k),role+' '+k);
    assert.equal(p.read('allowed27()'),role==='CEO');
    await p.releaseOffice();
    assert.equal(hasOffice(p),role==='CEO');
    assert.deepEqual(p.custom(),[]);
  });

  test('2.3 individual access '+role,async()=>{
    const p=portal(role);
    const expected=base.includes('fenping')?base:[...base,'fenping'];
    const clean=p.x.neat27(flags(true),role);
    const permitted=role==='CEO'?[]:['officeDesign','officeDesignHome',...(!base.includes('fenping')?['fenping']:[])];
    assert.deepEqual(keys(clean),sorted(permitted));
    // 直接送入未篩選的合成回覆，同時核實讀取端與設定端。
    p.grant(flags(true));
    assert.deepEqual(p.modules(),sorted(menu.includes('fenping')?menu:[...menu,'fenping']));
    for(const k of screens) assert.equal(p.allowed(k),expected.includes(k),role+' '+k);
    await p.releaseOffice();
    assert.equal(hasOffice(p),true);
    assert.equal(p.read('guest27?.wx'),role==='CEO'?undefined:true);
    p.grant(null);
    assert.deepEqual(p.modules(),sorted(menu));
    assert.equal(hasOffice(p),role==='CEO');
    assert.equal(p.read('guest27'),null);
  });

  test('2.3 closures and fixed employee '+role,()=>{
    const p=portal(role);
    const editable=menu.filter(k=>!['employee','land','hgStudio'].includes(k));
    if(base.includes('caseSummary'))editable.push('caseSummary');
    if(role!=='CEO')assert.deepEqual(keys(p.x.neat27(flags(false),role)),sorted(editable));
    for(const k of [...editable,'employee']){
      p.grant({[k]:false});
      const closed=role==='CEO'||k==='employee'?[]:[k,...(group[k]||[])];
      for(const module of screens){
        assert.equal(p.allowed(module),base.includes(module)&&!closed.includes(module),role+' '+k+' -> '+module);
      }
      assert.deepEqual(p.modules(),sorted(menu.filter(m=>!closed.includes(m))));
    }
    p.grant(flags(false));
    assert.deepEqual(p.modules(),role==='CEO'?sorted(menu):['employee']);
    p.grant(null);
    assert.deepEqual(p.modules(),sorted(menu));
  });
}

test('2.3 role limits survive individual grants and direct routing',()=>{
  for(const role of Object.keys(defaults).filter(k=>k!=='CEO')){
    const p=portal(role);
    const forbidden=['land','hgStudio'];
    if(role==='STAFF') forbidden.push('case','desk');
    if(!['MANAGER','CHAIR'].includes(role))forbidden.push('caseSummary');
    const attempt=Object.fromEntries(forbidden.map(k=>[k,true]));
    assert.deepEqual(keys(p.x.change27('test','合成',role,attempt,{}).out),[]);
    p.grant(attempt);
    for(const key of forbidden){
      const count=p.alerts.length;
      p.load(key);
      assert.equal(p.alerts.length,count+1,role+' '+key);
      assert.equal(p.x.currentFrameItem,null);assert.equal(p.$('content-frame').src,undefined);
    }
    assert.deepEqual(p.opened,[]);
  }
});

test('2.3 owner binding needs the owner, current session and current access',()=>{
  const p=portal('CEO');
  for(const k of ['land','hgStudio']){
    assert.equal(p.allowed(k),true);
    assert.equal(p.x.canOpenItem(p.item(k),{...p.x.currentSession}),false);
  }
  p.start('CEO','different',false);
  assert.equal(p.x.currentSession.isCEO,true);
  assert.equal(p.allowed('land'),false);
  assert.equal(p.allowed('hgStudio'),false);
  p.start('CEO','fresh');
  p.publish('access/fresh',{...p.x.currentAccess,admin:false});
  assert.equal(p.allowed('land'),false);
  assert.equal(p.allowed('hgStudio'),false);
});

test('2.3 chair can use tools and view business records but cannot edit tool settings',async()=>{
  const p=portal('CHAIR');
  const list=p.x.rightsOf27('CHAIR',p.x.currentSession);
  assert.deepEqual(sorted(list.filter(t=>t.state==='view').map(t=>t.key)),sorted(['case','desk','caseSummary','receipts','quotation']));
  for(const k of ['employee','fenping','loanEval','officeGuide','oshaTainan'])assert.equal(list.find(x=>x.key===k)?.state,'use');
  assert.equal(p.x.currentSession.caseReadOnly,true);
  for(const k of ['case','desk','receipts','quotation']){
    p.load(k);
    assert.equal(p.x.currentFrameItem.module,k);
    assert.equal(p.$('case-readonly-note26').hidden,false);
  }
  p.x.showAdminPanel();
  assert.equal(p.alerts.length,1);assert.notEqual(p.$('admin-panel').style.display,'block');
  p.x.watchAdmin27(); p.x.renderTools27();
  assert.equal(p.$('tools27-box').hidden,true);
  assert.ok(!p.subscribed().includes('toolAccess27/people'));
  p.x.openPick27('edit',{uid:'test',roleCode:'STAFF',hasMaster:true});
  assert.equal(p.$('pm-tools27').hidden,true);
  for(const path of ['people/test','tools/fixture','show/all/fixture']){
    await assert.rejects(p.x.write27({[path]:true},'合成測試'),e=>e.name==='Error'&&e.message.length>0);
  }
  assert.equal(p.writes.length,0);
});

test('2.3 owner settings: disabled checkboxes, legal grants, no delegated owner tools',async()=>{
  const p=portal('CEO');
  p.x.watchAdmin27();
  for(const k of ['people','tools','log'])p.publish('toolAccess27/'+k,{});
  assert.equal(p.$('tools27-box').hidden,false);
  p.$('pm-role').value='STAFF';
  p.x.openPick27('edit',{uid:'target',hasMaster:true,roleCode:'STAFF'});
  const c=p.checks();
  assert.equal(c.employee.checked,true); assert.equal(c.employee.disabled,true);
  for(const k of ['case','desk','caseSummary']){
    assert.equal(c[k].checked,false);assert.equal(c[k].disabled,true);
  }
  for(const k of ['land','hgStudio'])assert.equal(c[k],undefined);
  for(const [k,on] of [['fenping',true],['officeDesign',true],['home',true],['receipts',false]]){
    const field=p.checks()[k];assert.equal(field.disabled,false);assert.equal(field.checked,!on);
    field.checked=on;field.onchange();
  }
  assert.equal(await p.x.savePick27('target','合成',p.read('pick27'),'STAFF'),'');
  assert.equal(p.writes.length,1);
  const [{key,values}]=p.writes;
  assert.equal(key,'toolAccess27');
  assert.equal(keys(values).filter(k=>k.startsWith('log/')).length,1);
  assert.deepEqual(values['people/target'],{name:'合成',at:{'.sv':'timestamp'},fenping:true,officeDesign:true,officeDesignHome:true,receipts:false});
  const receiver=portal('STAFF');
  receiver.grant(values['people/target']);
  assert.equal(receiver.allowed('fenping'),true);assert.equal(receiver.allowed('receipts'),false);
  assert.deepEqual(keys(p.x.neat27({officeDesignHome:true,fenping:'yes',employee:false},'STAFF')),[]);
});

test('2.3 custom tools: all, role, individual, disabled and removed',()=>{
  const p=portal('STAFF');
  const paths=['all','role_STAFF','first'];
  assert.deepEqual(p.subscribed(),sorted(['toolAccess27/people/first',...paths.map(k=>'toolAccess27/show/'+k)]));
  const own=()=>p.custom().map(n=>n.dataset.own27);
  for(const [i,key] of paths.entries())p.publish('toolAccess27/show/'+key,{['t'+i]:tool('工具'+i)});
  p.publish('toolAccess27/show/role_OPS',{wrong:tool()});
  p.publish('toolAccess27/show/other',{other:tool()});
  assert.deepEqual(own(),['t0','t1','t2']);
  assert.deepEqual(p.$('sidebar-nav-links').children.filter(n=>n.dataset.own27).map(n=>n.dataset.own27),own());
  assert.equal(p.custom()[2].querySelector('.entry-name').textContent,'工具2');
  for(const e of p.custom()){
    assert.equal(e.href,tool().url);assert.equal(e.target,'_blank');assert.equal(e.rel,'noopener noreferrer');
  }
  p.publish('toolAccess27/show/first',{t2:{...tool(),on:false},invalid:{...tool(),url:'http://fixture.invalid'},t0:tool()});
  assert.deepEqual(own(),['t0','t1']);
  p.publish('toolAccess27/show/first',null);p.publish('toolAccess27/show/all',null);
  assert.deepEqual(own(),['t1']);
  p.publish('toolAccess27/show/role_STAFF',null);
  assert.deepEqual(own(),[]);
  const boss=portal('CEO');
  boss.publish('toolAccess27/tools',{on:tool(),off:{...tool(),on:false}});
  assert.deepEqual(boss.custom().map(n=>n.dataset.own27),['on']);
});

test('2.3 revoke a tool while it is open and fall back to role on listener error',()=>{
  const p=portal();
  p.grant({fenping:true,loanEval:false});
  p.load('fenping');
  assert.equal(p.x.currentFrameItem.module,'fenping');
  p.grant({loanEval:false});
  assert.equal(p.x.currentFrameItem,null);assert.equal(p.alerts.length,1);
  assert.equal(p.$('content-frame').style.display,'none');
  assert.equal(p.allowed('loanEval'),false);
  const [listener]=p.listeners.get('toolAccess27/people/first');
  listener.error();
  assert.deepEqual(p.modules(),sorted(common));assert.equal(p.allowed('fenping'),false);
});

function withPriorGrants(){
  const p=portal();
  p.grant({fenping:true,officeDesign:true,quotation:false});
  p.publish('toolAccess27/show/first',{a:tool()});
  assert.equal(p.allowed('fenping'),true);assert.equal(p.allowed('quotation'),false);
  assert.equal(p.custom().length,1);
  const late=[...p.listeners.get('toolAccess27/people/first'),...p.listeners.get('toolAccess27/show/first')];
  p.sendLate=()=>{
    late[0].next({val:()=>({fenping:true,quotation:false})});
    late[1].next({val:()=>({late:tool()})});
  };
  return p;
}
function cleared(p){
  assert.equal(p.read('mine27'),null);assert.equal(p.read('own27.length'),0);
  assert.equal(p.read('guest27'),null);assert.equal(p.custom().length,0);
  assert.equal(p.allowed('fenping'),false);assert.equal(p.allowed('quotation'),true);
}
test('2.3 logout clears grants, custom cards and subscriptions before reload',async()=>{
  const p=withPriorGrants();
  await p.x.logout();
  assert.equal(p.x.currentSession,null);assert.equal(p.x.location.reloaded,true);
  assert.equal(p.read('grants27 === null'),true,'subscription owner must be cleared');assert.deepEqual(p.subscribed(),[]);
  p.sendLate();cleared(p);
});
test('2.3 account switch clears the old grants immediately and rejects late callbacks',()=>{
  const p=withPriorGrants();
  p.switchAuth('next');
  assert.equal(p.read('grants27 === null'),true,'subscription owner must be cleared');assert.deepEqual(p.subscribed(),[]);cleared(p);
  p.start('STAFF','next');
  assert.ok(p.subscribed().includes('toolAccess27/people/next'));
  p.sendLate();cleared(p);assert.deepEqual(p.modules(),sorted(common));
  p.grant({receipts:false});
  p.sendLate();assert.equal(p.allowed('receipts'),false);assert.equal(p.allowed('fenping'),false);
  assert.equal(p.custom().length,0);
});
