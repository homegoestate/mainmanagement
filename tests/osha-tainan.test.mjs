// 2026-12-08 Claude：台南職安地圖（osha-tainan）資料快照與頁面的基本檢查。
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const data = JSON.parse(readFileSync(new URL("../osha-tainan/data.json", import.meta.url), "utf8"));
const page = readFileSync(new URL("../osha-tainan/index.html", import.meta.url), "utf8");
const portal = readFileSync(new URL("../index.html", import.meta.url), "utf8");

test("snapshot has the expected shape and plausible size", () => {
  assert.equal(data.schemaVersion, 1);
  assert.ok(Number.isFinite(Date.parse(data.generatedAt)));
  assert.ok(data.accidents.length >= 100, "重大職災筆數過少");
  assert.ok(data.violations.length >= 300, "違反職安法筆數過少");
  for (const r of data.accidents) {
    assert.match(r.date, /^20\d\d-\d\d-\d\d$/);
    assert.equal(typeof r.id, "number");
    if (r.lat !== undefined && !r.outside) {
      // 臺南市範圍（含邊界道路工程，如國道 3 號白河段，留一點餘裕）
      assert.ok(r.lat > 22.85 && r.lat < 23.55 && r.lng > 119.95 && r.lng < 120.7, `座標不在台南：${r.id} ${r.lat},${r.lng}`);
    }
    if (r.outside) assert.ok(!/^臺南|^台南/.test(r.address));
  }
});

test("known case: 佳晟建設文化段集合住宅 (113/09/09, 永康區) is present and located", () => {
  const r = data.accidents.find(x => x.id === 11173);
  assert.ok(r);
  assert.equal(r.date, "2024-09-09");
  assert.equal(r.district, "永康區");
  assert.ok(Math.abs(r.lat - 23.0161) < 0.002 && Math.abs(r.lng - 120.255) < 0.002);
});

test("page escapes data before inserting HTML and pins Leaflet with SRI", () => {
  assert.match(page, /const esc=s=>/);
  assert.match(page, /leaflet@1\.9\.4\/dist\/leaflet\.js" integrity="sha256-/);
  assert.match(page, /fetch\('data\.json'/);
});

test("portal lists the module and keeps session data out of its URL", () => {
  assert.match(portal, /url: "https:\/\/homegoestate\.github\.io\/mainmanagement\/osha-tainan\/", module: "oshaTainan"/);
  // 2026-12-24 Claude：直接執行入口組網址的程式，不再比對程式碼長相。
  const src = portal.replace(/\r\n/g, "\n"), from = src.indexOf("function sessionParams("), to = src.indexOf("\n}\n", from) + 2;
  const location = { origin: "https://homegoestate.github.io", href: "https://homegoestate.github.io/mainmanagement/" };
  const base = "https://homegoestate.github.io/mainmanagement/osha-tainan/";
  const open = url => vm.runInNewContext("(" + src.slice(from, to) + ")", { URL, location, window: { location }, currentFrameItem: { module: "oshaTainan", url } })(url);
  assert.equal(open(base), base);
  assert.equal(open(base + "?q=%E4%BD%B3%E6%99%9F&name=a&employeeName=b&roleCode=c&operator=d&session=e&hg_session=f"), base + "?q=%E4%BD%B3%E6%99%9F");
  assert.throws(() => open("https://example.invalid/osha-tainan/"));
  assert.match(portal, /if\(\["fenping","bankConditions","oshaTainan"\]\.includes\(currentFrameItem\?\.module\)\) return;/);
});
