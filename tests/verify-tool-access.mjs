// 在 tests 下建立拋棄式副本，逐次從未修改的頁面起算。只執行合成 VM 測試。
import { readFileSync, writeFileSync, mkdtempSync, mkdirSync, copyFileSync, unlinkSync, rmdirSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const here=dirname(fileURLToPath(import.meta.url));
const original=join(here,'..','index.html');
const bytes=readFileSync(original);
const page=bytes.toString('utf8');
const runner='tool-access.cases.mjs';
const dependencies=[runner,'tool-access.fixture.mjs'];
// 每個變體要在指定的行為斷言失敗，單純載入失敗、逾時或語法錯誤都不算。
const mutations=[
  ['staff-case','2.3 defaults STAFF',
    'module: "case", roles: CASE_ROLES }','module: "case", roles: [...CASE_ROLES,"STAFF"] }'],
  ['personal-land','2.3 individual access STAFF',
    'item.module === "hgStudio" || item.module === "land"',
    'item.module === "hgStudio" || (item.module === "land" && own !== true)'],
  ['employee-switch','2.3 closures and fixed employee OPS',
    'own === false && item.module !== "employee"','own === false'],
  ['chair-settings','2.3 chair can use tools and view business records but cannot edit tool settings',
    'if (!allowed27()) throw new Error(', 'if (allowed27()) throw new Error('],
  ['logout','2.3 logout clears grants, custom cards and subscriptions before reload',
    /clearStudioBinding\(\);(?=\s+lockBankFrame\(\);\s+try \{ await signOut\(auth\);)/g,'void 0;']
];

function run(label,source,target){
  const tmp=mkdtempSync(join(here,'.d2-copy-')),suite=join(tmp,'tests'),file=join(tmp,'index.html');
  assert.equal(dirname(tmp),here);
  try {
    mkdirSync(suite);
    copyFileSync(original,file);
    assert.ok(readFileSync(file).equals(bytes));
    if (target) writeFileSync(file,source);
    for(const name of dependencies)copyFileSync(join(here,name),join(suite,name));
    const args=['--test','--test-reporter=tap'];
    if(target)args.push('--test-name-pattern=^'+target.replaceAll('.','\\.')+'$');
    const p=spawnSync(process.execPath,[...args,'tests/'+runner],{
      cwd:tmp,encoding:'utf8',windowsHide:true,timeout:12000,
      env:{...process.env,TMP:tmp,TEMP:tmp,TMPDIR:tmp,NODE_DISABLE_COLORS:'1'}
    });
    const text=p.stdout+'\n'+p.stderr;
    const failed=[...text.matchAll(/^not ok \d+ - (.+)$/gm)].map(m=>m[1].trim());
    assert(!p.error && !p.signal && !/(?:Syntax|Reference|Type)Error|ERR_MODULE_NOT_FOUND/.test(text),label+' runtime');
    if(target){
      assert.equal(p.status,1,label);
      assert.deepEqual(failed,[target],label);
      assert.ok(text.includes('ERR_ASSERTION'),label);
    }else{
      assert.equal(p.status,0,'control');
      assert.deepEqual(failed,[]);
      assert.ok(/^# pass 29\s*$/m.test(text)&&/^# fail 0\s*$/m.test(text),'control coverage');
    }
    console.log(label,target?'1 expected assertion failure':'29 passed');
  } finally {
    for(const f of [...dependencies.map(n=>join(suite,n)),file]) if(existsSync(f))unlinkSync(f);
    if(existsSync(suite))rmdirSync(suite);
    rmdirSync(tmp);
    assert(!existsSync(tmp));
  }
}
run('control',page);
for(const [label,target,anchor,replacement] of mutations){
  const count=typeof anchor==='string'?page.split(anchor).length-1:[...page.matchAll(anchor)].length;
  assert.equal(count,1,label+' source anchor');
  const source=page.replace(anchor,replacement);
  assert.ok(source!==page);
  run(label,source,target);
}
assert(readFileSync(original).equals(bytes));
console.log('5/5 mutations caught, 6/6 temporary trees removed, original unchanged');
