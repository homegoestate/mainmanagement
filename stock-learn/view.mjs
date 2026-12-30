import {rule,markets,clues,tradingAge} from './rules.mjs'
import {day,displayNote} from './note-guard.mjs'
export const n=x=>Number.isFinite(x)?x.toLocaleString('zh-TW',{minimumFractionDigits:2,maximumFractionDigits:2}):'缺資料'
export const pct=x=>Number.isFinite(x)?(x>0?'+':'')+n(x)+'%':'—'
export const dir=x=>x===1?'漲':x===-1?'跌':'看不出來'
export const color=x=>x>0?'up':x<0?'down':'muted'
export const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
export const marketName=k=>markets.find(([id])=>id===k)?.[1]||'市場'
export const short=d=>d?.slice(5,10).replace('-','/')||'—'
export const dateTime=d=>new Date(d).toLocaleString('zh-TW',{timeZone:'Asia/Taipei',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false})
export const options=(entries,current)=>entries.map(([id,name])=>`<option value="${esc(id)}" ${String(id)===String(current)?'selected':''}>${esc(name)}</option>`).join('')
const dictionary={
 '均線':'把最近一段交易日的收盤相加再平均。60 日均線每天加入一筆、移除最舊一筆。',
 '動能':'比較一段時間內價格走強或走弱的程度。這裡跳過最近一個月，減少短線波動的干擾。',
 RSI:'相對強弱指標。這裡把近 14 日上漲點數除以所有漲跌的絕對點數，再乘 100。數字高代表最近上漲較集中。',
 VIX:'從美股選擇權價格推算未來約一個月的波動預期。數字高代表預期波動大，方向仍不確定。',
 '殖利率':'以目前價格持有債券至到期的年化報酬指標。利率上升時，固定利息債券的價格通常下降。',
 '百分點':'直接相減兩個百分比。從 4% 到 4.25%，增加 0.25 個百分點。',
 '高收益利差':'較高風險公司債比美國公債多付的利息差距。變大代表市場要求更多風險補償。',
 '長短利差':'美國十年期殖利率減二年期殖利率。負值代表短期利率較高。',
 '美元指數':'美元相對一組主要貨幣的強弱。美元兌台幣則是換一美元要付多少台幣。',
 '外資':'這裡用證交所外資及陸資淨買賣，不含外資自營商。正數是買進金額多於賣出。',
 '含息指數':'把配出的現金股利也計入的指數。此頁計分仍看價格收盤。',
 '費半':'費城半導體指數，觀察美國掛牌半導體相關公司的整體走勢。',
 '標普':'標普 500 指數，觀察美國大型上市公司。',
 'ETF':'在交易所買賣的一籃子資產。這裡用 EEM 和 ACWI 的美元市價觀察新興與全球市場。',
 '基準':'發出判斷時最近一個完整交易日的收盤，之後的漲跌都和它比。',
 '反證':'事前寫下哪些現象會推翻理由。猜對方向，也可能猜錯原因。',
 '命中率':'方向猜對的次數除以有計分的次數。太晚、沒表態與漲跌太小都排除。',
 '不重疊':'在同市場、版本、方法和期限內，上一筆計分期結束後才採下一筆，避免重複計入同一波走勢。'
}
export function explain(s){
  return esc(s).replace(new RegExp(Object.keys(dictionary).join('|'),'g'),k=>`<button class="term" data-term="${k}">${k}</button>`)
}
export const glossary=()=>`<div class="box stack"><h2>名詞速查</h2><div class="flow">${Object.keys(dictionary).map(explain).join('')}</div></div>`
export const definition=k=>dictionary[k]
function chartPath(vals,min,max,w,h){
  return vals.map((v,i)=>Number.isFinite(v)?((!i||!Number.isFinite(vals[i-1]))?'M':'L')+(i*w/Math.max(vals.length-1,1)).toFixed(2)+' '+(h-3-(v-min)/(max-min||1)*(h-6)).toFixed(2):'').join(' ')
}
function spark(m){
  const a=m.history.slice(-18).map(b=>b[1])
  return `<svg class="spark ${color(m.change)}" viewBox="0 0 120 26" preserveAspectRatio="none" aria-hidden="true"><path d="${chartPath(a,Math.min(...a),Math.max(...a),120,26)}" stroke="currentColor" vector-effect="non-scaling-stroke" stroke-width="1.7" fill="none" stroke-linejoin="round"/></svg>`
}
export function methods(m,learning=false){
  return `<div class="pair">${rule.methods.map((r,i)=>{
    const item=m?.methods?.[i]
    return `<article class="box method"><div class="line"><h3><span>0${i+1}</span>${r.name}</h3>${learning?'':`<b class="${color(item?.dir)}">${dir(item?.dir)}</b>`}</div>
      <div>${r.logic}</div><div class="muted">${explain(r.metric)} · ${r.horizons.join('、')} 日</div>
      ${learning?`<p><b class="warm">容易錯在</b>　${r.pitfall}</p>`:`<div class="val">${Object.entries(item?.values||{}).map(([k,v])=>explain(k)+' '+n(v)).join(' ／ ')}</div>
        ${item?.gap||m?.blocked?`<span class="warm">${esc(m.blocked||item.gap)}</span>`:''}`}
      <div>${explain('反證')}　${r.refute}</div></article>`
  }).join('')}</div>`
}
export function age(t){
  const hours=Math.max(0,(Date.now()-Date.parse(t.updatedAt))/3600000)
  const stale=tradingAge(t.updatedAt,Date.now(),t.holidays)>30
  const elapsed=hours<1?Math.floor(hours*60)+' 分前':hours<48?Math.floor(hours)+' 小時前':Math.floor(hours/24)+' 天前'
  return `<span class="time ${stale?'warn':''}">${stale?'今天還沒更新':short(t.date)+' · '+elapsed}</span>`
}
// 首頁與明細共用一個選擇器。舊快照即使混入上一盤，也只能顯示本期試算。
export function termView(m,h){
  const active=m.issued?.find(p=>p.horizon===h&&p.baseDate===m.date&&p.market===m.id&&p.method==='綜合'&&p.version===rule.version)
  const votes=active?.values||m.byTerm?.[h]||m.votes
  const status=m.blocked||(m.failed?'沿用舊檔':active?.late?'太晚，不計分':active?dateTime(active.issuedAt)+' 發出':'試算，尚未發出')
  return {votes,status,label:m.blocked||m.failed?'暫停判斷':dir(votes.dir)}
}
export function hero(t,h=1){
  const m=t.markets[0],{votes:v,status,label}=termView(m,h)
  const total=rule.methods.filter(r=>r.horizons.includes(h)).length
  const prev=t.last||t.example
  const why=prev&&(prev.result==='差距太小'?'小於 0.3%，不計分':'當時 '+prev.values.up+' 票漲、'+prev.values.down+' 票跌，'+(prev.result==='對'?'方向相符':'方向相反'))
  return `<section class="hero"><div class="line"><h2>台股 · ${h===1?'下一盤':h+' 日'}</h2><button data-horizon="${h===1?5:h===5?20:1}">看${h===1?' 5 日':h===5?' 20 日':'下一盤'} →</button></div>
    <div class="line"><span class="call">${label}</span><b>漲 ${v.up} 票　跌 ${v.down} 票</b></div>
    <div class="votebar">${Array.from({length:total},(_,i)=>`<i class="${i<v.up?'bull':i<v.up+v.down?'bear':''}"></i>`).join('')}</div>
    <div class="soft">${total-v.up-v.down} 種未表態　<span class="notes">${esc(status)}</span></div>
    <div class="sep">${prev?`<b>${t.last?(t.demo?'模擬上次表態':'上次表態'):'重播'}（1 日）· ${short(prev.date)}　${dir(prev.dir)} → ${prev.result}</b>
      <p>${pct(prev.actual)}。${why}。</p>`:'尚無到期的台股次日表態。'}</div>
    <button data-page="answers">看對答案與理由　↗</button></section>`
}
export function today(t){
  const m=t.markets[0],common=t.markets.every(x=>x.date===m.date)
  return `<div class="intro"><section class="board"><div class="head"><h2>全球收盤</h2><span class="muted">${t.demo?'原檔預覽 · ':''}${common?short(m.date):'各地日期分列'}</span></div>
   <div class="tiles">${t.markets.map(x=>`<button class="tile" data-market="${x.id}" aria-label="${x.name} ${pct(x.change)}，看走勢與分析">
   <b>${x.name}</b><strong class="${color(x.change)}">${pct(x.change)}</strong>${spark(x)}${!common||x.failed||x.blocked?`<span class="warm">${short(x.date)} ${x.failed?'舊檔':esc(x.blocked)}</span>`:''}</button>`).join('')}</div></section>${hero(t)}</div>
   <div class="line flow muted"><span>點市場看走勢和 8 種方法</span><span>更新於 ${dateTime(t.updatedAt)}（台北）</span></div>
   ${t.demo?'<div class="muted">這是原始行情快照與歷史重播。上線後的真實紀錄目前為零。</div>':''}
   <div id="news"></div>
   <div class="head section-title"><h2>台股的 8 種看法</h2><span class="muted">等權投票 · v${t.version}</span></div>
   <p>各期限只計適用的方法，所以看漲、看跌和未表態合計可能少於 8 種。票數相同或沒有票，就說看不出來。點有底線的詞看解釋。</p>
   ${methods(m)}
   <h2>一起看哪些線索</h2><div class="cues">${t.clues.map(c=>`<div><span>${explain(c.name)}</span><b>${n(c.close)}</b><span class="muted">${short(c.date)} ${c.failed?'沿用舊檔':''}</span>${Number.isFinite(c.total)?'三大法人合計 '+n(c.total)+' 億':''}</div>`).join('')}</div>
   <section class="box stack"><h3>收盤複核</h3><p>台股與證交所　${compare(m.check)}<br>VIX 與 CBOE　${compare(t.vixCheck)}</p>
    <p>差超過 0.5% 時標待核，該項不投票。外資需湊齊最近 5 個交易日。</p>
    ${t.errors.length?`<p class="warm">本次缺資料　${t.errors.map(e=>esc(clues[e.key]||marketName(e.key))+'（'+(esc(e.fallback)||'未取得')+'）').join('、')}</p>`:''}
    <p class="muted">行情取自 Yahoo Finance、證交所、FRED 和 CBOE。新興與全球採 ${explain('ETF')} 美元價格。線索有發布時間差，請對照日期。</p></section>`
}
const compare=c=>!c?'無資料':esc(c.status)+(Number.isFinite(c.diff)?' · 差 '+c.diff.toFixed(4)+'%':'')
export function noteBlock(note,today){
  const {world,right,wrong,lesson,watch,autoLesson,autoWatch}=displayNote(note,today)
  const aiLabel='AI 選的可能解讀，不是證實的原因'
  const stories=world.map(x=>`<article class="news-item">
    <p class="muted"><b>媒體原標題</b> · ${esc(x.source)} · <time>${day(Date.parse(x.publishedAt))}</time>（台北）</p>
    <a href="${esc(x.url)}" target="_blank" rel="noopener noreferrer">「<bdi>${esc(x.title)}</bdi>」</a>
    <div class="reading"><strong>${aiLabel}</strong><p>${esc(x.text)}</p></div>
  </article>`).join('')
  const reason=(x,label)=>x?`<article class="news-item"><h3>${label} · ${marketName(x.market)} ${esc(x.method)} ${x.horizon} 日</h3>
    <p class="muted">${esc(x.date)} 到期 · ${aiLabel}</p><p>${esc(x.text)}</p></article>`:''
  const auto=autoLesson&&autoWatch
  const study=(label,row,byProgram)=>`<div class="study"><h3>${label}</h3>
    ${auto?'':`<span class="muted">${byProgram?'今日由程式挑選':'AI 從句庫挑選'}</span>`}
    <p>${esc(row.text)}</p></div>`
  return `<section class="box digest">${world.length?'<h2>昨日世界</h2>':''}${stories}
    ${reason(right,'猜對的可能原因')}${reason(wrong,'猜錯的可能原因')}
    <div class="line"><h2>每日一課</h2>${auto?'<span class="tag">今日由程式挑選</span>':''}</div>
    <div class="pair">${study('今天學一個觀念',lesson,autoLesson)}${study('明天觀察',watch,autoWatch)}</div>
  </section>`
}
export function marketBody(m){
  const bars=m.history.slice(-100)
  if(!bars.length)return '<p>尚無行情，請等下一次更新。</p>'
  const q=bars.flatMap(b=>b.slice(1,3)).filter(Number.isFinite),min=Math.min(...q),max=Math.max(...q)
  const path=j=>chartPath(bars.map(b=>b[j]),min,max,640,198)
  return `<section class="box"><div class="line"><h2>${n(m.close)}　<span class="${color(m.change)}">${pct(m.change)}</span></h2><span>${m.date}</span></div>
  <div class="chart"><svg viewBox="0 0 640 198" role="img" aria-label="近一百個交易日收盤和六十日均線"><path d="M0 15H640M0 70H640M0 125H640M0 180H640" stroke="var(--line)" fill="none"/><path d="${path(1)}" fill="none" stroke="currentColor" stroke-width="3.5"/><path d="${path(2)}" fill="none" stroke="var(--warm)" stroke-width="3" stroke-dasharray="9 4"/><path id="cursor" d="M639 0V198" stroke="var(--muted)" stroke-width="2"/></svg>
  <input type="range" id="bar-index" min="0" max="${bars.length-1}" value="${bars.length-1}" aria-label="拖動查收盤與均線"></div>
  <div id="chart-read"></div><p class="muted">拖動滑桿看日期，虛線為 60 日${explain('均線')}。</p></section>
  <div class="trio">${[1,5,20].map(h=>{const {votes:v,status,label}=termView(m,h);return `<div class="paper"><b>${h} 日 · ${label}</b><p>漲 ${v.up} 票 ／ 跌 ${v.down} 票</p><p class="muted">${esc(status)}</p></div>`}).join('')}</div>
  ${methods(m)}`
}
