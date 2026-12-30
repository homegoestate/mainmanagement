import {rule,markets} from './rules.mjs'
import {displayNote} from './note-guard.mjs'
import {n,pct,dir,esc,marketName,options,dateTime,explain} from './view.mjs'
export function scoreLine(x){
  if(x.n<30)return `<strong>次數還不夠</strong>${x.n} 次 ／ 至少 30 次`
  const rate=k=>n(k/x.n*100)+'%'
  return `<strong>命中 ${rate(x.hits)}</strong>${x.hits} 對 ／ ${x.n} 次<p>每次猜漲 ${rate(x.up)}<br>丟銅板的期望值 50%</p>`
}
function reasonText(x,note,today) {
  const d=displayNote(note,today)
  const r=x.result==='對'?d.right:x.result==='錯'?d.wrong:null
  if(!r||r.id!==x.id||r.market!==x.market||r.date!==x.date||r.method!==x.method||r.horizon!==x.horizon)
    return '這筆尚無可核對的解讀。'
  return '<p class="muted">AI 選的可能解讀，不是證實的原因</p><p>'+esc(r.text)+'</p>'
}
export function resultCard(x,note,today){
  const actual=`${pct(x.actual)} · ${esc(x.result)}`
  const state=k=>k===null?'無法核對':k?'有':'沒有'
  return `<article class="item">
    <div class="line"><b>${marketName(x.market)} · ${esc(x.method)} ${x.horizon} 日</b><b class="${x.result==='錯'?'warm':''}">${actual}</b></div>
    <div>${x.date} 到期　${x.dir?'當時看'+dir(x.dir)+'　'+esc(x.type):'當時看不出來，未表態'}</div>
    <details><summary>看當時數字與原因</summary>
      <div class="stack"><div>${dateTime(x.issuedAt)} 發出 · v${esc(x.version)}<br>資料截止 ${dateTime(x.cutoff)}<br>${x.baseDate} 收盤 ${n(x.base)} → ${n(x.close)}</div>
      <p>${x.method==='綜合'?Object.entries(x.values.ballots).map(([k,v])=>esc(k)+' '+dir(v)).join('、'):Object.entries(x.values).map(([k,v])=>esc(k)+' '+n(v)).join('、')}</p>
      <section class="reason"><h3>算得出來的</h3><p>前提${x.premise===null?'無法核對':x.premise?'成立':'沒成立'}　${esc(x.metric)}</p>
      <p>反證條件　${esc(x.refute)}<br>有沒有出現？${state(x.refuted)}</p><p>${esc(x.sync)}</p><p>${esc(x.clues)}</p></section>
      <section><h3>可能的原因 · AI 推測</h3><div class="case-note">${reasonText(x,note,today)}</div></section></div>
    </details></article>`
}
export function answerUI(root,t,read,note){
  root.innerHTML=`<div class="head"><h2>對答案</h2><span class="muted">按實際交易日計算</span></div>
  <div class="box stack">
  <label>紀錄來源<select id="mode">${options([['results','上線後的真實紀錄'],...(t.demo?[['replay','60 日重播 · 模擬']]:[]),['backtest','2010 年起回測 · 模擬']],t.demo?'replay':'results')}</select></label>
  <div class="toolbar">
    <label>市場<select id="which">${options([['','全部'],...markets],'^TWII')}</select></label>
    <label>方法<select id="how">${options([['','全部'],['綜合','綜合'],...rule.methods.map(m=>[m.name,m.name])],'綜合')}</select></label>
    <label>期限<select id="term">${options([['','全部'],[1,'1 日'],[5,'5 日'],[20,'20 日']],1)}</select></label>
  </div>
  <div id="summary" class="muted"></div></div>
  <div id="finished" class="box"></div>
  <section class="box stack"><h2>分組成績</h2>
  <p>5 日和 20 日的相鄰判斷會重疊。每組另列${explain('不重疊')}的${explain('命中率')}。比較基準使用相同的計分樣本。</p>
  <p class="muted">1、5、20 日漲跌幅未達 0.3%、0.7%、1.5% 不算。未表態、太晚都不列入。</p><div id="scores"></div></section>`
  const el=id=>root.querySelector('#'+id)
  let data,seq=0,shown=[]
  function render(){
    if(!data)return
    const mode=el('mode').value
    const match=x=>(!el('which').value||x.market===el('which').value)&&(!el('how').value||x.method===el('how').value)&&(!el('term').value||x.horizon===+el('term').value)
    const rows=data.scores.filter(match)
    const list=(data.recent||[]).filter(match)
    el('summary').textContent=mode==='results'
      ?'僅計上線後已發出的判斷。'+(t.demo?'原檔預覽中的真實紀錄為零。':'')
      :data.from+' 至 '+data.to+' · 模擬不能當成績。以當時可取得的完整日線計算，缺值不投票。歷史原始檔可能經過修訂。'
    el('finished').hidden=mode==='backtest'
    const page=(target,arr,title,make,empty)=>{
      let limit=10
      function paint(){
        target.innerHTML=title+arr.slice(0,limit).map(make).join('')+(!arr.length?`<p>${empty}</p>`:'')+(arr.length>limit?'<button class="more">再看 10 筆</button>':'')
        target.querySelector('.more')?.addEventListener('click',()=>{limit+=10;paint()})
      }
      paint()
    }
    shown=mode==='results'?list:[]
    page(el('finished'),list,'<h2>最近到期</h2>',x=>resultCard(x,mode==='results'?note():null,t),'這組還沒有到期紀錄。')
    page(el('scores'),rows,'',x=>`<div class="item"><b>${marketName(x.market)} · ${esc(x.method)} · ${x.horizon} 日 · v${esc(x.version)}</b>
      <div class="tally"><div class="summary">全部樣本${scoreLine(x)}</div><div class="summary">不重疊樣本${scoreLine(x.separate)}</div></div></div>`,'次數還不夠，目前沒有這組計分樣本。')
  }
  async function load(){
    const ticket=++seq
    data=null
    for(const id of ['finished','scores','summary'])el(id).textContent='讀取中…'
    try{
      const mode=el('mode').value
      // 快照可能搭配舊版結果檔，預覽時不讀取它。
      const d=t.demo&&mode==='results'?{recent:[],scores:[]}:await read(mode)
      if(ticket===seq&&root.isConnected){data=d;render()}
    }catch{if(root.isConnected&&ticket===seq)for(const id of ['finished','scores','summary'])el(id).textContent='讀不到紀錄，請稍後重試。'}
  }
  root.querySelectorAll('select').forEach(node=>node.onchange=node.id==='mode'?load:render)
  load()
  return ()=>el('finished').querySelectorAll('.case-note').forEach((el,i)=>{
    if(shown[i])el.innerHTML=reasonText(shown[i],note(),t)
  })
}
