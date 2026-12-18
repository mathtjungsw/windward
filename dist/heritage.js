import {PORTS,PORT_BY_ID,GOODS,harborMarket} from './data.js?v=2026.12.18-atlas';
import {eraAt} from './era-cycle.js?v=2026.12.18-atlas';
import {OFFICERS} from './rumor-catalog.js?v=2026.12.18-atlas';
import {DISCOVERIES} from './discoveries-catalog.js?v=2026.12.18-atlas';
import {init,day,DAY,week,ledger,note,regions,zone} from './legacy20.js?v=2026.12.18-atlas';
export const missions=[['driedfish','pepper','ginger'],['wine','cotton','sugar'],['porcelain','silk','tea'],['coffee','driedfish','timber'],['tea','porcelain','sugar'],['salt','copper','wool']];
export const glyphs=['⚓','✧','✥','✶','❖','⚜'];
export const palettes=['#cb5830','#227e62','#4551a3','#cd901f','#a23148','#118899'];
export function sails(mark,index){
 if(!index||!palettes[index-1])return mark;
 return '<g>'+mark+'<path d="M-12 -14 L-12 3 L-2 3 Z M1 -17 L1 3 L12 3 Z" stroke="#452e1a" stroke-width=".8" fill="'+palettes[index-1]+'"/><text x="5" y="2" text-anchor="middle" font-size="7" fill="white">'+glyphs[index-1]+'</text></g>';
}
export function sprite(file,n,w,h,size=94){
 if(file==='gear'){
 const row=Math.floor(n/5),ys=[0,193,384,571,753,923,1097,1266,1430,1593,1774],height=ys[row+1]-ys[row];
 return '<span class="art25" style="display:inline-block;width:'+size+'px;aspect-ratio:'+177/height+';border-radius:12px;background:url(assets/atlas25/gear.webp) '+(n%5)*25+'% '+ys[row]*100/(1774-height)+'% / 500% '+177400/height+'%"></span>';
}
return '<span class="art25" aria-hidden="true" style="display:inline-block;vertical-align:middle;max-width:100%;margin:4px 6px 4px 0;border-radius:12px;box-shadow:0 2px 6px #10292635;width:'+size+'px;aspect-ratio:'+(file==='civil'?3:1)+';background:url(assets/atlas25/'+file+'.webp) '+(n%w)*100/(w-1)+'% '+Math.floor(n/w)*100/(h-1)+'% / '+(100*w)+'% '+(100*h)+'%"></span>';
}
export function portrait(id){
 const n=id==='OS01'?0:id==='OS02'?1:Number(id.slice(1))-23;
 return n>=0&&n<18?sprite(n<9?'captains':'admirals',n%9,3,3,96):'';
}
export function effectOf(o){return Object.keys(o||{}).find(k=>typeof o[k]==='number'&&!['era','stage','cost','minStage','level'].includes(k))}
export const roleOf=id=>{const o=OFFICERS.find(o=>o.id===id);return !o?'없음':/피해|해적|수리|전투|명중|포격/.test(o.effect)?'전투':/매입|판매|상자|교역|보수/.test(o.effect)?'교역':'탐험'};
export function pair(g,p){
 const s=g.legacy20,a=g.rumorProgress?.active,b=s?.managers?.[p];
 if(!p||g.port!==p||g.voyage||g.inland?.field||!a||!b||a===b||![a,b].every(id=>g.rumorProgress.officers?.includes(id)))return {};
 const i=['교역','탐험','전투'].indexOf(roleOf(a))*3+['교역','탐험','전투'].indexOf(roleOf(b));
 return [{buy:.005},{hint:'산지'},{repair:.03},{hint:'원료'},{hint:'연구'},{food:3},{buy:.003},{hint:'위험'},{repair:.05}][i]||{};
}
export function workshop(g,k){
 const role=g.legacy20?.industry?.[k];return role||'선택 전';
}
export function originBook(g,cargo){
 const s=init(g);if(cargo===g.cargo)return s.lots;
 const key=g.inland?.field?.cargo===cargo?'field':Object.keys(g.inland?.warehouses||{}).find(k=>g.inland.warehouses[k]===cargo);
 if(!key)return {};
 return (s.warehouseLots??={})[key]??={};
}
export function moveLots(g,from,to,id,n,origin=''){
 if(!g.legacy20&&!origin)return;
 function sync(c){
 const book=originBook(g,c),l=book[id]??=[],diff=(c[id]?.qty||0)-l.reduce((a,b)=>a+b[1],0);
 if(diff>0)l.push(['',diff]);if(diff<0)take(l,-diff);
 return l;
 }
 function take(l,q){const out=[];while(q&&l.length){const v=Math.min(l[0][1],q);out.push([l[0][0],v]);l[0][1]-=v;q-=v;if(!l[0][1])l.shift()}return out}
 const rows=from?take(sync(from),n):[[origin,n]];
 if(to){const l=sync(to);for(const [k,q] of rows){if(l.at(-1)?.[0]===k)l.at(-1)[1]+=q;else l.push([k,q])}}
}
export function catalog(t){
 const map=new Map(),register=(id,p,e)=>{if(!GOODS[id]||GOODS[id].legacy)return;const r=map.get(id)||{id,name:GOODS[id].name,ports:new Set(),eras:new Set()};r.ports.add(p.id);r.eras.add(e);map.set(id,r)};
 for(const p of PORTS.filter(p=>p.active!==false))for(let i=0;i<6;i++){
 const at=t+i*DAY,e=eraAt(at)?.id||1;
 for(const id of harborMarket(p,at))register(id,p,e);
 }
 for(const [id,x] of Object.entries(GOODS))if(x.premium&&PORT_BY_ID[x.source]?.active)register(id,PORT_BY_ID[x.source],x.era||0);
 return [...map.values()].map(o=>({...o,ports:[...o.ports],eras:[...o.eras],category:category(o.name)}));
}
const groups=[['식량','쌀|밀|곡물|콩|보리|고구마|옥수수|생선|소금|어물|대구|조개|열매|기장|과일|떡|수수'],['직물','면|직물|비단|실|모직|염료|양모|견|천|삼베|옷'],['향신료','후추|향|계피|육두구|생강|사프란|정향'],['기호품','차|와인|술|커피|포도|카카오|설탕'],['공예','자기|도자|공예|세공|유리|그릇|칠기|접시'],['자원','목재|나무|구리|은|철|가죽|석|광|황금|수지']];
const category=n=>groups.find(([,r])=>new RegExp(r).test(n))?.[0]||'지역 상품';
export function seals(rows,s){return [...new Set(rows.map(x=>x.category))].filter(k=>rows.filter(x=>x.category===k).every(x=>s.goods[x.id]))}
export const books=[
 ['이집트','alexandria','giza','field-148991','field-94651','나일강 유역 장인의 조각과 눈 장식을 비교해 보세요.'],
 ['메소포타미아','muscat','bursa','relic-babylon-map','relic-cuneiform-record','점토에 새긴 지명과 기록 기호를 대조해 보세요.'],
 ['인더스','goa','ahmedabad','ruin-mohenjo-daro','ruin-mahabalipuram','두 시대 도시의 물길과 해안 건축을 비교해 보세요.'],
 ['지중해','athens','florence','era-siracusa','ruin-carthage','공연장과 항구에 남은 도시의 흔적을 연결하세요.'],
 ['동아시아','busan','suzhou','era-selden-map','era-dutch-market-saucer','해도에 그려진 바닷길과 수출 도자기를 연결하세요.'],
 ['중남미','acapulco','teotihuacan','era-teotihuacan','field-155407','거대한 건축물과 작은 소상에서 사람의 흔적을 찾아보세요.']
];
export function related(d,dis){
 const line=books.find(b=>b.slice(3,5).includes(d.id));
 const list=dis.filter(x=>x.id!==d.id),linked=list.find(x=>line?.slice(3,5).includes(x.id));
 const score=x=>4*(x.region===d.region)+2*(x.kind===d.kind)+Number(x.era===d.era);
 return linked||list.filter(x=>x.region===d.region||x.kind===d.kind).sort((a,b)=>score(b)-score(a))[0];
}
export const awards=['교역','탐험','투자','경영','수집','전투','협력','항해','퀴즈','선박'];
export const awardLabels=['거래 이익 등록 판매량 숙련','발견 방문 연구 문명 도전','항구 투자 인출 배당 시설항','영업소 지점장 생산 요리 장식','주화 인물 시대 기록 동행','해적 격침 결투 선박 도전','수송 의뢰 복원 경쟁항 공헌항','일수 항구 도전 공헌 시대','응답 정답 보상 연속 최고','단계 선단 적재 도전 동행'];
const goals=[[5000,1e8,250,50000,50],[300,90,200,6,7],[50,1e7,1e6,1e6,10],[20,15,5000,36,18],[36,50,6,200,40],[300,100,50,20,7],[100,100,7,10,90],[5000,90,7,90,6],[600,500,1e6,10,30],[20,5,700,7,40]];
export function badges(metrics=[],s={}){
 return goals.flatMap((row,i)=>row.flatMap((target,j)=>[1,Math.ceil(target*.25),Math.ceil(target*.6),target].map((n,k)=>{
 const id=i*20+j*4+k,v=metrics[i]?.[j+1]||0;
 return {id,i,j,n,v,name:awards[i]+' · '+awardLabels[i].split(' ')[j]+' '+(k+1)+'단계',won:v>=n||!!s.medals?.[id]};
 })));
}
export function coinOwned(g,s,k){return !!s.coins[k]||(k<30&&k%5===0&&g.visited.some(id=>zone(id)===k/5))}
export function recap(s,t,sort){
 const w=week(t),m=new Date(t+32400000),month=d=>new Date(Date.UTC(m.getUTCFullYear(),m.getUTCMonth()-d,1)).toISOString().slice(0,7);
 const sum=ids=>{const a={};for(const id of ids)for(const [k,v] of Object.entries(s.days[id]||{}))a[k]=(a[k]||0)+v;return a};
 const weekly=d=>sum(Object.keys(s.days).filter(id=>Math.floor((+id+3)/7)===w-d));
 const [a,b]=sort===2?[s.months[month(0)]||{},s.months[month(1)]||{}]:[weekly(sort),weekly(sort+1)];
 return [...new Set([...Object.keys(a),...Object.keys(b)])].map(k=>[k,a[k],b[k]]);
}
export function publicCard(s){
 return {badges:(s.featured||[]).filter(i=>s.medals?.[i]).slice(0,3),garden:s.shareGarden?s.garden.slice(0,18):[],events:(s.pinned||[]).filter(x=>s.log[x]).slice(0,5),published:true};
}
export function migration25(g){
 const s=g.legacy20;if(!s||s.v25)return;
 s.v25=true;s.oldEra=Object.fromEntries(Object.entries(s.eras).map(([id,v])=>[id,v.length]));
 for(const id of g.visited||[]){const z=zone(id);if(z>=0)s.coins[z*5]=1}
 for(const [key,v] of Object.entries(s.crew))if(v.star)v.legacy=true;
}


export async function settle25(account,g,t){
 if(!account.ready||!account.sdk||!g||g.legacy20?.settled===week(t))return;
 const sdk=account.sdk,w=week(t),uid=account.uid;
 const regions=[(w-1)%6,(w+2)%6],won={};
 const results=await Promise.all(regions.map(k=>sdk.get(sdk.ref(account.db,'gameV2/real/race20/'+(w-1)+'/'+k))));
 if(uid!==account.uid||!account.ready)return;
 for(const [i,r] of results.entries()){
 const data=r.val()||{},n=data[uid]?.score;
 if(n>0&&n===Math.max(...Object.values(data).map(x=>x.score)))won[regions[i]]=w;
 }
 const s=init(g);s.champion=won;s.settled=w;
}
export function displayCase(card,escape){
 if(!card?.published)return '';
 const art=regions.flatMap(r=>['닻','분수','석상','정자'].map(x=>r+' '+x));
 const medal=badges(),items=Object.values(card.garden||{}).slice(0,18).map(k=>art.indexOf(k)).filter(j=>j>=0);
 return '<article class="sheet34"><strong>선장의 기념 전시</strong><p>'+Object.values(card.badges||{}).slice(0,3).map(i=>escape(medal[i]?.name||'')).join(' · ')+'</p><p>'+Object.values(card.events||{}).slice(0,5).map(k=>escape(String(k))).join(' · ')+'</p>'+items.map(j=>sprite('garden',j,4,6,76)).join('')+'</article>';
}
