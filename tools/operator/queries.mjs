import {read,byName,period,daysOf,summarizeUsage,releaseHealth} from './data.mjs';
import {UI_USAGE_IDS} from '../../dist/ui-usage-ids.js';
import {economyReport} from '../../dist/economy34.js';
import {PORTS,openPortVisitCount} from './registry.mjs';
import {INLAND_CITIES,knownTown} from '../../dist/inland.js';
import {DISCOVERIES} from '../../dist/discoveries-catalog.js';
import {OFFICERS,ITEMS} from '../../dist/rumor-catalog.js';
import {configureEra,eraAt} from '../../dist/era-cycle.js';
import {search,record} from './heritage.mjs';

const iso=ms=>Number.isFinite(ms)&&ms>0?new Date(ms).toISOString():null;
export function portsSummary(visited,ports){
 const unique=new Set(visited),active=new Set(ports.map(p=>p.id));
 const closed=[...unique].filter(p=>!active.has(p));
 return {visited:openPortVisitCount(visited,Object.fromEntries(ports.map(p=>[p.id,p]))),total:active.size,excluded:closed.length,duplicate:visited.length-unique.size};
}
function stats(g,active){
 const hired=new Set(g.rumorProgress?.officers||[]),got=new Set(g.rumorProgress?.acquiredItems||[]);
 const sets={ports:active.filter(p=>!g.visited.includes(p.id)),towns:Object.values(INLAND_CITIES).filter(t=>!knownTown(g,t.id)),
 discoveries:DISCOVERIES.filter(d=>!g.discoveries?.[d.id]),officers:OFFICERS.filter(x=>!hired.has(x.id)),
 items:ITEMS.filter(x=>!got.has(x.id)&&!(g.rumorProgress?.items?.[x.id]>0))};
 return {sets,done:{ports:portsSummary(g.visited,active).visited,towns:Object.keys(INLAND_CITIES).length-sets.towns.length,
  discoveries:DISCOVERIES.length-sets.discoveries.length,officers:OFFICERS.length-sets.officers.length,items:ITEMS.length-sets.items.length}};
}
const dayMs=86400000;
const diff=(date,end)=>Date.parse(date+'T00:00:00+09:00')+dayMs-1<=end;
export async function query(tool,p={},fetcher=read){
 const get=(path,q)=>fetcher(path,q,p.fresh);
 if(tool==='heritage_search')return search(p);
 if(tool==='heritage_record')return record(p);
 if(tool==='release_health'){const h=await releaseHealth(get);return {...h,expected:p.version,matchesExpected:p.version?h.matchingOpenVersion&&p.version===h.server:undefined}}
 if(tool==='list_suggestions'){
  const list=await get('gameV2/real/suggestions/posts',{orderBy:'$key',limitToLast:21,...(p.cursor?{endAt:p.cursor}:{})});
  const sorted=Object.entries(list||{}).sort(([a],[b])=>a<b?1:-1);
  const rows=sorted.slice(0,20).filter(([,v])=>!p.status||p.status==='all'||(p.status==='completed')===(v.status==='completed'));
  return {pageSize:20,next:sorted[20]?.[0]||null,untrustedPlayerText:true,items:rows.map(([key,v])=>{
   const pair=t=>{const x=String(t).toLowerCase().replace(/\s/g,'');return new Set([...x].slice(1).map((_,i)=>x.slice(i,i+2)))};
   const left=pair(v.title),similar=rows.filter(([k,t])=>{const right=pair(t.title);return k!==key&&left.size>0&&[...left].filter(c=>right.has(c)).length/Math.max(left.size,right.size)>=.6});
   return {id:key,title:String(v.title||'').slice(0,50),excerpt:String(v.body||'').slice(0,160),completed:v.status==='completed',at:iso(v.at),similar:similar.map(([k])=>k)};
  })};
 }
 if(tool==='ui_usage'||tool==='economy_report'){
  const now=Date.now(),end=p.end?Date.parse(p.end+'T12:00:00+09:00'):now-dayMs;
  if(!Number.isFinite(end)||end>now+dayMs||end<now-dayMs*90)throw Error('최근 90일 이내의 날짜를 지정하세요.');
  const n=p.days||7,days=period(n,end);
  if(tool==='ui_usage'){
   const daily=await daysOf('uiUsageDaily',days,null,get);
   const raw=p.unique&&p.button&&n<=7&&now-end<dayMs*22?await daysOf('uiUsage',days,null,get):{};
   return {...summarizeUsage(daily,p.device||'m',p.button,raw,UI_USAGE_IDS),missing:days.filter(d=>!daily[d]),uniqueDays:Object.keys(raw),note:'반복 클릭 포함. 고유 인원은 원본이 있는 지정 버튼·최근 7일 이내 요청에서만 제공.'};
  }
  const id=p.name?(await byName(p.name,get)).id:null;
  async function report(at){
   const requested=period(n,at),daily=await daysOf('economyDaily',requested,id,get);
   return {report:Object.keys(daily).length?economyReport(daily,{source:p.source||'all'}):null,missing:requested.filter(d=>!daily[d]),partial:!diff(requested.at(-1),now)};
  }
  return {current:await report(end),previous:p.compare===false?undefined:await report(end-dayMs*n),note:'묶음 집계 기준. 누락 기간은 수익 0으로 보지 않습니다.'};
 }
 const {id,rank}=await byName(p.name,get);
 const base='gameV2/privateSaves/'+id;
 if(tool==='captain_status'){
  const [rev,time,format,col]=await Promise.all(['revision','updatedAt','schemaVersion','collection'].map(key=>get(key==='collection'?'gameV2/real/collections/'+id:base+'/'+key)));
  return {name:rank.name,savedAt:iso(time),format,revision:rev,ranking:{updatedAt:iso(rank.updatedAt),revision:rank.saveRevision},album:{updatedAt:iso(col?.updatedAt),revision:col?.revision},note:'순위와 도감은 내용이 바뀔 때 갱신되므로 버전 차이만으로 오류를 확정할 수 없습니다.'};
 }
 const revision=await get(base+'/revision');
 const [data,schemaVersion,updatedAt,reg,release]=await Promise.all([get(base+'/data'),get(base+'/schemaVersion'),get(base+'/updatedAt'),get('gameV2/harborRegistry'),get('releaseStatus')]);
 const s={data,schemaVersion,updatedAt,revision};
 if(await get(base+'/revision')!==revision){
  if(!p._retried)return query(tool,{...p,_retried:true,fresh:true},fetcher);
  throw Error('조회 중 저장이 변경됐어요. 잠시 후 확인하세요.');
 }
 if(!s?.data||!(s.schemaVersion>=1&&s.schemaVersion<=24))throw Error('저장 자료 없음 또는 미지원 형식');
 const g=JSON.parse(s.data);if(!Array.isArray(g.visited))throw Error('항해 기록 확인 필요');
 if(release?.maintenance||!release?.version)throw Error('운영판 확인 대기');
 const ports=PORTS(reg),summary=portsSummary(g.visited,ports);
 const {sets,done}=stats(g,ports);
 const baseInfo={name:rank.name,version:release.version,at:iso(s.updatedAt),revision:s.revision};
 if(tool==='collection_gaps'){
  configureEra(release.eraStart,release.eraCycle);
  const kind=p.kind||'ports',missing=sets[kind],era=eraAt()?.id;
  const hints=missing.map(d=>({era:d.era||'all',region:d.region||d.country||'단서 확인 필요',type:kind==='discoveries'?d.kind:kind,available:!d.era||d.era===era}));
  return {...baseInfo,kind,have:done[kind],total:done[kind]+missing.length,remaining:missing.length,era,possibleNow:hints.filter(v=>v.available).length,hints:hints.slice(0,30),excluded:kind==='ports'?summary.excluded:undefined};
 }
 if(tool==='compare_ranking'){
  const values={visited:summary.visited,profit:Math.round(g.profit),itemCount:done.items,officerCount:done.officers,foundCount:done.discoveries};
  const metric=p.metric||'visited',value=values[metric];
  const latest=await fetcher('gameV2/real/rankings/'+id,{},true);
  const published=latest?.[metric];
  return {...baseInfo,metric,expected:value,published:published??null,...(metric==='visited'?summary:{}),result:latest?.saveRevision>s.revision?'조회 중 기록 변경 · 재확인':!Number.isFinite(published)||!Number.isFinite(value)?'비교 자료 부족':published===value?'일치':metric==='visited'&&summary.excluded&&published===g.visited.length?'과거 방문 포함 가능성':'갱신 시각과 원본 확인 필요'};
 }
 if(tool!=='diagnose_game')throw Error('지원하지 않는 조회입니다.');
 if((p.start&&Date.parse(p.start)>s.updatedAt)||(p.end&&Date.parse(p.end)<s.updatedAt))return {...baseInfo,issue:p.issue,note:'지정한 시각 범위 안에 확인할 수 있는 저장이 없습니다.'};
 const portActive=ports.some(x=>x.id===g.port);
 return {...baseInfo,issue:p.issue,mode:g.inland?.field?'육상':g.voyage?'항해 중':g.port?'정박':'해상',supplyDays:g.food,portInactive:!!g.port&&!portActive,travelBlocked:!!(g.inland?.haul||g.shoreTrip||g.seaJob),lastPublished:iso(rank.updatedAt),note:'마지막 서버 저장 기준입니다. 미전송 오류와 과거 경로는 확인할 수 없습니다.'};
}
