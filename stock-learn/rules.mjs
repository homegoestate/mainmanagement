// 已發出的版本不得修改。新增版本時保留舊物件、雜湊及相應算法。
export const markets = [
  ['^TWII','台股',270],['^GSPC','標普',390],['^IXIC','那斯達克',390],['^SOX','費半',395],
  ['^N225','日經',390],['^KS11','韓國',390],['000001.SS','上證',330],['^HSI','恒生',400],
  ['^STOXX50E','歐洲',525],['^NSEI','印度',375],['EEM','新興市場',390],['ACWI','全球',390]
]
export const asia = ['^TWII','^N225','^KS11','000001.SS','^HSI','^NSEI']
export const clues = {
  '^VIX':'美股恐慌指數','^TNX':'美國十年債殖利率','DX-Y.NYB':'美元指數','TWD=X':'每美元兌台幣',
  'CL=F':'原油','GC=F':'黃金','HG=F':'銅','T10Y2Y':'美債長短利差','BAMLH0A0HYM2':'高收益利差',
  foreign:'外資淨買賣（億）',returnTW:'台股含息指數',twCheck:'證交所台股收盤',vixCheck:'CBOE 恐慌指數'
}
const v1 = {
  version:'1.0.0', flat:{1:0.3,5:0.7,20:1.5}, tolerance:0.5, shock:3,
  trend:60, year:252, month:21, rsi:14, low:30, high:70,
  panic:30, calm:13, week:5, window:20, rate:0.25, credit:0.20, fx:0, lag:2,
  methods:[
    ['趨勢',[5,20],'價格和平均線同方向走，先看原方向延續。','收盤與 60 日均線、均線比昨天的變化','收盤回到均線另一側，或均線轉平、反向。','盤整時價格反覆穿越均線，容易來回猜錯。'],
    ['動能',[20],'過去一年的強弱可能延續，略過最近一個月。','第 252 天前到第 21 天前的漲跌','這段報酬轉為零或反向。','行情忽然反轉，回頭看一年的變化會太慢。'],
    ['短線反彈',[1,5],'跌得急可能回升，漲得急可能回落。','14 日 RSI 低於 30 看漲，高於 70 看跌','到期時 RSI 沒有往中間回來。','強勢或弱勢可以維持很久。'],
    ['恐慌',[1,5],'恐慌在高處下降才看反彈，低處回升才看回落。','VIX 高於 30 且 5 日下降，或低於 13 且上升','VIX 沒有繼續往預期方向走。','重大事件可能使恐慌再度升高。'],
    ['利率',[5,20],'借錢成本快速上升可能壓低股價，下降則相反。','美國十年債殖利率 20 日變化超過 ±0.25 個百分點','殖利率沒有延續原先的升降。','殖利率上升也可能來自景氣轉強。'],
    ['信用',[5,20],'公司借款多付的利息增加，代表市場更怕風險。','高收益利差 20 日變動超過 ±0.20 個百分點','利差沒有繼續擴大或縮小。','資料發布較慢，而且債市和股市反應時間不同。'],
    ['隔夜傳導',[1],'前一個美股交易日兩個指數同向，觀察亞洲是否跟隨。','費半、標普當日漲跌，只用在亞洲下一盤','下一盤開盤沒有跟著美股方向走。','美國休市、在地消息或開高走低都可能中斷傳導。'],
    ['資金',[5,20],'美元轉弱又有資金流入的跡象，股市可能受惠。','美元指數與美元兌台幣 20 日同跌看漲，同升看跌。台股另需外資 5 日淨額同意','匯率未延續，或台股外資合計不再同向。','匯率也會受央行操作與企業避險影響。']
  ].map(([name,horizons,logic,metric,refute,pitfall],i)=>({name,horizons,logic,metric,refute,pitfall,markets:i===6?asia:markets.map(m=>m[0])}))
}
function freeze(x){ if(x && typeof x==='object'){ Object.values(x).forEach(freeze); Object.freeze(x) } return x }
export const versions=freeze({[v1.version]:v1})
export const rule=versions['1.0.0']
export function tradingAge(iso,now,holidays=[]){
  const start=Date.parse(iso)+8*3600000, stop=now+8*3600000
  let hours=0
  for(let t=start;t<stop;){
    const end=Math.min(stop,(Math.floor(t/86400000)+1)*86400000), d=new Date(t)
    if(d.getUTCDay()%6 && !holidays.includes(d.toISOString().slice(0,10))) hours+=(end-t)/3600000
    if(hours>30) break
    t=end
  }
  return hours
}
