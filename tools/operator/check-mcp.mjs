import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
const server=f=>fileURLToPath(new URL(f,import.meta.url));
const base=process.env.WINDWARD_QA_ORIGIN||'http://127.0.0.1:4283';
assert.match(base,/^http:\/\/127\.0\.0\.1:\d+$/);
async function check(args,run){
 const c=new Client({name:'windward-release-qa',version:'1.0.0'});
 const t=new StdioClientTransport({command:process.execPath,args,env:{...process.env}});
 try{
  await c.connect(t);const list=await c.listTools();
  console.log(args[0].split(/[\\/]/).pop(),list.tools.length);
  const call=async(name,p={})=>{
   const r=await c.callTool({name,arguments:p});
   if(r.isError)throw Error(name+' failed '+r.content[0].text.slice(0,220));
   return r.content[0].text;
  };
  await run(call,list.tools);
 }finally{await c.close()}
}
if(!process.argv.includes('--browsers'))await check([server('server.mjs')],async(call,list)=>{
 assert.equal(list.length,10);assert.ok(list.every(t=>t.annotations.readOnlyHint===true));
 const health=JSON.parse(await call('release_health',{fresh:true})).data;
 console.log(health);
 if(process.argv.includes('--online')){
  const item=JSON.parse(await call('heritage_record',{provider:'met',id:'436535'})).data;
  assert.ok(item.source);console.log('Met',item.id,item.decision);
 }
});
if(process.argv.includes('--browsers')){
 await check([server('node_modules/@playwright/mcp/cli.js'),'--headless','--isolated','--browser','chrome','--allowed-origins',base],async call=>{
  const view=await call('browser_navigate',{url:base+'/__qa/crew'});assert.ok(view.includes(base));
  const shot=await call('browser_snapshot');assert.match(shot,/항해|바람의 항로/);
  console.log('Playwright local game verified');
 });
 await check([server('node_modules/chrome-devtools-mcp/out/Default/gen/src/bin/chrome-devtools-mcp.js'),'--headless','--isolated','--no-performance-crux','--no-usage-statistics'],async call=>{
  const pages=await call('list_pages');
  const pageId=Number(pages.match(/(\d+):\s*about:blank/)?.[1]||1);
  await call('navigate_page',{pageId,type:'url',url:base+'/__qa/crew'});
  assert.ok((await call('list_pages')).includes(base));
  const result=await call('performance_start_trace',{pageId,reload:true,autoStop:true});
  assert.ok(result.length>120);console.log('DevTools trace verified');
 });
}
