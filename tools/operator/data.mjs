// Operator-only: never bundle this module, Firebase credentials or caches into dist.
import {createRequire} from 'node:module';
import {join} from 'node:path';
import {readdirSync,existsSync} from 'node:fs';
const require=createRequire(import.meta.url);
const origin='https://windward-voyage-default-rtdb.asia-southeast1.firebasedatabase.app/';
const cache=new Map();
export const dayAt=ms=>new Date(ms+32400000).toISOString().slice(0,10);
export const period=(length,end=Date.now())=>Array.from({length},(_,i)=>dayAt(end-86400000*(length-i-1)));
export const uidPattern=/^[\w-]{1,128}$/;
const fixed=new Set(['releaseStatus','gameV2/config/minSchema','gameV2/harborRegistry','gameV2/real/overallRanking/public/updatedAt']);
export function permit(path,q={}){
 const keys=Object.keys(q).sort().join(',');
 if(!keys)return fixed.has(path)||/^gameV2\/real\/(?:rankings|collections|portRankings)\/[\w-]{1,128}$/.test(path)
  ||/^gameV2\/privateSaves\/[\w-]{1,128}\/(?:schemaVersion|updatedAt|revision|data)$/.test(path)
  ||/^gameV2\/operations\/economyDaily\/20\d\d-\d\d-\d\d\/[\w-]{1,128}$/.test(path)
  ||/^gameV2\/operations\/(?:uiUsageDaily|economyDaily|uiUsage)\/20\d\d-\d\d-\d\d$/.test(path);
 if(path==='gameV2/real/rankings')return keys==='equalTo,limitToFirst,orderBy'&&q.orderBy==='name'&&typeof q.equalTo==='string'&&q.equalTo.length<=40&&q.limitToFirst===2;
 if(path==='gameV2/real/suggestions/posts')return ['limitToLast,orderBy','endAt,limitToLast,orderBy'].includes(keys)&&q.orderBy==='$key'&&q.limitToLast===21&&(!('endAt' in q)||/^[\w-]{12,32}$/.test(q.endAt));
 return false;
}
let auth;
export async function readAccess(){
 if(process.env.WINDWARD_READ_TOKEN)return process.env.WINDWARD_READ_TOKEN;
 if(!auth){
  let lib=process.env.WINDWARD_FIREBASE_TOOLS;
  if(!lib&&process.env.LOCALAPPDATA){
   const dir=join(process.env.LOCALAPPDATA,'npm-cache','_npx');
   if(existsSync(dir))lib=readdirSync(dir).map(key=>join(dir,key,'node_modules','firebase-tools')).find(p=>existsSync(join(p,'lib','auth.js')));
  }
  if(!lib)throw Error('인증된 Firebase CLI 경로를 확인하세요.');
  auth=require(join(lib,'lib','auth.js'));
 }
 const user=auth.getGlobalDefaultAccount();if(!user)throw Error('Firebase 운영자 인증이 필요합니다.');
 return (await auth.getAccessToken(user.tokens.refresh_token,user.tokens.scopes)).access_token;
}
export async function read(path,q={},fresh=false){
 if(!permit(path,q))throw Error('허용되지 않은 조회입니다.');
 const url=new URL(path+'.json',origin);for(const [k,v] of Object.entries(q))url.searchParams.set(k,JSON.stringify(v));
 const key=url.href,prior=cache.get(key);
 if(!fresh&&prior&&prior.expires>Date.now())return prior.value;
 const value=(async()=>{
  const res=await fetch(url,{method:'GET',headers:{Authorization:'Bearer '+await readAccess()},redirect:'error',signal:AbortSignal.timeout(15000)});
  if(!res.ok)throw Error('Firebase 조회 실패 '+res.status);
  return res.json();
 })();
 const sensitive=path.includes('/privateSaves/')||path.includes('/uiUsage/');
 if(!sensitive){
  if(cache.size>=100)cache.delete(cache.keys().next().value);
  cache.set(key,{value,expires:Date.now()+30000});
 }
 try{return await value}catch(e){cache.delete(key);throw e}
}
export async function byName(name,get=read){
 const list=await get('gameV2/real/rankings',{orderBy:'name',equalTo:name.normalize('NFKC').trim(),limitToFirst:2});
 const ids=Object.keys(list||{});
 if(ids.length!==1||!uidPattern.test(ids[0]))throw Error(ids.length?'동일 이름이 여러 명입니다. 공개 선장 목록을 확인하세요.':'일치하는 공개 선장 없음');
 return {id:ids[0],rank:list[ids[0]]};
}
export async function daysOf(kind,days,id,get=read){
 const entries={};
 for(let start=0;start<days.length;start+=3)await Promise.all(days.slice(start,start+3).map(async day=>{
  const row=await get('gameV2/operations/'+kind+'/'+day+(id?'/'+id:''));
  if(row)entries[day]=id?{[id]:row}:row;
 }));
 return entries;
}
export function summarizeUsage(daily,device,button,raw={},names=[]){
 const out=new Map(),counted=new Set(),complete=new Set(),seen=new Set();
 const wanted=id=>id[0]===device&&(!button||id.slice(2)===button);
 for(const row of Object.values(daily))for(const [id,c] of Object.entries(row)){
  if(!wanted(id))continue;
  const b=out.get(id)||{id:id.slice(2),shown:0,clicked:0,completed:0};
  for(const key of ['shown','clicked','completed'])b[key]+=c[key]||0;
  out.set(id,b);
 }
 if(button)for(const day of Object.values(raw))for(const [uid,batches] of Object.entries(day))for(const batch of Object.values(batches))
  for(const event of String(batch.events||'').split(';')){
   const m=/^([mp])-(\d{3}):(\d+),(\d+),(\d+)$/.exec(event);if(!m||m[1]!==device||names[+m[2]]!==button)continue;
   if(+m[3])seen.add(uid);if(+m[4])counted.add(uid);if(+m[5])complete.add(uid);
  }
 const unique=seen.size?{shown:seen.size,clickedAmongShown:[...seen].filter(x=>counted.has(x)).length,completedAmongShown:[...seen].filter(x=>complete.has(x)).length}:null;
 if(unique)unique.percent=Math.round(1000*unique.clickedAmongShown/unique.shown)/10;
 return {days:Object.keys(daily).sort(),events:[...out.values()].sort((a,b)=>b.clicked-a.clicked).slice(0,30),unique};
}
export async function releaseHealth(get=read){
 const [status,front,run]=await Promise.all([
  get('releaseStatus'),fetch('https://mathtjungsw.github.io/windward/?verify='+Date.now(),{signal:AbortSignal.timeout(10000)}).then(r=>r.ok?r.text():null).catch(()=>null),
  fetch('https://api.github.com/repos/mathtjungsw/windward/actions/workflows/pages.yml/runs?branch=main&per_page=1',{signal:AbortSignal.timeout(10000)}).then(r=>r.ok?r.json():null).catch(()=>null)
 ]);
 const job=run?.workflow_runs?.[0],version=front?.match(/app\.js\?v=([\w.-]+)/)?.[1];
 return {server:status?.version,maintenance:status?.maintenance,front:version??(front?.includes('업데이트를 위해 서버를 잠시 닫습니다')?'점검':null),
  github:job?{commit:job.head_sha,build:job.id,result:job.conclusion||job.status}:null,
  matchingOpenVersion:!!version&&version===status?.version&&status?.maintenance===false};
}
