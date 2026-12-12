import {PORT_BY_ID} from './data.js?v=2026.12.13-voyage';

export const WEEK_MS=604800000;
export const weekAt=now=>Math.floor((now+291600000)/WEEK_MS);
export const weekStart=week=>week*WEEK_MS-291600000;
export const WEEKLY_FIELDS={growth:['성장','단계'],trade:['교역 이익',' D'],area:['새로 밝힌 면적',' km²'],finds:['도감 수집','종'],investment:['항구 순투자',' D'],distance:['최장 항로','해리'],goods:['거래 상품 다양성','종']};
const routes=[
 ['africa','아프리카 연안 잇기','laspalmas dakar accra luanda walvisbay cape maputo zanzibar aden'],
 ['asia','계절풍 항로 잇기','aden muscat goa colombo chennai malacca batavia manila macau'],
 ['atlantic','대서양 건너기','london bordeaux porto lisbon funchal laspalmas ribeiragrande recife rio'],
 ['islands','태평양의 섬들','sydney hobart auckland suva apia papeete hangaroa callao puertoayora']
];
export const edgeKey=(a,b)=>[a,b].sort().join('|');
export function weeklyProject(week){
 const [id,name,chain]=routes[week%routes.length];
 const ports=chain.split(' ');
 return {id,name,edges:ports.slice(1).map((p,i)=>edgeKey(ports[i],p))};
}
export function projectStatus(rows){
 // Find a maximum matching so three participants can each be credited for a different leg.
 const contributors=Object.keys(rows).filter(id=>rows[id]?.mask>0).sort(),assigned=new Map();
 function assign(id,seen){
  for(let i=0;i<8;i++){
   if(!(rows[id].mask&(1<<i))||seen.has(i))continue;
   seen.add(i);
   if(!assigned.has(i)||assign(assigned.get(i),seen)){assigned.set(i,id);return true;}
  }
  return false;
 }
 const mask=contributors.reduce((bits,id)=>bits|rows[id].mask,0);
 for(const id of contributors)assign(id,new Set());
 return {complete:mask===255&&assigned.size>=3,mask,legs:mask.toString(2).split('1').length-1,contributors,distinct:assigned.size};
}
export function projectLabels(week,rows,known){
 const status=projectStatus(rows),seen=new Set(known),project=weeklyProject(week);
 const labels=project.edges.map((edge,i)=>{
  const [a,b]=edge.split('|');
  return {done:!!(status.mask&(1<<i)),text:seen.has(a)&&seen.has(b)?PORT_BY_ID[a].name+' ↔ '+PORT_BY_ID[b].name:'미발견 항구가 포함된 구간'};
 });
 return {...project,...status,labels};
}
export function rankWeek(rows,metric){
 if(!Object.hasOwn(WEEKLY_FIELDS,metric))return [];
 const entries=Object.entries(rows).filter(([,r])=>r?.name&&Number.isFinite(r[metric])&&r[metric]>0)
  .map(([uid,r])=>({uid,name:r.name,score:r[metric],at:r.achieved?.[metric]||r.at||0}))
  .sort((a,b)=>b.score-a.score||a.at-b.at||a.uid.localeCompare(b.uid));
 let rank=0;
 return entries.map((r,i)=>({...r,rank:rank=i&&entries[i-1].score===r.score?rank:i+1}));
}
export function closeWeek(week,rows,now){
 if(!Number.isInteger(week)||now<weekStart(week+1)+900000)throw Error('주간 집계 대기 중');
 const status=projectStatus(rows),project=weeklyProject(week),top={},awards={};
 for(const metric of Object.keys(WEEKLY_FIELDS))top[metric]=rankWeek(rows,metric).slice(0,5);
 if(status.complete)for(const uid of status.contributors)awards[uid]={name:project.name+' 기념 해도',week,project:project.id,at:now};
 return {hall:{week,at:now,top,project:project.id,complete:status.complete},awards};
}
