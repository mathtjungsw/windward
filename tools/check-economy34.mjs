// Emulator-only multi-location contract and reporting checks.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {initialState} from '../dist/engine.js';
import {createTradeContract,moveTradeContract,contractWrites} from '../dist/trade-contracts.js';
import {weekAt} from '../dist/weekly34.js';
import {economyDate} from '../dist/economy34.js';
const ns='demo-economy34',base='http://127.0.0.1:'+Number(process.env.WINDWARD_TEST_34_PORT||9000)+'/',stamp={'.sv':'timestamp'};
function token(uid){
 const enc=v=>Buffer.from(JSON.stringify(v)).toString('base64url'),t=Math.floor(Date.now()/1000);
 const service=uid==='windward-scheduled-operations';
 return enc({alg:'none',typ:'JWT'})+'.'+enc({aud:ns,iss:'https://securetoken.google.com/'+ns,sub:uid,user_id:uid,iat:t,exp:t+3600,firebase:{sign_in_provider:service?'custom':'google.com',identities:{}},windwardOperations:service})+'.';
}
async function req(uid,path,method='GET',body,status=200,filters={}){
 const url=new URL((path.startsWith('.')?path:'gameV2'+(path?'/'+path:''))+'.json',base);
 url.searchParams.set('ns',ns);
 if(uid)url.searchParams.set('auth',token(uid));
 for(const [k,v] of Object.entries(filters))url.searchParams.set(k,JSON.stringify(v));
 const res=await fetch(url,{method,headers:{'Content-Type':'application/json',...(!uid?{Authorization:'Bearer owner'}:{})},body:JSON.stringify(body)});
 const val=await res.json();
 if(status)assert.equal(res.status,status,uid+' '+method+' '+path+' '+JSON.stringify(val).slice(0,220));
 return status?val:res.status;
}
await req(null,'.settings/rules','PUT',JSON.parse(fs.readFileSync(new URL('../firebase.database.rules.json',import.meta.url))));
const players=['a','b','c'],now=Date.now(),snapshot={accounts:{},privateSaves:{},config:{minSchema:23}};
for(const id of players){
 const game=initialState();game.money=250000;if(id!=='a')game.cargo.wine={qty:10,cost:20};
 snapshot.accounts[id]={name:id,updatedAt:now};
 snapshot.privateSaves[id]={data:JSON.stringify(game),noviceGraduated:true,operationSequence:0,defenseSeq:0,schemaVersion:23,leaseUntil:now+90000,updatedAt:now,session:'session-'+id,revision:1};
}
await req(null,'','PUT',snapshot);
async function build(uid,id,action,qty=0,target=''){
 const save=await req(uid,'privateSaves/'+uid),game=JSON.parse(save.data);
 const before=action==='create'?null:await req(uid,'tradeContracts/'+id);
 const context={uid,name:uid,now:Date.now(),slot:0,action,qty};
 const next=before?moveTradeContract(game,before,context):createTradeContract(game,{...context,target,port:'lisbon',good:'wine',qty:10,price:100,hours:6,partial:true});
 const seq=save.operationSequence+1,op=save.session+':'+seq;
 const write={...save,updatedAt:stamp,leaseUntil:Date.now()+90000,data:JSON.stringify(game),revision:save.revision+1,operationSequence:seq,lastOperation:{id:op,kind:'personal',key:uid,sequence:seq,sharedRevision:seq,contract:id,blessingStart:0}};
 const shared={revision:seq,content:{_version:1},updatedAt:stamp,lastOperation:{id:op,uid,sequence:seq,saveRevision:write.revision}};
 return {...contractWrites(id,before,next,uid,stamp),['privateSaves/'+uid]:write,['shared/personal/'+uid]:shared};
}
const id='public-contract-0001';
await req('a','','PATCH',await build('a',id,'create'));
await req('b','tradeOffers','GET',undefined,200,{orderBy:'until',limitToFirst:20});
await req('b','tradeOffers','GET',undefined,401);
const writes=await Promise.all(['b','c'].map(uid=>build(uid,id,'accept')));
const codes=await Promise.all(writes.map((body,i)=>req(['b','c'][i],'','PATCH',body,0)));
assert.deepEqual([...codes].sort(),[200,401]);
const carrier=['b','c'][codes.indexOf(200)],deliver=await build(carrier,id,'deliver',4);
const bad=structuredClone(deliver);bad['tradeContracts/'+id].escrow+=1;await req(carrier,'','PATCH',bad,401);
await req(carrier,'','PATCH',deliver);await req(carrier,'','PATCH',deliver,401);
await req('a','','PATCH',await build('a',id,'collect',1));
await req(carrier,'','PATCH',await build(carrier,id,'deliver',6));
await req('a','','PATCH',await build('a',id,'collect',9));
assert.equal((await req('a','tradeSlots/a')),null);
assert.equal((await req(carrier,'tradeSlots/'+carrier)),null);
const privateId='private-contract-0002';
await req('a','','PATCH',await build('a',privateId,'create',0,'b'));
await req('c','tradeContracts/'+privateId,'GET',undefined,401);
await req('b','','PATCH',await build('b',privateId,'decline'));
await req('a','','PATCH',await build('a',privateId,'refund'));
const week=weekAt(Date.now()),path='real/weeklyLogs/'+week+'/a',save=await req('a','privateSaves/a');
const row={name:'a',at:stamp,revision:save.revision,mask:43,trade:100,growth:0,area:4,finds:1,goods:1,distance:160,investment:0,achieved:{trade:now}};
await req('b',path,'PUT',row,401);
await req('a',path,'PUT',row);
await req('a','real/weeklyLogs/'+(week-1)+'/a','PUT',row,401);
await req('a',path,'PUT',row,401);
const stats='operations/economyDaily/'+economyDate(now)+'/a',report={first:now,last:now,opening:100,closing:200,active:0,revision:save.revision,at:stamp,flows:{market:{input:100,count:1}}};
await req('a',stats,'PUT',report);await req('a',stats,'GET',undefined,401);await req('b',stats,'GET',undefined,401);
const operator='windward-scheduled-operations';
await req(operator,stats);await req(operator,'real/weeklyLogs/'+week);
const result={['weeklyHall/'+week]:{week,at:stamp},['weeklyAwards/a/'+week]:{name:'테스트',week,at:stamp}};
await req('a','real','PATCH',result,401);await req(operator,'real','PATCH',result);await req(operator,'real','PATCH',result,401);
await req('b','real/weeklyAwards/a','GET',undefined,200,{orderBy:'$key',limitToLast:6});
console.log('PASS: guarded contract escrow, simultaneous acceptance, partial delivery, receipts, private invitation, weekly and private reports.');
