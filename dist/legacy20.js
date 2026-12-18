import {moveLots,missions,pair} from './heritage.js?v=2026.12.18-atlas';
import {PORT_BY_ID,GOODS} from './data.js?v=2026.12.18-atlas';
import {eraAt} from './era-cycle.js?v=2026.12.18-atlas';
export const DAY=86400000,day=t=>Math.floor((t+32400000)/DAY),week=t=>Math.floor((day(t)+3)/7);
export const regions=['유럽','아프리카','아시아','북아메리카','남아메리카','오세아니아'];
export const zone=p=>regions.indexOf(PORT_BY_ID[p]?.region);
export const arenas=t=>[week(t)%6,(week(t)+3)%6];
export const degree=n=>[50,150,350,700].filter(v=>n>=v).length;
export const tier=([n=0,m=0]=[])=>n>=20000&&m.toString(2).split('1').length>5?4:[100,1000,5000].filter(v=>n>=v).length;
export const init=g=>g.legacy20??={v25:true,oldEra:{},goods:Object.fromEntries((g.rankProgress?.tradedGoods||[]).filter(k=>GOODS[k]).map(k=>[k,[0,0]])),lots:{},ports:{},invest:{},study:{},crew:{},branches:{},coins:Object.fromEntries((g.visited||[]).map(zone).filter(k=>k>=0).map(k=>[k*5,1])),dishes:{},eras:{},log:{},days:{},months:{},wins:{},managers:{},garden:[],books:{},facilities:{}};
export function note(g,k,t){const s=init(g);s.log[k]??=[t,Math.floor(g.day||0)]}
export function ledger(g,t,key,value){
 if(!Number.isFinite(value)||!value)return;
 const s=init(g),d=day(t),m=new Date(t+32400000).toISOString().slice(0,7);
 for(const [o,id,limit] of [[s.days,d,35],[s.months,m,12]]){
 const a=o[id]??={};a[key]=(a[key]||0)+Math.round(value);const keys=Object.keys(o);if(keys.length>limit)delete o[keys.sort()[0]];
 }
}
export function favor(g,p,t,kind,n=1){
 if(!p)return;
 const s=init(g),a=s.ports[p]??=[0],z=zone(p);
 if(a[1]!==day(t))a.splice(1,10,day(t),0,0,0,0);
 const i=kind==='visit'?3:kind==='trade'?4:kind==='invest'?5:0;
 let points=10;
 if(i){const value=v=>i===3?Math.min(v,1)*5:i===4?Math.min(10,Math.floor(v/10)):Math.min(5,Math.floor(v/10000));
 points=Math.max(0,value(a[i]+n)-value(a[i]));a[i]+=n;}
 const add=Math.min(30-a[2],points);a[2]+=add;a[0]+=add;
 if(z>=0){s.coins[z*5]=1;if(kind==='trade'&&n)s.coins[z*5+1]=1;if(a[0]>=150)s.coins[z*5+2]=1;if(kind==='guild')s.coins[z*5+4]=1}
 if(degree(a[0])!==degree(a[0]-add))note(g,PORT_BY_ID[p]?.name+' 공헌 '+degree(a[0])+'단계',t);
}
export function capital(g,p,t,k,n){
 if(!p||!n)return;
 const s=init(g),a=s.invest[p]??=[0,0,0];a[k]+=n;ledger(g,t,['투자','인출','배당'][k],n);
 if(k===1){const a=s.ports[p];if(a?.[1]===day(t)){const old=Math.min(5,Math.floor(a[5]/10000));a[5]=Math.max(0,a[5]-Math.round(n/.8));const diff=Math.min(a[2],old-Math.min(5,Math.floor(a[5]/10000)));a[0]-=diff;a[2]-=diff}}if(!k){favor(g,p,t,'invest',n);note(g,'첫 항구 투자',t)}
}
export function consume(g,id,n){
 const c=g.cargo[id];if(!Number.isInteger(n)||n<=0||!c||c.qty<n)throw Error(GOODS[id].name+' '+n+'상자가 필요해요.');
 c.cost=Math.round(c.cost*(c.qty-n)/c.qty);c.qty-=n;if(!c.qty)delete g.cargo[id];
 const lots=init(g).lots[id];if(lots)fifo(lots,n);
}
function fifo(lots,n,p){
 let away=0,cross=0;
 while(lots.length&&n>0){const row=lots[0],v=Math.min(n,row[1]);if(row[0]&&row[0]!==p){away+=v;if(zone(row[0])>=0&&zone(row[0])!==zone(p))cross+=v}
 n-=v;row[1]-=v;if(!row[1])lots.shift()}
 return {away,cross};
}
export function exchange(g,p,id,n,mode,total,old,t,storage){
 const s=init(g),buy=mode==='buy',z=zone(p),e=eraAt(t)?.id||1;
 if(s.challenge?.id===0)delete s.challenge;
 ledger(g,t,buy?'매입':'매도',total);
 if(!buy)ledger(g,t,'손익',total-old.cost*n/old.qty);
 if(storage?.contract){fifo(s.lots[id]||[],n);return;}if(storage){moveLots(g,buy?null:storage.cargo,buy?storage.cargo:null,id,n,p);if(buy)s.goods[id]??=[0,0];return;}
 const lots=s.lots[id]??=[],diff=old.qty-lots.reduce((a,b)=>a+b[1],0);
 if(diff<0)fifo(lots,-diff);if(diff>0)lots.push(['',diff]);
 if(buy){
 if(lots.at(-1)?.[0]===p)lots.at(-1)[1]+=n;else lots.push([p,n]);
 
 s.goods[id]??=[0,0];note(g,'첫 매입',t);
 const a=s.eras[e]??=[];if(missions[e-1]?.includes(id)&&!a.includes(id)&&a.length<3)a.push(id);
 return;
 }
 const {away,cross}=fifo(lots,n,p);if(!lots.length)delete s.lots[id];
 if(!away||z<0)return;
 const a=s.goods[id]??=[0,0],before=tier(a);a[0]+=away;a[1]|=1<<z;
 if(tier(a)>before)note(g,'숙련 '+['','동','은','금','명장'][tier(a)]+' · 첫 달성',t);
 favor(g,p,t,'trade',away);
 const o=g.rumorProgress?.active;if(o){const b=s.crew[o]??={visits:[],legs:0};if(b.last!==p){b.legs++;b.last=p}}
 const c=s.challenge;
 if(c){c.zones[z]=1;c.profit[id]=(c.profit[id]||0)+Math.round((total/n-old.cost/old.qty)*away)}
 if(cross&&arenas(t).includes(z)){
 if(s.race?.w!==week(t))s.race={w:week(t),scores:{},ports:{}};
 const r=s.race;if(r.day!==day(t)){r.day=day(t);r.items={}}
 const k=id,v=Math.min(200,r.items[k]||0);
 r.scores[z]=(r.scores[z]||0)+Math.floor(Math.min(200,v+cross)/10)-Math.floor(v/10)+(r.ports[p]?0:5);
 r.ports[p]=1;r.items[k]=Math.min(200,v+cross);
 }
}
export function arrive(g,p,t,first=false){
 if(!p||!PORT_BY_ID[p])return;
 const s=init(g),o=g.rumorProgress?.active;if(!first)favor(g,p,t,'visit');else if(zone(p)>=0)s.coins[5*zone(p)]=1;note(g,'첫 입항',t);
 if(o){const a=s.crew[o]??={visits:[],legs:0};if(!a.visits.includes(p))a.visits.push(p)}
 const c=s.challenge;if(!c)return;
 if(p!==c.origin)c.travel=true;
 if(c.id===1&&g.shipTier>0)delete s.challenge;
 if(p==='lisbon'&&c.path.length===3){c.returned=true;c.elapsed??=g.day-c.start;}
}
export function track(g,from,to){
 const c=g.legacy20?.challenge;if(!c)return;
 if(c.id===1&&g.shipTier!==0){delete g.legacy20.challenge;return}
 if(c.id===5&&g.voyage?.passages?.length){delete g.legacy20.challenge;return}
 if(Math.abs(to[1]-from[1])>90||Math.abs(to[1])>78){delete g.legacy20.challenge;return}
 if(![0,2,5].includes(c.id)||c.returned)return;
 const dx=((to[0]-from[0]+540)%360)-180;
 if(!dx||Math.abs(dx)>90)return;
 for(const [gate,meridian] of [-30,68,170].entries()){
 const delta=((meridian-from[0]+540)%360)-180;
 const r=delta/dx;if(r<=0||r>1)continue;
 const y=from[1]+r*(to[1]-from[1]);
 if(y< -65||y>[61,24,58][gate])continue;
 if(!c.path.length&&((gate===0&&dx<0)||(gate===1&&dx>0)))c.dir=Math.sign(dx);
 const dir=c.dir||(c.path[0]===0?-1:1),order=dir===-1?[0,2,1]:[1,2,0];
 if(Math.sign(dx)===dir&&order[c.path.length]===gate)c.path.push(gate);
 }
}
export function affinityDiscount(g,t){
 const s=g.legacy20,p=g.port;if(!s||!p)return 0;
 return Math.min(10,(pair(g,p).food||0)+(s.ports[p]?.[0]>=50?5:0)+(s.facilities[p]?.farm<=t?3:0)+(s.champion?.[zone(p)]===week(t)?5:0));
}
export const hasManager=(g,id)=>!!id&&Object.values(g.legacy20?.managers||{}).includes(id);


export function balance20(g,t){
 const s=g.legacy20;if(!s||!Number.isFinite(g.money))return;
 const cash=g.money+(g.battleReserve?.money||0);
 if(Number.isFinite(s.balance))ledger(g,t,'잔액변동',cash-s.balance);
 s.balance=cash;
 const m=s.months[new Date(t+32400000).toISOString().slice(0,7)];
 for(const r of [s.days[day(t)],m])if(r){r.미분류=(r.잔액변동||0)-['매도','배당','보상','인출','의뢰','수송'].reduce((a,k)=>a+(r[k]||0),0)+['매입','투자','비용','보급','수리','생산','건설','기부','통행료'].reduce((a,k)=>a+(r[k]||0),0)}
}
