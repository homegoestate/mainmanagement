import {markets,rule,versions,clues} from '../../stock-learn/rules.mjs'
import {DAY,day,taipei,uncertainSession} from './sources.mjs'
export const pct=(a,b)=>Number.isFinite(a)&&Number.isFinite(b)&&b!==0?100*(a/b-1):null
export const round=x=>Number.isFinite(x)?+x.toFixed(4):null
const sign=x=>Number.isFinite(x)?Math.sign(x)||0:0
export function upper(a,x,field='at'){
  let lo=0,hi=a?.length||0
  while(lo<hi){const mid=(lo+hi)>>>1; if(a[mid][field]<=x)lo=mid+1;else hi=mid}
  return lo-1
}
export function observe(db,at){
  const indices={},last={}
  for(const k in db){const n=upper(db[k],at); indices[k]=n;last[k]=db[k][n]}
  return {db,at,indices,last}
}
export function match(v,key,r=rule){
  const other=key==='^TWII'?'twCheck':'vixCheck',a=v.last[key]
  if(!a)return {status:'無資料'}
  const b=v.db[other]?.[upper(v.db[other],a.date,'date')]
  if(!b||b.date!==a.date||b.at>v.at)return {status:'缺同日複核'}
  const diff=Math.abs(pct(a.close,b.close))
  return {status:diff>r.tolerance+1e-9?'待核':'相符',diff:round(diff),second:b.close,date:b.date}
}
export function average(a,i,n){
  if(i<n-1)return null
  let sum=0;for(let j=i-n+1;j<=i;j++)sum+=a[j].close
  return sum/n
}
export function analyse(v,k,r=rule){
  const {db,last,indices:I}=v, a=db[k],i=I[k]
  if(!last[k])return null
  const c=last[k].close,ma=average(a,i,r.trend),before=average(a,i-1,r.trend)
  const slope=before!=null?ma-before:null
  const back=(id,n=0)=>db[id]?.[I[id]-n]?.close
  const change=(id,n=1)=>pct(back(id),back(id,n))
  const delta=(id,n)=>Number.isFinite(back(id,n))?back(id)-back(id,n):null
  const momentum=pct(back(k,r.month),back(k,r.year))
  let gains=0,loss=0
  for(let j=Math.max(1,i-r.rsi+1);j<=i;j++){
    const d=a[j].close-a[j-1].close; gains+=Math.max(0,d); loss+=Math.max(0,-d)
  }
  const rsi=i<r.rsi?null:gains+loss?100*gains/(gains+loss):50
  const vix=back('^VIX'), dv=delta('^VIX',r.week), checkVix=match(v,'^VIX',r)
  const yieldMove=delta('^TNX',r.window),spreadMove=delta('BAMLH0A0HYM2',r.window)
  const sox=change('^SOX'),sp=change('^GSPC')
  const usFresh=last['^SOX']?.date===last['^GSPC']?.date && last['^SOX']?.at>last[k].at && v.at-last['^SOX'].at<4*DAY
  const dx=change('DX-Y.NYB',r.window),fx=change('TWD=X',r.window)
  let flow=0,count=0
  if(k==='^TWII')for(let j=i;j>i-r.week&&j>=0;j--){
    const d=a[j].date,b=db.foreign?.[upper(db.foreign,d,'date')]
    if(b?.date===d&&b.at<=v.at){flow+=b.close;count++}
  }
  if(count<r.week)flow=null
  const check=k==='^TWII'?match(v,k,r):null
  const stale=id=>!last[id]||v.at-last[id].at>5*DAY
  const flags=[
    sign(slope)&&sign(c-ma)===sign(slope)?sign(slope):0,
    sign(momentum),
    rsi==null?0:rsi<r.low?1:rsi>r.high?-1:0,
    vix>r.panic&&dv<0?1:vix<r.calm&&dv>0?-1:0,
    Math.abs(yieldMove)>r.rate?-sign(yieldMove):0,
    Math.abs(spreadMove)>r.credit+1e-10?-sign(spreadMove):0,
    sign(sox)===sign(sp)?sign(sp):0,
    Math.abs(dx)>r.fx&&Math.abs(fx)>r.fx&&sign(dx)===sign(fx)&&(k!=='^TWII'||sign(flow)===-sign(dx))?-sign(dx):0
  ]
  const gaps=[
    slope==null&&'均線資料不足',momentum==null&&'未滿一年',rsi==null&&'未滿 14 日',
    checkVix.status==='待核'?'VIX 待核':(dv==null||stale('^VIX'))&&'恐慌資料不足',
    (yieldMove==null||stale('^TNX'))&&'利率資料不足',
    (spreadMove==null||stale('BAMLH0A0HYM2'))&&'信用資料不足',
    !usFresh&&'沒有較新的同日美股收盤',
    (dx==null||fx==null||stale('DX-Y.NYB')||stale('TWD=X'))?'匯率資料不足':k==='^TWII'&&flow==null&&('外資僅 '+count+'／'+r.week+' 日')
  ]
  const figures=[
    {'收盤':c,'均線':ma,'均線變化':slope},{'動能 %':momentum},{RSI:rsi},
    {VIX:vix,'五日變化':dv},{'殖利率 %':back('^TNX'),'變化（百分點）':yieldMove},
    {'利差 %':back('BAMLH0A0HYM2'),'變化（百分點）':spreadMove},
    {'費半 %':sox,'標普 %':sp},{'美元 %':dx,'美元兌台幣 %':fx,...(k==='^TWII'?{'外資五日（億）':flow}:{})}
  ]
  const blocked=check?.status==='待核'?'台股待核':stale(k)?'收盤過舊':''
  const methods=r.methods.map((m,j)=>{
    const gap=!m.markets.includes(k)?'限亞洲市場':blocked||gaps[j]||''
    return {method:m.name,dir:gap?0:flags[j],gap,values:figures[j]}
  })
  const votes={}
  for(const h of Object.keys(r.flat)){
    let up=0,down=0
    methods.forEach((m,j)=>{if(r.methods[j].horizons.includes(+h)){up+=+(m.dir===1);down+=+(m.dir===-1)}})
    votes[h]={up,down,dir:sign(up-down)}
  }
  return {methods,votes,check,blocked}
}
export function issue(v,k,issued=v.at,opened=0,r=rule){
  if(issued<v.at)throw Error('截止時間晚於發出時間')
  if(!Number.isFinite(opened)||opened<0||opened>issued)return []
  const model=analyse(v,k,r)
  if(!model||model.blocked)return []
  const b=v.last[k],late=opened>b.open&&opened<=issued
  const base={market:k,version:r.version,issuedAt:new Date(issued).toISOString(),cutoff:new Date(v.at).toISOString(),
    baseDate:b.date,base:b.close,late,status:late?'太晚，不計分':'已記錄'}
  const rows=[]
  function add(method,h,dir,values,refute,gap=''){
    rows.push({...base,id:[r.version,k,b.date,h,method].join('|'),method,horizon:h,dir,values,refute,gap})
  }
  model.methods.forEach(({method,dir,values,gap},j)=>{
    const m=r.methods[j]
    if(m.markets.includes(k))for(const h of m.horizons)add(method,h,dir,values,m.refute,gap)
  })
  for(const [h,x] of Object.entries(model.votes)){
    const ballots=Object.fromEntries(model.methods.filter((m,j)=>r.methods[j].horizons.includes(+h)).map(m=>[m.method,m.dir]))
    add('綜合',+h,x.dir,{...x,ballots},'到期漲跌和多數方向相反，且幅度達計分門檻。')
  }
  return rows
}
export function grade(p,b,first,r=versions[p.version]){
  if(!r)throw Error('缺少舊版設定')
  const actual=pct(b.close,p.base)
  if(p.late||first.open<=Date.parse(p.issuedAt))return {result:'不計分',type:'太晚，不計分',actual}
  if(!p.dir)return {result:'不計分',type:'看不出來',actual}
  if(Math.abs(actual)+1e-10<r.flat[p.horizon])return {result:'差距太小',type:'漲跌太小',actual}
  return {result:sign(actual)===p.dir?'對':'錯',actual}
}
function premise(p,b,first,v){
  const r=versions[p.version],i=r.methods.findIndex(m=>m.name===p.method),d=p.dir
  if(i<0){
    const later=analyse(v,p.market,r).votes[p.horizon].dir
    return [later===d,'到期時多數方向'+(later===d?'仍一致':'已改變或平手'),sign(b.close-p.base)===-d&&Math.abs(pct(b.close,p.base))+1e-10>=r.flat[p.horizon]]
  }
  if(i===6)return [first.first==null?null:sign(first.first-p.base)===d,'開盤相對基準 '+fmt(pct(first.first,p.base))+'%']
  const cur=analyse(v,p.market,r).methods[i], prev=Object.values(p.values), next=Object.values(cur.values)
  if(next.some(n=>!Number.isFinite(n))||cur.gap)return [null,cur.gap||'資料不足']
  const ok=i<2?cur.dir===d:i===2?sign(next[0]-prev[0])===d:i<6?sign(next[0]-prev[0])===-d:
    sign(next[0])===-d&&sign(next[1])===-d&&(p.market!=='^TWII'||sign(next[2])===d)
  return [ok,Object.keys(cur.values).map((k,j)=>k+' '+fmt(prev[j])+' → '+fmt(next[j])).join('、')]
}
const fmt=n=>Number.isFinite(n)?n.toFixed(2):'缺資料'
export function settle(db,p,now,detail=true){
  const a=db[p.market],i=upper(a,p.baseDate,'date')
  if(i<0||a[i].date!==p.baseDate)return null
  const b=a[i+p.horizon],first=a[i+1]
  if(!b||b.at>now)return null
  if(p.market==='^TWII'){
    const ref=db.twCheck?.[upper(db.twCheck,b.date,'date')]
    if(ref?.date===b.date&&ref.at<=now&&Math.abs(pct(b.close,ref.close))>versions[p.version].tolerance+1e-9)return null
  }
  const g=grade(p,b,first), res={id:p.id,market:p.market,method:p.method,version:p.version,horizon:p.horizon,dir:p.dir,
    issuedAt:p.issuedAt,baseDate:p.baseDate,base:p.base,close:b.close,date:b.date,...g}
  if(!detail)return res
  const start=observe(db,Date.parse(p.cutoff)),end=observe(db,b.at)
  const [ok,metric,refuted]=p.dir?premise(p,b,first,end):[null,'當時未表態']
  const delta=k=>pct(end.last[k]?.close,start.last[k]?.close)
  const closed=markets.filter(([k])=>start.last[k]&&end.last[k]?.date>start.last[k].date)
  const aligned=closed.filter(([k])=>sign(delta(k))===sign(g.actual)).length
  const sync=(closed.length<2?'其他市場還沒有新收盤':aligned===1?'僅此市場同向':aligned>=closed.length*2/3?'多數已收盤市場同向':'各地走勢分歧')+
    '（'+aligned+'／'+closed.length+'），全球 '+(closed.some(([k])=>k==='ACWI')?fmt(delta('ACWI'))+'%':'尚無新收盤')
  const cluesText=['^VIX','^TNX','DX-Y.NYB','CL=F','BAMLH0A0HYM2'].map(k=>{
    const l=start.last[k],u=end.last[k]
    return clues[k]+' '+(l&&u?(l.date!==u.date?fmt(l.close)+' → '+fmt(u.close):'尚無新值'):'缺資料')
  }).join('、')
  let shock=false
  for(let j=i+1;j<=i+p.horizon;j++)if(Math.abs(pct(a[j].close,a[j-1].close))>=versions[p.version].shock)shock=true
  const type=g.type||(g.result==='錯'?(shock?'突然大變動':ok===null?'前提資料不足':ok?'前提成立但市場反向':'前提沒成立'):(ok?'前提成立，方向相符':'方向相符，前提仍須核對'))
  return {...res,type,reason:fmt(g.actual)+'% · '+type+'，'+sync,metric,premise:ok,refuted:ok===null?null:refuted??!ok,
    refute:p.refute,clues:cluesText,sync,values:p.values,cutoff:p.cutoff}
}
export function scoreboard(){
  const groups=new Map()
  function add(x){
    const {version,market,method,horizon}=x,key=[version,market,method,horizon].join('|')
    if(!groups.has(key))groups.set(key,{version,market,method,horizon,n:0,hits:0,up:0,separate:{n:0,hits:0,up:0},through:''})
    const row=groups.get(key)
    if(x.result==='不計分')return
    // 先按時間窗口抽樣，不能看見漲跌太小才移動起點。
    const selected=x.baseDate>=row.through
    if(selected)row.through=x.date
    if(!['對','錯'].includes(x.result))return
    const bump=o=>{o.n++;o.hits+=+(x.result==='對');o.up+=+(x.actual>0)}
    bump(row)
    if(selected)bump(row.separate)
  }
  return {add,rows:()=>[...groups.values()].map(({through,...x})=>x)}
}
export function snapshot(s,issued,results,issuedAt=s.now){
  const v=observe(s.db,s.now)
  const settled=new Set(results.map(x=>x.id))
  const current=issued.filter(p=>p.version===rule.version&&p.method==='綜合'&&
    p.baseDate===v.last[p.market]?.date&&!settled.has(p.id))
  const data=markets.map(([id,name])=>{
    const a=(s.db[id]||[]).slice(0,v.indices[id]+1),b=v.last[id],model=analyse(v,id)
    if(!b)return {id,name,blocked:'查無收盤',methods:[],votes:{up:0,down:0,dir:0},history:[],issued:[]}
    if(uncertainSession(s,id,issuedAt))model.blocked='開盤時間待核，暫停發出'
    const history=a.slice(-130).map((bar,j,h)=>[bar.date,bar.close,round(average(a,j+a.length-h.length,rule.trend)),bar.open,bar.at])
    // 當期只顯示以這次完整收盤為基準的判斷；舊 5／20 日仍由原帳本追蹤。
    const original=current.filter(p=>p.market===id)
    return {id,name,date:b.date,close:b.close,change:round(pct(b.close,a.at(-2)?.close)),history,
      ...model,votes:model.votes[1],byTerm:model.votes,issued:original,failed:s.errors.some(e=>e.key===id)}
  })
  const cues=Object.keys(clues).map(id=>({id,name:clues[id],...v.last[id],failed:s.errors.some(e=>e.key===id)}))
  return {updatedAt:new Date(s.now).toISOString(),date:taipei(s.now),version:rule.version,markets:data,clues:cues,
    vixCheck:match(v,'^VIX'),errors:s.errors,holidays:s.holidays,recent:results.slice(-100).reverse()}
}
