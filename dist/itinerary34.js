import {GOODS,PORT_BY_ID,PORT_GROWTH_GOODS,harborMarket} from './data.js?v=2026.12.13-voyage';
import {capacity,usedSpace,canDepart,ship,resupply,voyageEstimate,supplyCost} from './engine.js?v=2026.12.13-voyage';
import {captainTradeQuote,portMarketItem,taxRate,permitted,marketKind,openTradeFacility} from './commerce.js?v=2026.12.13-voyage';
import {eraAt} from './era-cycle.js?v=2026.12.13-voyage';
import {regionalEvent} from './market-events.js?v=2026.12.13-voyage';
const fmt=n=>Math.round(n).toLocaleString('ko-KR');
const priceKey=(port,good)=>marketKind(port,good)+'/'+port;
export function goods34(port,at){
 const p=PORT_BY_ID[port];
 if(!p)return [];
 return [...new Set([...harborMarket(p,at),PORT_GROWTH_GOODS[port]].filter(id=>GOODS[id]&&!GOODS[id].legacy))];
}
export function routeOptions34(game){
 return [...new Set([game.port,...game.visited||[],...game.knownPorts||[]])].map(id=>PORT_BY_ID[id]).filter(openTradeFacility).sort((a,b)=>a.name.localeCompare(b.name,'ko'));
}
export function planStore34(game,draft,report,now){
 const saved=game.savedRoutes34??=[];
 if(saved.length>=5)throw Error('저장된 항로는 5개까지예요. 먼저 기존 항로를 정리하세요.');
 const entry={at:now,from:game.port||null,draft:structuredClone(draft),profit:report.profit,days:report.days};
 saved.unshift(entry);return entry;
}
export function trackRoute34(game,report){
 if(!report?.legs?.length||report.start!==game.port)throw Error('현재 위치에서 다시 계산하세요.');
 const left={};
 for(const leg of report.legs)for(const order of [...leg.buy,...leg.sell]){
  const key=order.port+'|'+order.mode+'|'+order.good;
  left[key]=(left[key]||0)+order.qty;
 }
 game.tradeRun34={start:report.at,port:game.port||null,margin:0,purchases:0,cost:0,expected:report.profit,left,index:0,
  legs:report.legs.map(r=>({from:r.from,to:r.to,supplyCost:r.supplyCost,toll:r.toll}))};
}
export function marketCache34(api){
 const cache=new Map();
 return async(port,good)=>{
  const key=priceKey(port,good);
  if(!cache.has(key))cache.set(key,api.account.readShared(marketKind(port,good),port));
  return cache.get(key);
 };
}
async function quote34(game,port,good,qty,mode,at,read,uid,markets){
 const shared=await read(port,good),key=priceKey(port,good);
 if(!markets.has(key))markets.set(key,structuredClone(shared?.content||{}));
 const ledger=markets.get(key);
 const facility=PORT_BY_ID[port];
 if((facility.developable&&!(ledger.development?.level>=2))||
   (facility.depot&&GOODS[good].source!==port&&!(ledger.promotion?.level>=2)))
   throw Error(facility.name+' 교역소가 열렸는지 다시 확인하세요.');
 if(!permitted(ledger,uid))throw Error(PORT_BY_ID[port].name+' 교역 제한 · 다음 항구를 바꿔 보세요.');
 const item=portMarketItem(ledger,port,good,shared?.revision||0);
 const q=captainTradeQuote(game,port,good,qty,mode,item,at,taxRate(ledger,uid,port,game));
 (ledger.markets??={})[good]=q.next;
 if(q.voucher&&game.rumorProgress?.vouchers)delete game.rumorProgress.vouchers[mode];
 return {port,mode,good,qty,total:q.total,unit:q.unit,tax:q.tax};
}
// The copy is disposable. No plan action changes money, inventory, shared prices or orders.
export async function estimateRoute34(source,draft,options){
 const {at,read,uid,route,point}=options,g=structuredClone(source);
 const markets=new Map(),legs=[],known=new Set(routeOptions34(g).map(x=>x.id));
 if(!draft?.length||draft.length>5)throw Error('목적지와 기항지를 먼저 선택하세요.');
 if(g.inland?.field||g.inland?.visit||g.voyage?.kind||g.shoreTrip||g.seaJob)throw Error('승선하고 진행 중인 활동을 마친 후 계산하세요.');
 g.voyage=null;
 let now=at,days=0,profit=0;
 for(const [i,row] of draft.entries()){
  const to=PORT_BY_ID[row.to],from=g.port||null;
  const error=message=>Error((i+1)+'구간 · '+message);
  if(!known.has(row.to)||!openTradeFacility(to)||row.to===from)throw error('다른 기발견 교역항을 선택하세요.');
  if(!Array.isArray(row.cargo)||row.cargo.length>5||new Set(row.cargo.map(c=>c.good)).size!==row.cargo.length)throw error('상품은 구간마다 서로 다른 5종까지 넣으세요.');
  const path=await route(g,point(to));
  if(!path||!(path.total>0))throw error('갈 수 있는 항로가 없어요. 중간 항구를 추가하세요.');
  const est=voyageEstimate(g,path,0,now),end=now+Math.round(est.seconds*1000),toll=path.tollTotal||0;
  const supply=supplyCost(g,est.food,now),need=est.food+(path.returnFood||0)+ship(g).reserve;
  if(need>ship(g).supply+1e-8)throw error('보급 한도를 넘어요. 더 가까운 항구를 골라 주세요.');
  if(g.food<need-1e-8){
   if(!from)throw error('보급이 부족해요. 먼저 가까운 항구에 입항하세요.');
   const r=resupply(g,need-g.food,now);
   if(!r.ok||g.food<need-1e-8)throw error('보급에 쓸 두카트와 화물 공간을 확보하세요.');
  }
  const buy=[],sell=[],warnings=[];
  for(const {good,qty,owned} of row.cargo){
   if(!GOODS[good]||!Number.isSafeInteger(qty)||qty<1||qty>1000)throw error('상품과 1~1,000상자 범위의 수량을 확인하세요.');
   if(owned)continue;
   if(!from||!goods34(from,now).includes(good))throw error(GOODS[good].name+' 구매가 불가능해요. 시대와 출발지를 확인하세요.');
   if(usedSpace(g)+qty>capacity(g))throw error('식량을 포함해 화물 공간이 부족해요.');
   const q=await quote34(g,from,good,qty,'buy',now,read,uid,markets);
   if(g.money<q.total)throw error('상품을 구매할 두카트가 부족해요.');
   g.money-=q.total;
   const lot=g.cargo[good]??={qty:0,cost:0};
   lot.qty+=qty;lot.cost+=q.total;buy.push(q);
  }
  if(g.money<toll)throw error('운하 통행료가 부족해요.');
  const ok=canDepart(g,path,now);if(!ok.ok)throw error(ok.error);
  if(eraAt(now)?.end<=end)warnings.push('도착 전에 시대 전환');
  const event=regionalEvent(now)||regionalEvent(end);
  if(event&&[event.start,event.end].some(t=>now<t&&t<=end))warnings.push('도착 전 세계 사건 변경');
  g.money-=toll;g.food=Math.max(0,g.food-est.food);g.day+=est.days;
  for(const [id,left] of Object.entries(g.rumorProgress?.distanceGear||{}))g.rumorProgress.distanceGear[id]=Math.max(0,left-path.total);
  g.position=point(to);g.port=to.id;
  let margin=0;
  for(const {good,qty} of row.cargo){
   const lot=g.cargo[good];if(!lot||lot.qty<qty)throw error(GOODS[good].name+' 보유 수량이 부족해요.');
   const q=await quote34(g,row.to,good,qty,'sell',end,read,uid,markets);
   const basis=lot.cost*qty/lot.qty;
   lot.qty-=qty;lot.cost-=basis;if(!lot.qty)delete g.cargo[good];
   margin+=q.total-basis;g.money+=q.total;sell.push({...q,basis});
  }
  const net=margin-supply-toll;profit+=net;days+=est.days;
  legs.push({from,to:row.to,buy,sell,days:est.days,food:est.food,supplyCost:supply,toll,warnings,net,distance:path.total,passages:path.passages?.length||0});
  now=end;
 }
 const remaining=Object.values(g.cargo).reduce((n,c)=>n+c.cost,0);
 return {start:source.port||null,at,profit,days,perDay:profit/days,legs,remaining,balance:g.money,finish:g,until:now};
}
export async function recommendReturn34(source,draft,options){
 if(!source.port)throw Error('출발항에서 귀항 견적을 이용하세요.');
 const midway=await estimateRoute34(source,draft,options);
 const g=midway.finish,items=goods34(g.port,midway.until),rows=[];
 if(g.port===source.port)throw Error('이미 출발항으로 돌아가는 항로예요.');
 const path=await options.route(g,options.point(PORT_BY_ID[source.port]));
 if(!path)throw Error('돌아가는 항로가 없어요.');
 const need=voyageEstimate(g,path,0,midway.until).food+ship(g).reserve;
 if(need>g.food)resupply(g,need-g.food,midway.until);
 for(const good of items){
  let qty=Math.min(1000,capacity(g)-usedSpace(g));
  if(GOODS[good]?.premium)qty=Math.min(qty,30);
  while(qty>0){
   try{
    const leg={to:source.port,cargo:[{good,qty}]};
    const r=await estimateRoute34(g,[leg],{...options,at:midway.until,route:async()=>path});
    rows.push({good,qty,profit:r.profit});break;
   }catch{qty=Math.floor(qty/2);}
  }
 }
 return rows.sort((a,b)=>b.profit-a.profit).slice(0,3).map(r=>({...r,label:GOODS[r.good].name+' '+r.qty+'상자 · '+fmt(r.profit)+' D'}));
}
