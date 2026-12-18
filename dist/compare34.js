import {GOODS,PORT_BY_ID} from './data.js?v=2026.12.18-legacy';
import {usedSpace} from './engine.js?v=2026.12.18-legacy';
import {activeOfficer,explorationGear,performContractAction,saleBonusDetails,supplyDiscount} from './rumor-progress.js?v=2026.12.18-legacy';
import {purchaseDiscount} from './commerce.js?v=2026.12.18-legacy';
import {fleetShips,fleetCapacity,fleetMaxHP,ship,vesselSeaSpeed,vesselSpec} from './ship-rules.js?v=2026.12.18-legacy';
import {careerName} from './careers34.js?v=2026.12.18-legacy';

const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>Number(n.toFixed(2)).toLocaleString('ko-KR');
const speed=game=>Math.min(...fleetShips(game).map(v=>vesselSeaSpeed(game,v,true)));
const capacityLeft=game=>fleetCapacity(game)-usedSpace(game);
const rate=x=>(x||0)*100;
const extra=(game,id)=>(activeOfficer(game)?.[id]||0)+(explorationGear(game)?.[id]||0);
export function equipmentComparison(game,entry,replaceId,quote,at=Date.now()){
 const next={...game,rumorProgress:structuredClone(game.rumorProgress)};
 try{performContractAction(next,entry.id,'equip',replaceId);}
 catch(error){return {error:error.message,rows:[]};}
 const rows=[];
 const add=(label,a,b,unit='',note='',always=false)=>{
   if(!Number.isFinite(a)||!Number.isFinite(b)||!always&&Math.abs(a-b)<1e-8)return;
   rows.push({label,before:a,after:b,unit,note,changed:Math.abs(a-b)>1e-8});
 };
 const before=ship(game),after=ship(next);
 const slow=fleetShips(next).find(v=>Math.abs(vesselSeaSpeed(next,v)-after.speed)<1e-8);
 const name=slow?vesselSpec(slow).name:'';
 add('선단 해상 속도',before.speed,after.speed,'해리/일',name?'느린 배 기준 · '+name:'',true);
 add('연안 속도',speed(game),speed(next),'해리/일','연안 개량·선박 특성 포함',true);
 add('강 속도',before.riverSpeed,after.riverSpeed,'해리/일','',true);
 add('총 적재량',fleetCapacity(game),fleetCapacity(next),'칸','',true);
 add('실제 빈칸',capacityLeft(game),capacityLeft(next),'칸','보급·장비·위탁 화물 제외',true);
 add('최대 보급',before.supply,after.supply,'일','',true);
 add('내구도 상한',fleetMaxHP(game),fleetMaxHP(next),'','',true);
 add('장비·동행 흔적 감지',extra(game,'spotBonus'),extra(next,'spotBonus'),'해리','기본 거리 외 추가분');
 add('보급비 할인',rate(supplyDiscount(game)),rate(supplyDiscount(next)),'%','정박 항구 기준');
 add('원양 소모 절감',rate(extra(game,'openSeaSupply')),rate(extra(next,'openSeaSupply')),'%');
 add('상륙 도보 시간 단축',rate(extra(game,'shoreSpeed')),rate(extra(next,'shoreSpeed')),'%');
 add('상륙 장터 추가 적재',extra(game,'shoreBag'),extra(next,'shoreBag'),'상자');
 const port=PORT_BY_ID[game.port];
 const normal=Object.keys(game.cargo||{}).find(id=>GOODS[id]&&!GOODS[id].premium)||'wine';
 add('일반 상품 구매 할인',rate(purchaseDiscount(game,normal)),rate(purchaseDiscount(next,normal)),'%','직업·칭호 합산 최대 3% · 특산품 제외',true);
 const goods=Object.keys(game.cargo||{}).filter(id=>GOODS[id]&&game.cargo[id]?.qty>0);
 if(!goods.length)goods.push(port?.specialty||normal);
 for(const id of goods){
   const a=saleBonusDetails(game,game.port,id),b=saleBonusDetails(next,game.port,id);
   const note=b.raw>=b.cap?'상한 도달 · 합산 '+fmt(rate(a.raw))+'% → '+fmt(rate(b.raw))+'%':b.source.some(x=>!x.eligible)?'조건 미충족 효과 제외':'세후 금액의 최대 3%';
   add((GOODS[id]?.name||'상품')+' 판매 가산',rate(a.applied),rate(b.applied),'%',note,true);
   if(quote&&game.cargo[id]?.qty>0){
     const qty=Math.min(1000,game.cargo[id].qty);
     const one=quote(game,id,qty,at),two=quote(next,id,qty,at);
     if(one&&two)add(GOODS[id].name+' '+qty+'상자 예상 수령',one.total,two.total,' D','현재 거래소 기준 · 증서 '+two.voucher+' D · 축복 '+two.blessing+' D 포함',true);
   }
 }
 const error=capacityLeft(next)<0?'적재 공간 '+Math.abs(capacityLeft(next))+'칸을 먼저 비우세요.':next.food>after.supply?'현재 보급이 변경 후 한도를 넘어요.':'';
 const priority=row=>row.changed?3:entry.sellBonus&&row.label.includes('판매 가산')?2:entry.sellBonus&&row.label.includes('예상 수령')?1:0;
 return {rows:rows.sort((a,b)=>priority(b)-priority(a)),error,location:(port?.name||'정박지')+' · 직업 '+careerName(next)};
}

export function comparisonMarkup(view,label){
 const row=r=>{
   const delta=r.after-r.before;
   return '<p class="effect-row"><span>'+esc(r.label)+'</span><span>'+fmt(r.before)+' → '+fmt(r.after)+esc(r.unit)+'</span><b class="'+(delta>0?'higher':delta<0?'lower':'')+'">'+(r.changed?(delta>0?'+':'')+fmt(delta):'유지')+'</b>'+
   (r.note?'<small>'+esc(r.note)+'</small>':'')+'</p>';
 };
 const rows=view.rows;
 return '<section class="equipment-comparison"><strong>'+esc(label)+'</strong>'+
 (view.error?'<p class="lower">'+esc(view.error)+'</p>':'')+
 (rows.length?'<small>'+esc(view.location)+' · 선단 기준</small>'+rows.slice(0,3).map(row).join('')+
 (rows.length>3?'<details class="all-effects"><summary>전체 효과</summary>'+rows.slice(3).map(row).join('')+'</details>':''):'')+'</section>';
}
