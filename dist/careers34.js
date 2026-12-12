// Career effects are pure so the UI, live actions and estimates use identical rates.
export const HOUR34=3600000, DAY34=24*HOUR34;
export const koreanDay=at=>Math.floor((at+9*HOUR34)/DAY34);
export const CAREERS34=[
 ['merchant','대상인','일반 상품 구매 1% 할인 · 칭호와 합산 최대 3%'],
 ['explorer','탐험가','해상 흔적 감지 +10해리 · 조사 거리는 그대로'],
 ['navigator','항해사','배마다 해상 속도 +3% · 기본 가산 최대 20%'],
 ['scholar','고고학자','새로 조사한 유적·유물의 기본 명성 +5%'],
 ['geographer','지리학자','항해 중 밝히는 해도 반경 +10해리'],
 ['investor','투자자','내 징수선 수수료 5% → 4% · 베네치아 우대와 중복 불가'],
 ['carrier','육상 상인','상륙 탐험 운송 수단 적재량 +10%'],
 ['shipwright','조선 전문가','일반 선박 개량 3% 할인 · 한 척 또는 일괄 청구 시 한 번']
].map(([id,name,effect])=>({id,name,effect}));
export const career=(game,id)=>game?.career34?.id===id;
export const careerName=game=>CAREERS34.find(c=>career(game,c.id))?.name||'미선택';
export const vesselBill=(game,cost)=>cost==null?cost:cost-(career(game,'shipwright')?Math.floor(cost*3/100):0);
export const coastalRefit=(game,vessel)=>!!game?.coastalRefits34?.includes(vessel.id);
export function qualify34(game,openPorts){
 if(game.career34?.qualified)return true;
 if((game.shipTier??0)<5||new Set((game.visited||[]).filter(id=>Object.hasOwn(openPorts,id))).size<10)return false;
 game.career34={qualified:true};
 return true;
}
export function docked34(g,id=g.port){
 return !!id&&g.port===id&&!g.depotDock&&!g.inland?.field&&!g.inland?.visit&&!g.voyage&&!g.shoreTrip&&!g.seaJob&&!g.npcBattle&&!g.battleId&&!g.raidId;
}
export function careerWait(g,now){return Math.max(0,(g.career34?.since||-Infinity)+3*DAY34-now);}
export function setCareer34(game,id,now,ports,pending=false){
 const found=CAREERS34.find(c=>c.id===id);
 if(!docked34(game)||!Number.isSafeInteger(now)||now<=0)throw Error('서버 연결을 확인하고 항구에 정박하세요.');
 if(!found||!qualify34(game,ports))throw Error('기함 6단계와 운영 항구 10곳 방문 후 선택할 수 있어요.');
 if(career(game,id))return {noWrite:true,quiet:true};
 if(careerWait(game,now)>0)throw Error('직업을 바꾼 뒤 72시간이 지나야 해요.');
 if(pending)throw Error('먼저 징수선의 밀린 방문을 정산해 주세요.');
 game.career34={qualified:true,id,since:now};
 return {message:found.name+' 직업을 선택했어요.'};
}
export function finance34(game,now){
 if(!docked34(game,'venice')||!game.taxCollector)throw Error('징수선을 보유하고 베네치아에 정박해야 해요.');
 const day=koreanDay(now);
 if(game.venice34?.day===day||career(game,'investor'))throw Error('오늘 이미 우대를 받았거나 투자자 혜택이 적용 중이에요.');
 game.venice34={day,at:now,pending:true};
 return {message:'오늘 베네치아에서 다음 한 번의 자동 징수 수수료가 4%예요.'};
}
export function feeRate34(game,port,dueAt,now,gross){
 const v=game.venice34;
 if(port==='venice'&&v?.pending&&v.day===koreanDay(now)&&dueAt>=v.at&&gross>0){
  v.pending=false;
  return 4;
 }
 return career(game,'investor')&&dueAt>=game.career34.since?4:5;
}
export function refitCost34(vessel,ships){
 const spec=ships[vessel?.tier];
 if(!spec||vessel.kind)return null;
 return Math.ceil((spec.upgrade||spec.cost)*.1)||null;
}
export function refit34(game,id,ships,quoted){
 const v=game.fleetShips?.find(p=>p.id===id),cost=refitCost34(v,ships);
 if(!docked34(game,'nagasaki')||!cost||cost!==quoted||!v||coastalRefit(game,v)||game.money<cost)throw Error('정박지·배 종류·시공 여부와 비용을 다시 확인하세요.');
 game.money-=cost;
 (game.coastalRefits34??=[]).push(id);
 return {message:'연안 개량 완료 · '+cost.toLocaleString('ko-KR')+' D'};
}
