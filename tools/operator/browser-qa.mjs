import {chromium} from 'playwright-core';
import {mkdir,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
const output=new URL('../../.qa/voyage-release/',import.meta.url);
await mkdir(output,{recursive:true});
const perf=process.argv.includes('--perf'),base=Number(process.env.WINDWARD_QA_PORT||4283);
async function test(port,width,height){
 const chrome=await chromium.launch({channel:'chrome',headless:true,args:['--disable-backgrounding-occluded-windows','--disable-renderer-backgrounding']});
 try{
 const url='http://127.0.0.1:'+port;
 const context=await chrome.newContext({viewport:{width,height},hasTouch:width<600,isMobile:width<600,locale:'ko-KR',serviceWorkers:'block'});
 const page=await context.newPage(),errors=[],remote=new Set();
 await context.route('**/*',async route=>{
  const target=new URL(route.request().url());
  if(target.origin===url&&target.pathname==='/__qa/inland-album'){
   const response=await route.fetch();
   const body=(await response.text()).replace('window.windwardInlandQA={',`account.sdk={ref:(_db,p)=>p,get:async()=>({val:()=>null,forEach:()=>{},exists:()=>false}),query:r=>r,orderByKey:()=>0,orderByChild:()=>0,limitToFirst:()=>20,limitToLast:()=>20,startAfter:()=>0,startAt:()=>0,onValue:()=>()=>{},serverTimestamp:()=>Date.now()};window.windwardInlandQA={`);
   return route.fulfill({response,body});
  }
  if(target.origin===url||['data:','blob:'].includes(target.protocol))return route.continue();
  remote.add(target.hostname);return route.abort();
 });
 page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(90000);
 const cdp=await context.newCDPSession(page);
 await cdp.send('Performance.enable');
 const metric=async()=>Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(m=>[m.name,m.value]));
 const screen=async label=>page.screenshot({path:fileURLToPath(new URL(width+'-'+label+'.png',output))});
 await page.goto(url+(perf?'/__qa/wrap':'/__qa/inland-album'),{waitUntil:'domcontentloaded'});
 await page.waitForSelector('.chart',{state:'visible'});await page.waitForTimeout(1300);
 if(perf){
  await page.evaluate(()=>document.getElementById('manual-mode').click());
  const trace=[];
  for(let i=0;i<3;i++){
   const before=await metric();
   await page.keyboard.down(i===1?'ArrowLeft':'ArrowRight');
   const sample=await page.evaluate(async()=>{
    const frames=[],tasks=[];
    const observer=new PerformanceObserver(list=>tasks.push(...list.getEntries()));observer.observe({type:'longtask'});
    const start=performance.now();let last=start;
    await new Promise((resolve,reject)=>requestAnimationFrame(function tick(t){
     if(document.hidden)return reject(Error('background tab'));
     if(t>last)frames.push(t-last);
     last=t;if(t-start>=30000)return resolve();requestAnimationFrame(tick);
    }));
    observer.disconnect();frames.sort((a,b)=>a-b);
    return {frames:frames.length,p95:Math.round(frames[Math.floor(frames.length*.95)]*10)/10,long:tasks.length,bytes:performance.getEntriesByType('resource').reduce((n,r)=>n+r.transferSize,0)};
   });
   await page.keyboard.up(i===1?'ArrowLeft':'ArrowRight');
   const after=await metric();sample.renderMs=Math.round(1000*(after.LayoutDuration-before.LayoutDuration+after.RecalcStyleDuration-before.RecalcStyleDuration));
   trace.push(sample);
  }
  const results={port,width,height,trace,median:trace.map(s=>s.p95).sort((a,b)=>a-b)[1],errors,remote:[...remote]};
  await writeFile(new URL('perf-'+port+'.json',output),JSON.stringify(results));console.log(results);return results;
 }
 await screen('initial');
 const rect=await page.evaluate(()=>({vw:innerWidth,width:document.documentElement.scrollWidth,map:document.querySelector('.chart').getBoundingClientRect().height}));
 console.log(width,rect);
 assert.ok(rect.width<=rect.vw+1&&rect.map>220);
 assert.ok(await page.evaluate(()=>!!globalThis.windwardInlandQA));
 for(const id of ['save-status','atlas-btn','chart-landfall']){
  const has=await page.evaluate(id=>{const b=document.getElementById(id);if(!b||b.disabled)return false;b.click();return true},id);
  if(!has)continue;
  await page.waitForTimeout(400);
  await screen(id);
  await page.evaluate(()=>{document.getElementById('close-modal')?.click();document.querySelector('dialog[open]')?.close()});await page.waitForTimeout(200);
 }
 for(const type of ['weekly','contracts']){
  await page.evaluate(detail=>document.dispatchEvent(new CustomEvent('economy34-open',{detail})),type);
  await page.waitForTimeout(350);await screen(type);
  assert.ok(await page.locator(type==='weekly'?'#weekly-standings':'#contracts-list').isVisible(),type+' not visible');
  await page.evaluate(()=>document.getElementById('close-modal')?.click());
 }
 assert.deepEqual(errors,[]);console.log('OK',width,[...remote]);
 }finally{await chrome.close()}
}
if(perf){
 const [a,b]=await Promise.all([test(base+1,390,844),test(base,390,844)]);
 console.log('baseline',a.median,'candidate',b.median,'ms');
 assert.ok(b.median<=a.median*1.10);assert.deepEqual(b.errors,[]);
}else for(const [w,h] of [[360,800],[390,844],[412,915],[1366,768]])await test(base,w,h);
