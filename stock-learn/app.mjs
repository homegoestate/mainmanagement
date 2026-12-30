import {today,age,marketBody,hero,n,esc,definition,glossary,methods,noteBlock} from './view.mjs'
import {answerUI} from './answers.mjs'
import {picks} from './picks.mjs'
import {mountLessons} from './lesson.js'
const app=document.querySelector('#app'),lock=document.querySelector('#lock')
let active
function close(){
  if(active){active.abort();active=null}
  app.querySelectorAll('dialog').forEach(d=>d.close())
  app.hidden=true;app.replaceChildren();app.onclick=null
  lock.hidden=false;lock.textContent='尚未開通或無法確認權限，請回 ERP 首頁。'
}
async function start(allowed){
  if(!allowed){close();return}
  if(active)return
  active=new AbortController()
  const {signal}=active
  lock.textContent='讀取全球收盤…'
  const read=async name=>{
    const r=await fetch('./data/'+name+'.json',{cache:'no-store',signal})
    if(!r.ok)throw Error('資料未就緒')
    return r.json()
  }
  try{
    const t=await read('today')
    if(signal.aborted)return
    if(t.markets.length!==12)throw Error('資料不完整')
    render(t,read,signal)
    app.hidden=false;lock.hidden=true
  }catch{
    if(signal.aborted)return
    app.hidden=true;lock.textContent='讀不到市場資料。'
    const retry=document.createElement('button')
    retry.textContent='重新整理';retry.onclick=()=>location.reload();lock.append(retry)
  }
}
function render(t,read,signal){
  let note=null,refreshReasons
  const $=s=>app.querySelector(s)
  const tabs={today:'今天',answers:'對答案',practice:'練習',learn:'看懂'}
  app.innerHTML=`<header><div class="bar"><div class="brand"><svg aria-hidden="true" viewBox="0 0 40 40"><rect rx="12" width="40" height="40" fill="#105751"/><path d="M7 27l9-10 7 6 10-12M25 11h8v8" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" fill="none"/><circle cx="8" cy="12" r="3" fill="#ffbf74"/></svg><h1>股票學習</h1></div>
   <nav aria-label="股票學習">${Object.entries(tabs).map(([id,name])=>`<button data-page="${id}" ${id==='today'?'aria-current="page"':''}>${name}</button>`).join('')}</nav><div id="age">${age(t)}</div></div></header>
   <main><div class="panel" id="today">${today(t)}</div><div class="panel" hidden id="answers"></div>
   <div class="panel" hidden id="practice"><section id="mine" class="box stack"></section><div id="lesson-practice"></div></div>
   <div class="panel" hidden id="learn">${glossary()}<h2>8 種方法，什麼時候容易錯？</h2>${methods(null,true)}<div id="lesson-more"></div></div>
   <section class="section-title muted">公開儲存庫只放公開行情、方法、判斷和公開新聞檢討。練習留在本機。</section></main>
   <footer>學習用，不是投資建議，不推薦標的。</footer>
   <dialog id="market" aria-labelledby="market-title"><div class="line top"><h2 id="market-title"></h2><button data-close>關閉 ×</button></div><div class="stack"></div></dialog>
   <dialog id="word" aria-labelledby="word-title"><div class="line top"><h2 id="word-title"></h2><button data-close>關閉 ×</button></div><p class="box"></p></dialog>`
  const refreshAge=setInterval(()=>{$('#age').innerHTML=age(t)},60000)
  signal.addEventListener('abort',()=>clearInterval(refreshAge),{once:true})
  const news=$('#news')
  news.innerHTML=noteBlock(null,t)
  read('note').then(d=>{
    if(signal.aborted)return
    news.innerHTML=noteBlock(d,t)
    note=d
    refreshReasons?.()
  }).catch(()=>{}).finally(()=>{if(!signal.aborted)news.dataset.ready='true'})
  function page(id){
    if(!tabs[id])return
    if(id==='answers'&&!$('#answers').childElementCount)refreshReasons=answerUI($('#answers'),t,read,()=>note)
    if(id==='practice'&&!$('#mine').childElementCount)picks($('#mine'),t)
    if(['practice','learn'].includes(id)&&!$('#lesson-practice').childElementCount)mountLessons($('#lesson-practice'),$('#lesson-more'))
    app.querySelectorAll('.panel').forEach(el=>el.hidden=el.id!==id)
    app.querySelectorAll('nav button').forEach(el=>{if(el.dataset.page===id)el.setAttribute('aria-current','page');else el.removeAttribute('aria-current')})
    window.scrollTo(0,0)
  }
  function market(id){
    const m=t.markets.find(x=>x.id===id)
    $('#market-title').textContent=m.name+'走勢'
    $('#market .stack').innerHTML=marketBody(m)
    $('#market').showModal();$('#market').scrollTop=0
    const el=$('#bar-index')
    if(!el)return
    const bars=m.history.slice(-100)
    el.oninput=()=>{
      const [date,close,mean]=bars[+el.value]
      $('#chart-read').innerHTML=esc(date)+'　收盤 '+n(close)+'　<span class="warm">均線 '+n(mean)+'</span>'
      $('#cursor').setAttribute('d','M'+(+el.value/Math.max(1,bars.length-1)*639)+' 0V198')
    }
    el.oninput()
  }
  app.onclick=e=>{
    const b=e.target.closest('button')
    if(!b)return
    const {page:id,horizon,market:k,term}=b.dataset
    if(id)page(id)
    if(horizon)$('.hero').outerHTML=hero(t,+horizon)
    if(k)market(k)
    if(b.hasAttribute('data-close'))b.closest('dialog').close()
    if(term){
      $('#word-title').textContent=term
      $('#word p').textContent=definition(term)
      $('#word').showModal()
    }
  }
}
if(typeof window.startStockAccess==='function')window.startStockAccess(start)
else close()
