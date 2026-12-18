// Public rules and handbook only. No operator credentials or private database access.
import {McpServer} from '@modelcontextprotocol/sdk/server/mcp.js';
import {StdioServerTransport} from '@modelcontextprotocol/sdk/server/stdio.js';
import {z} from 'zod';
import {readFile} from 'node:fs/promises';
import {answer} from '../../dist/navigator-help.js';
const manual=JSON.parse(await readFile(new URL('../../dist/guide/search-index.json',import.meta.url)));
const server=new McpServer({name:'windward-player',version:'1.0.0'});
server.registerTool('ask_game',{description:'바람의 항로의 공개 설명과 도감 단서 검색',inputSchema:{question:z.string().trim().min(1).max(120)},annotations:{readOnlyHint:true,openWorldHint:false}},({question})=>{
 const a=answer(question,null,manual);
 return {content:[{type:'text',text:[a.text,...a.actions.map(x=>x.label)].join('\n')}]};
});
await server.connect(new StdioServerTransport());
