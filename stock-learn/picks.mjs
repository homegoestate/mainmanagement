import {rule,markets,versions} from './rules.mjs'
import {marketName,options,esc,pct,dir,n,dateTime} from './view.mjs'
const reasons=['趨勢延續','強弱延續','可能反彈','恐慌變化','利率變化','信用風險','隔夜美股','匯率與資金','訊號矛盾']
export function makePick(m,d,reason,at){
  return {id:m.id,at,baseDate:m.date,base:m.close,dir:d,reason,version:rule.version,
    compare:rule.methods.map((r,i)=>({name:r.name,dir:r.horizons.includes(1)&&r.markets.includes(m.id)?m.methods[i]?.dir??0:null}))}
}
export function finishPick(p,m){
  if(p.outcome)return p.outcome
  const j=m.history.findIndex(h=>h[0]>p.baseDate)
  if(j<0)return null
  const bar=m.history[j]
  if(!m.history.some(h=>h[0]===p.baseDate))return {text:'超出本機行情期間，無法核對'}
  if(bar[3]<=p.at)return {text:'該盤已開，太晚，不計分'}
  if(m.check?.status==='待核'&&m.date===bar[0])return null
  const actual=100*(bar[1]/p.base-1)
  const small=Math.abs(actual)+1e-10<versions[p.version].flat[1]
  const check=d=>d===null?'不適用':!d?'不計分':small?'差距太小':Math.sign(actual)===d?'對':'錯'
  return {date:bar[0],actual,close:bar[1],text:check(p.dir),comparison:p.compare.map(x=>x.name+'　'+(x.dir===null?'':dir(x.dir)+' · ')+check(x.dir))}
}
export function picks(root,t){
  const key='stockLearn.device.picks.v1'
  let rows=[],chosen=null
  try{const a=JSON.parse(localStorage.getItem(key)||'[]');if(Array.isArray(a))rows=a}catch{}
  root.innerHTML=`<h2>換您判斷</h2><p>猜下一個交易日。先選方向，再點一個理由就存好。收盤後再打開會自動對答案。</p>
    <label>市場<select id="pick-market">${options(markets,'^TWII')}</select></label>
    <div class="muted" id="pick-base"></div>
    <div class="choices">${[1,-1,0].map(d=>`<button data-choice="${d}">${dir(d)}</button>`).join('')}</div>
    <div class="flow" hidden id="why">${reasons.map((r,i)=>`<button data-why="${i}">${r}</button>`).join('')}</div>
    <p role="status" id="saved"></p>
    <p class="muted">只存在這台裝置的這個瀏覽器，換裝置看不到。共用瀏覽器的人也能看到，請勿輸入個資。若下一盤已開，該筆不計分。</p>
    <div class="line"><h3>我的練習</h3><button id="copy">複製紀錄</button></div>
    <textarea readonly hidden aria-label="複製練習紀錄"></textarea><div id="pick-list"></div>`
  const q=s=>root.querySelector(s),msg=s=>q('#saved').textContent=s
  const market=id=>t.markets.find(m=>m.id===id)
  const current=()=>market(q('select').value)
  function show(){
    let changed=false
    q('#pick-list').innerHTML=rows.map(p=>{
      const m=market(p.id)
      if(!m)return ''
      if(!p.outcome){p.outcome=finishPick(p,m);changed ||= !!p.outcome}
      const x=p.outcome
      return `<article class="item"><b>${marketName(p.id)} · ${dir(p.dir)} · ${esc(p.reason)}</b>
        <p>${dateTime(p.at)} 記下，基準 ${p.baseDate} · ${n(p.base)}</p><p>${x?esc(x.text)+(x.date?'　'+esc(x.date)+' '+pct(x.actual):''):'等下一盤收盤'}</p>
        <details><summary>與 8 種方法比</summary>${(x?.comparison||p.compare.map(v=>v.name+'　'+(v.dir===null?'不適用次日':dir(v.dir)))).map(v=>`<p>${esc(v)}</p>`).join('')}</details></article>`
    }).join('')||'<p class="muted">目前還沒有練習。</p>'
    if(changed)save()
  }
  function save(){
    try{localStorage.setItem(key,JSON.stringify(rows));return true}catch{msg('裝置無法儲存，請複製紀錄後再離開。');return false}
  }
  function reset(){
    chosen=null;q('#why').hidden=true
    const m=current()
    q('#pick-base').textContent=(m.blocked||m.failed)?'資料待核或過舊，暫停練習。':'基準 '+m.date+' 收盤 '+n(m.close)
    root.querySelectorAll('[data-choice]').forEach(b=>{b.classList.remove('picked');b.disabled=!!(m.blocked||m.failed)})
  }
  q('select').onchange=reset
  root.onclick=async e=>{
    const b=e.target.closest('button');if(!b)return
    if(b.dataset.choice!==undefined){
      reset();chosen=+b.dataset.choice;b.classList.add('picked');q('#why').hidden=false;msg('再選一個理由。')
    }else if(b.dataset.why!==undefined&&chosen!==null){
      const m=current()
      if(rows.some(x=>x.id===m.id&&x.baseDate===m.date))return msg('這一盤已經記過，保留第一次判斷。')
      rows.unshift(makePick(m,chosen,reasons[+b.dataset.why],Date.now()))
      if(save())msg('已記下，下一盤收盤後回來看。')
      reset();show()
    }else if(b.id==='copy'){
      const text=rows.map(p=>[new Date(p.at).toISOString(),marketName(p.id),p.baseDate,n(p.base),dir(p.dir),p.reason,p.outcome?.text||'待核對',p.outcome?.date||'',pct(p.outcome?.actual),p.outcome?.comparison?.join('、')||''].join('　')).join('\n')
      if(!text)return msg('目前還沒有紀錄。')
      try{await navigator.clipboard.writeText(text);msg('已複製紀錄。')}
      catch{const el=q('textarea');el.hidden=false;el.value=text;el.select();msg('請複製已選取的文字。')}
    }
  }
  reset();show()
}
