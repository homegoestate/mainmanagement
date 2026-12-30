import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync,readFileSync,writeFileSync,existsSync} from 'node:fs'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {markets,rule,versions,tradingAge} from '../stock-learn/rules.mjs'
import {scoreLine} from '../stock-learn/answers.mjs'
import {hero,marketBody,termView} from '../stock-learn/view.mjs'
import {makePick,finishPick} from '../stock-learn/picks.mjs'
import {DAY,day,parseSource,sources,feeds} from '../tools/stock/sources.mjs'
import {analyse,observe,issue,grade,settle,match,snapshot} from '../tools/stock/engine.mjs'
import {daily,ledger,checkVersions,scoreRows} from '../tools/stock/records.mjs'
import {commitRefresh} from '../tools/stock/commit-refresh.mjs'
const root=fileURLToPath(new URL('../',import.meta.url))
const at=Date.parse('2026-12-29T21:50:00Z')
function bar(k,i,offset=0){
  const base=Date.parse('2026-12-29')+(i-299)*DAY
  const open=base+(k==='^TWII'?1:14)*3600000
  return {date:day(base),open,at:open+6*3600000,close:100+i+offset,first:100+i-.5}
}
const series=(k,n=300)=>Array.from({length:n},(_,i)=>bar(k,i))
function sample(){
  const db=Object.fromEntries([...markets.map(m=>m[0]),'^VIX','^TNX','DX-Y.NYB','TWD=X','BAMLH0A0HYM2','vixCheck','twCheck','foreign'].map(k=>[k,series(k)]))
  return {db,now:at,opened:{},errors:[],holidays:[]}
}
function temp(t){
  const dir=mkdtempSync(join(root,'tests','.stock-unit-'))
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  return dir
}
test('8 methods, only specified horizons & markets, abstentions and equal votes',()=>{
  const {db}=sample(),v=observe(db,at),model=analyse(v,'^TWII')
  assert.equal(model.methods.length,8)
  assert.deepEqual(model.methods.map(m=>m.dir),[1,1,-1,0,-1,-1,1,0])
  assert.deepEqual(model.votes[1],{up:1,down:1,dir:0})
  assert.equal(issue(v,'^TWII').length,17)
  assert.ok(!issue(v,'^GSPC').some(p=>p.method==='隔夜傳導'))
  assert.ok(!issue(v,'^TWII').some(p=>p.method==='隔夜傳導'&&p.horizon!==1))
  for(const rec of issue(v,'^TWII'))for(const key of ['issuedAt','cutoff','method','version','market','horizon','dir','values','refute','base','baseDate'])assert.ok(Object.hasOwn(rec,key))
  assert.equal(model.methods[1].values['動能 %'],100*(378/147-1))
  assert.throws(()=>issue(v,'^TWII',at-1))
})
test('insufficient data, RSI boundaries, funds need exact five sessions and VIX direction',()=>{
  const {db}=sample()
  db.foreign.splice(-3,1)
  db['^TNX'].splice(0,295)
  db['^VIX'].at(-1).close=35
  db.vixCheck.at(-1).close=35
  const m=analyse(observe(db,at),'^TWII').methods
  assert.equal(m[3].dir,1);assert.equal(m[4].dir,0)
  assert.equal(m[7].dir,0);assert.match(m[7].gap,/4／5/)
  for(let i=0;i<15;i++)db['^GSPC'][285+i].close=100+(i===14?4:i<13?0:7)
  assert.equal(analyse(observe(db,at),'^GSPC').methods[2].dir,0)
  db['^GSPC'][299].close=105
  assert.equal(analyse(observe(db,at),'^GSPC').methods[2].dir,-1)
})
test('future bars, their second sources and future clues cannot change a prediction',()=>{
  const {db}=sample(),old=issue(observe(db,at),'^TWII')
  for(const k in db)for(let i=300;i<330;i++)db[k].push(bar(k,i,-225))
  assert.deepEqual(issue(observe(db,at),'^TWII'),old)
  assert.ok(old.every(p=>Date.parse(p.cutoff)<=Date.parse(p.issuedAt)))
})
test('0.5% equality, divergence, absent references and wrong dates',()=>{
  const {db}=sample()
  db['^TWII'].at(-1).close=100.5;db.twCheck.at(-1).close=100
  assert.equal(match(observe(db,at),'^TWII').status,'相符')
  db.twCheck.at(-1).close=99
  assert.equal(match(observe(db,at),'^TWII').status,'待核')
  assert.equal(issue(observe(db,at),'^TWII').length,0)
  db.twCheck.pop();db.vixCheck.at(-1).close=1
  assert.equal(match(observe(db,at),'^TWII').status,'缺同日複核')
  assert.match(analyse(observe(db,at),'^GSPC').methods[3].gap,/待核/)
})
test('no expiry on holiday, first/5th/20th actual close, no scoring from a discrepant close',()=>{
  const {db}=sample(),k='^TWII',p=issue(observe(db,at),k).filter(p=>p.method==='綜合')
  for(let i=305;i<325;i++)db[k].push(bar(k,i))
  for(const r of p){
    const b=db[k][299+r.horizon]
    assert.equal(settle(db,r,b.at-1),null)
    const x=settle(db,r,b.at)
    assert.equal(x.date,b.date)
    assert.ok(x.reason&&x.clues&&x.sync&&x.metric)
  }
  db.twCheck.push(bar(k,305,-80))
  assert.equal(settle(db,p[0],db[k][300].at),null)
})
test('forecasts after open are marked and rejected even if late flag was missing',()=>{
  const {db}=sample(),k='^TWII',b=bar(k,300)
  const r=issue(observe(db,at),k,b.open,b.open).find(x=>x.horizon===1&&x.dir)
  assert.equal(r.status,'太晚，不計分')
  assert.equal(grade({...r,late:false},b,b).result,'不計分')
  db[k].push(b)
  assert.equal(settle(db,r,b.at).type,'太晚，不計分')
})
test('absolute thresholds inclusive at the scoring edge for both directions',()=>{
  for(const [horizon,cut] of [[1,.3],[5,.7],[20,1.5]])for(const dir of [1,-1]){
    const p={version:rule.version,horizon,dir,base:100,issuedAt:new Date(at).toISOString()}
    const check=d=>grade(p,{close:100+dir*d},{open:at+1}).result
    assert.equal(check(cut),'對');assert.equal(check(-cut),'錯')
    assert.equal(check(cut-.001),'差距太小');assert.equal(check(-cut+.001),'差距太小')
  }
})
test('ledger: idempotence, append-only grading, payload tampering, deletion, truncation and reordering',t=>{
  const dir=temp(t),s=sample(),log=ledger(dir),file=join(dir,'ledger','2026-12.jsonl')
  assert.equal(daily(s,log).added,198)
  const first=readFileSync(file,'utf8')
  assert.deepEqual(daily(s,ledger(dir),'judge',at+1),{added:0,due:0})
  assert.equal(readFileSync(file,'utf8'),first)
  s.db['^TWII'].push(bar('^TWII',300));s.now+=DAY
  assert.ok(daily(s,log,'settle').due>0)
  const original=readFileSync(file,'utf8')
  assert.ok(original.startsWith(first));assert.ok(ledger(dir).answers.size>0)
  const a=original.trimEnd().split('\n')
  for(const attack of [original.replace('"base":399','"base":400'),a.slice(1).join('\n'),a.slice(0,-1).join('\n'),[a[1],a[0],...a.slice(2)].join('\n')]){
    writeFileSync(file,attack);assert.throws(()=>ledger(dir))
  }
})
test('frozen settings, separate version groups and disjoint observations; n=29 suppressed and n=30 reported',()=>{
  checkVersions()
  assert.throws(()=>{rule.flat[1]=1})
  assert.throws(()=>checkVersions({[rule.version]:{...rule,credit:.21}}))
  assert.throws(()=>grade({version:'unknown'}))
  const samples=Array.from({length:30},(_,i)=>({version:rule.version,method:'趨勢',market:'^TWII',horizon:5,
    baseDate:day(at+i*DAY),date:day(at+(i+5)*DAY),result:i%2?'對':'錯',actual:i%2?2:-2}))
  const [g,g2]=scoreRows([...samples,{...samples[0],version:'2.0'}])
  assert.equal(g.n,30);assert.equal(g.separate.n,6);assert.equal(g.hits,15);assert.equal(g.up,15);assert.equal(g2.n,1)
  assert.doesNotMatch(scoreLine({...g,n:29}),/%/);assert.match(scoreLine(g),/50.00%/)
})
test('malformed schema / numeric text / substituted symbols are rejected',()=>{
  assert.throws(()=>parseSource('^GSPC','{"chart":{}}'))
  assert.throws(()=>parseSource('twCheck',JSON.stringify({stat:'OK',fields:['日期','收盤'],data:[['115/12/21','5']]})))
  assert.throws(()=>parseSource('vixCheck','DATE,OPEN,HIGH,LOW,CLOSE\n01/02/2026,1,2,3,4oops'))
  assert.throws(()=>parseSource('T10Y2Y','date,T10Y2Y\n2026-12-01,3'))
  const source={chart:{result:[{meta:{symbol:'^IXIC'},timestamp:[1],indicators:{quote:[{close:[10],open:[9]}]}}]}}
  assert.throws(()=>parseSource('^TWII',JSON.stringify(source)))
})
test('in-flight quote excluded, one missing source keeps dated file, all-failed collection aborts',async()=>{
  const previous=sample(),base=bar('^GSPC',299),future=bar('^GSPC',300)
  const live=async url=>{
    if(!url.includes('GSPC'))throw Error('offline')
    return JSON.stringify({chart:{result:[{meta:{symbol:'^GSPC'},timestamp:[base.open/1000,future.open/1000],indicators:{quote:[{close:[400,800],open:[350,777]}]}}]}})
  }
  const result=await sources({previous,request:live,now:future.open+3})
  assert.equal(result.db['^GSPC'].at(-1).close,400)
  assert.equal(result.opened['^GSPC'],future.open)
  assert.equal(result.db['^TWII'].at(-1).date,'2026-12-29')
  assert.equal(snapshot(result,[],[]).markets[0].failed,true)
  await assert.rejects(sources({previous,request:async()=>{throw Error()},now:at}),/保留原檔/)
})
test('30 hours count only weekdays not published exchange holidays',()=>{
  const fri='2026-12-25T10:00:00+08:00',start=Date.parse(fri)
  assert.equal(tradingAge(fri,start+78*3600000),30)
  assert.ok(tradingAge(fri,start+79*3600000)>30)
  assert.equal(tradingAge(fri,start+79*3600000,['2026-12-28']),14)
})
test('personal practice never reuses an already-open session, stores 8 method comparisons and stays independent',()=>{
  const m=snapshot(sample(),[],[]).markets[0],p=makePick(m,1,'趨勢延續',at)
  assert.equal(finishPick(p,m),null)
  m.history.push(['2026-12-31',410,null,at+1,at+2])
  const result=finishPick(p,m)
  assert.equal(result.text,'對');assert.equal(result.comparison.length,8)
  assert.match(finishPick({...p,at:at+1},m).text,/太晚/)
  assert.equal(finishPick({...p,dir:0},m).text,'不計分')
})
test('workflow times, manual runs and a simulated Git collision retain news and remote records',async()=>{
  const file=readFileSync(join(root,'.github/workflows/stock-learn.yml'),'utf8')
  for(const part of ['50 21 * * *','30 10 * * *','workflow_dispatch','node tools/stock/commit-refresh.mjs'])assert.ok(file.includes(part))
  assert.doesNotMatch(file,/--force|git add \.|git reset|deploy|pages: write/)
  let local={news:'yesterday',ledger:[]},remote={news:'latest',ledger:['remote']},attempts=0,fetches=0,waits=0
  const git=(cmd,...args)=>{
    switch(cmd){
      case 'add':assert.deepEqual(args,['--','stock-learn/data/']);break
      case 'diff':return 'stock-learn/data/head.json\0stock-learn/data/today.json\0'
      case 'commit':assert.deepEqual(args.slice(-2),['--','stock-learn/data/']);break
      case 'fetch':assert.deepEqual(args,['origin','main']);fetches++;break
      case 'switch':assert.deepEqual(args,['--detach','FETCH_HEAD']);local=structuredClone(remote);break
      case 'push':
        assert.deepEqual(args,['origin','HEAD:main'])
        if(++attempts===1)throw Error('conflict')
        remote=structuredClone(local);break
      default:throw Error('unexpected operation')
    }
  }
  const payload={git,refresh:()=>local.ledger.push('local'),wait:()=>{waits++}}
  assert.deepEqual(await commitRefresh(payload),{attempt:2,changed:true})
  assert.deepEqual(remote,{news:'latest',ledger:['remote','local']})
  assert.equal(waits,1);assert.equal(fetches,1)
  await assert.rejects(commitRefresh({...payload,git:cmd=>cmd==='diff'?'news/head.json\0':''}),/目錄外/)
  let denied=0
  await assert.rejects(commitRefresh({...payload,git:(cmd,...args)=>{if(cmd==='push'){denied++;throw Error()}return git(cmd,...args)}}),/三次/)
  assert.equal(denied,3)
})
test('non-overlap samples are selected before seeing which returns are too small',()=>{
  const x={version:rule.version,method:'趨勢',market:'^TWII',horizon:5,baseDate:'2026-12-01',date:'2026-12-08',result:'差距太小',actual:0.1}
  const [row]=scoreRows([x,{...x,baseDate:'2026-12-02',date:'2026-12-09',result:'對',actual:2}])
  assert.equal(row.n,1)
  assert.equal(row.separate.n,0)
})

test('closing a session moves its call into history and all three new terms are previews',()=>{
  const s=sample(),k='^TWII'
  const first=issue(observe(s.db,s.now),k)
  const morning=snapshot(s,first,[]).markets[0]
  assert.equal(morning.issued.length,3)
  const session=bar(k,300)
  s.db[k].push(session)
  assert.equal(snapshot(s,first,[]).markets[0].date,morning.date,'future price excluded')
  s.now=session.at
  const completed=first.filter(p=>p.horizon===1).map(p=>settle(s.db,p,s.now))
  const evening=snapshot(s,first,completed),m=evening.markets[0]
  assert.equal(m.date,session.date)
  assert.deepEqual(m.issued,[])
  // 模擬瀏覽器仍收到舊快照中的 issued 清單。兩頁都只可採新收盤。
  m.issued=morning.issued.map(p=>({...p,values:{dir:-1,up:0,down:99}}))
  evening.last=completed.find(x=>x.method==='綜合')
  for(const h of [1,5,20]){
    const t=termView(m,h),panel=hero(evening,h)
    assert.deepEqual(t.votes,m.byTerm[h]);assert.equal(t.status,'試算，尚未發出')
    assert.match(panel,/上次表態（1 日）/)
    assert.doesNotMatch(panel,/跌 99 票/)
  }
  assert.equal((marketBody(m).match(/試算，尚未發出/g)||[]).length,3)
  const next=issue(observe(s.db,s.now),k)
  const renewed=snapshot(s,[...first,...next],completed).markets[0]
  assert.equal(renewed.issued.length,3)
  assert.ok(renewed.issued.every(p=>p.baseDate===session.date))
  const done=next.find(p=>p.horizon===1&&p.method==='綜合')
  assert.equal(snapshot(s,next,[{id:done.id}]).markets[0].issued.length,2)
})
test('on the same base date both displays retain the issued votes if another cue changes',()=>{
  const s=sample(),k='^TWII',p=issue(observe(s.db,s.now),k)
  const data=snapshot(s,p,[]),m=data.markets[0]
  m.byTerm[1]={dir:-1,up:0,down:3}
  assert.match(hero(data),/漲 1 票　跌 1 票/)
  assert.match(marketBody(m),/漲 1 票 ／ 跌 1 票/)
  assert.match(termView(m,1).status,/發出$/)
  assert.doesNotMatch(termView(m,1).status,/試算/)
})

// 時段與原始報價分開模擬。沒有任何連外請求。
async function quoteFixture({first=450,close=null,minutes=20,include=true,regular=true}={}){
  const previous=sample(),k='^TWII',a=bar(k,299),b=bar(k,300)
  const meta={symbol:k}
  if(regular)meta.currentTradingPeriod={regular:{start:b.open/1000,end:b.at/1000}}
  const row={meta,timestamp:include?[a.open/1000,b.open/1000]:[a.open/1000],
    indicators:{quote:[{open:include?[a.first,first]:[a.first],close:include?[a.close,close]:[a.close]}]}}
  const s=await sources({previous,now:b.open+minutes*60000,request:async url=>{
    if(!url.includes('TWII'))throw Error('fixture only')
    return JSON.stringify({chart:{result:[row]}})
  }})
  return {s,k,a,b}
}
test('null close with a valid open is immediately late, but neither intraday price enters the analysis',async t=>{
  const {s,k,a,b}=await quoteFixture()
  const log=ledger(temp(t))
  assert.equal(s.opened[k],b.open);assert.equal(s.db[k].at(-1).date,a.date)
  assert.equal(daily(s,log).added,17)
  const records=[...log.predictions.values()]
  assert.ok(records.every(p=>p.base===a.close&&p.baseDate===a.date&&p.late&&p.status==='太晚，不計分'))
  for(const close of [null,1000,1]){
    const {s:other}=await quoteFixture({first:12345,close})
    assert.deepEqual(issue(observe(other.db,other.now),k,other.now,other.opened[k]),records)
    assert.deepEqual(other.cache.db[k],s.cache.db[k])
  }
  s.db[k].push(b);s.now=b.at
  assert.equal(daily(s,log,'settle').due,4)
  assert.ok([...log.answers.values()].every(x=>x.result==='不計分'&&x.type==='太晚，不計分'))
})
test('uncertain opening time pauses the market, including when fetch crosses scheduled open',async t=>{
  for(const params of [{first:null},{first:null,regular:false},{include:false},{minutes:-1}]){
    const {s,k,b}=await quoteFixture(params),log=ledger(temp(t))
    const issued=Math.max(s.now,b.open)
    assert.equal(daily(s,log,'judge',issued).added,0)
    assert.match(snapshot(s,[],[],issued).markets[0].blocked,/開盤時間待核/)
    if(params.minutes===-1){
      assert.equal(daily(s,log,'judge',b.open-1).added,17)
      assert.ok([...log.predictions.values()].every(x=>!x.late))
    }else assert.equal(s.opened[k],null)
  }
  const {s,k,b}=await quoteFixture({minutes:0})
  assert.equal(s.opened[k],b.open)
  assert.equal(issue(observe(s.db,s.now),k,s.now,s.opened[k]).filter(p=>p.late).length,17)
})

test('raw settlement stays in sample even with stale results, then live settlement uses only the live ledger',async t=>{
  const {refresh}=await import('../tools/refresh_stock_learn.mjs')
  const raw=temp(t),out=temp(t),k='^TWII',file=feeds(at).find(([key])=>key===k)[1]
  // 先連漲，再急跌後反彈，讓兩天的短線反彈及綜合判斷都能實際計分。
  const bars=[...series(k).slice(-16),bar(k,300,-40),bar(k,301)]
  const body=JSON.stringify({chart:{result:[{meta:{symbol:k},timestamp:bars.map(b=>b.open/1000),
    indicators:{quote:[{open:bars.map(b=>b.first),close:bars.map(b=>b.close)}]}}]}})
  const cutoff=ms=>writeFileSync(join(raw,'SOURCES.json'),JSON.stringify({at:new Date(ms),out:[{file,status:200}]}))
  const data=name=>JSON.parse(readFileSync(join(out,name+'.json'),'utf8'))
  const empty={recent:[],scores:[]}
  writeFileSync(join(raw,file),body)
  writeFileSync(join(out,'backtest.json'),'{}')
  cutoff(at)
  assert.equal((await refresh({raw,out})).added,17)
  assert.equal(data('today').markets[0].issued.length,3)
  writeFileSync(join(out,'results.json'),'{"recent":[{}],"scores":[{}]}')
  cutoff(bars.at(-2).at)
  assert.equal((await refresh({raw,out,phase:'settle'})).due,4)
  const demo=data('today'),sampleLog=ledger(join(out,'sample'))
  assert.equal(sampleLog.answers.size,4)
  assert.equal([...sampleLog.answers.values()].filter(x=>x.result==='對').length,2)
  assert.ok(demo.demo&&sampleLog.answers.has(demo.last.id))
  assert.deepEqual(demo.markets[0].issued,[])
  assert.ok(data('replay').scores.length>0&&data('replay').recent.length>0)
  assert.deepEqual(demo.recent,[])
  assert.deepEqual(data('results'),empty)
  for(const name of ['head.json','ledger'])assert.ok(!existsSync(join(out,name)))

  // 以本機回應走正式資料分支，不使用網路。隔天發出後，兩本帳的到期 ID 必須完全分開。
  let clock=at+DAY
  t.mock.method(Date,'now',()=>clock)
  const request=async url=>{if(!url.includes('TWII'))throw Error('fixture only');return body}
  assert.equal((await refresh({out,request})).added,17)
  assert.deepEqual(data('results'),empty)
  clock=bars.at(-1).at
  assert.equal((await refresh({out,request,phase:'settle'})).due,4)
  const live=data('results'),today=data('today'),log=ledger(out)
  assert.equal(today.demo,false)
  assert.equal(live.recent.length,4)
  assert.ok(live.recent.every(x=>log.answers.has(x.id)&&!sampleLog.answers.has(x.id)))
  assert.deepEqual(live.scores,scoreRows(live.recent))
  assert.equal(today.recent.length,2)
  assert.ok(today.recent.every(x=>log.answers.has(x.id)&&x.result==='對'))
  await assert.rejects(refresh({raw,out}),/不可將回放寫入正式資料/)
  assert.deepEqual(data('results'),live)
  assert.equal(ledger(out).answers.size,4)
  assert.equal(ledger(join(out,'sample')).answers.size,4)
  const partial=temp(t)
  ledger(partial) // 即使正式帳本目錄缺少 head 也不讓回放接管。
  await assert.rejects(refresh({raw,out:partial}),/不可將回放寫入正式資料/)
})

test('demo real results ignore old files and a late replay response across filter changes',async()=>{
  const {answerUI}=await import('../stock-learn/answers.mjs')
  const fields=['mode','which','how','term'],nodes={}
  for(const id of [...fields,'summary','finished','scores'])nodes[id]={id,value:'',querySelector:()=>null}
  const panel={isConnected:true,querySelector:key=>nodes[key.slice(1)],querySelectorAll:()=>fields.map(id=>nodes[id])}
  nodes.mode.value='replay'
  const reads=[],old={recent:[],scores:[{market:'^TWII',method:'綜合',horizon:1,n:30,hits:30,up:30,separate:{n:1}}]}
  let finish
  const pending=new Promise(resolve=>{finish=resolve})
  answerUI(panel,{demo:true,recent:[{}]},name=>{reads.push(name);return name==='replay'?pending:old},()=>null)
  assert.match(panel.innerHTML,/上線後的真實紀錄/)
  nodes.mode.value='results'
  await nodes.mode.onchange()
  finish(old)
  await pending
  for(const [id,value] of [['which','^TWII'],['how','綜合'],['term','1'],['which',''],['how',''],['term','']]){
    nodes[id].value=value
    nodes[id].onchange()
    assert.match(nodes.summary.textContent,/真實紀錄為零/)
    assert.match(nodes.finished.innerHTML,/沒有到期紀錄/)
    assert.match(nodes.scores.innerHTML,/沒有這組計分樣本/)
  }
  assert.deepEqual(reads,['replay'])
  answerUI(panel,{demo:false},name=>{reads.push(name);return old},()=>null)
  await Promise.resolve()
  assert.deepEqual(reads,['replay','results'])
  assert.match(nodes.scores.innerHTML,/命中 100.00%/)
})
