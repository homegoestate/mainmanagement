import {createHash} from 'node:crypto'
import {readFileSync,existsSync,mkdirSync,readdirSync,appendFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {rule,markets,versions} from '../../stock-learn/rules.mjs'
import {DAY,day,taipei,uncertainSession} from './sources.mjs'
import {observe,issue,settle,scoreboard,upper} from './engine.mjs'
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex')
const pins={'1.0.0':'f0c281230f09434fb5be476b7a0626f1ab71fb434b4e72c4e3f2a31f34eefbe4'}
export function checkVersions(registry=versions){
  for(const key in registry)if(pins[key]!==hash(registry[key])||key!==registry[key].version)throw Error('設定變動，請另開版本並登錄摘要')
  for(const key in pins)if(!registry[key])throw Error('舊版不得移除')
}
export const read=(file,def)=>existsSync(file)?JSON.parse(readFileSync(file,'utf8')):def
export const write=(file,v)=>writeFileSync(file,JSON.stringify(v)+'\n')
export function ledger(dir){
  checkVersions()
  const folder=join(dir,'ledger'),head=join(dir,'head.json')
  mkdirSync(folder,{recursive:true})
  const predictions=new Map(),answers=new Map()
  let prev='0'.repeat(64),n=0
  function take(row){
    const {digest,...body}=row
    if(body.prev!==prev||hash(body)!==digest||body.seq!==n+1)throw Error('紀錄鏈驗證失敗')
    const m=body.kind==='issue'?predictions:answers
    if(!versions[body.data.version]||m.has(body.data.id)||m===answers&&!predictions.has(body.data.id))throw Error('紀錄重複或版本錯誤')
    m.set(body.data.id,body.data); prev=digest;n++
  }
  for(const name of readdirSync(folder).filter(s=>s.endsWith('.jsonl')).sort()){
    for(const line of readFileSync(join(folder,name),'utf8').trimEnd().split('\n'))take(JSON.parse(line))
  }
  const anchor=read(head,null)
  if((anchor||n)&&(anchor?.n!==n||anchor?.prev!==prev))throw Error('尾端紀錄數或摘要錯誤')
  function append(kind,items,at){
    const lines=[]
    for(const data of items){
      if((kind==='issue'?predictions:answers).has(data.id))continue
      const body={seq:n+1,prev,kind,recordedAt:new Date(at).toISOString(),data}
      const row={...body,digest:hash(body)}
      take(row);lines.push(JSON.stringify(row))
    }
    if(lines.length){
      appendFileSync(join(folder,taipei(at).slice(0,7)+'.jsonl'),lines.join('\n')+'\n')
      write(head,{n,prev})
    }
    return lines.length
  }
  return {predictions,answers,append}
}
export function daily(s,log,phase='judge',issued=s.now){
  const results=[]
  for(const p of log.predictions.values()){
    if(log.answers.has(p.id))continue
    const x=settle(s.db,p,s.now)
    if(x)results.push(x)
  }
  const due=log.append('settle',results,issued)
  let added=0
  if(phase==='judge'){
    const v=observe(s.db,s.now)
    added=log.append('issue',markets.flatMap(([k])=>
      s.errors.some(e=>e.key===k)||uncertainSession(s,k,issued)?[]:issue(v,k,issued,s.opened[k])),issued)
  }
  return {added,due}
}
export function schedule(date){return Date.parse(date)-130*60000}
export function replay(s,dates,{details=true,keep=false}={}){
  const book=scoreboard(),last={},recent=[],series=[],counts={issues:0,due:0,right:0,wrong:0,flat:0,skip:0}
  for(const date of dates){
    const time=schedule(date)
    if(time>s.now)continue
    const v=observe(s.db,time)
    const rows=[]
    for(const [k] of markets){
      if(!v.last[k]||v.last[k].date===last[k])continue
      const batch=issue(v,k)
      if(!batch.length)continue
      last[k]=v.last[k].date
      for(const p of batch){
        counts.issues++
        const x=settle(s.db,p,s.now,false)
        if(keep)rows.push({p,x})
        if(!x)continue
        counts.due++
        counts[({'對':'right','錯':'wrong','差距太小':'flat','不計分':'skip'})[x.result]]++
        book.add(x)
        if(details&&s.now-Date.parse(x.date)<35*DAY)recent.push(settle(s.db,p,s.now,true))
      }
    }
    if(keep)series.push({date,rows})
  }
  recent.sort(newest)
  return {from:dates[0],to:dates.at(-1),counts,scores:book.rows(),recent,series}
}
export const newest=(a,b)=>b.date.localeCompare(a.date)||b.issuedAt.localeCompare(a.issuedAt)||a.horizon-b.horizon
export function history(s){
  const dates=[]
  for(let t=Date.UTC(2010,0,1);t<=s.now+130*60000;t+=DAY)dates.push(day(t))
  const {scores,counts,from,to}=replay(s,dates,{details:false})
  return {mode:'歷史回測，不能當上線成績',from,to,counts,scores,version:rule.version}
}
export function scoreRows(results){
  const table=scoreboard()
  for(const x of [...results].sort((a,b)=>a.baseDate.localeCompare(b.baseDate)))table.add(x)
  return table.rows()
}
