import {dirname,join,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {mkdirSync,existsSync} from 'node:fs'
import {parseArgs} from 'node:util'
import {sources} from './stock/sources.mjs'
import {snapshot} from './stock/engine.mjs'
import {ledger,daily,newest,history,replay,scoreRows,read,write} from './stock/records.mjs'
const file=fileURLToPath(import.meta.url)
export async function refresh({raw,phase='judge',out=resolve(dirname(file),'../stock-learn/data'),backtest=false,request}={}){
  if(!['judge','settle'].includes(phase))throw Error('phase: judge | settle')
  mkdirSync(out,{recursive:true})
  const cache=join(out,'cache.json'),old=read(join(out,'today.json'),null)
  if(raw&&((old&&old.demo!==true)||existsSync(join(out,'head.json'))||existsSync(join(out,'ledger'))))throw Error('不可將回放寫入正式資料')
  const s=await sources({raw,request,previous:raw?{}:read(cache,{})})
  const stamp=raw?s.now:Date.now()
  const log=ledger(raw?join(out,'sample'):out)
  const changes=daily(s,log,phase,stamp)
  const answers=[...log.answers.values()].sort(newest)
  const today=snapshot(s,[...log.predictions.values()],answers,stamp)
  today.demo=!!raw
  // 樣本結算仍用於排除已到期的判斷與顯示上次模擬，不能進入真實成績或每日檢討。
  const liveAnswers=raw?[]:answers
  const newestDate=liveAnswers.find(x=>['對','錯'].includes(x.result))?.date
  today.recent=liveAnswers.filter(x=>x.date===newestDate&&['對','錯'].includes(x.result))
  today.last=answers.find(x=>x.market==='^TWII'&&x.method==='綜合'&&x.horizon===1&&x.result!=='不計分')
  if(raw){
    const dates=s.db['^TWII'].slice(-60).map(b=>b.date)
    const sim=replay(s,dates)
    today.example=sim.recent.find(x=>x.method==='綜合'&&x.market==='^TWII'&&x.horizon===1&&x.result!=='不計分')
    write(join(out,'replay.json'),{...sim,recent:sim.recent.slice(0,1400)})
    changes.simulation=sim.counts
  }
  if(backtest||!existsSync(join(out,'backtest.json'))){
    const past=history(s)
    if(past.counts.due>0){write(join(out,'backtest.json'),past);changes.history=past.counts}
  }
  write(join(out,'results.json'),{recent:liveAnswers.slice(0,5000),scores:scoreRows(liveAnswers)})
  write(cache,s.cache)
  write(join(out,'today.json'),today)
  return {phase,mode:raw?'raw':'online',cutoff:today.updatedAt,success:s.ok.length,errors:s.errors,...changes}
}
if(process.argv[1]&&resolve(process.argv[1])===file){
  const {values}=parseArgs({options:{raw:{type:'string'},phase:{type:'string'},backtest:{type:'boolean'},out:{type:'string'}}})
  console.log(JSON.stringify(await refresh(values),null,2))
}
