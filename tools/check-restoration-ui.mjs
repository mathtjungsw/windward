import {chromium} from './operator/node_modules/playwright-core/index.mjs';
import {spawn} from 'node:child_process';
import assert from 'node:assert/strict';
const server=spawn(process.execPath,['tools/serve.mjs'],{windowsHide:true,env:{...process.env,WINDWARD_PREVIEW_PORT:'4393'}});
await new Promise(r=>server.stdout.once('data',r));
const b=await chromium.launch({channel:'chrome'});
try{
for(const width of [320,360,390,412,1366]){
const p=await b.newPage({viewport:{width,height:800}});
p.on('pageerror',e=>console.log('error',e.message));
await p.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:4393/')?r.continue():r.abort());
await p.goto('http://127.0.0.1:4393/__qa/inland-album');
await p.waitForTimeout(1100);
await p.evaluate(async()=>{
 const m=async k=>import('/'+k+'.js?v=2026.12.22-bulk');
 const {installLegacy}=await m('legacy20-ui'),{initialState}=await m('engine'),{init}=await m('legacy20'),{OFFICERS}=await m('rumor-catalog'),{DISCOVERIES}=await m('discoveries-catalog'),{PORTS}=await m('data');
 const g=initialState();g.visited=PORTS.map(x=>x.id);g.money=1e7;g.discoveries=Object.fromEntries(DISCOVERIES.map(d=>[d.id,true]));g.rumorProgress={active:'O001',officers:OFFICERS.map(x=>x.id)};
 const s=init(g);s.hq='lisbon';s.branches.lisbon=1;s.company='테스트';s.ports.lisbon=[800];s.invest.lisbon=[100,0,0];s.coins=Object.fromEntries(Array.from({length:36},(_,i)=>[i,1]));
 document.body.insertAdjacentHTML('beforeend','<div id="test" style="padding:10px;background:#fffdf1;position:fixed;z-index:99999;inset:0;overflow:auto;max-width:760px"></div>');

 g.cargo={timber:{qty:2000,cost:4000},porcelain:{qty:1200,cost:2400},copper:{qty:50,cost:100}};
 let r={clay:1200},calls=0;
 window.stats=()=>[calls,g.cargo.timber?.qty||0,g.cargo.porcelain.qty,r.timber,r.clay];
 const run=async fn=>{const result=await fn(g,{},Date.now());calls++;r=Object.values(result.extras)[0];return result};
 const open=installLegacy({account:{ready:true,name:'test',uid:'x',sdk:{get:async()=>({val:()=>r}),ref:()=>0}},game:()=>g,now:Date.now,modal:(title,pre,h)=>document.querySelector('#test').innerHTML=h,run,toast:console.log});
 open(6);
});
p.setDefaultTimeout(4000);
const wood=p.locator('[data-item=timber]'),clay=p.locator('[data-item=porcelain]');
await wood.locator('summary').click();
assert.equal(await wood.locator('input').inputValue(),'50');
await wood.locator('input').fill('1.2');
assert.ok(await wood.locator('.give').isDisabled());
await wood.getByText('최대',{exact:true}).click();
assert.equal(await wood.locator('input').inputValue(),'2000');
assert.ok(await p.locator('#test').evaluate(e=>e.scrollWidth<=e.clientWidth+1));
p.once('dialog',d=>d.dismiss());
await wood.locator('.give').click();
assert.equal((await p.evaluate(()=>stats()))[0],0);
p.on('dialog',d=>d.accept());
await wood.locator('.give').click();
await wood.waitFor({state:'detached'});
await clay.locator('summary').click();
await clay.getByText('최대',{exact:true}).click();
assert.equal(await clay.locator('input').inputValue(),'300');
await clay.locator('.give').click();
await clay.waitFor({state:'detached'});
assert.deepEqual(await p.evaluate(()=>stats()),[2,0,900,2000,1500]);
console.log(width,'passed');
await p.close()
}
}finally{await b.close();server.kill()}
