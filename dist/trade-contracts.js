import {moveLots} from './heritage.js?v=2026.12.18-atlas';
import {ACTIVE_PORT_BY_ID,GOODS,PORT_BY_ID} from './data.js?v=2026.12.18-atlas';
import {capacity,usedSpace} from './engine.js?v=2026.12.18-atlas';
import {inlandFree} from './inland.js?v=2026.12.18-atlas';
import {permitted} from './commerce.js?v=2026.12.18-atlas';

const HOUR=3600000;
export const CONTRACT_HOURS=[6,12,24,48];
const ok=(expr,text)=>{if(!expr)throw Error(text);};
const positive=(n,max=1e6)=>Number.isSafeInteger(n)&&n>=1&&n<=max;
export const isTradePort=id=>Object.hasOwn(ACTIVE_PORT_BY_ID,id)&&!PORT_BY_ID[id].legacy;
export const contractGood=id=>Object.hasOwn(GOODS,id)&&!GOODS[id].legacy;
export const contractActive=c=>c.status==='open'||c.status==='taken';
export const availableCrates=c=>c.delivered-c.claimed;
export const contractPending=c=>contractActive(c)||c.escrow>0||availableCrates(c)>0;
export const dueAt=c=>c.created+c.hours*HOUR;
export const contractPort=c=>isTradePort(c.port)?c.port:'lisbon';
export const contractRefundDue=(c,now)=>c.escrow>0&&(c.status==='declined'||dueAt(c)<=now||!isTradePort(c.port));
export function contractPolicy(p,content,uid){
 return !!p&&permitted(content||{},uid)&&(!p.developable||content?.development?.level>=2)&&(!p.depot||content?.promotion?.level>=2);
}
export function assertContract(c){
 ok(positive(c.qty,1000)&&positive(c.price,1e4)&&positive(c.qty*c.price)&&Number.isSafeInteger(c.rev)&&c.rev>0,'수량과 예치액을 확인하세요.');
 ok([c.delivered,c.claimed,c.escrow,c.refund].every(n=>Number.isSafeInteger(n)&&n>=0)&&c.claimed<=c.delivered&&c.delivered<=c.qty&&c.price*c.qty===c.price*c.delivered+c.escrow+c.refund,'정산 내역을 다시 확인하세요.');
 return c;
}
function docked(game,id){
 ok(game.port===id&&!game.inland?.field&&!game.inland?.visit&&!game.voyage&&!game.shoreTrip&&!game.seaJob&&!game.npcBattle&&!game.raidId&&!game.battleId,'목적항에 정박한 뒤 이용하세요.');
}
function receive(game,value){
 ok(Number.isFinite(game.money)&&game.money+value<=1e12,'보유금 한도를 확인하세요. 대금은 계약에 남아 있어요.');
 game.money+=value;
}
export function createTradeContract(game,{uid,name,now,slot,port,good,qty,price,hours,partial=false,target=''}){
 ok(uid&&target!==uid&&(!target||/^[\w-]{1,128}$/.test(target)),'본인에게 의뢰할 수 없어요.');
 ok(Number.isInteger(slot)&&slot>=0&&slot<3,'미인수분을 포함해 최대 3건까지 발주할 수 있어요.');
 ok(isTradePort(port)&&game.visited.includes(port)&&contractGood(good),'방문한 교역항과 거래 가능한 물품을 고르세요.');
 ok(CONTRACT_HOURS.includes(hours),'마감 시간을 다시 선택하세요.');
 const c=assertContract({owner:uid,name,slot,port,good,qty,price,hours,partial:!!partial,target,created:now,rev:1,status:'open',delivered:0,claimed:0,escrow:qty*price,refund:0});
 ok(c.escrow<=game.money,'예치할 두카트가 부족해요.');
 game.money-=c.escrow;
 return c;
}
// Only the acting player's save is changed. Goods waiting for the buyer stay on the contract.
export function moveTradeContract(game,before,{uid,name,action,now,qty,slot,toWarehouse=false}){
 const c={...assertContract(before),rev:before.rev+1},owner=c.owner===uid;
 if(action==='accept'||action==='decline'||action==='deliver')ok(dueAt(c)>now&&isTradePort(c.port),'마감되었거나 운영을 종료한 항구예요.');
 switch(action){
  case 'accept':
   ok(!owner&&c.status==='open'&&(!c.target||c.target===uid),'다른 선장이 수락했거나 대상이 달라요.');
   ok(game.visited.includes(c.port)||game.knownPorts?.includes(c.port),'목적항을 발견한 뒤 수락하세요.');
   ok(Number.isInteger(slot)&&slot>=0&&slot<3,'이미 3건을 수행하고 있어요.');
   Object.assign(c,{status:'taken',carrier:uid,carrierName:name,carrierSlot:slot});break;
  case 'decline':
   ok(c.target===uid&&c.status==='open','받은 지정 계약만 거절할 수 있어요.');c.status='declined';break;
  case 'release':
   ok(c.carrier===uid&&c.status==='taken'&&contractRefundDue(c,now),'마감된 계약만 정리할 수 있어요.');c.status='expired';break;
  case 'cancel':
  case 'refund':
   ok(owner&&c.escrow>0&&(action==='cancel'?c.status==='open':contractRefundDue(c,now)),'지금은 반환할 수 없어요.');
   receive(game,c.escrow);c.refund=c.escrow;c.escrow=0;c.status='closed';break;
  case 'deliver':{
   ok(c.status==='taken'&&c.carrier===uid,'수락한 선장만 납품할 수 있어요.');
   docked(game,c.port);
   const held=game.cargo[c.good],left=c.qty-c.delivered;
   ok(positive(qty,left)&&(c.partial||qty===left)&&held?.qty>=qty,'선단의 화물과 남은 수량, 부분 납품 허용 여부를 확인하세요.');
   const amount=qty*c.price;receive(game,amount);
   moveLots(game,game.cargo,null,c.good,qty);if(qty===held.qty)delete game.cargo[c.good];
   else game.cargo[c.good]={qty:held.qty-qty,cost:held.cost*(held.qty-qty)/held.qty};
   c.escrow-=amount;c.delivered+=qty;if(!c.escrow)c.status='filled';break;
  }
  case 'collect':{
   const port=contractPort(c);docked(game,port);
   ok(owner&&positive(qty,availableCrates(c)),'인수할 수량을 확인하세요.');
   const free=toWarehouse?inlandFree(game,port):capacity(game)-usedSpace(game);
   ok(free>=qty,'적재할 공간이 부족해요. 미인수 화물은 계속 보관됩니다.');
   const cargo=toWarehouse?((game.inland??={tier:0,warehouses:{}}).warehouses[port]??={}):game.cargo;
   const old=cargo[c.good]||{qty:0,cost:0};
   moveLots(game,null,cargo,c.good,qty);cargo[c.good]={qty:old.qty+qty,cost:old.cost+qty*c.price};c.claimed+=qty;break;
  }
  default:throw Error('계약 작업을 확인하세요.');
 }
 return assertContract(c);
}
export function contractWrites(id,prev,next,actor,stamp){
 ok(/^[a-zA-Z0-9_-]{12,64}$/.test(id),'계약 번호를 확인하세요.');
 const row={...next,actor,at:stamp,...(!prev?{created:stamp}:{})};
 const changes={['tradeContracts/'+id]:row};
 // The public index never contains a private invitation. Removing an index cannot remove a contract.
 if(!prev||prev.status==='open'&&next.status!=='open'){
  const index=next.target?'tradeInvites/'+next.target:'tradeOffers';
  changes[index+'/'+id]=next.status==='open'?{until:dueAt(next)}:null;
 }
 const slot=(uid,role,key,value)=>{changes['tradeSlots/'+uid+'/'+role+'/'+key]=value;};
 if(!prev||contractPending(prev)!==contractPending(next))slot(next.owner,'buy',next.slot,contractPending(next)?id:null);
 if(!prev?.carrier&&next.carrier)slot(next.carrier,'sell',next.carrierSlot,id);
 else if(prev?.status==='taken'&&next.status!=='taken')slot(next.carrier,'sell',next.carrierSlot,null);
 return changes;
}
export const freeContractSlot=slots=>[0,1,2].find(i=>!slots?.[i]);
