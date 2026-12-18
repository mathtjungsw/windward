import {GOODS,PORT_BY_ID} from './data.js?v=2026.12.18-legacy';
import {highestOwnedTier} from './ship-rules.js?v=2026.12.18-legacy';
import {Exploration} from './voyage-core.js?v=2026.12.18-legacy';
import {explorationStats} from './exploration-score.js?v=2026.12.18-legacy';
import {weekAt,weekStart,weeklyProject,edgeKey,WEEKLY_FIELDS} from './weekly34.js?v=2026.12.18-legacy';
import {CANALS} from './projects.js?v=2026.12.18-legacy';

export const ECONOMY_SOURCES={market:'일반 교역',special:'특산품',tax:'세금',toll:'통행료',officer:'부선장 파견',freight:'공동수송',guild:'의뢰',quiz:'퀴즈',contract:'개인 계약',capital:'투자 원금',transfer:'선장 간 이전',other:'기타 보상·비용',unknown:'미분류'};
const DAY=86400000,PERIOD=21600000;
export const economyDate=at=>new Date(at+32400000).toISOString().slice(0,10);
const total=(list,fn)=>list.reduce((n,v)=>n+(Number(fn(v))||0),0);
const decimal=n=>Math.round(n*1000)/1000;
const cost=cargo=>total(Object.values(cargo||{}),v=>v.cost);
const asset=(g,p)=>g.money+(g.battleReserve?.money||0)+cost(g.cargo)+cost(g.inland?.field?.cargo)+total(Object.values(g.inland?.warehouses||{}),cost)+p.capital+p.orders;
const area=game=>explorationStats(new Exploration(game.explored),game.inland).explorationArea;
const found=game=>Object.keys(game.discoveries||{}).length;
const flowBase=()=>({count:0,input:0,output:0,cost:0,profit:0,qty:0,minted:0,sunk:0,transfer:0});
export function economyReport(days,{source='all'}={}){
 const flows={},users=new Map(),dates=Object.keys(days||{}).sort();
 let active=0,delta=0,investedMs=0,latest=0,first=Infinity,samples=0;
 for(const date of dates)for(const [uid,row] of Object.entries(days[date]||{})){
  if(!row?.revision)continue;
  samples++;active+=row.active||0;delta+=row.closing-row.opening;investedMs+=row.investedMs||0;
  latest=Math.max(latest,row.last);first=Math.min(first,row.first);
  const u=users.get(uid)||{begin:date,initial:row.startAssets};u.end=date;u.final=row.endAssets;users.set(uid,u);
  for(const [id,entry] of Object.entries(row.flows||{})){
   if(!Object.hasOwn(ECONOMY_SOURCES,id))continue;
   const obj=flows[id]??=flowBase();
   for(const key of Object.keys(obj))obj[key]+=Number(entry[key])||0;
  }
 }
 const rows=Object.entries(flows),income=total(rows,([,data])=>Math.max(0,data.profit)),assetRows=[...users.values()].filter(u=>u.begin===dates[0]&&u.initial>0).sort((a,b)=>b.initial-a.initial).slice(0,5);
 const paired=assetRows.filter(u=>u.end===dates.at(-1)),capital=total(paired,v=>v.initial);
 const fmt=n=>Math.round(n*100)/100,recorded=total(rows,([,data])=>data.input-data.output);
 const selected=source&&source!=='all'?rows.filter(([id])=>id===source||ECONOMY_SOURCES[id]===source):rows;
 return {from:dates[0],to:dates.at(-1),first:samples?first:null,latest:latest||null,captains:users.size,samples,activeHours:fmt(active/3600000),sampleWarning:active<1800000,
  sources:Object.fromEntries(selected.map(([id,d])=>[id,{...d,name:ECONOMY_SOURCES[id],profit:fmt(d.profit),profitShare:income?fmt(100*Math.max(0,d.profit)/income):null,perActiveHour:active?fmt(d.profit*3600000/active):null}])),
  walletDelta:fmt(delta),unclassifiedDelta:fmt(delta-recorded+(flows.unknown?.input||0)-(flows.unknown?.output||0)),
  minted:total(rows,([,d])=>d.minted),sunk:total(rows,([,d])=>d.sunk),
  trackedTopCount:paired.length,trackedTopGrowthPct:dates.length>1&&capital>0?fmt(100*(total(paired,u=>u.final)/capital-1)):null,
  estimatedPaybackDays:flows.tax?.profit>0&&investedMs>0&&dates.length>1?fmt(investedMs/DAY/flows.tax.profit):null,
  notes:['관측을 시작한 뒤의 확정 저장 기준입니다. 빈 날짜는 미확인입니다.','지갑·화물 원가·관측된 투자와 예치만 포함합니다. 기존 보유 투자, 선박 평가액, 미수익·이동비 배분은 제외될 수 있어요.','시간당 기여액·투자 회수일·상위 5명 자산 변화는 활동 표본에 따른 추정치입니다.']};
}
function counters(){
 return {growth:0,trade:0,area:0,finds:0,investment:0,distance:0,goods:0,mask:0};
}
export function recordLedger(before,g,at,op=null,{elapsed=0,newArea,oldArea,leg}={}){
 const week=weekAt(at),date=economyDate(at),key=op?.key||'',r=op?.result||{},message=String(r.message||''),uid=op?.uid;
 const prev=before.ledger34?.version===1?before.ledger34:null;
 const p=prev?structuredClone(prev):{version:1,capital:0,orders:0,maxStage:highestOwnedTier(before)};
 const start=asset(before,p);
 if(p.week!==week){p.week=week;p.score=counters();p.seen=[];p.achieved={};p.net=0;}
 if(p.date!==date){
  p.date=date;p.day={first:at,last:at,opening:before.money,closing:before.money,active:0,investedMs:0,startAssets:start,endAssets:start,flows:{}};
 }
 const day=p.day,score=p.score,prior={...score},investing=op?.kind==='ports'||key.startsWith('depot-');
 const stake=investing?((op.content.investors?.[uid]||0)-(op.initial.investors?.[uid]||0)):0;
 const balance=g.money-before.money,profit=g.profit-before.profit;
 day.investedMs+=p.capital*Math.max(0,at-day.last);
 day.last=at;day.closing=g.money;day.active=Math.min(DAY,day.active+Math.max(0,Math.min(60000,elapsed,at-day.first)));
 function add(id,cash,realized=cash,qty=0,basis=0,category='game'){
  const f=day.flows[id]??=flowBase();
  f.count++;f.input+=Math.max(cash,0);f.output+=Math.max(-cash,0);
  f.profit=decimal(f.profit+realized);f.cost=decimal(f.cost+Math.max(0,basis));f.qty+=qty;
  if(category==='game'){f.minted+=Math.max(0,cash);f.sunk+=Math.max(0,-cash);}
  if(category==='transfer')f.transfer+=cash;
 }
 p.maxStage=Math.max(p.maxStage,highestOwnedTier(before));
 const peak=highestOwnedTier(g);score.growth+=Math.max(0,peak-p.maxStage);p.maxStage=Math.max(p.maxStage,peak);
 score.finds+=Math.max(0,found(g)-found(before));
 if(newArea!==undefined&&oldArea!==undefined)score.area+=Math.max(0,newArea-oldArea);
 if(leg){
  const index=weeklyProject(week).edges.indexOf(edgeKey(leg.from,leg.to));
  if(index>=0)score.mask|=1<<index;
  score.distance=Math.max(score.distance,Math.round(leg.nm||0));
 }
 const market=r.trade34||r.receipt;
 if(market&&['buy','sell'].includes(market.type)&&Object.hasOwn(GOODS,market.good)){
  const selling=market.type==='sell',cash=(selling?1:-1)*market.amount;
  add(GOODS[market.good].premium?'special':'market',cash,selling?profit:0,market.qty,selling?cash-profit:0);
  if(balance!==cash)add('guild',balance-cash);
  if(!p.seen.includes(market.good))p.seen.push(market.good);
  score.goods=p.seen.length;p.net+=profit;score.trade=Math.round(p.net);
 }else if(r.contractId){
  p.orders=Math.max(0,p.orders+(r.orderChange||0));
  add('contract',balance,r.sold?balance-r.basis:0,r.units||0,r.basis||0,'transfer');
 }else if(stake){
  p.capital=Math.max(0,p.capital+stake);
  score.investment+=stake;
  const loss=stake<0?Math.max(0,-stake-balance):0;
  add('capital',balance,-loss,0,0,'capital');day.flows.capital.sunk+=loss;
 }else if(/공동 수송/.test(message)){
  const basis=Math.max(0,cost(before.cargo)-cost(g.cargo));
  add('freight',balance,balance-basis,r.qty||0,basis);
 }else if(balance){
  if(r.extras&&Object.keys(r.extras).some(path=>path.startsWith('captainMail/')))add('transfer',balance,0,0,0,'transfer');
  else if(/세수|징수 |거래세|세금.*수령/.test(message)||r.receipt?.type==='collector'||investing&&balance>0&&r.total===balance){
   add('tax',balance,balance,0,0,/기본 세수/.test(message)?'game':'transfer');
   if(r.fee)day.flows.tax.sunk+=r.fee;
  }else if(/부선장|가상 교역|위임 교역|파견/.test(message)||before.delegateTrade&&!g.delegateTrade)add('officer',balance);
  else if(/통행료|예약 요금|통행을 시작|운하.*수령/.test(message)||key.startsWith('canal-')&&message.includes('수령했어요'))add('toll',balance,balance,0,0,'transfer');
  else if(/퀴즈|정답/.test(message)||Object.keys(r.extras||{}).some(k=>k.includes('albumQuizDays')))add('quiz',balance);
  else if(/보고 완료|납품|보수|의뢰/.test(message))add('guild',balance);
  else if(/보상|획득|개량|보급|수리/.test(message))add('other',balance);
  else add('unknown',balance,0,0,0,'unknown');
 }
 day.endAssets=asset(g,p);
 for(const k of Object.keys(WEEKLY_FIELDS))if(prior[k]!==score[k])p.achieved[k]=at;
 return p;
}

export function installLedger34({account:a,now,nav,portPoint,planRoute,weeklyChart}){
 const legCache=new Map(),canalCache=new Map(),pending=new Set();
 let legWeek=0,best=0;
 let uid=null,previous=null,previousAt=0,lastPublished='',lastArea=null,lastBucket='',active=false;
 const onInput=()=>{active=true;};
 for(const event of ['pointerdown','keydown'])document.addEventListener(event,onInput,{passive:true});
 async function measure(v){
  if(!v||v.week!==weekAt(now())||!PORT_BY_ID[v.from]||!PORT_BY_ID[v.to]||!nav?.())return;
  const who=a.uid,week=v.week,key=week+'-'+edgeKey(v.from,v.to);
  if(legWeek!==week){legWeek=week;best=0;}
  if(legCache.has(key)){best=Math.max(best,legCache.get(key));return;}
  if(pending.has(key))return;
  pending.add(key);
  try{
   if(!canalCache.has(week)){
    const approved=await Promise.all(CANALS.map(async c=>{
     const t=(await a.sdk.get(a.sdk.ref(a.db,'gameV2/shared/projects/'+c.id+'/content/readyAt'))).val();
     return t>0&&t<=weekStart(week)?c:null;
    }));
    canalCache.set(week,approved.filter(Boolean));
   }
   const p=id=>portPoint?.(PORT_BY_ID[id])||[PORT_BY_ID[id].lon,PORT_BY_ID[id].lat];
   const [first,last]=edgeKey(v.from,v.to).split('|');
   const args=[p(first),p(last),{maxDistance:40000,canals:canalCache.get(week)}];
   const result=await (planRoute?.(...args)??nav()?.route(...args));
   if(result?.total>0){
    const nm=Math.round(result.total);
    legCache.set(key,nm);
    if(who===a.uid&&legWeek===week)best=Math.max(best,nm);
   }
  }catch{/* Retry an unconfirmed distance after the next save. */}
  finally{pending.delete(key);}
 }
 weeklyChart.onLeg=(from,to)=>{
  if(!a.ready||a.lost)return;
  const g=a.readGame();
  g.completedLeg34={from,to,week:weekAt(now()),serial:(g.completedLeg34?.serial||0)+1};
  void measure(g.completedLeg34);
 };
 function prepare(g,op){
  if(!previous||a.uid!==uid||!a.ready||a.lost)return;
  const at=now(),mapChanged=g.explored!==previous.explored||g.inland?.chart!==previous.inland?.chart;
  const leg=g.completedLeg34?.serial!==previous.completedLeg34?.serial?g.completedLeg34:undefined;
  const elapsed=!document.hidden&&(active||previous.voyage||g.voyage||leg)?at-previousAt:0;
  const oldArea=mapChanged?(lastArea??area(previous)):undefined;
  const ledger=recordLedger(previous,g,at,op,{elapsed,leg,oldArea,newArea:mapChanged?area(g):undefined});
  if(ledger.week===legWeek&&best>ledger.score.distance){ledger.score.distance=best;ledger.achieved.distance=at;}
  // Preserve the previous confirmed day until its closing snapshot has been published.
  if(ledger.date!==previous.ledger34?.date&&previous.ledger34?.day)ledger.yesterday={date:previous.ledger34.date,day:previous.ledger34.day};
  return ledger;
 }
 function committed(g,revision){
  const at=now();
  if(a.uid!==uid){previous=null;lastPublished='';lastBucket='';uid=a.uid;lastArea=null;best=0;}
  if(previous?.explored!==g.explored||previous?.inland?.chart!==g.inland?.chart)lastArea=null;
  previous=previous?g:structuredClone(g);previousAt=at;active=false;
  if(!uid||!a.ready||a.lost||!a.sdk?.update)return;
  if(g.completedLeg34)void measure(g.completedLeg34);
  const p=g.ledger34;
  if(!p||p.version!==1)return;
  const s=a.sdk,stamp=s.serverTimestamp(),key=uid,updates={};
  const bucket=String(Math.floor(at/PERIOD))+'-'+p.date;
  const serialized=JSON.stringify([p.week,p.score,p.achieved]);
  const postWeek=serialized!==lastPublished&&p.week===weekAt(at)&&(Object.values(p.score).some(Boolean)||Object.keys(p.achieved).length>0);
  if(postWeek)updates['real/weeklyLogs/'+p.week+'/'+key]={...p.score,revision,name:a.name,at:stamp,achieved:p.achieved};
  const postDay=lastBucket!==bucket&&p.day.first>at-89*DAY;
  if(postDay){
   updates['operations/economyDaily/'+p.date+'/'+key]={...p.day,revision,at:stamp};
   if(p.yesterday&&p.yesterday.date!==p.date&&p.yesterday.day.first>at-89*DAY)updates['operations/economyDaily/'+p.yesterday.date+'/'+key]={...p.yesterday.day,revision,at:stamp};
  }
  if(!postWeek&&!postDay)return;
  // The asynchronous summary is optional and cannot abort a captain's save.
  void s.update(s.ref(a.db,'gameV2'),updates).then(()=>{
   if(a.uid!==key)return;
   if(postWeek)lastPublished=serialized;
   if(postDay)lastBucket=bucket;
  }).catch(()=>{});
 }
 const original=a.onCommitted;
 // A malformed or outdated optional summary must never block a normal or atomic save.
 a.tracker34={prepare(g,op){
  try{return prepare(g,op);}
  catch{return undefined;}
 }};
 a.onCommitted=(g,rev)=>{
  original(g,rev);
  try{committed(g,rev);}
  catch{previous=null;lastArea=null;}
 };
}
