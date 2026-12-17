/* 宏國地政｜易丞地政 ERP 成員門禁（2026-12-16 Claude，楊總要求：ERP 所有網頁僅限 ERP 成員使用）
 * 用法：在每個模組頁 <head> 最前面放 gate-snippet.html 的內容（先內嵌鎖住頁面，再載入本檔；本檔載入失敗時頁面維持鎖住）。
 * 做法：讀取這個網站（homegoestate.github.io）上 ERP 已存的 Firebase 登入，再向公司 Firebase 資料庫確認
 *   access/<uid>.active === true（總管理帳號另確認員工主檔未停用）。不另設密碼，不保存任何權杖。
 * 確認前整頁隱藏；確認失敗或網路錯誤一律不開放（fail closed）。
 * 本機開發（localhost、127.0.0.1、file:）不擋，網址加 ?hg_gate_test=1 可在本機測門禁。
 * 注意：這是網頁門禁。原始碼放在公開 GitHub repo，任何人仍可在 GitHub 讀到程式碼；
 * 真正的業務資料由 Firebase／Supabase 的資料庫規則保護。 */
(function () {
  'use strict';
  var doc = document, root = doc.documentElement, loc = location;
  if (window.__hgMemberGate) return;
  window.__hgMemberGate = true;
  var local = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(loc.hostname) || loc.protocol === 'file:';
  if (local && !/[?&]hg_gate_test=1(&|$)/.test(loc.search)) { root.classList.remove('hg-locked'); window.hgMember = { local: true }; return; }

  var ERP = 'https://homegoestate.github.io/mainmanagement/';
  var HOME = { key: 'AIzaSyCcSH0HQutt6rYcFWjCKOpTSWkBDeinyvw', db: 'https://homego-system-default-rtdb.firebaseio.com/' };
  var MAIN = { key: 'AIzaSyCSOS-36oQ6hTyhtD2vrez3QGvPdvwMOIw', db: 'https://mainmanagement-1f3d2-default-rtdb.firebaseio.com/' };
  // 總管理登入時同時登入 homego-system 的 hg-shared；員工系統舊登入用 [DEFAULT]；總管理本身用 mainmanagement 的 [DEFAULT]。
  var CANDIDATES = [
    { p: HOME, app: 'hg-shared' },
    { p: HOME, app: '[DEFAULT]' },
    { p: MAIN, app: '[DEFAULT]', employee: true }
  ];
  var NET = { cache: 'no-store', credentials: 'omit', redirect: 'error', referrerPolicy: 'strict-origin-when-cross-origin' };

  root.classList.add('hg-locked');
  var css = doc.createElement('style');
  css.id = 'hg-member-gate-style';
  css.textContent =
    'html.hg-locked,html.hg-locked body{overflow:hidden!important}' +
    'html.hg-locked body{visibility:hidden!important}' +
    '#hg-member-gate{position:fixed;inset:0;z-index:2147483647;display:grid;place-items:center;padding:20px;background:linear-gradient(135deg,#0f2942,#1c3a57);font:16px/1.65 "Noto Sans TC","Microsoft JhengHei","PingFang TC",system-ui,sans-serif;color:#1f2a37;visibility:visible!important}' +
    '#hg-member-gate .c{width:min(100%,440px);background:#fff;border-radius:14px;border-top:4px solid #c99a3b;padding:28px;text-align:center;box-shadow:0 24px 48px #0006}' +
    '#hg-member-gate .b{font-size:13px;font-weight:700;letter-spacing:.08em;color:#a07a2c}' +
    '#hg-member-gate h1{font-size:21px;margin:8px 0 6px;color:#0f2942}' +
    '#hg-member-gate p{margin:0 0 16px;color:#4b5563;font-size:15px}' +
    '#hg-member-gate .s{width:28px;height:28px;margin:4px auto 14px;border-radius:50%;border:3px solid #dbe2ea;border-top-color:#0f2942;animation:hgspin .8s linear infinite}' +
    '#hg-member-gate a,#hg-member-gate button{display:inline-block;margin:4px;padding:10px 18px;border-radius:9px;font:inherit;font-weight:700;font-size:15px;text-decoration:none;cursor:pointer}' +
    '#hg-member-gate a{background:#0f2942;color:#fff;border:0}#hg-member-gate button{background:#fff;color:#0f2942;border:1px solid #c7d2de}' +
    '#hg-member-gate a:focus-visible,#hg-member-gate button:focus-visible{outline:3px solid #c99a3b;outline-offset:2px}' +
    '@keyframes hgspin{to{transform:rotate(360deg)}}@media(prefers-reduced-motion:reduce){#hg-member-gate .s{animation:none}}' +
    '@media print{html.hg-locked body{display:none!important}}';
  (doc.head || root).appendChild(css);

  var box = doc.createElement('div');
  box.id = 'hg-member-gate';
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-modal', 'true');
  box.setAttribute('aria-labelledby', 'hg-member-gate-title');
  box.innerHTML = '<div class="c"><div class="b">宏國地政｜易丞地政 ERP</div><h1 id="hg-member-gate-title">確認成員身分中…</h1><div class="s" aria-hidden="true"></div><p role="status" aria-live="polite"></p><div class="a" hidden><a target="_top" href="' + ERP + '">前往 ERP 登入</a><button type="button">重新確認</button></div></div>';
  root.appendChild(box);
  var title = box.querySelector('h1'), msg = box.querySelector('p'), spin = box.querySelector('.s'), acts = box.querySelector('.a');
  var running = false;
  acts.querySelector('button').onclick = function () { if (running) return; show('確認成員身分中…', '', false); run(); };

  function show(t, m, done) { running = !done; title.textContent = t; msg.textContent = m; spin.hidden = done; acts.hidden = !done; }
  function deny(t, m) {
    if (!root.classList.contains('hg-locked')) return;
    show(t, m, true);
    try { acts.querySelector('a').focus(); } catch (e) {}
  }
  function allow(who) {
    if (!root.classList.contains('hg-locked')) return;
    window.hgMember = who;
    root.classList.remove('hg-locked');
    box.remove();
    try { window.dispatchEvent(new CustomEvent('hg-member-ok', { detail: who })); } catch (e) {}
  }

  function storageKey(c) { return 'firebase:authUser:' + c.p.key + ':' + c.app; }
  function parse(v) { try { return typeof v === 'string' ? JSON.parse(v) : v; } catch (e) { return null; } }
  // Firebase 的 LOCAL 登入存在 IndexedDB（firebaseLocalStorageDb）。不存在時不建立，以免影響各模組的 Firebase。
  function idbUsers() {
    return new Promise(function (ok) {
      var out = {};
      var timer = setTimeout(function () { ok(out); }, 4000);
      var finish = function () { clearTimeout(timer); ok(out); };
      try {
        var req = indexedDB.open('firebaseLocalStorageDb');
        req.onupgradeneeded = function () { try { req.transaction.abort(); } catch (e) {} };
        req.onerror = function (e) { if (e && e.preventDefault) e.preventDefault(); finish(); };
        req.onblocked = finish;
        req.onsuccess = function () {
          var db = req.result;
          try {
            if (!db.objectStoreNames.contains('firebaseLocalStorage')) { db.close(); return finish(); }
            var all = db.transaction('firebaseLocalStorage', 'readonly').objectStore('firebaseLocalStorage').getAll();
            all.onsuccess = function () { (all.result || []).forEach(function (r) { if (r && r.fbase_key) out[r.fbase_key] = parse(r.value); }); db.close(); finish(); };
            all.onerror = function () { db.close(); finish(); };
          } catch (e) { try { db.close(); } catch (e2) {} finish(); }
        };
      } catch (e) { finish(); }
    });
  }
  function readStore(store, k) { try { return parse(store.getItem(k)); } catch (e) { return null; } }
  function timeout(ms) { try { return AbortSignal.timeout(ms); } catch (e) { return undefined; } }
  function json(r) { if (!r.ok) { var e = new Error('http ' + r.status); e.status = r.status; throw e; } return r.json(); }

  function freshToken(c, user) {
    var m = user && user.stsTokenManager;
    if (!m || typeof m.refreshToken !== 'string') return Promise.reject(new Error('no-token'));
    if (typeof m.accessToken === 'string' && Number(m.expirationTime) > Date.now() + 60000) return Promise.resolve({ token: m.accessToken, uid: user.uid });
    return fetch('https://securetoken.googleapis.com/v1/token?key=' + encodeURIComponent(c.p.key), Object.assign({}, NET, {
      method: 'POST', signal: timeout(9000),
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: 'grant_type=refresh_token&refresh_token=' + encodeURIComponent(m.refreshToken)
    })).then(json).then(function (d) {
      if (!d || typeof d.id_token !== 'string' || d.user_id !== user.uid) throw new Error('refresh');
      return { token: d.id_token, uid: d.user_id };
    });
  }
  function rtdb(c, path, token) {
    return fetch(c.p.db + path + '.json?auth=' + encodeURIComponent(token), Object.assign({}, NET, { signal: timeout(9000) })).then(json);
  }
  // 由資料庫伺服器驗證權杖：偽造或過期的權杖會被拒絕（401），不會被當成成員。
  function verify(c, user) {
    if (!user || typeof user.uid !== 'string' || !/^[A-Za-z0-9]{6,128}$/.test(user.uid)) return Promise.reject(new Error('none'));
    return freshToken(c, user).then(function (t) {
      return rtdb(c, 'access/' + t.uid, t.token).then(function (a) {
        if (!a || a.active !== true) { var e = new Error('inactive'); e.inactive = true; throw e; }
        var emp = typeof a.employee === 'string' ? a.employee.trim() : '';
        if (!c.employee || !emp || /[.#$\[\]\/]/.test(emp)) return { uid: t.uid, employee: emp, project: c.p === HOME ? 'homego-system' : 'mainmanagement' };
        return rtdb(c, 'employees/' + encodeURIComponent(emp) + '/isActive', t.token).then(function (on) {
          if (on === false) { var e = new Error('inactive'); e.inactive = true; throw e; }
          return { uid: t.uid, employee: emp, project: 'mainmanagement' };
        });
      });
    });
  }

  // An embedded module can also use the portal's live server check when storage is unavailable.
  function checkPortal() {
    if (window.parent === window) return;
    try {
      var parent = window.parent;
      if (parent.location.origin !== loc.origin || !/^\/mainmanagement\/(index\.html)?$/.test(parent.location.pathname)) return;
      var id = crypto.randomUUID();
      function confirmed(e) {
        if (e.source !== parent || e.origin !== loc.origin || !e.data || e.data.type !== 'HG_MEMBER_CONFIRMED' || e.data.id !== id) return;
        if (!/^\/mainmanagement\/(index\.html)?$/.test(parent.location.pathname)) return;
        window.removeEventListener('message', confirmed);
        if (root.classList.contains('hg-locked')) allow({ project: 'mainmanagement' });
      }
      window.addEventListener('message', confirmed);
      setTimeout(function () { window.removeEventListener('message', confirmed); }, 15000);
      parent.postMessage({type:'HG_MEMBER_CHECK', id:id},loc.origin);
    } catch (e) { /* Standalone verification remains in force. */ }
  }
  function run() {
    running = true;
    checkPortal();
    idbUsers().then(function (idb) {
      var tries = [];
      CANDIDATES.forEach(function (c) {
        var k = storageKey(c), seen = {};
        [readStore(sessionStorage, k), idb[k], readStore(localStorage, k)].forEach(function (u) {
          if (u && u.uid && !seen[u.uid]) { seen[u.uid] = 1; tries.push({ c: c, u: u }); }
        });
      });
      if (!tries.length) {
        return deny('請先登入 ERP', '這個系統僅限宏國地政｜易丞地政 ERP 成員使用。請先到 ERP 用公司帳號登入，再從 ERP 開啟本頁。');
      }
      var inactive = false, net = false, left = tries.length, passed = false;
      tries.forEach(function (t) {
        verify(t.c, t.u).then(function (who) {
          if (passed) return;
          passed = true;
          allow(who);
        }, function (e) {
          if (e && e.inactive) inactive = true;
          else if (!e || !e.status || e.status >= 500) net = true;
          if (--left || passed) return;
          if (inactive) deny('沒有使用權限', '此帳號目前沒有 ERP 使用權限或已停用，請聯絡楊翊晟。');
          else if (net && !navigator.onLine) deny('無法連線', '目前沒有網路，無法確認成員身分。連上網路後請按「重新確認」。');
          else if (net) deny('暫時無法確認', '成員身分確認失敗，請按「重新確認」；仍不行請回 ERP 重新登入。');
          else deny('無法確認權限', '登入可能已過期。請回 ERP 重新登入後再開啟本頁；仍無法開啟請聯絡楊翊晟。');
        });
      });
    }).catch(function () {
      deny('暫時無法確認', '成員身分確認失敗，請按「重新確認」；仍不行請回 ERP 重新登入。');
    });
  }
  run();
})();
