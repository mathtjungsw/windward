import {chromium} from './operator/node_modules/playwright-core/index.mjs';
import {spawn} from 'node:child_process';
import assert from 'node:assert/strict';
const server=spawn(process.execPath,['tools/serve.mjs'],{windowsHide:true,env:{...process.env,WINDWARD_PREVIEW_PORT:'4393'}});
await new Promise(r=>server.stdout.once('data',r));
const b=await chromium.launch({channel:'chrome'});
try{
for(const width of [320,360,390,412,1366]){
const p=await b.newPage({viewport:{width,height:800},isMobile:width<600});
p.setDefaultTimeout(5000);
await p.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:4393/')?r.continue():r.abort());
await p.goto('http://127.0.0.1:4393/__qa/inland-album');
await p.waitForTimeout(900);
await p.evaluate(()=>document.querySelector('#help-btn').click());
const input=p.locator('#navigator-help input'),send=p.locator('#navigator-help form button'),out=p.locator('#navigator-help [role=status]');
await input.focus();
const a=await input.boundingBox(),c=await send.boundingBox();
console.log(width,a.width,c.width,c.y-a.y);
assert.ok(a.width>=180&&c.x+c.width<=width&&c.height>=44);
await input.fill('정향 어디서 사?');
await input.dispatchEvent('compositionstart');
await input.press('Enter');
assert.equal(await out.innerText(),'');
await input.dispatchEvent('compositionend');
await input.press('Enter');
await p.waitForFunction(()=>document.querySelector('#navigator-help [role=status]').textContent.length>0);
await input.fill('가'.repeat(120));
await send.click();
assert.equal((await input.inputValue()).length,120);
await p.close();
}
}finally{await b.close();server.kill()}
