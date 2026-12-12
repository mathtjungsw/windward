import {test} from 'node:test';
import assert from 'node:assert/strict';
import {permit,byName,period,summarizeUsage} from './data.mjs';
import {metCard,euCard} from './heritage.mjs';
import {query,portsSummary} from './queries.mjs';
import {PORTS} from './registry.mjs';

test('read boundaries and ambiguous names',async()=>{
 for(const p of ['','gameV2','gameV2/privateSaves','gameV2/privateSaves/example','gameV2/privateSaves/example/session','gameV2/privateSaves/../data','gameV2/real/chat','gameV2/operations'])assert.equal(permit(p),false);
 assert.equal(permit('gameV2/privateSaves/abc/data'),true);
 assert.equal(permit('gameV2/real/rankings',{orderBy:'name',equalTo:'선장',limitToFirst:3}),false);
 await assert.rejects(byName('검증',async()=>({a:{},b:{}})),/여러 명/);
});
test('active visits, duplicates and archived ports',()=>{
 const rows=Array.from({length:94},(_,id)=>({id:String(id)}));
 assert.deepEqual(portsSummary([...rows.map(r=>r.id),'old','0'],rows),{visited:94,excluded:1,total:94,duplicate:1});
 assert.throws(()=>PORTS(null));
});
test('telemetry: a repeat click is not a new user',()=>{
 const s=summarizeUsage({day:{'m-zoom':{shown:2,clicked:10,completed:1}}},'m','zoom',{day:{a:{b:{events:'m-001:1,10,1'}},c:{d:{events:'m-001:1,0,0'}}}},['x','zoom']);
 assert.equal(s.unique.percent,50);assert.equal(s.events[0].clicked,10);
 assert.equal(period(1,Date.parse('2026-12-11T15:01Z'))[0],'2026-12-12');
});
test('redacted answers, stale rankings, missing periods',async()=>{
 const rank={name:'검증',visited:2,saveRevision:5};
 const table={'gameV2/real/rankings':{example:rank},'gameV2/real/rankings/example':rank,
  'gameV2/privateSaves/example/data':JSON.stringify({visited:['lisbon','retired'],money:2999999,session:'sensitive',inland:{},email:'internal'}),
  'gameV2/privateSaves/example/revision':5,'gameV2/privateSaves/example/schemaVersion':22,'gameV2/harborRegistry':{},releaseStatus:{version:'fixture'}};
 const get=async(path,q)=>{assert.ok(permit(path,q));return table[path]};
 const p={name:'검증',metric:'visited'};
 const result=await query('compare_ranking',p,get);
 assert.equal(result.expected,1);assert.equal(result.published,2);assert.match(result.result,/과거/);
 const other=await query('collection_gaps',{...p,kind:'ports'},get);
 assert.doesNotMatch(JSON.stringify(other),/sensitive|internal|2999999|example|retired|latitude|longitude/);
 const report=await query('economy_report',{days:7,name:'검증'},get);assert.equal(report.current.missing.length,7);assert.equal(report.current.report,null);
});
test('museum rights are checked independently of metadata',()=>{
 assert.equal(metCard({objectID:1,primaryImage:'https://test.invalid/1',isPublicDomain:false}).image,null);
 assert.equal(metCard({objectID:1,primaryImage:'javascript:no',isPublicDomain:true}).image,null);
 assert.match(euCard({id:'/abc/def'}).decision,/보류/);
});
