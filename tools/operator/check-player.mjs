import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js';
import {chromium} from 'playwright-core';
import {spawn} from 'node:child_process';
import assert from 'node:assert/strict';
const c=new Client({name:'player-test',version:'1'});
await c.connect(new StdioClientTransport({command:process.execPath,args:['tools/operator/player.mjs']}));
try{
 assert.deepEqual((await c.listTools()).tools.map(t=>t.name),['ask_game']);
 const r=await c.callTool({name:'ask_game',arguments:{question:'피라미드 위치'}});
 assert.match(r.content[0].text,/피라미드/);console.log('MCP pass');
}finally{await c.close()}
const server=spawn(process.execPath,['tools/serve.mjs'],{windowsHide:true,env:{...process.env,WINDWARD_PREVIEW_PORT:'4391'}});
try{
 await new Promise((res,rej)=>{server.stdout.once('data',res);server.once('exit',rej)});
 const b=await chromium.launch({channel:'chrome'});
 try{
 for(const width of [360,1366]){
 const p=await b.newPage({viewport:{width,height:800}}),errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:4391/')?r.continue():r.abort());
 await p.goto('http://127.0.0.1:4391/__qa/inland-album');
 await p.locator('#help-btn').click({timeout:12000});
 await p.getByText('피라미드 위치',{exact:true}).click();
 assert.ok(await p.locator('#navigator-help').getByText('지도에서 보기').isVisible());
 assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 await p.locator('#navigator-help').getByText('지도에서 보기').click();
 await p.locator('#discovery-study-pin').waitFor({state:'attached',timeout:6000});
 assert.deepEqual(errors,[]);console.log(width,'map ok');await p.close();
 }
 }finally{await b.close()}
}finally{server.kill()}
