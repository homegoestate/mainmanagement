// 2026-12-08 Claude（楊總要求）：台南職安地圖的公開資料快照。
// 來源只讀公開網頁，不登入、不送任何公司資料：
//   1. 職安署「重大職業災害公開網」pacs.osha.gov.tw（縣市＝臺南市，含座標）
//   2. 勞動部「違反勞動法令事業單位查詢」announcement.mol.gov.tw（台南市、南部科學園區，職業安全衛生法）
// 產出 osha-tainan/data.json。任何一個來源抓不到或筆數異常少，整支程式失敗、不覆寫舊檔。
// 用法：node tools/refresh_osha_tainan.mjs [輸出路徑]
import { writeFileSync, readFileSync, existsSync } from "node:fs";

const OUT = process.argv[2] || new URL("../osha-tainan/data.json", import.meta.url);
const UA = "HomeGo-ERP-public-data-refresh/1.0 (+https://homegoestate.github.io/mainmanagement/)";
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function get(url, opt = {}, tries = 3) {
  for (let i = 1; ; i++) {
    try {
      const r = await fetch(url, { ...opt, headers: { "User-Agent": UA, ...(opt.headers || {}) }, signal: AbortSignal.timeout(30000) });
      if (!r.ok) throw new Error(`HTTP ${r.status} ${url}`);
      return r;
    } catch (e) {
      if (i >= tries) throw e;
      await sleep(1500 * i);
    }
  }
}

const decode = s => String(s ?? "")
  .replace(/<[^>]*>/g, " ")
  .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
  .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d))
  .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'")
  .replace(/\s+/g, " ").trim();
const blank = s => (!s || /^[-_－]$/.test(s) ? "" : s);

// 民國 115/09/05 → 2026-09-05
function rocDate(s) {
  const m = String(s || "").match(/(\d{2,3})\s*[\/.-]\s*(\d{1,2})\s*[\/.-]\s*(\d{1,2})/);
  if (!m) return "";
  return `${+m[1] + 1911}-${m[2].padStart(2, "0")}-${m[3].padStart(2, "0")}`;
}

// TWD97 TM2（中央經線 121°）→ WGS84 經緯度
function twd97ToWgs84(x, y) {
  const a = 6378137, b = 6356752.314245, lon0 = 121 * Math.PI / 180, k0 = 0.9999, dx = 250000;
  const e = Math.sqrt(1 - (b * b) / (a * a));
  x -= dx;
  const M = y / k0, mu = M / (a * (1 - e ** 2 / 4 - 3 * e ** 4 / 64 - 5 * e ** 6 / 256));
  const e1 = (1 - Math.sqrt(1 - e * e)) / (1 + Math.sqrt(1 - e * e));
  const fp = mu + (3 * e1 / 2 - 27 * e1 ** 3 / 32) * Math.sin(2 * mu) + (21 * e1 ** 2 / 16 - 55 * e1 ** 4 / 32) * Math.sin(4 * mu)
    + (151 * e1 ** 3 / 96) * Math.sin(6 * mu) + (1097 * e1 ** 4 / 512) * Math.sin(8 * mu);
  const e2 = (e * a / b) ** 2, C1 = e2 * Math.cos(fp) ** 2, T1 = Math.tan(fp) ** 2;
  const R1 = a * (1 - e * e) / (1 - e * e * Math.sin(fp) ** 2) ** 1.5, N1 = a / Math.sqrt(1 - e * e * Math.sin(fp) ** 2);
  const D = x / (N1 * k0);
  const lat = fp - (N1 * Math.tan(fp) / R1) * (D * D / 2 - (5 + 3 * T1 + 10 * C1 - 4 * C1 * C1 - 9 * e2) * D ** 4 / 24
    + (61 + 90 * T1 + 298 * C1 + 45 * T1 * T1 - 252 * e2 - 3 * C1 * C1) * D ** 6 / 720);
  const lon = lon0 + (D - (1 + 2 * T1 + C1) * D ** 3 / 6 + (5 - 2 * C1 + 28 * T1 - 3 * C1 * C1 + 8 * e2 + 24 * T1 * T1) * D ** 5 / 120) / Math.cos(fp);
  return [+(lat * 180 / Math.PI).toFixed(6), +(lon * 180 / Math.PI).toFixed(6)];
}

const DISTRICTS = "七股 下營 大內 山上 中西 仁德 六甲 北門 左鎮 永康 玉井 白河 安平 安定 安南 西港 佳里 官田 東山 南化 後壁 柳營 將軍 麻豆 善化 新化 新市 新營 楠西 學甲 龍崎 歸仁 關廟 鹽水 東 南 北".split(" ").map(x => x + "區");
// 依序看地址、工程名稱；長的區名先比對，避免「東區」誤中「東山區」
const district = (...texts) => {
  for (const t of texts) {
    const s = String(t || "").replace(/^.*?臺南[市縣]?|^.*?台南[市縣]?/, "");
    const hit = DISTRICTS.find(d => s.startsWith(d)) || DISTRICTS.find(d => d.length > 2 && s.includes(d));
    if (hit) return hit;
  }
  return "";
};

// ---------- 1. 重大職災公開網 ----------
async function fetchPacs() {
  const base = "https://pacs.osha.gov.tw";
  const county = encodeURIComponent("臺南市");
  const byId = new Map();
  let total = 0;
  for (let page = 1; page <= 50; page++) {
    const url = `${base}/2875/dangerOcupationRootNew?Page=${page}&PageSize=40&TabType=tab1&Keyword=&County=${county}&Town=&Address=&EventDateStart=&EventDateEnd=&AgencyId=&Sort=eventDate&OrderBy=DESC`;
    let html = await (await get(url)).text();
    // 網站偶爾回一頁沒有案件的畫面（2026-12-09 遇過），等一下再試
    for (let retry = 1; retry <= 4 && !/caseDetailsStyle_\d+/.test(html) && (page === 1 || byId.size < total); retry++) {
      await sleep(5000 * retry);
      html = await (await get(url)).text();
    }
    if (page === 1) total = +((html.match(/共\s*<[^>]*>\s*(\d+)/) || html.match(/共\s*(\d+)\s*筆/) || [])[1] || 0);
    const blocks = [...html.matchAll(/id="caseDetailsStyle_(\d+)"([\s\S]*?)去識別化職災報告/g)];
    for (const [, id, body] of blocks) {
      const f = {};
      for (const [, k, v] of body.matchAll(/casetitle">([^<]+)<\/div>\s*<div class="infor">([\s\S]*?)<\/div>\s*<\/div>/g)) f[decode(k)] = blank(decode(v));
      const people = f["罹災人數"] || "";
      byId.set(+id, {
        id: +id,
        date: rocDate(f["發生日期"]),
        company: f["原事業單位"] || "",
        industry: f["行業別"] || "",
        type: f["災害類型"] || "",
        dead: +((people.match(/(\d+)\s*死/) || [])[1] || 0),
        injured: +((people.match(/(\d+)\s*傷/) || [])[1] || 0),
        people,
        owner: f["業主"] || "",
        project: f["工程名稱"] || "",
        stopDate: rocDate(f["停工日期"]),
        resumeDate: rocDate(f["復工日期"]),
        address: f["地址"] || "",
        agency: f["勞動檢查機構"] || "",
      });
    }
    if (blocks.length < 40) break;
    await sleep(600);
  }
  // 座標：地圖查詢 API（TWD97）
  const payload = { TabType: "tab1", Page: 1, PageSize: 5000, NodeId: null, County: "臺南市", Town: "", Keyword: "", Address: "", AgencyId: "", EventDateStart: null, EventDateEnd: null, Industry10MainIds: [], DisasterType: [], Info_CatType: [], CatType: [], AccidentTypes: [], Sort: "eventDate", OrderBy: "desc" };
  const loc = await (await get(`${base}/api/mapsearchapi/getLocations`, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(payload) })).json();
  let located = 0;
  for (const p of loc?.data || []) {
    const r = byId.get(+p.id);
    if (!r || !(p.x > 100000 && p.y > 2000000)) continue;
    [r.lat, r.lng] = twd97ToWgs84(+p.x, +p.y);
    if (!r.address && p.address) r.address = decode(p.address);
    located++;
  }
  const rows = [...byId.values()].sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);
  for (const r of rows) { r.district = district(r.address, r.project);
    // 官方歸在臺南市、但地址寫的是外縣市（例：屏東縣內埔鄉），照官方保留並標註
    if (/^(?:基隆|臺北|台北|新北|桃園|新竹|苗栗|臺中|台中|彰化|南投|雲林|嘉義|高雄|屏東|臺東|台東|花蓮|宜蘭|澎湖|金門|連江)[市縣]/.test(r.address)) r.outside = true; r.construction = /營造|營建|土木|建築|工程/.test(r.industry) || !!r.project; }
  if (total && rows.length < total * 0.9) throw new Error(`重大職災只抓到 ${rows.length}/${total} 筆`);
  if (rows.length < 50) throw new Error(`重大職災筆數異常：${rows.length}`);
  if (located < rows.length * 0.5) throw new Error(`重大職災座標只取得 ${located}/${rows.length} 筆，網站可能不穩，這次不更新`);
  console.log(`重大職災：${rows.length} 筆（網站顯示 ${total}），有座標 ${located}`);
  return rows;
}

// ---------- 2. 違反勞動法令（職業安全衛生法） ----------
async function fetchMol(cityNo, cityName) {
  const base = "https://announcement.mol.gov.tw/";
  // 查詢表單的 _csrf_token 用一陣子會失效（約每 19 次查詢），失效時整頁回空白，要重新取得再查一次。
  let cookie = "", token = "";
  async function session() {
    const first = await get(base);
    cookie = (first.headers.getSetCookie?.() || [first.headers.get("set-cookie") || ""]).map(c => c.split(";")[0]).filter(Boolean).join("; ");
    token = ((await first.text()).match(/name="_csrf_token"[^>]*value="([^"]+)"/) || [])[1];
    if (!token) throw new Error("違反勞動法令：找不到查詢表單");
  }
  async function query(page) {
    const form = new URLSearchParams({ _csrf_token: token, CITYNO: cityNo, UNITNAME: "", DOCstartDate: "", DOCEndDate: "", REGNUMBER: "3", REGNO: "", FINE: "", downloadType: "1",
      sortName1: "", sortName2: "", sortName3: "", sortName4: "", sortName5: "", Page1: "1", Page2: "1", Page3: "1", Page4: String(page), Page5: "1" });
    return (await get(base, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded", Cookie: cookie, Referer: base }, body: form })).text();
  }
  await session();
  const rows = [];
  let pages = 1;
  for (let page = 1; page <= pages && page <= 300; page++) {
    let html = await query(page);
    for (let retry = 0; retry < 3 && !/id="table4"[\s\S]*?<tbody>\s*<tr/.test(html); retry++) { await sleep(800); await session(); html = await query(page); }
    if (page === 1) pages = +((html.match(/id="table4"[\s\S]*?共\s*(\d+)\s*頁/) || [])[1] || 1);
    const table = (html.match(/id="table4"[\s\S]*?<tbody>([\s\S]*?)<\/tbody>/) || [])[1] || "";
    if (!/<tr/.test(table)) throw new Error(`違反勞動法令：第 ${page} 頁讀不到`);
    for (const tr of table.split(/<tr[\s>]/).slice(1)) {
      const c = [...tr.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map(m => decode(m[1]));
      if (c.length < 10 || !/\d/.test(c[0])) continue;
      const [, city, announce, decided, docNo, unit, article, content, fine, victims, accDate, accPlace, note] = c;
      rows.push({
        source: cityName, city, announceDate: rocDate(announce), decisionDate: rocDate(decided), docNo,
        unit, article, content, fine: +String(fine).replace(/[^\d]/g, "") || 0,
        victims: blank(victims) || "", accidentDate: rocDate(accDate), accidentPlace: blank(accPlace) || "", note: blank(note) || "",
      });
    }
    await sleep(500);
  }
  console.log(`違反職安法（${cityName}）：${rows.length} 筆，${pages} 頁`);
  return { rows, pages };
}

const pacs = await fetchPacs();
const tn = await fetchMol("67", "臺南市政府");
if (tn.rows.length < Math.max(50, (tn.pages - 1) * 10)) throw new Error(`違反職安法（臺南市）筆數異常：${tn.rows.length}`);
let sp = { rows: [] };
try { sp = await fetchMol("95", "南部科學園區管理局"); } catch (e) { console.warn("南科資料略過：", e.message); }

// 違規公布若是職災，嘗試對到重大職災的座標（同日期＋地址相近）
const norm = s => String(s || "").replace(/台/g, "臺").replace(/[\s()（）]/g, "").replace(/號.*$/, "號");
const violations = [...tn.rows, ...sp.rows].map(v => {
  v.district = district(v.accidentPlace) || "";
  if (v.accidentDate) {
    const hit = pacs.find(p => p.date === v.accidentDate && p.lat && (norm(p.address) && norm(v.accidentPlace).includes(norm(p.address).slice(-8)) || v.unit.startsWith(p.company)));
    if (hit) { v.lat = hit.lat; v.lng = hit.lng; v.pacsId = hit.id; }
  }
  return v;
}).sort((a, b) => (b.decisionDate || "").localeCompare(a.decisionDate || ""));

const data = {
  schemaVersion: 1,
  generatedAt: new Date().toISOString(),
  sources: {
    pacs: "https://pacs.osha.gov.tw/2875/dangerOcupationRootNew?TabType=tab1&County=%E8%87%BA%E5%8D%97%E5%B8%82",
    mol: "https://announcement.mol.gov.tw/",
  },
  accidents: pacs,
  violations,
};
const text = JSON.stringify(data);
if (existsSync(OUT)) {
  try {
    const old = JSON.parse(readFileSync(OUT, "utf8"));
    if (old.accidents?.length > pacs.length * 1.2) throw new Error(`重大職災比上一版少太多（${old.accidents.length} → ${pacs.length}），不覆寫`);
  } catch (e) { if (/不覆寫/.test(e.message)) throw e; }
}
writeFileSync(OUT, text);
console.log(`已寫入 ${OUT}（${(text.length / 1024).toFixed(0)} KB）`);
