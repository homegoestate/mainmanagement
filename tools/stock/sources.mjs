import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {markets,rule} from '../../stock-learn/rules.mjs'
export const DAY=86400000, day=t=>new Date(t).toISOString().slice(0,10)
export const taipei=t=>day(t+8*3600000)
const durations=new Map(markets.map(([m,,n])=>[m,n]))
const tickers=[...durations.keys(),'^VIX','^TNX','DX-Y.NYB','TWD=X','CL=F','GC=F','HG=F']
function check(ok){if(!ok)throw Error('格式不符或無有效資料')}
const iso=s=>{check(/^\d{4}-\d\d-\d\d$/.test(s)&&day(Date.parse(s))===s);return s}
function num(s){check(typeof s==='string' && /^-?(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d+)?$/.test(s));return Number(s.replaceAll(',',''))}
const labelTW=s=>{const [y,m,d]=s.split('/');return iso((+y+1911)+'-'+m+'-'+d)}
function later(date,lag){
  let t=Date.parse(date)
  while(lag){ t+=DAY; if(new Date(t).getUTCDay()%6) lag-- }
  return t+21.5*3600000
}
// 僅取已到的交易時間。盤中只需要「有沒有開盤」，不將任何盤中價放入日線。
function sessionAt(meta,timestamp,q,now){
  let opened=0,unknown=0
  for(let i=0;i<timestamp.length;i++){
    const time=timestamp[i]*1000
    if(time>now)continue
    const hasPrice=[q.open[i],q.close[i]].some(v=>Number.isFinite(v)&&v>0)
    if(hasPrice)opened=Math.max(opened,time)
    else unknown=Math.max(unknown,time)
  }
  const start=meta.currentTradingPeriod?.regular?.start
  check(start==null||(Number.isSafeInteger(start)&&start>0))
  // 時段資訊只能指出需要再查的空檔，不能代替實際行情確認交易。
  const scheduled=start?start*1000:0
  return {opened:!opened||unknown>opened||scheduled<=now&&scheduled>opened?null:opened,scheduled}
}
export function parseSource(key,body,session){
  const list=[]
  if(tickers.includes(key)){
    const {meta,timestamp,indicators}=JSON.parse(body).chart.result[0], q=indicators.quote[0]
    check(meta.symbol===key && timestamp.length>0 && q.close.length===timestamp.length && q.open.length===timestamp.length)
    if(session&&durations.has(key))Object.assign(session,sessionAt(meta,timestamp,q,session.now))
    for(let i=0;i<timestamp.length;i++){
      const open=timestamp[i]*1000, close=q.close[i], first=q.open[i]
      check(Number.isInteger(timestamp[i]) && open>0)
      const date=day(open+(key==='TWD=X'?2*3600000:0)), midnight=Date.parse(date)
      const at=durations.has(key)?open+durations.get(key)*60000:
        ['^VIX','^TNX'].includes(key)?midnight+21.5*3600000:midnight+DAY
      if(close==null)continue
      check(Number.isFinite(close) && (!durations.has(key)||close>0) && (first==null||Number.isFinite(first)))
      list.push({date,open,at,close,first})
    }
  }else if(['vixCheck','BAMLH0A0HYM2','T10Y2Y'].includes(key)){
    const [header,...rows]=body.replace(/^\uFEFF/,'').trim().split(/\r?\n/), vix=key==='vixCheck'
    check(header===(vix?'DATE,OPEN,HIGH,LOW,CLOSE':'observation_date,'+key))
    for(const row of rows){
      const a=row.split(',');check(a.length===(vix?5:2))
      if(['','.'].includes(a.at(-1)))continue
      const [m,d,y]=a[0].split('/')
      const date=iso(vix?[y,m,d].join('-'):a[0])
      list.push({date,at:vix?Date.parse(date)+21.5*3600000:later(date,rule.lag),close:num(a.at(-1))})
    }
  }else{
    const {stat,fields,data,date}=JSON.parse(body)
    check(stat?.toUpperCase()==='OK'&&Array.isArray(data)&&data.length)
    if(key==='holidays'){
      check(fields[0]==='日期' && fields[1]==='名稱')
      return data.filter(a=>!a[1].includes('開始交易')&&!a[1].includes('最後交易')).map(a=>iso(a[0]))
    }
    if(key==='foreign'){
      check(fields[3]==='買賣差額'&&fields[0]==='單位名稱')
      const f=data.find(a=>/^外資及陸資.*不含外資自營商/.test(a[0]))
      const d=iso(date.replace(/^(\d{4})(\d\d)(\d\d)$/,'$1-$2-$3'))
      list.push({date:d,at:Date.parse(d)+9*3600000,close:num(f[3])/1e8,
        total:num(data.find(a=>a[0]==='合計')[3])/1e8})
    }else{
      const col=fields.indexOf(key==='twCheck'?'發行量加權股價指數':'發行量加權股價報酬指數')
      check(col>0&&fields[0].replace(/\s/g,'')==='日期')
      for(const row of data){
        const date=labelTW(row[0]),close=num(row[col]); check(close>0)
        list.push({date,at:Date.parse(date)+8*3600000,close})
      }
    }
  }
  check(list.length)
  return [...new Map(list.map(b=>[b.date,b])).values()].sort((a,b)=>a.at-b.at)
}
const tw='https://www.twse.com.tw/rwd/zh/'
export function feeds(now){
  const list=tickers.map(k=>[k,'yahoo_'+k.replace(/[^a-zA-Z0-9.-]/g,'_')+'.json',
    'https://query1.finance.yahoo.com/v8/finance/chart/'+encodeURIComponent(k)+'?period1=1199145600&period2='+Math.floor(now/1000)+'&interval=1d&events=div,splits'])
  for(const k of ['T10Y2Y','BAMLH0A0HYM2'])list.push([k,'fred_'+k+'.csv','https://fred.stlouisfed.org/graph/fredgraph.csv?id='+k])
  list.push(['twCheck','twse_fmtqik.json',tw+'afterTrading/FMTQIK?response=json'],
    ['returnTW','twse_mfi94u.json',tw+'TAIEX/MFI94U?response=json'],
    ['holidays','twse_holiday.json',tw+'holidaySchedule/holidaySchedule?response=json'],
    ['vixCheck','cboe_vix.csv','https://cdn.cboe.com/api/global/us_indices/daily_prices/VIX_History.csv'])
  return list
}
export async function remote(url){
  const res=await fetch(url,{headers:{'User-Agent':'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'},signal:AbortSignal.timeout(14000)})
  if(!res.ok)throw Error('HTTP '+res.status)
  return res.text()
}
export async function sources({raw,previous={},request=remote,now}={}){
  const manifest=raw?JSON.parse(readFileSync(join(raw,'SOURCES.json'),'utf8')):null
  now=raw?Math.min(now??Infinity,Date.parse(manifest.at)):now??Date.now()
  check(Number.isFinite(now))
  const db={},errors=[],ok=[],opened={},scheduled={},holidays=new Set(previous.holidays||[])
  function merge(k,rows){
    const all=new Map((db[k]||previous.db?.[k]||[]).map(b=>[b.date,b]))
    rows.forEach(b=>all.set(b.date,b))
    db[k]=[...all.values()].filter(b=>b.at<=now).sort((a,b)=>a.at-b.at)
  }
  async function one([k,file,url]){
    try{
      const entry=manifest?.out.find(f=>f.file===file)
      if(raw)check(entry?.status===200)
      const body=raw?readFileSync(join(raw,file),'utf8'):await request(url)
      const session={now},rows=parseSource(k,body,session)
      if(k==='holidays')rows.forEach(d=>holidays.add(d))
      else{
        if(k==='foreign')check(file.includes(rows[0].date.replaceAll('-','')))
        if(durations.has(k)){opened[k]=session.opened;scheduled[k]=session.scheduled}
        const final=rows.filter(b=>b.at<=now)
        check(final.length)
        if(k!=='foreign'&&previous.db?.[k]?.at(-1)?.date>final.at(-1).date)throw Error('舊資料')
        merge(k,final)
      }
      ok.push(file)
    }catch(e){
      if(k!=='holidays')merge(k,[])
      errors.push({key:k,file,fallback:db[k]?.at(-1)?.date||null})
    }
  }
  const queue=feeds(now)
  async function work(){while(queue.length)await one(queue.shift())}
  await Promise.all([work(),work(),work()])
  const dates=raw?manifest.out.map(e=>e.file.match(/^twse_bfi82u_(\d{8})\.json$/)?.[1]).filter(Boolean):
    (db['^TWII']||[]).slice(-6).map(b=>b.date.replaceAll('-',''))
  for(const date of dates){
    if(!raw && previous.db?.foreign?.some(b=>b.date.replaceAll('-','')===date))continue
    await one(['foreign','twse_bfi82u_'+date+'.json',tw+'fund/BFI82U?type=day&dayDate='+date+'&response=json'])
  }
  merge('foreign',[])
  if(!markets.some(([k])=>!errors.some(e=>e.key===k)))throw Error('行情全部失敗，保留原檔')
  const cache={db:Object.fromEntries(Object.keys(db).sort().map(k=>[k,db[k].slice(-420)])),holidays:[...holidays].sort()}
  return {db,now,opened,scheduled,ok:ok.sort(),errors:errors.sort((a,b)=>a.file.localeCompare(b.file)),holidays:cache.holidays,cache}
}
export function uncertainSession(s,key,issuedAt){
  const scheduled=s.scheduled?.[key]
  return s.opened?.[key]===null || (scheduled>s.now&&scheduled<=issuedAt)
}
