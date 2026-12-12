import {eraAt} from './era-cycle.js?v=2026.12.13-voyage';
import {DAY34,docked34,koreanDay} from './careers34.js?v=2026.12.13-voyage';
import {GOODS,PORT_BY_ID,harborMarket} from './data.js?v=2026.12.13-voyage';

// The six daily requests rotate independently from the three-day market clock.
export const EVENTS34=[
 [['향신료 풍년','supply','malacca','pepper','aden'],['지중해 흉작','demand','alexandria','grain','venice']],
 [['조선소 확장','demand','porto','timber','cape'],['항구 대형 건축','supply','manila','timber','nagasaki']],
 [['은광 개발','supply','acapulco','silver','manila'],['해외 자기 주문','demand','nagasaki','porcelain','amsterdam']],
 [['왕실 유리 수집','demand','venice','glass','istanbul'],['상단의 비단 중개','supply','istanbul','silk','amsterdam']],
 [['차 소비 열풍','demand','macau','tea','london'],['수출 차 상단','supply','london','tea','lisbon']],
 [['박물학 탐사','demand','lisbon','wine','porto'],['국제 박람회','supply','amsterdam','coffee','marseille']]
];
export function event34(t){
 const era=eraAt(t);if(!era)return null;
 const day=koreanDay(t),rows=EVENTS34[era.id-1];
 if(!rows)return null;
 const idx=Math.floor(day/6)%2;
 for(const [name,type,from,good,to] of [rows[idx],rows[1-idx]]){
  const origin=PORT_BY_ID[from],target=PORT_BY_ID[to];
  if(!origin?.active||!target?.active||!GOODS[good]||GOODS[good].premium||!harborMarket(origin,t).includes(good))continue;
  const survey=name==='박물학 탐사';
  return {name,day,type,from,good,to,survey,qty:survey?0:8,reward:survey?500:180,ports:[type==='demand'?to:from],end:(day+1)*DAY34-9*3600000};
 }
 return null;
}
export function worldAction34(game,now,action,day,sell){
 const spec=event34(now);
 if(!spec||spec.day!==day||!docked34(game))throw Error('오늘의 사건과 정박 상태를 다시 확인하세요.');
 const old=game.worldRequest34;
 if(action==='accept'){
  if(old?.day===day)throw Error('오늘 이미 의뢰를 수락했어요.');
  game.worldRequest34={day,at:now,seen:Object.keys(game.discoveries||{}).length,to:spec.to,good:spec.good};
  return {message:'오늘의 의뢰 수락 · 한국 자정까지 보고하세요.'};
 }
 if(action!=='report'||!old||old.day!==day||old.done||old.to!==spec.to||old.good!==spec.good||game.port!==spec.to||game.explorationLockedUntilSailing)throw Error('오늘 수락한 의뢰의 보고 항구와 완료 여부를 확인하세요.');
 let sale;
 if(spec.survey){
  if(!Object.values(game.discoveries||{}).some(d=>d.foundAt>old.at)||Object.keys(game.discoveries||{}).length<=old.seen)throw Error('수락 후 새 발견을 한 건 이상 조사하세요.');
 }else{
  const lot=game.cargo?.[spec.good];
  if(!lot||lot.qty<spec.qty)throw Error('내 화물에서 납품할 상품 수량을 확인하세요.');
  sale=sell?.(spec);
  if(!sale?.ok)throw Error('납품 판매 견적을 다시 확인해 주세요.');
 }
 old.done=true;game.money+=spec.reward;
 return {...(sale?{receipt:sale.receipt,eraWindow:sale.eraWindow,noviceTax:sale.noviceTax}:{}),message:spec.name+' 보고 완료 · '+(sale?'판매 '+sale.total+' D + ':'')+spec.reward+' D'};
}
