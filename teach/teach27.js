/* HomeGo ERP｜影片教學與「帶我做一次」（2026-12-24）
 * 打開「操作教學」時才載入；載不到時，原本的練習照常可用。
 * 只標示畫面上的位置：不替人按、不替人填、不讀取案件內容，也不傳送任何資料。 */
(() => {
  'use strict';
  if (window.HGTeach27) return;
  const LESSONS = [{"id":"start","name":"第一次用，先認識工作入口","title":"","index":0,"order":1,"steps":[{"do":"home"},{"at":"home","do":"look","css":"#s23-intro","say":"登入以後，會先看到工作入口。第一天上班，按「跟著做」，用練習資料學整理文件，做錯可以重來。"},{"at":"home","do":"look","css":"#due-home","opt":true,"say":"這裡是您負責案件的提醒。快到期的、缺日期的，都列在這裡。"},{"at":"home","do":"look","css":"#grid-cards-container","say":"下面每一張卡片，就是一個系統。寫著需要權限的，代表目前沒有開放。"},{"at":"home","do":"click","css":"#s23-rights","say":"想知道自己能用哪些功能，按「工作權限」。"},{"at":"home","do":"look","css":"#rights27","say":"可以用的、還沒開放的，分開列清楚。旁邊的「教我用」，會直接打開那個系統的教學。"},{"at":"home","do":"click","css":"#rights27 .modal-head button","say":"看完按「關閉」。"},{"do":"open","module":"employee","say":"打開任何一個系統，例如「員工管理」。"},{"at":"home","do":"look","css":"#teach-here26","say":"每個系統裡都有「操作教學」。有影片，也可以請系統一步一步帶著做。"},{"at":"home","do":"click","css":"#btnBackHome","say":"做完按「回首頁」，就回到工作入口。"}]},{"id":"punch","name":"上下班打卡","title":"員工管理","index":0,"order":2,"steps":[{"do":"open","module":"employee","say":"上班打卡，從工作入口按「員工管理」。"},{"do":"click","css":".staff-punch","has":"上班打卡","real":true,"skip":"calendar","say":"到公司以後，按「上班打卡」。手機第一次會問能不能使用位置，請按允許。","warn":"按下去就會真的打卡。現在不用打卡，請按「先不按」。"},{"do":"click","css":".swal2-confirm","focus":".swal2-popup","need":[".swal2-popup","已確認"],"wait":14000,"miss":"沒有看到「打卡成功」。先核對今天有沒有紀錄，沒有再打一次，或告訴主管。","sure":"去核對紀錄","say":"看到「打卡成功」和時間，才算完成。網路慢的時候等一下，不要連續按。"},{"id":"calendar","do":"click","css":".staff-links button","has":"出勤日曆","say":"想再確認，按「出勤日曆」。"},{"do":"look","css":"#empCalendarGrid .cal-today","focus":"#empCalendarGrid","say":"今天的格子裡，會出現上班時間。"},{"do":"look","css":".staff-punch","has":"下班打卡","say":"下班的時候，回到這裡，按「下班打卡」。"}]},{"id":"leave","name":"請假","title":"員工管理","index":1,"order":3,"steps":[{"do":"open","module":"employee","say":"請假，也在「員工管理」。"},{"do":"look","css":"#btnModeDay","focus":"#btnModeDay,#btnModeTime","say":"往下找到請假。請一整天，選「按天請假」。只請幾個小時，選「按小時請假」。"},{"do":"pick","css":"#leaveType","say":"選假別，例如事假、病假。"},{"do":"fill","css":"#leaveDate","say":"選開始日期。"},{"do":"fill","css":"#leaveEndDate","say":"再選結束日期。只請一天，兩個日期一樣。"},{"do":"fill","css":"#leaveReason","say":"寫上事由。"},{"do":"click","css":"button","has":"送出申請並開啟 LINE","real":true,"skip":"history","say":"上面會先算出天數和薪水的影響。確認沒問題，按「送出申請並開啟 LINE」。","warn":"按下去就會真的送出請假。只是看看，請按「先不按」。"},{"do":"click","css":".swal2-confirm","focus":".swal2-popup","need":[".swal2-popup","申請已送出"],"wait":8000,"miss":"沒有看到「申請已送出」。先看申請紀錄有沒有這一筆，沒有才重新送出，避免重複。","sure":"去看申請紀錄","say":"接著到 LINE 選主管，把通知傳出去。沒有傳，主管不會收到通知。"},{"id":"history","do":"click","css":".staff-links button","has":"申請紀錄","say":"之後按「申請紀錄」看結果。"},{"do":"look","css":"#staffHistory","say":"寫著「待審核」，代表還沒核准。變成「已核准」，才算請假完成。"}]},{"id":"stuck","name":"系統打不開怎麼辦","title":"我的帳號","index":0,"order":4,"steps":[{"do":"home"},{"at":"home","do":"click","css":"#entryAccount, #btnOpenChangePassword","say":"系統打不開，或一直在轉，先回工作入口，按右上角自己的名字。","tip":"按自己的名字，或「我的帳號」。"},{"at":"home","do":"click","css":"#btnCheck27","say":"按「系統打不開？檢查連線」。"},{"at":"home","do":"look","css":"#check27-result","ready":"p","say":"系統會一項一項檢查。最後會說明原因，還有要找誰處理。"},{"at":"home","do":"click","css":"#btnClosePasswordModal","say":"看完按右上角關掉。"},{"at":"home","do":"look","css":"#s23-help","say":"還是不行，按「回報問題」，寫下剛才按了什麼、看到什麼。不要附上密碼和客戶資料。"}]},{"id":"find","name":"找案件、看下一步","title":"案件管理","index":0,"not":"chair","steps":[{"do":"open","module":"case","say":"找案件，先打開「案件管理」。"},{"do":"click","css":"[data-testid=\"ce-manager\"]","say":"按「案件總庫」。"},{"do":"fill","css":".v47-search","say":"輸入案名、地址、客戶姓名或電話，都找得到。"},{"do":"click","css":"button.text-blue-600","has":"開啟","say":"核對案名和地址，確定是同一案，再按「開啟」。"},{"do":"look","css":"[data-testid=\"ce-next\"]","say":"打開以後，先看「本案待核對」。下一步要補什麼，系統會寫出來，按下去就跳到那一格。"},{"do":"look","css":"[data-testid=\"desk-link\"]","focus":"[data-testid=\"ce-review\"],[data-testid=\"ce-money\"],[data-testid=\"online-desk-link\"]","say":"作業台、收據和報價，都從這裡開。同一案的資料會自動帶過去，不用再打一次。"}]},{"id":"newcase","name":"新建案件","title":"案件管理","index":0,"not":"chair","steps":[{"do":"open","module":"case","say":"新建之前，先查有沒有同一案。打開「案件管理」。"},{"do":"click","css":"[data-testid=\"ce-manager\"]","say":"按「案件總庫」，用地址查一次。"},{"do":"fill","css":".v47-search","say":"沒有找到，才是新案。"},{"do":"click","css":"button[aria-label=\"關閉案件總庫\"]","say":"關掉總庫。"},{"do":"click","css":"[data-testid=\"ce-new\"]","say":"按「新建」。系統會先問一次，按「確定」。"},{"do":"fill","css":"#ce-name","say":"輸入案件名稱，讓同仁一看就知道是哪一件。"},{"do":"fill","css":"#ce-addr","say":"輸入標的地址。"},{"do":"fill","css":"#ce-total","say":"輸入成交總價，單位是萬元。"},{"do":"fill","css":"#ce-date-contractDate","say":"填上約定的日期。之後的提醒，會照這些日期算。"},{"do":"click","css":"#ce-save","real":true,"skip":"end","say":"最後按「存檔」。","warn":"按下去會真的新增一件案件。只是看看，請按「先不按」。"},{"do":"look","css":"[data-testid=\"ce-state\"]","has":"已存檔","wait":8000,"miss":"還沒看到「已存檔」。請看畫面上的提示，補好以後，回上一步再按一次。","say":"看到「已存檔」和時間，才算完成，同仁也才看得到。"}]},{"id":"desk","name":"帶入資料、產生表單","title":"地政士作業台","index":0,"not":"chair","steps":[{"do":"open","module":"desk","say":"要做登記申請書和公契，打開「地政士作業台」。"},{"do":"click","css":"[data-testid=\"desk-list\"] li","any":true,"focus":"[data-testid=\"desk-list\"]","say":"從清單點要辦的案件。案件很多時，在上面輸入案名或地址來找。"},{"do":"click","css":"[data-testid=\"flow-infer-only\"]","opt":true,"say":"案件裡已經填過的，不用再打一次。按「只帶入，我先看看」。"},{"do":"look","css":"[data-testid=\"flow-head\"]","say":"上面會寫出必改幾項、要確認幾項，還有幾份文件沒有收到。"},{"do":"click","css":"[data-testid=\"desk-tab-forms\"]","say":"切到「登記與稅務表單」，補上缺的資料，再預覽申請書和公契。"},{"do":"click","css":"[data-testid=\"desk-save\"]","real":true,"skip":"end","say":"改完一定要按「存檔」。沒有存檔，同仁看不到您改的內容。","warn":"按下去會真的存進這一案。資料還沒核對完，請按「先不按」。"},{"do":"look","css":"[data-testid=\"desk-save-msg\"]","has":"已存檔","wait":8000,"miss":"還沒看到「已存檔」。請看畫面上的提示，處理以後，回上一步再按一次。","say":"看到「已存檔」和時間，才算完成。"}]},{"id":"quote","name":"做一張報價單","title":"報價系統","index":0,"not":"chair","steps":[{"do":"open","module":"quotation","say":"做報價單，打開「報價系統」。"},{"do":"fill","css":"#inputSubject","say":"輸入專案名稱。"},{"do":"fill","css":"#inputClient","say":"輸入客戶名稱。"},{"do":"fill","css":".item-row input","nth":0,"say":"寫上服務項目。"},{"do":"fill","css":".item-row input","nth":2,"say":"再填單價。小計和總計會自動算。"},{"do":"fill","css":"#inputDiscount","say":"有折扣，填折扣金額。"},{"do":"fill","css":"#inputDiscountReason","say":"也要寫原因，主管才看得懂。"},{"do":"look","css":".a4-page","say":"這就是客戶會拿到的報價單，從頭看一遍。"},{"do":"click","css":"button","has":"儲存到公司雲端","real":true,"skip":"end","say":"確認以後，按「儲存到公司雲端」。","warn":"按下去會真的存一份報價。只是看看，請按「先不按」。"},{"do":"look","css":"[data-testid=\"q2-msg\"]","has":"已存到公司雲端","wait":8000,"miss":"還沒存進去。請看畫面上的提示，補好以後，回上一步再按一次。","say":"看到「已存到公司雲端」，才算存好。"},{"do":"look","css":"button","has":"列印 / 下載 PDF","say":"要給客戶，再按「列印、下載 PDF」。"}]},{"id":"receipt","name":"開一張收據","title":"收據系統","index":0,"not":"chair","steps":[{"do":"open","module":"receipts","say":"開收據，打開「收據系統」。"},{"do":"click","css":"[data-testid=\"case-pick\"]","say":"先按「選擇案件」。選好以後，客戶姓名和標的會自動帶進來。"},{"do":"click","css":"#hglList li:not(.muted)","any":true,"focus":"#hglList","miss":"清單裡沒有案件。這個帳號可能還沒開通案件資料，請找執行長。","say":"點這一次要收款的案件。"},{"do":"click","css":"#hglDetail button","has":"開新收據","any":true,"focus":"#hglDetail","say":"這一案開過的收據，會列在下面，先看有沒有重複。買方付款，按「開新收據，買方」。","tip":"先看下面有沒有開過。買方付款按「開新收據：買方」，賣方付款按賣方。"},{"do":"fill","css":"#inputClient","say":"客戶姓名已經帶進來，先核對。沒有帶到的，在這裡補上。"},{"do":"fill","css":"#in-service-price-0","say":"填代辦費。"},{"do":"fill","css":"#in-tax-price-0","say":"代納的規費，另外填在這裡。兩種不要混在一起。"},{"do":"click","css":"button","has":"儲存到公司雲端","real":true,"skip":"end","say":"核對金額和抬頭，按「儲存到公司雲端」。","warn":"按下去會真的存一份收據。只是看看，請按「先不按」。"},{"do":"look","css":"#saveStatus","has":"已存到公司雲端","wait":8000,"miss":"還沒存進去。請看畫面上的提示，補好以後，回上一步再按一次。","say":"看到「已存到公司雲端」，才算存好。"},{"do":"look","css":"button","has":"列印／另存 PDF","say":"要交給客戶，再按「列印、另存 PDF」。印出來就是正式收據，之後要改，得作廢重開。"}]},{"id":"loan","name":"查行情、試算貸款","title":"行情與貸款評估","index":0,"steps":[{"do":"open","module":"loanEval","say":"客戶問這間值多少、能貸多少，打開「行情與貸款評估」。"},{"do":"fill","css":"#addr","say":"輸入地址或路名，前面加上行政區。"},{"do":"fill","css":"#ping","say":"填建物坪數，不要把車位算進去。"},{"do":"pick","css":"#who","say":"選貸款身分。第一次買房，選首購。"},{"do":"click","css":"#go","say":"按「開始評估」。"},{"do":"look","css":"#out .kpis","nth":0,"ready":".kpi","say":"先看可比較的成交有幾筆。少於三筆，參考性比較低。"},{"do":"look","css":"#out .kpis","nth":1,"say":"再看最高可貸金額和每個月要付多少。這是初步估算，還是要以銀行審核為準。"},{"do":"click","css":"#copyBtn","say":"按「複製摘要」，就能貼給客戶。摘要不會寫出銀行名稱。"}]},{"id":"guide","name":"查這一案要準備什麼文件","title":"辦案助手","index":0,"filmOnly":true,"steps":[]},{"id":"people","name":"新增同仁和董事長","title":"CEO 人員管理","index":0,"steps":[{"do":"home"},{"at":"home","do":"click","css":"#dashboard-grid-view .entry-menu","unless":"#admin-link a","say":"先按左上角的選單。"},{"at":"home","do":"click","css":"#admin-link a","say":"新增同仁，先按「CEO 人員管理」。"},{"at":"home","do":"click","css":"#btnAddPerson","say":"按「新增同仁」。"},{"at":"home","do":"fill","css":"#pm-name","say":"輸入真實姓名。"},{"at":"home","do":"pick","css":"#pm-role","say":"選角色。董事長，選「董事長，只看不改」。"},{"at":"home","do":"look","css":"#pm-chair26","opt":true,"say":"下面會寫出他可以看什麼、可以用什麼、不能做什麼。","tip":"選董事長時，這裡會寫出他可以看、可以用和不能做的事。"},{"at":"home","do":"look","css":"#pm-rights27","opt":true,"say":"這裡會列出這個角色能用的功能。"},{"at":"home","do":"click","css":"#btnPmSave","real":true,"skip":"end","say":"按「新增並產生開通碼」。系統會先把案件設成唯讀，再給開通碼。","tip":"確認無誤，按「新增並產生開通碼」。","warn":"按下去會真的建立帳號。只是看看，請按「先不按」。"},{"at":"home","do":"look","css":"#code-value","focus":"#codeModal .modal-card","wait":15000,"miss":"還沒產生開通碼。請看視窗裡的提示，補好以後，回上一步再按一次。","say":"把開通碼直接交給本人，由他自己設密碼。四十八小時內有效，只能用一次，不要貼在群組。"},{"at":"home","do":"click","css":"#btnCloseCodeModal","say":"記下來以後，再關閉。"}]},{"id":"chairview","name":"董事長怎麼看案件","title":"案件管理","index":0,"need":"chair","steps":[{"do":"home"},{"at":"home","do":"click","css":"#due-home button","has":"在辦案件日期盤點","say":"首頁這張卡片，可以看全公司在辦案件的日期。"},{"do":"look","css":"h1, h2","say":"哪些快到期、哪些還沒分派，都在這裡。"},{"do":"open","module":"case","say":"要看某一件案子，回首頁，打開「案件管理」。"},{"do":"fill","css":"input[placeholder*=\"案名\"]","deep":true,"say":"輸入案名、地址或承辦的名字。"},{"do":"click","css":"button.item","deep":true,"any":true,"say":"點案件，就能看內容。"},{"do":"look","css":"nav","has":"作業台","deep":true,"say":"作業台、日期、報價和收據，都可以切換來看。這個帳號只能看，不會改到同仁的資料，可以放心點。"}]}];
  const here = new URL('.', document.currentScript.src).href;
  const env = () => window.hgTeachEnv27 || {};
  const el = (to, tag, text, cls) => { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; to?.append(e); return e; };
  const usable = L => { const e = env(); try { return !!L && e.allowed?.(L.title || '我的帳號') === true && (L.need !== 'chair' || e.chair()) && (L.not !== 'chair' || !e.chair()); } catch { return false; } };
  const length = s => s < 60 ? Math.round(s) + ' 秒' : Math.floor(s / 60) + ' 分' + (Math.round(s % 60) ? ' ' + Math.round(s % 60) + ' 秒' : '');
  // 只記「看過哪一課」，不含姓名與案件；讀不到就當作沒看過。
  const seenKey = () => 'hgTeach27.' + (env().uid?.() || '');
  const seen = () => { try { return JSON.parse(localStorage.getItem(seenKey()) || '{}') || {}; } catch { return {}; } };
  const mark = (id, what) => { try { const s = seen(); s[id] = { ...(s[id] || {}), [what]: 1 }; localStorage.setItem(seenKey(), JSON.stringify(s)); } catch { /* 記不了也不影響使用 */ } };

  /* ---------- 影片與入口（放在原本的操作教學裡） ---------- */
  let films;
  const loadFilms = () => films ||= fetch(here + 'videos.json', { cache: 'no-cache', credentials: 'omit' }).then(r => r.ok ? r.json() : {}).catch(() => { films = null; return {}; });
  const CSS = `
  .t27{display:grid;gap:12px;margin:0 0 14px}.t27-card{background:#fff;border:1px solid #cddde3;border-radius:14px;padding:14px}
  .t27-top{display:grid;grid-template-columns:minmax(0,1fr);gap:12px}.t27-card video{display:block;width:100%;height:auto;max-height:min(56vh,520px);background:#0f2b3d;border-radius:10px}
  .t27-card h4{margin:0;font-size:19px;line-height:1.4;color:#16374d}.t27-card h4 small{font-size:14px;font-weight:500;color:#557281;margin-left:8px;white-space:nowrap}
  .t27-steps{list-style:none;margin:0;padding:0;display:flex;flex-wrap:wrap;gap:8px}#hg-teach26 .t27-steps button{min-height:40px;padding:6px 11px;font-size:14.5px;font-weight:600}#hg-teach26 .t27-steps button[aria-current=true]{background:#ddf4ed;border-color:#126b61;color:#07554d}
  .t27-steps small{color:#557281;margin-right:6px;font-variant-numeric:tabular-nums}
  #hg-teach26 .t27-card .t27-line{display:none;margin:0;min-height:58px;font-size:18px;line-height:1.6;font-weight:650;color:#12313f}@media(max-width:640px){#hg-teach26 .t27-card .t27-line.wide:not([hidden]){display:block}}
  @media(min-width:760px){.t27-top.tall{grid-template-columns:auto minmax(0,1fr);column-gap:20px;align-content:start}.t27-top.tall video{grid-column:1;grid-row:1/span 9;width:auto;height:min(60vh,560px);max-height:none}.t27-top.tall>:not(video){grid-column:2}.t27-top.tall .t27-steps{display:grid}#hg-teach26 .t27-top.tall .t27-steps button{width:100%}#hg-teach26 .t27-card .t27-line.tall:not([hidden]){display:block}}
  #hg-teach26 .t27-card .t27-note{margin:8px 0 0;font-size:14.5px;line-height:1.6;color:#4a6474}#hg-teach26 .t27-card .t-go{margin-top:0}
  .t27-path{display:grid;gap:8px;margin-top:10px}#hg-teach26 .t27-path button{display:flex;gap:10px;align-items:baseline;width:100%}.t27-path button b{flex:1;font-weight:650}.t27-path button i{font-style:normal;color:#0b7668;font-weight:800}.t27-path button small{color:#557281;font-weight:500;white-space:nowrap}`;
  function card(to, L, film, opened) {
    const box = el(to, 'section', '', 't27-card'); box.dataset.lesson = L.id;
    const top = el(box, 'div', '', 't27-top'), h = el(top, 'h4', L.name); if (film) el(h, 'small', '影片 ' + length(film.sec));
    if (film) {
      const v = document.createElement('video'); v.controls = true; v.playsInline = true; v.preload = 'none'; v.tabIndex = 0; v.width = film.w; v.height = film.h; v.style.aspectRatio = film.w + '/' + film.h; if (film.h > film.w) v.style.objectFit = 'contain';
      v.poster = here + 'v/' + film.poster; v.src = here + 'v/' + film.file; v.setAttribute('aria-label', L.name + '教學影片，' + length(film.sec)); top.append(v);
      const line = el(top, 'p', '', 't27-line ' + (film.w > film.h ? 'wide' : 'tall')); line.hidden = true; if (film.h > film.w) top.classList.add('tall'); const bad = el(top, 'p', '', 't27-note'); bad.hidden = true; v.onerror = () => { bad.hidden = false; bad.textContent = '影片暫時讀不到，可以先按「帶我做一次」或做下面的練習。'; };
      v.onended = () => { mark(L.id, 'film'); };
      const list = el(top, 'ol', '', 't27-steps'), buttons = film.chapters.map((c, i) => { const b = el(el(list, 'li'), 'button'); b.type = 'button'; el(b, 'small', Math.floor(c.t / 60) + ':' + String(Math.floor(c.t % 60)).padStart(2, '0')); b.append(c.n); b.onclick = () => { v.currentTime = c.t + 0.05; v.play().catch(() => {}); }; return b; });
      v.ontimeupdate = () => { if (v.currentTime > film.sec - 4) mark(L.id, 'film'); let k = -1; (film.lines || []).forEach((c, i) => { if (v.currentTime >= c[0]) k = i; }); line.hidden = !v.currentTime; const now = k < 0 || v.currentTime > film.sec - 4 ? '' : film.lines[k][1]; if (line.textContent !== now) line.textContent = now; let at = 0; film.chapters.forEach((c, i) => { if (v.currentTime >= c.t) at = i; }); buttons.forEach((b, i) => b.setAttribute('aria-current', String(i === at && v.currentTime > 0))); };
      if (opened) requestAnimationFrame(() => v.focus({ preventScroll: true }));
    }
    if (!L.filmOnly) {
      const go = el(top, 'button', '帶我做一次　→', 't-go'); go.type = 'button'; go.dataset.tour = L.id; go.onclick = () => start(L.id);
      el(top, 'p', '在您現在的系統裡，標出要按哪裡，由您自己按。只想練習，請看影片或做練習題。', 't27-note');
    }
    return box;
  }
  async function show(box, title, index) {
    const list = await loadFilms(), mine = LESSONS.filter(usable); if (!box.isConnected) return;
    const useful = L => !L.filmOnly || list[L.id]; el(box, 'style', CSS);
    if (title) {
      const here27 = mine.filter(L => L.title === title && L.index === index && useful(L)); if (!here27.length) return;
      const wrap = el(box, 'div', '', 't27'); here27.forEach(L => card(wrap, L, list[L.id])); box.hidden = false; return;
    }
    const path = mine.filter(L => L.order && useful(L)).sort((a, b) => a.order - b.order); if (!path.length) return;
    const s = seen(), total = path.reduce((n, L) => n + (list[L.id]?.sec || 0), 0), wrap = el(box, 'section', '', 't27-card'), rows = el(null, 'div', '', 't27-path');
    const h = el(wrap, 'h4', '新來的同仁，先看這幾項'); if (total) el(h, 'small', '共 ' + length(total)); el(wrap, 'p', '照順序看一次，再到系統裡自己做一次。', 't27-note'); wrap.append(rows); wrap.style.marginBottom = '16px';
    path.forEach((L, n) => {
      const b = el(rows, 'button'); b.type = 'button'; b.dataset.path = L.id; const done = s[L.id];
      el(b, 'span', String(n + 1)); el(b, 'b', L.name); if (done) el(b, 'i', done.tour ? '做過 ✓' : '看過 ✓'); if (list[L.id]) el(b, 'small', length(list[L.id].sec));
      b.onclick = () => { if (L.title) return window.HGTeach26.open(L.title, L.index); const old = rows.querySelector('.t27-card'); if (old) return old.remove(); const c = card(null, L, list[L.id], true); b.after(c); };
    });
    box.hidden = false;
  }

  /* ---------- 帶我做一次 ---------- */
  const TOUR = `
  :host{all:initial;position:fixed;inset:0;z-index:90000;pointer-events:none;font:16px/1.6 system-ui,"Microsoft JhengHei",sans-serif;color:#16374d}
  *{box-sizing:border-box}.ring{position:fixed;border:3px solid #f5a524;border-radius:12px;box-shadow:0 0 0 4px rgba(245,165,36,.35),0 0 0 9999px rgba(9,30,46,.32);pointer-events:none}.ring[hidden]{display:none}
  .card{position:fixed;width:min(330px,calc(100vw - 20px));background:#fff;border-radius:16px;box-shadow:0 14px 44px rgba(9,30,46,.38);padding:12px 16px 14px;pointer-events:auto}
  .top{display:flex;align-items:center;gap:8px;margin:0 0 4px}.top b{flex:1;font-size:15px;color:#0b6158}.top span{font-size:14px;color:#557281;font-variant-numeric:tabular-nums}
  p{margin:0 0 10px;font-size:17px;line-height:1.65}p.real{font-size:15px;background:#fff4dc;color:#6b4300;border-radius:10px;padding:8px 11px}p[hidden]{display:none}
  .row{display:flex;gap:8px;flex-wrap:wrap}button{font:inherit;font-size:16px;font-weight:650;min-height:44px;padding:8px 14px;border-radius:10px;border:1px solid #b9ced7;background:#fff;color:#16425a;cursor:pointer;touch-action:manipulation}
  button.go{background:#08665e;border-color:#08665e;color:#fff;flex:1}button:disabled{background:#e3eaed;border-color:#e3eaed;color:#557281;cursor:default}.top button{min-width:44px;padding:4px 10px;font-size:15px}
  button:focus-visible{outline:3px solid #ae5901;outline-offset:2px}@media print{:host{display:none}}
  @media (prefers-reduced-motion:no-preference){.ring{transition:left .16s,top .16s,width .16s,height .16s}}`;
  let run = null;
  const frame = () => document.getElementById('content-frame');
  const docOf = step => { if (step.at === 'home') return document; try { const f = frame(), d = f && f.style.display !== 'none' ? f.contentDocument : null; return d?.body && d.URL !== 'about:blank' ? d : null; } catch { return null; } };
  function seenNow(e) {
    const r = e.getBoundingClientRect(), w = e.ownerDocument.defaultView;
    if (!w || r.width < 4 || r.height < 4 || r.right <= 0 || r.left >= w.innerWidth) return false;
    return e.checkVisibility ? e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }) : getComputedStyle(e).visibility !== 'hidden';
  }
  function query(step, css) {
    const d = docOf(step); if (!d || !css) return [];
    const list = [...d.querySelectorAll(css)];
    if (step.deep) for (const e of d.querySelectorAll('*')) if (e.shadowRoot) list.push(...e.shadowRoot.querySelectorAll(css));
    return list.filter(seenNow);
  }
  const hits = step => { const list = query(step, step.css); return step.has ? list.filter(e => e.textContent.includes(step.has)) : list; };
  // 回首頁或打開系統：先看現在在哪裡，再決定要標哪一顆。
  function travel(step) {
    const now = env().module?.() || '', at = { at: 'home' }, back = () => query(at, '#btnBackHome, #admin-panel button').filter(e => e.textContent.includes('回首頁'))[0] || query(at, '.sidebar a').filter(e => e.textContent.includes('首頁總覽'))[0];
    const home = query(at, '#dashboard-grid-view')[0];
    if (step.do === 'home') return home && !now ? { ok: true } : { target: back(), text: '先按「回首頁」。' };
    if (now === step.module && docOf({})) return { ok: true };
    if (home && !now) return { target: query(at, `.dashboard-card[data-app="${step.module}"]`)[0], text: step.tip || step.say };
    return { target: back(), text: '先按「回首頁」。' };
  }
  const rectOf = (e, inFrame) => { const r = e.getBoundingClientRect(); if (!inFrame) return { l: r.left, t: r.top, r: r.right, b: r.bottom }; const f = frame().getBoundingClientRect(); return { l: r.left + f.left, t: r.top + f.top, r: r.right + f.left, b: r.bottom + f.top }; };
  // 原頁正在顯示的提示：對話框、錯誤，還有浮在畫面上的「還沒存到雲端」。卡片要讓開，按鈕才按得到。
  const notes = s => query(s, '[role=alert],[role=alertdialog],[role=dialog],[role=status],[data-testid$="-msg"],dialog[open]').filter(e => e.getAttribute('role') !== 'status' || /-msg$/.test(e.dataset.testid || '') || e.ownerDocument.defaultView.getComputedStyle(e).position === 'fixed').map(e => rectOf(e, s.at !== 'home'));
  function clear(x, y, cw, ch, list) {
    const m = 12, hit = (a, b) => list.filter(r => a < r.r && a + cw > r.l && b < r.b && b + ch > r.t), over = hit(x, y); if (!over.length) return [x, y];
    const up = Math.min(...over.map(r => r.t)) - ch - m; return [[x, up], [x, innerWidth < 768 ? 56 : m], [m, y], [m, m]].find(([a, b]) => b >= m && !hit(a, b).length) || [x, y];
  }
  function area() {   // 亮框範圍：可以比要按的按鈕大一些
    const s = run.step, inFrame = !run.travel && s.at !== 'home'; if (!run.target?.isConnected) return null;
    const many = !run.travel && s.focus ? query(s, s.focus) : [], all = (many.length ? many : [run.target]).map(e => rectOf(e, inFrame));
    const u = { l: Math.min(...all.map(r => r.l)), t: Math.min(...all.map(r => r.t)), r: Math.max(...all.map(r => r.r)), b: Math.max(...all.map(r => r.b)) }, f = inFrame ? frame().getBoundingClientRect() : { left: 0, top: 0, right: innerWidth, bottom: innerHeight };
    const c = { l: Math.max(u.l - 6, f.left + 2), t: Math.max(u.t - 6, f.top + 2), r: Math.min(u.r + 6, f.right - 2), b: Math.min(u.b + 6, f.bottom - 2) };
    return c.r - c.l > 8 && c.b - c.t > 8 ? c : { out: u.t < f.top ? 'up' : 'down' };
  }
  function place() {
    if (!run) return; run.raf = requestAnimationFrame(place);
    const a = run.found ? area() : null, ring = run.ring, card = run.card, w = innerWidth, h = innerHeight, cw = card.offsetWidth, ch = card.offsetHeight, m = 12;
    const lit = a && !a.out; ring.hidden = !lit; run.away.hidden = !(a && a.out);
    if (lit) Object.assign(ring.style, { left: a.l + 'px', top: a.t + 'px', width: a.r - a.l + 'px', height: a.b - a.t + 'px' });
    let x = w - cw - m, y = h - ch - m;
    if (w < 768) { x = (w - cw) / 2; if (lit && a.b > h - ch - 2 * m && a.t - ch - m > 56) y = Math.max(56, Math.min(a.t - ch - m, h - ch - m)); else if (lit && a.b > h - ch - 2 * m) y = a.t > h - a.b ? 56 : h - ch - m; }
    else if (lit) {
      const cy = Math.max(m, Math.min(a.t, h - ch - m)), cx = Math.max(m, Math.min(a.l, w - cw - m));
      if (a.r + cw + 2 * m < w) { x = a.r + m; y = cy; } else if (a.b + ch + 2 * m < h) { x = cx; y = a.b + m; } else if (a.l - cw - 2 * m > 0) { x = a.l - cw - m; y = cy; } else if (a.t - ch - 2 * m > 0) { x = cx; y = a.t - ch - m; }
    }
    if (!lit && run.avoid?.length) [x, y] = clear(x, y, cw, ch, run.avoid);
    card.style.left = Math.round(x) + 'px'; card.style.top = Math.round(y) + 'px';
  }
  function paint() {
    const s = run.step, n = run.steps.length, look = s.do === 'look', field = s.do === 'fill' || s.do === 'pick', lost = !run.found && Date.now() - run.since > (s.wait || (s.miss ? 5000 : 9000)), back = lost && !!s.miss;
    run.count.textContent = Math.min(run.i + 1, n) + ' / ' + n;
    run.say.textContent = !run.found ? (lost ? s.miss || '畫面上找不到這一步要按的地方。可能已經做過，或現在的畫面不一樣。' : s.miss ? '處理中，請等一下…' : '等畫面打開…') : run.travel ? run.travelText : s.tip || s.say;
    run.real.hidden = !(run.found && s.real && !run.travel); run.real.textContent = s.warn || '';
    run.go.hidden = !back && (run.travel || !run.found || !(look || field)); run.go.textContent = back ? s.sure || '回上一步' : field ? '填好了，下一步' : '下一步'; run.go.disabled = !back && field && !String(run.target?.value || '').trim();
    run.pass.hidden = !(lost || (run.found && !look)); run.pass.textContent = s.real && run.found ? '先不按' : '略過這一步';
    run.card.dataset.state = lost ? 'lost' : run.found ? 'on' : 'wait';
  }
  function tick() {
    if (!run) return;
    if (!usable(run.L)) return stop();
    const top = [...document.querySelectorAll('dialog:modal')].pop() || document.body; if (run.host.parentNode !== top) top.append(run.host);
    const s = run.step; let target = null, travelText = '', isTravel = false, waited = Date.now() - run.since;
    if (s.do === 'open' || s.do === 'home') { const t = travel(s); if (t.ok) return next(); isTravel = true; target = t.target || null; travelText = t.text; }
    else { if (s.unless && query(s, s.unless).length) return next(); target = hits(s)[s.nth || 0] || null; if (target && (s.ready && !target.querySelector(s.ready) || s.need && !query(s, s.need[0]).some(e => e.textContent.includes(s.need[1])))) target = null; if (target && s.miss && run.pressed) run.saved = true; if (!target && s.opt && waited > 2500) return next(); }
    const d = isTravel || s.at === 'home' ? document : docOf(s); if (d !== run.doc) { listen(false); run.doc = d; listen(true); }
    const fresh = target && target !== run.target; Object.assign(run, { target, travel: isTravel, travelText, found: !!target });
    run.avoid = target ? null : notes(s);
    if (fresh && !run.scrolled) { run.scrolled = true; bring(); }
    paint();
  }
  const bring = () => { try { (run.step.focus && !run.travel ? query(run.step, run.step.focus)[0] : run.target)?.scrollIntoView({ block: run.target.getBoundingClientRect().height > innerHeight * .6 ? 'start' : 'center', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); } catch { /* 捲不動也不影響 */ } };
  // 只看「是不是按在亮框的東西上」，不讀內容。
  const pressed = e => { if (!run || !e.isTrusted || !run.found) return; const s = run.step; if (!run.travel && s.do !== 'click') return; const path = e.composedPath(), ok = (run.travel ? [run.target] : s.any ? hits(s) : [run.target]).some(t => path.includes(t)); if (!ok || run.busy) return; run.busy = true; if (s.real && !run.travel) { run.pressed = true; if (!run.steps[run.i + 1]?.miss) run.saved = true; } const at = run, i = run.i, moving = run.travel; setTimeout(() => { if (run !== at || run.i !== i) return; run.busy = false; moving ? tick() : next(); }, 420); };
  const picked = e => { if (run?.found && run.step.do === 'pick' && e.isTrusted && e.composedPath().includes(run.target)) { const at = run, i = run.i; setTimeout(() => { if (run === at && run.i === i) next(); }, 700); } };
  function listen(on) { const d = run.doc; if (!d) return; try { d[on ? 'addEventListener' : 'removeEventListener']('click', pressed, true); d[on ? 'addEventListener' : 'removeEventListener']('change', picked, true); } catch { /* 換頁後舊畫面已不在 */ } }
  function go(i) { run.i = i; run.step = run.steps[i]; if (!run.step) return finish(); Object.assign(run, { since: Date.now(), target: null, found: false, scrolled: false, busy: false }); tick(); }
  const next = () => go(run.i + 1);
  function pass() { const s = run.step; if (s.real && s.skip === 'end') return finish(); const to = s.real && s.skip ? run.steps.findIndex(x => x.id === s.skip) : -1; go(to > run.i ? to : run.i + 1); }
  function finish() {
    const { L, saved, pressed } = run, last = run.steps[Math.min(run.i, run.steps.length - 1)], real = run.steps.some(s => s.real); clearInterval(run.timer); cancelAnimationFrame(run.raf); listen(false); mark(L.id, 'tour');
    const { card, ring } = run; ring.hidden = true; run.away.hidden = true; card.dataset.state = 'done'; card.replaceChildren();
    el(el(card, 'div', '', 'top'), 'b', L.name); el(card, 'p', !real || saved ? '這一段做完了。下次可以直接做，忘了再回來看。' : pressed ? '這次沒有看到完成的訊息，請在畫面上再核對一次。' : '看到這裡就可以了，這次沒有存檔或送出。準備好時，再照同樣的步驟做一次。');
    const row = el(card, 'div', '', 'row'), a = el(row, 'button', '看其他教學'), b = el(row, 'button', '完成', 'go'); a.type = b.type = 'button'; a.onclick = () => { stop(); window.HGTeach26.open(); }; b.onclick = stop;
    const spot = () => { const cw = card.offsetWidth, ch = card.offsetHeight, [x, y] = clear(Math.max(10, innerWidth - cw - 14), Math.max(10, innerHeight - ch - 14), cw, ch, notes(last)); Object.assign(card.style, { left: Math.round(x) + 'px', top: Math.round(y) + 'px' }); }; spot(); b.focus({ preventScroll: true });
    run.over = true; run.timer = setInterval(() => { if (run?.over && !usable(L)) stop(); else if (run?.over) spot(); }, 800);
  }
  function stop() { if (!run) return; clearInterval(run.timer); cancelAnimationFrame(run.raf); listen(false); run.host.remove(); run = null; }
  function start(id) {
    const L = LESSONS.find(x => x.id === id); if (!usable(L) || L.filmOnly) return false;
    stop(); window.HGTeach26?.close?.();
    const host = document.createElement('div'); host.id = 'hg-tour27'; const root = host.attachShadow({ mode: 'open' }); el(root, 'style', TOUR); document.body.append(host);
    const ring = el(root, 'div', '', 'ring'), card = el(root, 'div', '', 'card'); ring.hidden = true; card.setAttribute('role', 'region'); card.setAttribute('aria-label', '帶我做一次：' + L.name);
    const top = el(card, 'div', '', 'top'); el(top, 'b', L.name); const count = el(top, 'span'), x = el(top, 'button', '結束'); x.type = 'button'; x.setAttribute('aria-label', '結束引導'); x.onclick = stop;
    const say = el(card, 'p'); say.setAttribute('aria-live', 'polite'); const real = el(card, 'p', '', 'real'), row = el(card, 'div', '', 'row');
    const away = el(row, 'button', '捲到那裡'), passB = el(row, 'button', '略過這一步'), goB = el(row, 'button', '下一步', 'go'); away.type = passB.type = goB.type = 'button'; away.onclick = bring; passB.onclick = pass; goB.onclick = () => card.dataset.state === 'lost' && !run.step.sure ? go(Math.max(0, run.i - 1)) : next();
    run = { L, steps: L.steps.filter(s => !s.film), host, ring, card, count, say, real, away, pass: passB, go: goB, doc: null, timer: 0, raf: 0 };
    run.timer = setInterval(tick, 180); go(0); if (run) place(); return true;
  }
  window.HGTeach27 = Object.freeze({ show, start, stop, lessons: () => LESSONS.filter(usable).map(L => ({ id: L.id, name: L.name, title: L.title, index: L.index })), state: () => !run ? null : run.over ? { id: run.L.id, over: true, pressed: !!run.pressed, saved: !!run.saved } : { id: run.L.id, i: run.i, total: run.steps.length, found: !!run.found, travel: !!run.travel, state: run.card.dataset.state } });
})();
