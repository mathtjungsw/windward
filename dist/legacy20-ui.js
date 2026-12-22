import {quantityPanel,wireDonation,donationLimit} from './restoration.js?v=2026.12.22-bulk';
import {sprite,related,catalog,seals,books,roleOf,pair,recap,publicCard,badges,coinOwned,missions,glyphs,effectOf,settle25} from './heritage.js?v=2026.12.22-bulk';
import {officerPortrait} from './officer-portrait.js?v=2026.12.22-bulk';
import {ISLAND_PORTS} from './island-ports.js?v=2026.12.22-bulk';
import {INLAND_CITIES,knownTown} from './inland.js?v=2026.12.22-bulk';
import {estimateBasicIncome,pendingTradeTax} from './port-income.js?v=2026.12.22-bulk';
import {init,favor,arrive,capital,exchange,day,week,zone,regions,DAY,degree,tier,arenas,ledger,note,consume,hasManager} from './legacy20.js?v=2026.12.22-bulk';
import {GOODS,PORT_BY_ID,PORTS} from './data.js?v=2026.12.22-bulk';
import {distance,capacity,usedSpace,ship} from './engine.js?v=2026.12.22-bulk';
import {DISCOVERIES} from './discoveries-catalog.js?v=2026.12.22-bulk';
import {OFFICERS} from './rumor-catalog.js?v=2026.12.22-bulk';
import {eraAt,ERAS} from './era-cycle.js?v=2026.12.22-bulk';
import {ownership,portGrowth} from './commerce.js?v=2026.12.22-bulk';
const names='교역품 도감|항구 공헌|발견 연구|항구 시설|내 상회|세계 복원|전설 부선장|세계 일주 도전|시대 수집|업적관|생산과 가공|주화첩|문명 탐사|투자 분석|섬 저택|부선장 조합|무역권 경쟁|경제 결산|세계 요리|항해 연대기'.split('|');
const groups=[['수집과 발견',[1,3,9,12,13,19]],['항구와 상회',[2,4,5,11,14,18]],['선장과 선단',[7,16,8,10,15,20]],['함께하는 세계',[6,17]]];
const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const count=o=>Object.keys(o||{}).length,fmt=n=>Math.round(n||0).toLocaleString('ko-KR'),date=t=>new Date(t+32400000).toISOString().slice(0,16).replace('T',' ')+' KST';
const port=p=>PORT_BY_ID[p]?.name||p,good=id=>GOODS[id]?.name||id;
const production=['grain','rawcotton','copper','salt','rawwool wool','rawcotton cotton','rawsilk silk','flax linen','oak timber','timber glass','goat-hide leather','rice wine'].map(r=>r.split(' '));
const cuisine=['올리브 빵:wheat oliveoil','청어 절임:driedfish salt','보리죽:barley salt','포도주 조림:wine sugar','콩 수프:beans oliveoil','향신료 과자:wheat cinnamon','수수죽:sorghum salt','대추 떡:dates grain','렌틸 스튜:lentils ginger','커피 과자:coffee sugar','기장 빵:millet sesame','병아리콩 무침:chickpeas oliveoil','생강밥:rice ginger','녹차 떡:tea rice','깨죽:sesame grain','후추 생선:driedfish pepper','콩밥:beans rice','계피차:cinnamon tea','옥수수 빵:maize salt','단팥 스튜:beans sugar','훈제 생선:driedfish timber','호밀 과자:rye sugar','카카오 음료:cacao sugar','옥수수 수프:maize beans','카사바 빵:cassava salt','구운 고구마:sweet-potato sugar','옥수수죽:maize grain','카카오 과자:cacao maize','콩찜:beans pepper','향신료 커피:coffee cinnamon','섬 생선구이:driedfish salt','빵나무 떡:breadfruit-flour sugar','해안 죽:rice driedfish','생강 음료:ginger sugar','고구마 구이:sweet-potato salt','곡물 찜:grain ginger'];
const wonders=['알렉산드리아 등대','로도스 거상','공중정원','알렉산드리아 도서관','콜로세움','만리장성','앙코르와트'];
const island='dublin colombo manila nagasaki batavia angra funchal laspalmas ribeiragrande ternate bandaneira portlouis toamasina honolulu suva papeete hangaroa hobart apia puertoayora kolonia jamestown portvila auckland'.split(' ');
const builds={customs:'관세청',market:'시장',warehouse:'창고',yard:'조선소',farm:'농장',workshop:'공방',school:'대학',light:'등대',museum:'박물관',bank:'금융소'};
const role=id=>{const o=OFFICERS.find(x=>x.id===id);return !o?'미배치':/전투|피해|명중|포격|해적|수리/.test(o.effect)?'전투':/매입|판매|상자|교역/.test(o.effect)?'교역':'탐험'};
const check=(v,m='조건이 달라졌어요. 다시 확인하세요.')=>{if(!v)throw Error(m)};
function pay(g,n,t,key="비용"){check(g.money>=n,'두카트가 부족해요.');g.money-=n;ledger(g,t,key,n)}
const benefits=['기본 세수 +3%','거래 품목 +1','특산품 한도 +10','수리비 −5%','보급비 −3%','유리 공예 추가','연구 단서 제공','항구 탐지 +10해리','전시 문장','투자 결산 바로가기'];
const asList=(g,s)=>Object.keys(s.goods).filter(k=>GOODS[k]&&!GOODS[k].legacy);
export function installLegacy(api){
 const {account,game,now,modal,run,runPort,point}=api;
 let draft=null,selected=null,undo=[],challengeFilter=0,sub=0,category='',cache={},scroll=0,page=0,seq=0,filter='',sort=0,offset=0;
 const read=async path=>{const sdk=account.sdk;if(!sdk||!account.ready)throw Error("서버에 접속한 뒤 공동 기록을 확인하세요.");return (await sdk.get(sdk.ref(account.db,'gameV2/'+path))).val()||{}};
 function open(i=0){draft=null;selected=null;undo=[];sub=0;category='';scroll=0;filter='';offset=0;cache={};sort=Number(localStorage.getItem('legacy20-sort-'+i))||0;render(i)}
 document.addEventListener('legacy20',e=>open(Number(e.detail)||0));
 async function render(i=page){
 page=i;const token=++seq,g=game(),s=g.legacy20||init({...g}),t=now(),p=g.port,z=zone(p),uid=account.uid,here=!!p&&!g.voyage&&!g.inland?.field,vis=g.visited||[],dis=DISCOVERIES.filter(d=>g.discoveries?.[d.id]),owned=OFFICERS.filter(o=>g.rumorProgress?.officers?.includes(o.id)),a=g.rumorProgress?.active,goods=asList(g,s);
 const panels=[],handlers=[],btn=(label,fn,enabled=true)=>'<button type="button" data-l20="'+(handlers.push(fn)-1)+'" '+(enabled?'':'disabled')+'>'+esc(label)+'</button>';
 const action=(label,fn,enabled=true,shared=false)=>btn(label,()=>{const f=shared?runPort.bind(null,p):run;f(async (v,c,time)=>{check(p===v.port&&!!v.voyage===!!g.voyage);const u=init(v);const result=await fn(v,u,time,c);return {ok:true,...result}},()=>render(i))},enabled);
 const link=(k,l=names[k-1])=>btn(l,()=>open(k));
 const row=(title,body='',buttons='')=>'<article><b>'+esc(title)+'</b><small>'+esc(body)+'</small><div>'+buttons+'</div></article>';
 const publish=u=>({extras:{['real/showcase25/'+uid]:publicCard(u)}});
 const choose=(label,key,on,limit,enabled=true)=>action((on?'전시 해제':'공개 전시')+' · 최대 '+limit,(v,u)=>{const a=u[key]??=[];if(on)u[key]=a.filter(k=>k!==label);else{check(a.length<limit&&!a.includes(label),'먼저 기존 전시를 해제하세요.');a.push(label)}return publish(u)},enabled);
 const grid=items=>'<div class="legacy-grid">'+items.join('')+'</div>';
 const pinned=s.pin&&dis.find(o=>o.id===s.pin);
 const spot=(id)=>api.position()||g.position;

 const options=labels=>'<select aria-label="보기 선택" id="legacy-sort">'+labels.map((v,j)=>'<option '+(sort===j?'selected':'')+' value="'+j+'">'+v+'</option>').join('')+'</select>';
 function list(items,fn,search=false){
 const records=items.filter(x=>!filter||JSON.stringify(x).toLowerCase().includes(filter.toLowerCase()));
 if(offset>=records.length)offset=0;
 return (search?'<form id="legacy-search"><input aria-label="검색" placeholder="이름 검색" maxlength="40" value="'+esc(filter)+'"><button>검색</button></form>':'')+(records.length?records.slice(offset,offset+12).map(fn).join(''):'<p>표시할 기록이 없어요.</p>')+(records.length>12?btn('이전',()=>{offset-=12;render()},offset>0)+' '+(offset+1)+'–'+Math.min(offset+12,records.length)+' / '+records.length+' '+btn('다음',()=>{offset+=12;render()},offset+12<records.length):'');
 }
 let h='';
 try{
 if(!i)h=row('나의 항해 유산','교역품 '+goods.length+'종 · 연구 완성 '+Object.values(s.study).filter(n=>n===5).length+'건 · 주화 '+count(s.coins)+'/36')+groups.map(([n,ids])=>'<h3>'+n+'</h3><div class="legacy-grid">'+ids.map(k=>link(k)).join('')+'</div>').join('');
 if(!i&&pinned)h=row('고정 연구 · '+pinned.name,pinned.region,btn('위치 보기',()=>point(pinned.point,pinned.name))+link(3))+h;
 if(i===3&&pinned)h=row('고정 연구',pinned.name,btn('지도',()=>point(pinned.point,pinned.name)));

 if(i===1){

 const all=catalog(t),earned=seals(all,s),categories=[...new Set(all.map(o=>o.category))],has=all.filter(o=>s.goods[o.id]).length;
 h=options(['전체 '+has+' / '+all.length,'미등록','다음 등급 임박','숙련도순','보존 기록'])+grid(['',...categories].map(k=>btn((category===k?'✓ ':'')+(k||'모든 분류')+(earned.includes(k)?' ⚜':''),()=>{category=k;offset=0;render()})));
 if(earned.length)h+=row('수집 인장 · 전시권',earned.join(' · '),action('인장 전시 등록',(v,u,time)=>{for(const k of earned)note(v,'수집 인장 · '+k,time)},earned.some(k=>!s.log['수집 인장 · '+k])));
 if(category&&!categories.includes(category))category='';const entries=sort===4?goods.filter(id=>!all.some(o=>o.id===id)).map(id=>({id,name:good(id),ports:[],eras:[],category:'보존'})):all;
 h+=list(entries.filter(o=>(!category||o.category===category)&&(sort!==1||!s.goods[o.id])).map(o=>{const v=s.goods[o.id],q=v?.[0]||0;return {...o,v,q,left:([100,1000,5000,20000,Infinity][tier(v)]-q)}}).sort((a,b)=>sort===2?a.left-b.left:sort===3?b.q-a.q:a.name.localeCompare(b.name,'ko')),({id,name,v,q,left,ports,category,eras})=>row(name+' · '+(v?['등록','동','은','금','명장'][tier(v)]:'미등록'),category+' · 타지 판매 '+fmt(q)+'상자 · '+((v?.[1]||0).toString(2).split('1').length-1)+'권역 · '+(tier(v)===4?'완성':left>0?'다음 '+fmt(left)+'상자':'5권역 필요')+' · '+(eras.includes(0)||eras.length===6?'전 시대':eras.map(n=>ERAS[n-1]?.name).join(', '))+' · '+[...new Set(ports.map(k=>vis.includes(k)?port(k):PORT_BY_ID[k]?.region))].join(', ')+(cuisine.some(x=>x.split(':')[1].split(' ').includes(id))?' · 조리 재료':' · 교역용')),true)}


 if(i===2)h='<p>하루 30점 · 재입항 5점, 타지 상품 10상자당 1점, 의뢰·지원 10점, 투자 1만 D당 1점</p>'+list(vis.map(k=>({k,name:port(k),v:s.ports[k]||[0]})).sort((a,b)=>Number(b.k===p)-Number(a.k===p)||b.v[0]-a.v[0]),({name,v})=>row(name+' · '+['방문객','단골 상인','공인 상인','명예 시민','도시의 영웅'][degree(v[0])],v[0]+'점 · 오늘 '+(v[1]===day(t)?v[2]:0)+'/30 · '+['50점부터 보급 할인','보급 5% 할인','상회 확장 실적','지역 기념품 ✦','도시 깃발 ⚑'][degree(v[0])]),true);
 if(i===2&&here){
 const a=s.ports[p]||[0],level=degree(a[0]),today=a[1]===day(t)?a:[0,0,0,0,0,0];
 const id=['wine','pepper','tea','silk','sugar','timber'].find(k=>!PORT_BY_ID[p]?.market?.includes(k)&&PORTS.some(x=>x.id!==p&&x.market.includes(k)));
 const task=s.tasks?.[p],q=5,reward=q*(GOODS[id]?.base||0)+300;
 h=row(port(p)+' · 오늘 남은 '+(30-today[2])+'점','입항 '+(today[3]?5:0)+' · 판매 '+Math.min(10,Math.floor(today[4]/10))+' · 투자 '+Math.min(5,Math.floor(today[5]/10000))+' · '+(level>=3?'⚜ 기념품 ':'')+(level===4?'⚑ 깃발':''),level>=2&&id?row('공인 상인 의뢰 · '+good(id)+' 5상자',reward+' D · 현지 납품 · 한국 자정까지',action(task===day(t)?'납품':task===-day(t)?'오늘 완료':'수락',(v,u,time)=>{check(day(time)===day(t)&&u.tasks?.[p]===task);u.tasks??={};if(task===day(t)){consume(v,id,q);check(v.money+reward<=1e12);v.money+=reward;ledger(v,time,'의뢰',reward);favor(v,p,time,'guild');u.tasks[p]=-day(t)}else u.tasks[p]=day(t)},task!==-day(t))):'')+h;
 }

 if(i===3)h+=options(['보유 도감','연구 중','완성'])+list(dis.filter(d=>!sort||(sort===2?s.study[d.id]===5:s.study[d.id]!==5)),d=>{
 const step=s.study[d.id]||1,peer=related(d,dis),pos=api.position()||g.position,ready=!d.era||!eraAt(t)||d.era===eraAt(t).id,next=Array.from({length:6},(_,k)=>eraAt(t+(k+1)*DAY)).find(x=>x?.id===d.era),near=ready&&distance(pos,d.point)<=Math.max(60,d.inspectRadius||0)&&(!(d.fieldCity||d.medium==='land')||g.inland?.field);
 return (d.image?'<img loading="lazy" alt="" style="float:right;width:72px;border-radius:8px;margin:12px 0 6px 10px" src="'+esc(d.image)+'">':'')+row(d.name+' · '+step+'/5',step===1&&!ready?'다음 조사 '+(next?date(next.start):'시대 확인'):step===1?'발견 지점에서 재조사 · '+fmt(distance(pos,d.point))+'해리'+(s.facilities[p]?.school<=t||pair(g,p).hint==='연구'?' · 연관 자료 '+(peer?.name||'같은 분류 추가 탐사'):''):step===3?'같은 분류 · '+(peer?.name||'추가 발견 필요'):d.description,action(pinned===d?'고정 해제':'계획서 고정',(v,u)=>{if(u.pin===d.id)delete u.pin;else u.pin=d.id})+btn('지도',()=>point(d.point,d.name))+(step<5?action(['','현장 재조사','자료 비교','발견 연결','주석 완성'][step],(v,u,time)=>{check((u.study[d.id]||1)===step);u.study[d.id]=step+1;if(step===4){if(u.pin===d.id)delete u.pin;note(v,'연구 · '+d.name,time);const r=regions.indexOf(d.region);if(r>=0)u.coins[r*5+3]=1}},step===1?near:step===3?!!peer:true):'✓ 연구 완료'))
 },true);
 if(i===4){
 if(!here)h='시설을 살펴보려면 항구에 정박하세요.';
 else{const c=(await account.readShared('ports',p))?.content||{},limit=3+portGrowth(c,p).stage,b=c.build20||{},owner=ownership(c).ownerUid===uid;
 h=row(port(p)+' · '+count(b)+' / '+limit,'공사 24시간 · 소유권이 바뀌어도 유지 · '+(owner?'건설 가능':'과반 소유자만 건설 가능'),action('시설 정보 갱신',(v,u,time,c)=>{u.facilities[p]=Object.fromEntries(Object.entries(c.build20||{}).sort((a,b)=>a[1]-b[1]).slice(0,limit))},true,true));
 h+=Object.entries(builds).map(([k,name],j)=>{const cost=[100000,250000,500000][j%3];return row(name+' · '+benefits[j],b[k]?b[k]>t?date(b[k])+' 완공':Object.entries(b).sort((a,b)=>a[1]-b[1]).slice(0,limit).some(([id])=>id===k)?'완공':'성장 하락으로 중지':fmt(cost)+' D',!b[k]?action('건설',(v,u,time,c)=>{check(ownership(c).ownerUid===uid&&!c.build20?.[k]&&count(c.build20)<3+portGrowth(c,p).stage);pay(v,cost,time,"건설");(c.build20??={})[k]=time+DAY;u.facilities[p]={...c.build20}},owner&&count(b)<limit,true):((k==='bank'?link(14):k==='museum'&&b[k]<=t?'⚜ '+port(p):'')+action('철거 · 환급 없음',(v,u,time,c)=>{check(ownership(c).ownerUid===uid&&c.build20?.[k]===b[k]&&time>=b[k]+7*DAY);delete c.build20[k];delete u.facilities[p]?.[k]},owner&&t>=b[k]+7*DAY,true)))}).join('')}}
 if(i===5||i===16){
 const n=Object.values(s.ports).filter(x=>x[0]>=150).length,limit=n>=20?20:n>=10?10:n>=5?6:3;
 h=row(s.company||'상회 설립',s.company?'본사 '+port(s.hq)+' · 지점 '+(count(s.branches)-1)+' / '+limit:'정박 필요 · 방문 '+vis.length+'/10 · 교역품 '+goods.length+'/20',!s.company?'<input id="company20" placeholder="상호" maxlength="14">'+action('설립 10만 D',(v,u,time)=>{const name=document.querySelector('#company20').value.trim();check(!u.company&&name&&here&&vis.length>=10&&goods.length>=20,'상호와 설립 조건을 확인하세요.');pay(v,100000,time);u.company=name;u.hq=p;u.branches[p]=1;note(v,'상회 설립',time)},here&&vis.length>=10&&goods.length>=20):action('현지 지점 5만 D',(v,u,time)=>{check(!u.branches[p]&&count(u.branches)<=limit);pay(v,50000,time);u.branches[p]=1},here&&!s.branches[p]&&count(s.branches)<=limit));
 h+=Object.keys(s.branches).map(k=>row(port(k),OFFICERS.find(o=>o.id===s.managers[k])?.name||'지점장 없음',s.managers[k]?action('해임',(v,u,time)=>{const id=u.managers[k];check(id);(u.rest??={})[id]=time+DAY;delete u.managers[k];delete u.pairs?.[k]}):'')).join('');
 if(s.company){
 const territories=new Set(Object.keys(s.branches).map(zone).filter(x=>x>=0));
 h+=row('상회 문장 '+(glyphs[s.crest||0])+' · '+territories.size+'권역',territories.size>=3?'⚜ 대륙 상회':'3권역 진출 시 대륙 상회',grid(glyphs.map((icon,k)=>action(icon,(v,u)=>{u.crest=k}))));
 for(const k of Object.keys(s.branches)){
 const job=s.jobs?.[k],closed=PORT_BY_ID[k]?.active===false||!PORT_BY_ID[k],items=g.inland?.warehouses?.[k]||{};
 const close=action('폐점 · 환급 없음',(v,u)=>{check(k!==u.hq&&!u.managers[k]&&!u.jobs?.[k]&&!count(v.inland?.warehouses?.[k]));delete u.branches[k];delete u.industry?.[k]},k!==s.hq&&!job&&!s.managers[k]&&!count(items));
 h+=row(port(k)+' · '+(s.industry?.[k]||'시설 미선택'),Object.entries(items).map(([id,x])=>good(id)+' '+x.qty).join(' · ')||'보관 화물 없음',close+(closed&&job?action('본사로 주문 회수',(v,u)=>{check(!u.jobs[u.hq]&&u.jobs[k]);u.jobs[u.hq]=u.jobs[k];delete u.jobs[k]},!s.jobs[s.hq]):''));
 }
 }
 if(here&&s.branches[p]&&s.managers[p]){
 const fx=pair(g,p),stock=catalog(t).filter(x=>x.ports.includes(p)),guide=stock.slice(0,4).map(x=>x.name+' '+GOODS[x.id].base+' D').join(' · ');
 h+=row('현지 조합 추천 · '+port(p),'기준가 '+guide+' · '+(fx.buy?'매입 −'+fx.buy*100+'%':fx.repair?'수리 −'+fx.repair*100+'%':fx.food?'보급 −3%':fx.hint==='연구'?dis[0]?.description||'발견 후 연구 가능':fx.hint==='위험'?'항구 밖 해역에서는 해적의 반격에 주의하세요.':fx.hint?fx.hint+' · '+stock[0]?.name:'동행을 지정하세요.'),btn('추천 의뢰 보기',()=>api.menu('guild'))+link(2));
 }

 if(here&&s.branches[p]){h+=row('동행 '+roleOf(a)+' × 현지 '+roleOf(s.managers[p]),'동행과 지점장 조합은 정박 중에만 적용됩니다.',link(11));
 if(!s.managers[p])h+=owned.map(o=>row(o.name,roleOf(o.id)+' · '+(()=>{const fx=pair({...g,legacy20:{...s,managers:{[p]:o.id}}},p);return fx.buy?'매입 −'+(100*fx.buy)+'%':fx.repair?'수리 −'+(100*fx.repair)+'%':fx.food?'보급 −3%':fx.hint||'동행 필요'})()+' · 해임 후 24시간 대기',action('지점장 임명',(v,u,time)=>{check(!u.managers[p]&&!hasManager(v,o.id)&&!Object.values(v.harborOfficers||{}).includes(o.id)&&o.id!==v.rumorProgress.active&&!(u.rest?.[o.id]>time));u.managers[p]=o.id;(u.pairs??={})[p]=role(o.id)},o.id!==a&&!hasManager(g,o.id)&&!Object.values(g.harborOfficers||{}).includes(o.id)&&!(s.rest?.[o.id]>t)))).join('')}
 }
 if(i===6){
 const round=Math.floor((day(t)-20805)/14),id=((round%7)+7)%7,path='real/restoration20/'+id,r=await read(path),goals={cash:3000000,timber:2000,clay:1500,copper:500},done=x=>count(x.people)>=3&&Object.entries(goals).every(([k,n])=>x[k]===n);
 h=row(wonders[id]+' · 공동 가상 복원',count(r.people)+'명 / 3명 · '+date((20805+(round+1)*14)*DAY-32400000)+' 교대 · 미완성 기여는 다음 같은 사업까지 유지합니다. 반환 불가 · 석재와 철은 도기와 구리로 대체합니다.');

 let saving=false;
 for(const [k,n] of Object.entries(goals)){
 const cash=k==='cash',item=k==='clay'?'porcelain':k,total=r[k]||0;
 const stock=cash?Math.min(50000,g.money):(g.cargo[item]?.qty||0),name=cash?'두카트':good(item);
 const max=donationLimit(stock,total,n);
 async function submit(q){
  if(saving||seq!==token)return;
  if(cash&&!confirm('두카트 '+fmt(q)+' 기부 · 반환할 수 없어요.'))return;
  const root=document.querySelector('#legacy20');
  saving=true;root.inert=true;
  const status=root.querySelector('#business-result');
  status.textContent='기부를 처리하고 있어요.';
  try{
   const result=await run((v,c,time)=>{
    check(Math.floor((day(time)-20805)/14)===round,'사업이 바뀌었어요. 다시 확인하세요.');
    check(Number.isInteger(q)&&q>0&&q<=max);
    if(cash)pay(v,q,time,'기부');
    else{
     check(v.cargo[item]?.qty===stock,'화물 수량이 달라졌어요. 다시 확인하세요.');
     consume(v,item,q);
    }
    const next={...r,[k]:total+q,rev:(r.rev||0)+1,by:uid,people:{...r.people,[uid]:true},names:{...r.names,[uid]:account.name||"선장"},round};
    (init(v).donated??={})[id]=1;
    return {ok:true,extras:{[path]:next},message:name+' '+fmt(q)+(cash?'':'상자')+' 기부 완료'};
   });
   if(seq!==token||!root.isConnected||!account.ready)return;
   if(!result){
    const latest=await read(path);
    if(seq!==token||!root.isConnected)return;
    if((latest.rev||0)===(r.rev||0)&&Math.floor((day(now())-20805)/14)===round&&game().cargo[item]?.qty===g.cargo[item]?.qty)return;
    api.toast('복원 현황이 바뀌었어요. 최신 수량을 확인하고 다시 선택하세요.');
   }
   await render(i);
  }catch(e){api.toast(e.message,'error')}
  finally{root.inert=false;saving=false}
 }
 if(cash)h+=row(name,fmt(total)+' / '+fmt(n),btn('기부 '+fmt(max),()=>submit(max),max>0));
 else{
  h+=row(name+' · '+fmt(total)+' / '+fmt(n),'남은 목표 '+fmt(n-total)+'상자 · 보유 '+fmt(stock)+'상자',quantityPanel(item,name,stock,total,n));
  if(max)panels.push({item,stock,total,goal:n,name,title:wonders[id],submit});
 }
 }
 h+=action('참여 명판 · 기념 카드 받기',(v,u,time)=>{check(done(r)&&r.people?.[uid]);note(v,'복원 · '+wonders[id],time)},done(r)&&r.people?.[uid]&&!s.log['복원 · '+wonders[id]]);
 const full=Object.entries(goals).every(([k,n])=>r[k]===n);
 if(full&&!done(r)&&!r.people?.[uid])h+=action('현장 지원으로 참여',(v,u,time)=>{check(Math.floor((day(time)-20805)/14)===round);return {extras:{[path]:{...r,round,by:uid,rev:r.rev+1,people:{...r.people,[uid]:true},names:{...r.names,[uid]:account.name||'선장'}}}}});
 const sites=[[29.89,31.21],[28.23,36.45],[44.42,32.54],[29.91,31.2],[12.49,41.89],[116.57,40.43],[103.87,13.41]];
 for(let j=0;j<wonders.length;j++){
 const data=j===id?r:await read('real/restoration20/'+j);if(!done(data))continue;
 h+=row('복원 완료 · '+wonders[j],Object.values(data.names||{}).join(' · ')||'이전 참여자 '+count(data.people)+'명',btn('지도 표식',()=>point(sites[j],wonders[j]))+action('기념 카드',(v,u,time)=>{check(data.people[uid]);note(v,'복원 · '+wonders[j],time)},!!data.people[uid]&&!s.log['복원 · '+wonders[j]]));
 }

 }
 if(i===7)h='<p>게임용 재현 초상과 창작 장비 · 동행 중 세 항구 방문과 두 구간 교역, 조합 의뢰를 완료하세요.</p>'+list(owned,o=>{
 const b=s.crew[o.id]||{visits:[],legs:0},cities=b.visits.filter(k=>o.name!=='장보고'||['busan','nagasaki','shanghai','macau','manila'].includes(k)),target=o.challenge?.ports?.find(k=>PORT_BY_ID[k]&&k!==o.port)||o.tavern,ready=(!target||b.visits.includes(target))&&b.guild>=1&&here&&a===o.id&&cities.length>=3&&b.legs>=2&&p===o.port;
 return '<div class="legend25">'+officerPortrait(o.id)+sprite('gear',OFFICERS.indexOf(o),5,10)+'</div>'+row(o.name+' · '+(b.star?'전설':o.title),o.story+' · 창작 임무 「'+o.title+'」 · '+(target?port(target)+' 방문 '+(b.visits.includes(target)?'✓':'필요'):'')+' · 동행 중 조합 의뢰 '+(b.guild||0)+'/1 · '+(o.name==='장보고'?'동아시아 ':'')+'동행 입항 '+cities.length+'/3 · 타지 교역 '+b.legs+'/2 · '+port(o.port)+'에서 '+good(o.challenge?.cargo||'timber')+' 1상자로 장비 복원 · '+o.effect,b.star?(effectOf(o)?'주력 능력 ×1.1':'전용 단서 · '+o.story):action('장비 복원 · 전설 승급',(v,u,time)=>{check(!u.crew[o.id].star&&v.rumorProgress.active===o.id);consume(v,o.challenge?.cargo||'timber',1);u.crew[o.id].star=true;note(v,'전설 · '+o.name,time)},ready))
 },true);
 if(i===8){
 const c=s.challenge,kills=g.rankProgress?.pirateKills||0;
 h='<p>일주 도전은 리스본에서 출발해 대서양·인도양·태평양을 순서대로 거쳐 복귀합니다. 역방향도 가능해요. 구조·극지 통과 시 중단됩니다.</p>';
 h+=['거래 없이 일주','뗏목으로 다른 항구 도착','항해력 80일 내 일주','6권역 타지 교역','한 품목 이익 100만 D','운하 없이 일주','해적 30척 토벌'].map((label,id)=>{
 const active=c?.id===id,ok=active&&[c.returned,c.travel,c.returned&&(c.elapsed??(g.day-c.start))<=80,count(c.zones)>=6,Math.max(0,...Object.values(c.profit))>=1e6,c.returned,kills-c.kills>=30][id];
 return row(label,(s.wins[id]!=null?'최고 '+s.wins[id]+'일 · ':'')+(active?'진행 중 · '+fmt(g.day-c.start)+'일 · 관문 '+c.path.length+'/3 · '+count(c.zones)+'권역 · 해적 '+(kills-c.kills):''),
 active?action('완주 기록',(v,u,time)=>{check(u.challenge?.id===id&&ok);u.wins[id]=Math.min(u.wins[id]??Infinity,Math.ceil(c.elapsed??(v.day-c.start)));note(v,label,time);delete u.challenge},ok)+action('포기',(v,u)=>{delete u.challenge}):action('등록',(v,u)=>{check(!u.challenge);u.challenge={id,start:v.day,origin:p,path:[],zones:{},profit:{},kills}},!c&&here&&(![0,2,5].includes(id)||p==='lisbon')&&(id!==1||g.shipTier===0))) }).join('')}
 if(i===9)h='<p>지정 상품 세 종류를 매입하고 같은 시대에 조합 의뢰 두 건을 마치세요. 이전 기록은 완료 칸으로 유지해요. 선박의 돛과 문장만 바뀌며 성능은 유지됩니다.</p>'+ERAS.map(e=>{const n=e.id,arr=s.eras[n]||[],m=s.missions?.[n]||0;return sprite('ships',n-1,3,2,180)+row(e.name+(eraAt(t)?.id===n?' · 현재':''),'지정 매입 '+missions[n-1].map(k=>good(k)+(arr.includes(k)?' ✓':'')).join(' · ')+' ('+arr.length+'/3) · 조합 의뢰 '+m+'/2',s.coins[29+n]?action(s.skin===n?'기본 외형 복귀':'기념선 적용',(v,u)=>{u.skin=u.skin===n?0:n}):action('주화와 기념선 수집',(v,u,time)=>{check(!u.coins[29+n]);u.coins[29+n]=1;note(v,e.name+' 기념선',time)},arr.length===3&&m>=2))}).join('');
 if(i===10){
 const metrics=[['교역',g.trades,g.profit,goods.length,Object.values(s.goods).reduce((r,x)=>r+x[0],0),Object.values(s.goods).filter(x=>tier(x)>0).length],['탐험',dis.length,vis.length,count(s.study),count(s.books),count(s.wins)],['투자',count(s.invest),...([0,1,2].map(j=>Object.values(s.invest).reduce((r,x)=>r+x[j],0))),count(s.facilities)],['경영',count(s.branches),count(s.managers),s.made,count(s.dishes),s.garden.filter(Boolean).length],['수집',count(s.coins),owned.length,count(s.eras),count(s.log),count(s.crew)],['전투',g.rankProgress?.pirateKills,g.rankProgress?.fleetDefeats,g.rankProgress?.duelWins,g.shipTier+1,count(s.wins)],['협력',g.projectStats?.freight,g.guild?.completed,count(s.donated),count(s.race?.ports),count(s.ports)],['항해',g.day,vis.length,count(s.wins),count(s.ports),count(s.eras)],['퀴즈',s.answers,s.correct,s.quizMoney,s.streak,s.best],['선박',g.shipTier+1,g.fleetCount,capacity(g),count(s.wins),count(s.crew)]];

 const all=badges(metrics,s),won=all.filter(x=>x.won),fresh=won.filter(x=>!s.medals?.[x.id]);
 h=options([...metrics.map(x=>x[0]),'추천 3개','진행 중','완료'])+row('훈장 '+won.length+'/200','전시 중 '+(s.featured||[]).length+'/3',fresh.length?action('새 훈장 '+fresh.length+'개 수령',(v,u,time)=>{for(const x of fresh)(u.medals??={})[x.id]=1;note(v,'첫 훈장',time)}):'');
 h+=list(sort<10?all.filter(x=>x.i===sort):sort===12?won:all.filter(x=>!x.won).sort((a,b)=>b.v/b.n-a.v/a.n).slice(0,sort===10?3:200),o=>row((o.won?'🏅 ':'')+o.name,fmt(o.v)+' / '+fmt(o.n),s.medals?.[o.id]?choose(o.id,'featured',s.featured?.includes(o.id),3):link([1,3,14,5,12,8,6,8,3,9][o.i],'관련 메뉴')),true);
 }


 if(i===11){
 const b=s.branches[p],job=s.jobs?.[p];
 h=row(port(p)||'항해 중','지점에서 4시간 작업 · 1~100상자 · 수령할 때 적재 공간 필요',link(5));
 if(job)h+=row(good(job.id)+' '+job.n+'상자',date(job.end),action('수령',(v,u,time)=>{check(u.jobs[p]?.end===job.end&&time>=job.end&&capacity(v)-usedSpace(v)>=job.n,'화물 공간과 완료 시각을 확인하세요.');const x=v.cargo[job.id]??={qty:0,cost:0};x.qty+=job.n;x.cost+=job.cost;(u.lots[job.id]??=[]).push(['',job.n]);u.made=(u.made||0)+job.n;delete u.jobs[p]},here&&t>=job.end));
 else if(here&&b){const industry=s.industry?.[p];h+=row('현재 시설 · '+(industry||'미선택'),'작업 중 변경 불가',grid(['농장','광산','공방'].map(k=>action(k,(v,u)=>{check(!u.jobs?.[p]);(u.industry??={})[p]=k},k!==industry))));h+='<p>예상 완료 '+date(t+DAY/6)+' · 원료의 매입 원가는 생산품으로 이어집니다.</p><label>주문 수량 <input id="qty20" type="number" min="1" max="100" value="10"></label>';
 h+=production.concat(s.facilities[p]?.workshop<=t?[['glass','porcelain']]:[]).filter((r,j)=>j===12||industry===(j<2?'농장':j<4?'광산':'공방')).map(r=>{const id=r.at(-1),mat=r.length>1?r[0]:null,fee=mat?10:GOODS[id].base;
 return row(good(id), (mat?good(mat)+' 1상자 + ':'')+fee+' D / 상자',action('주문',(v,u,time)=>{const n=Number(document.querySelector('#qty20').value);check(Number.isInteger(n)&&n>=1&&n<=100&&!u.jobs?.[p]);const cost=fee*n+(mat?Math.round((v.cargo[mat]?.cost||0)*n/(v.cargo[mat]?.qty||1)):0);if(!confirm(good(id)+' '+n+'상자 · 수수료 '+fmt(fee*n)+' D · 총원가 '+fmt(cost)+' D · '+date(time+DAY/6)+' 완료'))throw Error('주문을 취소했습니다.');if(mat)consume(v,mat,n);pay(v,n*fee,time,'생산');(u.jobs??={})[p]={id,cost,n,end:time+DAY/6}}))}).join('')}}

 if(i===12){
 h=row('기념 주화 '+Array.from({length:36},(_,j)=>coinOwned(g,s,j)).filter(Boolean).length+'/36','바람의 항로 창작 주화 · 선택하면 앞뒤 문양을 확대합니다.');
 for(let j=0;j<7;j++){
 const ids=Array.from({length:j===6?6:5},(_,k)=>j*5+k),complete=ids.every(k=>coinOwned(g,s,k));
 h+='<h3>'+(j===6?'시대':regions[j])+(complete?' · 진열대 완성':'')+'</h3>'+grid(ids.map(k=>{
 const owned=coinOwned(g,s,k),label=k>=30?ERAS[k-30].name:['입항','타지 교역','공헌 150','연구','의뢰'][k%5];
 return owned?'<details><summary><img loading="lazy" width="72" alt="" src="assets/atlas25/coins/'+k+'a.svg">'+label+'</summary><img style="width:100%" alt="앞면" src="assets/atlas25/coins/'+k+'a.svg"><img style="width:100%" alt="뒷면" src="assets/atlas25/coins/'+k+'b.svg"><small>'+(k>=30?ERAS[k-30].years:regions[j]+' · 전 시대')+' · 앞면의 '+['닻','범선','태양','별','나침반','파도'][k%6]+'와 뒷면의 방위 문장</small></details>':'<small>○ '+(k>=30||vis.some(id=>zone(id)===j)?label:'미방문')+'</small>';
 }));
 }}
 if(i===13)h=books.map(([name,k,city,first,second,hint],j)=>{
 const n=s.books[j]||0,site=DISCOVERIES.find(d=>d.id===first),other=DISCOVERIES.find(d=>d.id===second),req=[true,!!g.discoveries[first],!!g.discoveries[second],knownTown(g,city),s.study[first]===5||s.study[second]===5];
 return sprite('civil',j,2,3,320)+row(name+' · '+n+'/5',[port(k)+'에서 전해진 소문 · '+hint,'현장 조사 · '+site.name,'연관 유물 · '+other.name,'육상 탐방 · '+INLAND_CITIES[city].name,'두 자료 중 하나의 연구를 완성하세요.','문명 카드와 전시 배경 획득'][n],n<5?action('다음 장',(v,u,time)=>{check((u.books[j]||0)===n);u.books[j]=n+1;if(n===4)note(v,name+' 문명 카드',time)},req[n])+(n===4?link(3):''):action(s.backdrop===j?'배경 해제':'정원 배경으로',(v,u)=>{if(u.backdrop===j)delete u.backdrop;else u.backdrop=j}))}).join('');





 if(i===14){

 const ids=[...new Set([...(g.investedPorts||[]),...Object.keys(s.invest)])];
 h=options(['투자액','배당','인출','순회수율','원금','지분율','미수금','예상 인출 손실'])+row('조회 '+date(t),'확인 전 배당은 합산하지 않으며 과거 자료는 추정치로 표시합니다.',btn('잔액 갱신',()=>{cache={};render()}));
 const items=[];for(let j=0;j<ids.length;j+=6){
 await Promise.all(ids.slice(j,j+6).map(async k=>{
 const [x,y,w]=s.invest[k]||[0,0,0];let c=cache[k];
 if(!c)try{c=cache[k]=(await account.readShared('ports',k)).content}catch{}
 const total=c?ownership(c).total:0,principal=c?.investors?.[uid]||0,share=total?principal*100/total:0,opening=s.opening?.[k]??Math.max(0,principal+Math.round(y/.8)-x),base=opening+x;
 const pending=c?pendingTradeTax(c,uid)+(estimateBasicIncome(c,k,uid,ownership(c).ownerUid,t).accrued||0):0;
 items.push({k,name:port(k),unknown:!c,opening,base,nums:[x,w,y,base?(w+y-base)*100/base:0,principal,share,pending,Math.round(principal*.2)]});
 }));if(token!==seq)return;}
 h+=list(items.sort((a,b)=>b.nums[sort]-a.nums[sort]),({k,name,unknown,opening,base,nums:[x,w,y,r,m,f,d,l]})=>row(name+' · '+(unknown?'조회 지연':m?f>50?'과반':'지분 보유':'과거 투자'),(unknown?'':('원금 '+fmt(m)+' · '+f.toFixed(2)+'% · 미수 '+fmt(d)+' · 예상 인출 손실 '+fmt(l)+' D · '))+'개시 '+(s.opening?.[k]==null?'추정 ':'')+fmt(opening)+' · 추가 '+fmt(x)+' · 배당 '+(s.invest[k]?fmt(w):'—')+' · 인출 '+fmt(y)+' · 회수율 '+(base&&!unknown?r.toFixed(2)+'%':'—')),true)}



 if(i===15){

 const n=vis.filter(k=>(ISLAND_PORTS[k]||island.includes(k))&&PORT_BY_ID[k]&&PORT_BY_ID[k].active!==false).length,limit=s.size||6,cost=limit===6?200000:500000;
 h=row('나의 섬 · '+(s.shareGarden?'공개':'비공개'),'섬 방문 '+n+'/3 · 본사 '+(s.hq?port(s.hq):'필요'),link(5));
 if(s.hq&&(n>=3||s.garden.length)){
 draft??=[...s.garden];const art=regions.flatMap(r=>['닻','분수','석상','정자'].map(x=>r+' '+x));
 const slot=j=>{const old=[...draft];undo.push(old);const src=draft.indexOf(selected);if(src>=0&&selected)draft[src]=old[j]||'';draft[j]=selected||'';draft=Array.from(draft,x=>x||'');selected=null;render()};
 h+=(s.backdrop!=null?sprite('civil',s.backdrop,2,3,360):'')+row('배치 미리보기 · '+limit+'칸',selected?selected+' 배치할 칸을 선택하세요.':'아래 장식을 선택하세요. 빈손으로 놓인 칸을 누르면 회수합니다.');
 h+='<div class="garden25">'+Array.from({length:limit},(_,j)=>btn(draft[j]||'빈칸 '+(j+1),()=>slot(j)).replace('<button ','<button data-slot="'+j+'" ').replace('>', '>'+(draft[j]?sprite('garden',art.indexOf(draft[j]),4,6,72):''))).join('')+'</div>';
 h+=btn('한 단계 취소',()=>{draft=undo.pop();render()},undo.length)+btn('전체 취소',()=>{draft=null;undo=[];selected=null;render()})+action('배치 저장',(v,u)=>{const full=draft.filter(Boolean);check(new Set(full).size===full.length&&draft.length<=limit&&full.every(x=>{const j=art.indexOf(x);return j>=0&&coinOwned(v,u,Math.floor(j/4)*5+j%4)}));u.garden=draft.slice();return publish(u)})+action(s.shareGarden?'공개 해제':'저장한 정원 공개',(v,u)=>{u.shareGarden=!u.shareGarden;return publish(u)})+(limit<18?action('6칸 확장 '+fmt(cost)+' D',(v,u,time)=>{check((u.size||6)===limit);pay(v,cost,time);u.size=limit+6}):'');
 h+=grid(art.map((name,j)=>btn(name,()=>{selected=name;render()},coinOwned(g,s,Math.floor(j/4)*5+j%4)).replace('<button ','<button data-art="'+j+'" draggable="true" ').replace('>','>'+sprite('garden',j,4,6,56))));
 }}




 if(i===17){await settle25(account,g,t);
 const w=week(t);h='<p>타 권역 상품 10상자당 1점 · 상품별 하루 20점 · 새 판매항 5점 · 월요일 0시 교체</p>';
 for(const r of arenas(t)){const data=await read('real/race20/'+w+'/'+r),top=Object.entries(data).sort((a,b)=>b[1].score-a[1].score).slice(0,5);
 h+=row(regions[r]+' · 내 점수 '+(data[uid]?.score||0),top.map(([id,x],j)=>(j+1)+'위 '+x.name+' '+x.score+'점').join(' · ')||'참여자가 없습니다.')}
 h+=row('지난주 우승 보급 5%',regions.filter((_,j)=>s.champion?.[j]===w).join(', ')||'우승 권역 없음',btn('정산 확인',async()=>{await settle25(account,game(),now());render()}));
 }
 if(i===18){
 h=options(['이번 주','지난주','월별','일별'])+'<p>기록이 시작된 이후의 거래 기준 · 손익은 판매 대금에서 매입 원가를 뺀 금액입니다.</p>';
 if(sort<3)h+=row('직전 기간과 비교',recap(s,t,sort).map(([k,v,b])=>k+' '+(v==null||b==null?'자료 공백':fmt(v-b)+' D'+(b?' ('+((v-b)*100/Math.abs(b)).toFixed(1)+'%)':''))).join(' · '));

 const summary=o=>Object.entries(o).map(([k,v])=>k+' '+fmt(v)+' D').join(' · ')||'기록 없음';
 if(sort<2){const sum={};for(const [d,x] of Object.entries(s.days))if(Math.floor((+d+3)/7)===week(t)-sort)for(const [k,v] of Object.entries(x))sum[k]=(sum[k]||0)+v;
 h+=row('교역 손익 '+fmt(sum.손익)+' D · 순투자 '+fmt((sum.투자||0)-(sum.인출||0))+' D',summary(sum))}
 else h+=Object.entries(sort===2?s.months:s.days).reverse().map(([k,x])=>row(sort===2?k:new Date(k*DAY).toISOString().slice(0,10),summary(x))).join('')}
 if(i===19){if(!localStorage.getItem('legacy20-sort-19')&&z>=0)sort=z;h=options(regions)+cuisine.slice(sort*6,sort*6+6).map((text,j)=>{
 const [name,raw]=text.split(':'),ids=raw.split(' '),k=sort*6+j,repeat=s.dishes[k];
 return sprite('cuisine',k,6,6,110)+row(name+(repeat?' ✓':''),'지역 재료를 활용한 창작 요리 · '+ids.map(good).join(' + ')+' 각 1상자 · '+regions[sort]+' 정박 필요',action(repeat?'다시 조리 · 보급 +0.5일':'요리 등록',(v,u,time)=>{check(!!u.dishes[k]===!!repeat&&here&&z===sort);if((repeat||v.guild?.active?.some(o=>ids.includes(o.good)))&&!confirm('의뢰용 재료도 소비할 수 있습니다. 조리할까요?'))throw Error('조리를 취소했어요.');for(const id of ids)consume(v,id,1);if(repeat){check(v.food+.5<=ship(v).supply,'보급 공간이 부족해요.');v.food+=.5;check(usedSpace(v)<=capacity(v),'적재 공간이 부족해요.')}else{u.dishes[k]=1;note(v,'요리 · '+name,time);if(Array.from({length:6},(_,j)=>u.dishes[sort*6+j]).every(Boolean))note(v,regions[sort]+' 식기 장식',time)}},here&&z===sort&&ids.every(id=>g.cargo[id]?.qty))) }).join('');
 }if(i===20){
 const all=Object.entries(s.log).sort((a,b)=>b[1][0]-a[1][0]),years=[...new Set(all.map(([,v])=>date(v[0]).slice(0,4)))];
 h=options(['전체 기록','연구','전설','복원','요리','수집 인장',...years])+list(all.filter(([k,v])=>!sort||(sort<6?k.startsWith(['','연구','전설','복원','요리','수집 인장'][sort]):date(v[0]).startsWith(years[sort-6]||''))),([title,[time,d]])=>row(title,date(time)+' · 항해 '+d+'일째',choose(title,'pinned',s.pinned?.includes(title),5)),true);
 }
 }catch(e){h='기록을 열지 못했습니다. '+esc(e.message)+btn('다시 확인',()=>render(i))}
 if(token!==seq)return;
 modal(i?names[i-1]:'수집과 경영',i?'항해 유산 · '+i+'/20':'선장 기록실','<style>.garden25{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));background:#dfe9d7;padding:6px;border-radius:12px}.garden25 button{font-size:12px;overflow-wrap:anywhere}.legend25{display:flex;gap:8px;align-items:center}.legend25 .officer-portrait{width:100px;height:100px;position:static}#legacy20 details summary{cursor:pointer;display:grid}#legacy20 article{clear:both}#legacy20 .art25{pointer-events:none}#legacy20 article{border-bottom:1px solid #b4c6bb;padding:14px 2px}#legacy20 small{display:block;line-height:1.65;color:#425f57;margin:6px 0}#legacy20 button,#legacy20 input,#legacy20 select{min-height:44px;border:1px solid #9bb5a9;border-radius:7px;background:#f0f5ed;color:#174e54;padding:8px 12px;margin:3px;max-width:100%}#legacy20 .art25{max-width:calc(100% - 10px)!important}#legacy20 button:disabled{opacity:.55}.legacy-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(128px,1fr))}#legacy20 form{display:flex}#legacy20 input{min-width:0}#legacy20 h3{margin:16px 0 5px}</style><section id="legacy20">'+(i?link(0,'← 수집과 경영'):'')+'<p id="business-result" role="status"></p>'+h+'</section>','wide');
 const host=document.querySelector('#legacy20');host.querySelectorAll('[data-l20]').forEach(b=>b.onclick=()=>Promise.resolve(handlers[b.dataset.l20]()).catch(e=>api.toast(e.message)));
 for(const panel of panels)wireDonation(host.querySelector('[data-item="'+panel.item+'"]'),panel);
 const pane=host.parentElement;pane.scrollTop=scroll;
 host.addEventListener('click',()=>{scroll=pane.scrollTop},true);
 host.querySelectorAll('[data-art]').forEach(b=>b.ondragstart=e=>{if(!b.disabled)e.dataTransfer.setData('text/plain',b.dataset.art)});
 host.querySelectorAll('[data-slot]').forEach(b=>{b.ondragover=e=>e.preventDefault();b.ondrop=e=>{e.preventDefault();const n=Number(e.dataTransfer.getData('text/plain'));const art=host.querySelector('[data-art="'+n+'"]');if(art&&!art.disabled){selected=art.textContent;b.click()}}});

 const pick=host.querySelector('select');if(pick)pick.onchange=()=>{sort=Number(pick.value);localStorage.setItem('legacy20-sort-'+i,String(sort));offset=0;render()};
 const form=host.querySelector('form');if(form)form.onsubmit=e=>{e.preventDefault();filter=form.querySelector('input').value;offset=0;render()};
 }
 return open;
}

