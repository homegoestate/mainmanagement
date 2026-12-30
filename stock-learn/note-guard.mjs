import { bank, BANK_VERSION } from "./note-bank.mjs";
import { markets, asia, rule } from "./rules.mjs";

export const sourceHosts = {
  "聯準會": ["www.federalreserve.gov"], "歐洲央行": ["www.ecb.europa.eu"],
  BBC: ["www.bbc.co.uk", "www.bbc.com"], CNBC: ["www.cnbc.com"], "中央社": ["www.cna.com.tw"]
};
const DAY = 86400000;
export const day = ms => new Date(ms + 8 * 3600000).toISOString().slice(0, 10);
const record = x => x !== null && typeof x === "object" && !Array.isArray(x);
const dateOK = d => typeof d === "string" && /^\d{4}-\d\d-\d\d$/.test(d) &&
  Number.isFinite(Date.parse(d)) && new Date(d).toISOString().startsWith(d);

// 標題只作引文。驗證新聞格式及來源，不判斷標題裡的語意。
export function media(item, at) {
  if (!record(item)) return null;
  const { title, url, source, publishedAt } = item;
  if (typeof title !== "string" || !title.trim() || title.length > 300 || /[<>\p{Cc}\p{Cf}�]/u.test(title) ||
      typeof source !== "string" || !Object.hasOwn(sourceHosts, source) ||
      typeof url !== "string" || url.length > 1000 || !/^https:\/\//i.test(url) || /[\s<>\\\p{Cc}\p{Cf}]/u.test(url) ||
      typeof publishedAt !== "string" || !dateOK(publishedAt.slice(0, 10)) ||
      !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,3})?Z$/.test(publishedAt)) return null;
  const stamp = Date.parse(publishedAt);
  if (!Number.isFinite(stamp) || !Number.isFinite(at) || stamp > at || at - stamp > 7 * DAY) return null;
  let link;
  try { link = new URL(url); } catch { return null; }
  if (link.protocol !== "https:" || link.username || link.password || link.port ||
      !sourceHosts[source].includes(link.hostname)) return null;
  return { title, url, source, publishedAt };
}

const region = id => [
  "全部", ...(asia.includes(id) ? ["亞洲"] : []), ...(id === "^TWII" ? ["台股"] : []),
  ...(["^GSPC","^IXIC","^SOX"].includes(id) ? ["美股"] : []),
  ...(id === "^STOXX50E" ? ["歐洲"] : []), ...(["EEM","ACWI"].includes(id) ? ["全球"] : [])
];
const clueNames = {
  "^VIX": "波動", "^TNX": "利率", "DX-Y.NYB": "美元", "TWD=X": "匯率", "CL=F": "能源",
  "HG=F": "原料", T10Y2Y: "利差", BAMLH0A0HYM2: "信用", foreign: "外資", returnTW: "報酬"
};
const required = {
  q03: ["^GSPC"], q06: ["^TWII", "^N225", "^GSPC"], q08: ["^IXIC"], q10: ["EEM"], q12: ["ACWI"]
};
const list = x => Array.isArray(x) ? x : [];
const publicFocus = x => x && ({ id: x.id, market: x.market, method: x.method, horizon: x.horizon, date: x.date });

// 模型只需看適用選項。數值、門檻及到期案例的選擇都在程式內處理。
export function optionsFor(today, at) {
  const asOf = Date.parse(today?.updatedAt);
  const date = Number.isFinite(asOf) ? day(asOf) : "";
  const valid = r => r && !r.failed && !r.blocked && r.check?.status !== "待核" &&
    dateOK(r.date) && r.date <= date && Number.isFinite(r.close);
  const rows = list(today?.markets).filter(m => valid(m) && markets.some(([id]) => id === m.id));
  const ids = new Set(rows.map(m => m.id));
  const regions = new Set(["全部", ...rows.flatMap(m => region(m.id))]);
  const cues = new Set(["基礎"]);
  if (ids.size) cues.add("收盤");
  if (rows.some(m => Number.isFinite(list(m.history).at(-1)?.[2]))) cues.add("均線");
  if (rows.some(m => Number.isInteger(m.votes?.up) && Number.isInteger(m.votes?.down))) cues.add("投票");
  if (ids.has("^GSPC") && ids.has("^SOX")) cues.add("海外");
  const clues = list(today?.clues).filter(c => valid(c) && Object.hasOwn(clueNames, c.id) &&
    !(c.id === "^VIX" && today.vixCheck?.status === "待核"));
  for (const c of clues) cues.add(clueNames[c.id]);
  const cases = (today?.demo ? [] : list(today?.recent)).filter(r =>
    r && ["對","錯"].includes(r.result) && typeof r.id === "string" && r.id && markets.some(([id]) => id === r.market) &&
    (r.method === "綜合" || rule.methods.some(m => m.name === r.method)) && [1,5,20].includes(r.horizon) &&
    [-1,1].includes(r.dir) && Number.isFinite(r.actual) && dateOK(r.date) && r.date <= date &&
    r.date >= day(at - 7 * DAY) && Date.parse(r.issuedAt) <= asOf && day(Date.parse(r.issuedAt)) <= r.date
  ).sort((a,b) => b.date.localeCompare(a.date) || Math.abs(b.actual) - Math.abs(a.actual));
  const focus = result => publicFocus(cases.find(r => r.date === cases[0].date && r.result === result)) ?? null;
  const targets = { right: focus("對"), wrong: focus("錯") };
  const available = row => cues.has(row.clue) && regions.has(row.market) &&
    (required[row.id] ?? []).every(id => ids.has(id));
  const review = (target, result) => !target ? [] : bank.review.filter(row =>
    available(row) && region(target.market).includes(row.market) &&
    (!row.result || row.result === result) && (!row.method || row.method === target.method));
  const choices = { world: bank.world.filter(available), right: review(targets.right, "對"),
    wrong: review(targets.wrong, "錯"), lesson: bank.lesson.filter(available), watch: bank.watch.filter(available) };

  // 缺值、波動較大、投票分歧時優先解釋當日現象。其餘日子輪替可對照的同類觀念與問題。
  const vix = clues.find(c => c.id === "^VIX")?.close;
  const tw = rows.find(m => m.id === "^TWII");
  const topics = [...cues].filter(c => c !== "基礎" && choices.lesson.some(x => x.clue === c) &&
    choices.watch.some(x => x.clue === c));
  const topic = !rows.length ? "基礎" :
    topics.includes("波動") && (vix > rule.panic || vix < rule.calm) ? "波動" :
    topics.includes("投票") && tw?.votes && tw.votes.up === tw.votes.down ? "投票" :
    topics[Math.floor((asOf + 8 * 3600000) / DAY) % topics.length];
  const pick = (key, backup) => choices[key].find(x => x.clue === topic && topic !== "基礎") ??
    choices[key].find(x => x.id === backup);
  return { choices, targets, fallback: { lesson: pick("lesson", rows.length ? "l01" : "l15"), watch: pick("watch", "q01") } };
}

const lookup = (rows, id) => rows.find(r => r.id === id);
const newsId = id => typeof id === "string" && /^n(?:[1-9]|[1-4]\d|50)$/.test(id);

// 產生新物件，永不展開模型給的物件。每個槽位只能引用它當天的候選清單。
export function selectCodes(answer, choices, news) {
  if (!record(answer)) return null;
  const world = [], used = new Set();
  for (const pair of list(answer.world)) {
    if (!record(pair) || !newsId(pair.news) || !lookup(choices.world, pair.say)) continue;
    const item = lookup(news, pair.news);
    if (!item || used.has(item.url)) continue;
    world.push({ news: item.id, say: pair.say });
    used.add(item.url);
    if (world.length === 4) break;
  }
  const picked = { world };
  for (const key of ["right", "wrong", "lesson", "watch"]) picked[key] = lookup(choices[key], answer[key])?.id ?? null;
  return world.length || picked.right || picked.wrong || picked.lesson || picked.watch ? picked : null;
}

export function displayNote(note, today) {
  const at = Date.parse(today?.updatedAt);
  const generated = typeof note?.updatedAt === "string" ? Date.parse(note.updatedAt) : NaN;
  const current = optionsFor(today, Number.isFinite(at) ? at : Date.now());
  const { choices, targets, fallback } = current;
  const base = { world: [], right: null, wrong: null, lesson: fallback.lesson, watch: fallback.watch,
    autoLesson: true, autoWatch: true };
  if (!record(note) || note.schema !== BANK_VERSION || !Number.isFinite(at) || note.dataAsOf !== today.updatedAt ||
      !dateOK(note.date) || ![day(at),day(at + DAY)].includes(note.date) || !Array.isArray(note.world)) return base;
  if (!Number.isFinite(generated) || generated < at || day(generated) !== note.date) return base;
  const yesterday = day(generated - DAY);
  const news = list(note.sources).slice(0,4).flatMap(x => {
    const m = media(x, generated);
    return m && newsId(x.id) && day(Date.parse(m.publishedAt)) === yesterday ? [{ ...m, id: x.id }] : [];
  });
  const selected = selectCodes(note, choices, news);
  if (!selected) return base;
  base.world = selected.world.map(p => ({ ...lookup(news, p.news), say: p.say, text: lookup(choices.world, p.say).text }));
  for (const key of ["right", "wrong"]) {
    const t = targets[key];
    if (selected[key] && t && t.date >= day(generated - 7 * DAY) && note.targets?.[key] === t.id)
      base[key] = { ...t, say: selected[key], text: lookup(choices[key], selected[key]).text };
  }
  if (selected.lesson) { base.lesson = lookup(choices.lesson, selected.lesson); base.autoLesson = false; }
  if (selected.watch) { base.watch = lookup(choices.watch, selected.watch); base.autoWatch = false; }
  return base;
}
