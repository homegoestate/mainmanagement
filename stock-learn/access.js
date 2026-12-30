// 本頁只接收「開／關」。登入、在職與逐人工具權限都由目前 ERP 視窗查驗。
(() => {
  'use strict';
  window.startStockAccess = function startStockAccess(onChange) {
    let generation = 0, unsubscribe, disposed = false;
    function lock() {
      generation++;
      const stop = unsubscribe;
      unsubscribe = null;
      onChange(false);
      stop?.();
    }
    function verify() {
      if (disposed) return;
      lock();
      if (!window.hgMember || document.documentElement.classList.contains('hg-locked')) return;
      // 貼網址也必須經過 ERP 的工作階段。沒有獨立登入或本機免驗模式。
      if (window === window.parent) {
        location.replace('/mainmanagement/#stock-learn');
        return;
      }
      const host = window.parent, ticket = generation;
      try {
        if (host.location.origin !== location.origin ||
            !/^\/mainmanagement\/(?:index\.html)?$/.test(host.location.pathname) ||
            host.document.getElementById('content-frame')?.contentWindow !== window) return;
        unsubscribe = host.observeStockAccess(window, allowed => {
          if (!disposed && ticket === generation) onChange(allowed === true);
        });
        if (typeof unsubscribe !== 'function') lock();
      } catch {
        unsubscribe = null;
        lock();
      }
    }
    const resume = e => { if (e.persisted) verify(); };
    window.addEventListener('hg-member-ok', verify);
    window.addEventListener('pagehide', lock);
    window.addEventListener('pageshow', resume);
    window.addEventListener('offline', lock);
    window.addEventListener('online', verify);
    verify();
    return () => {
      disposed = true;
      window.removeEventListener('hg-member-ok', verify);
      window.removeEventListener('pagehide', lock);
      window.removeEventListener('pageshow', resume);
      window.removeEventListener('offline', lock);
      window.removeEventListener('online', verify);
      lock();
    };
  };
})();
