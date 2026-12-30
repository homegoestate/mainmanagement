import {execFileSync} from 'node:child_process'
import {resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
// 每次競爭失敗都取得遠端完整快照，在新的 HEAD 上重新讀取帳本、重算。
export async function commitRefresh({git,refresh,wait}){
  const path='stock-learn/data/'
  for(let n=1;n<=3;n++){
    await refresh()
    git('add','--',path)
    const staged=git('diff','--cached','--name-only','-z').split('\0').filter(Boolean)
    if(!staged.length)return {attempt:n,changed:false}
    if(staged.some(name=>!name.startsWith(path)))throw Error('資料目錄外有待提交檔案')
    git('commit','-m','stock-learn: public prices and appended records','--',path)
    try{
      git('push','origin','HEAD:main')
      return {attempt:n,changed:true}
    }catch{
      if(n===3)throw Error('三次推送均失敗，保留遠端內容')
      await wait()
      git('fetch','origin','main')
      git('switch','--detach','FETCH_HEAD')
    }
  }
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const phase=process.env.PHASE
  if(process.env.GITHUB_ACTIONS!=='true'||process.env.GITHUB_REF!=='refs/heads/main'||!['judge','settle'].includes(phase))throw Error('只允許 main 排程或手動工作流程')
  await commitRefresh({
    git:(...args)=>execFileSync('git',args,{encoding:'utf8'}),
    refresh:()=>{
      execFileSync(process.execPath,['--test','--test-timeout=55000','--test-concurrency=1','tests/stock-learn.test.mjs'],{stdio:'inherit'})
      execFileSync(process.execPath,['tools/refresh_stock_learn.mjs','--phase',phase],{stdio:'inherit'})
    },
    wait:()=>new Promise(done=>setTimeout(done,8000))
  })
}
