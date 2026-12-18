import {init,arrive,capital,exchange,day,week,zone,regions,DAY,degree,tier,arenas,ledger,note,consume,hasManager} from './legacy20.js?v=2026.12.18-legacy';
import {GOODS,PORT_BY_ID,PORTS} from './data.js?v=2026.12.18-legacy';
import {distance,capacity,usedSpace,ship} from './engine.js?v=2026.12.18-legacy';
import {DISCOVERIES} from './discoveries-catalog.js?v=2026.12.18-legacy';
import {OFFICERS} from './rumor-catalog.js?v=2026.12.18-legacy';
import {eraAt,ERAS} from './era-cycle.js?v=2026.12.18-legacy';
import {ownership,portGrowth} from './commerce.js?v=2026.12.18-legacy';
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
function pay(g,n,t){check(g.money>=n,'두카트가 부족해요.');g.money-=n;ledger(g,t,'비용',n)}
const benefits=['기본 세수 +3%','거래 품목 +1','특산품 한도 +10','수리비 −5%','보급비 −3%','유리 공예 추가','연구 단서 제공','항구 탐지 +10해리','전시 문장','투자 결산 바로가기'];
const asList=(g,s)=>Object.keys(s.goods).filter(k=>GOODS[k]&&!GOODS[k].legacy);
export function installLegacy(api){
 const {account,game,now,modal,run,runPort,point}=api;
 let page=0,seq=0,filter='',sort=0,offset=0;
 const read=async path=>{const sdk=account.sdk;if(!sdk||!account.ready)throw Error("서버에 접속한 뒤 공동 기록을 확인하세요.");return (await sdk.get(sdk.ref(account.db,'gameV2/'+path))).val()||{}};
 function open(i=0){filter='';offset=0;sort=Number(localStorage.getItem('legacy20-sort-'+i))||0;render(i)}
 document.addEventListener('legacy20',e=>open(Number(e.detail)||0));
 async function render(i=page){
 page=i;const token=++seq,g=game(),s=g.legacy20||init({...g}),t=now(),p=g.port,z=zone(p),uid=account.uid,here=!!p&&!g.voyage&&!g.inland?.field,vis=g.visited||[],dis=DISCOVERIES.filter(d=>g.discoveries?.[d.id]),owned=OFFICERS.filter(o=>g.rumorProgress?.officers?.includes(o.id)),a=g.rumorProgress?.active,goods=asList(g,s);
 const handlers=[],btn=(label,fn,enabled=true)=>'<button type="button" data-l20="'+(handlers.push(fn)-1)+'" '+(enabled?'':'disabled')+'>'+esc(label)+'</button>';
 const action=(label,fn,enabled=true,shared=false)=>btn(label,()=>{const f=shared?runPort.bind(null,p):run;f(async (v,c,time)=>{check(p===v.port&&!!v.voyage===!!g.voyage);const u=init(v);const result=await fn(v,u,time,c);return {ok:true,...result}},()=>render(i))},enabled);
 const link=(k,l=names[k-1])=>btn(l,()=>open(k));
 const row=(title,body='',buttons='')=>'<article><b>'+esc(title)+'</b><small>'+esc(body)+'</small><div>'+buttons+'</div></article>';
 const options=labels=>'<select aria-label="보기 선택" id="legacy-sort">'+labels.map((v,j)=>'<option '+(sort===j?'selected':'')+' value="'+j+'">'+v+'</option>').join('')+'</select>';
 function list(items,fn,search=false){
 const records=items.filter(x=>!filter||JSON.stringify(x).toLowerCase().includes(filter.toLowerCase()));
 if(offset>=records.length)offset=0;
 return (search?'<form id="legacy-search"><input aria-label="검색" placeholder="이름 검색" maxlength="40" value="'+esc(filter)+'"><button>검색</button></form>':'')+(records.length?records.slice(offset,offset+12).map(fn).join(''):'<p>표시할 기록이 없어요.</p>')+(records.length>12?btn('이전',()=>{offset-=12;render()},offset>0)+' '+(offset+1)+'–'+Math.min(offset+12,records.length)+' / '+records.length+' '+btn('다음',()=>{offset+=12;render()},offset+12<records.length):'');
 }
 let h='';
 try{
 if(!i)h=row('나의 항해 유산','교역품 '+goods.length+'종 · 연구 완성 '+Object.values(s.study).filter(n=>n===5).length+'건 · 주화 '+count(s.coins)+'/36')+groups.map(([n,ids])=>'<h3>'+n+'</h3><div class="legacy-grid">'+ids.map(k=>link(k)).join('')+'</div>').join('');
 if(i===1){
 const all=Object.keys(GOODS).filter(id=>!GOODS[id].legacy);
 h=options(['전체 '+goods.length+' / '+all.length,'미등록','다음 등급 임박','숙련도순'])+list(all.filter(id=>sort!==1||!s.goods[id]).map(id=>{const v=s.goods[id],q=v?.[0]||0;return {id,name:good(id),v,q,left:([100,1000,5000,20000,Infinity][tier(v)]-q)}}).sort((a,b)=>sort===2?a.left-b.left:sort===3?b.q-a.q:a.name.localeCompare(b.name,'ko')),({id,name,v,q,left})=>row(name+' · '+(v?['등록','동','은','금','명장'][tier(v)]:'미등록'),'타지 판매 '+fmt(q)+'상자 · '+(left>0&&isFinite(left)?'다음 등급까지 '+fmt(left):'명장 조건 5권역')+' · '+(PORTS.filter(x=>x.market?.includes(id)).map(x=>vis.includes(x.id)?x.name:x.region).slice(0,3).join(', ')||'시대·특산품 확인')),true)}
 if(i===2)h='<p>하루 30점 · 재입항 5점, 타지 상품 10상자당 1점, 의뢰·지원 10점, 투자 1만 D당 1점</p>'+list(vis.map(k=>({k,name:port(k),v:s.ports[k]||[0]})).sort((a,b)=>Number(b.k===p)-Number(a.k===p)||b.v[0]-a.v[0]),({name,v})=>row(name+' · '+['방문객','단골 상인','공인 상인','명예 시민','도시의 영웅'][degree(v[0])],v[0]+'점 · 오늘 '+(v[1]===day(t)?v[2]:0)+'/30 · '+['50점부터 보급 할인','보급 5% 할인','상회 확장 실적','지역 기념품 ✦','도시 깃발 ⚑'][degree(v[0])]),true);
 if(i===3)h=options(['보유 도감','연구 중','완성'])+list(dis.filter(d=>!sort||(sort===2?s.study[d.id]===5:s.study[d.id]!==5)),d=>{
 const step=s.study[d.id]||1,peer=dis.find(x=>x.id!==d.id&&x.kind===d.kind),pos=api.position()||g.position,near=distance(pos,d.point)<=Math.max(60,d.inspectRadius||0)&&(!d.fieldCity||g.inland?.field);
 return (d.image?'<img loading="lazy" alt="" style="float:right;width:72px;border-radius:8px;margin:12px 0 6px 10px" src="'+esc(d.image)+'">':'')+row(d.name+' · '+step+'/5',step===1?'발견 지점에서 재조사 · '+fmt(distance(pos,d.point))+'해리'+(s.facilities[p]?.school<=t||a&&s.pairs?.[p]==='탐험'?' · 연관 자료 '+(peer?.name||'같은 분류 추가 탐사'):''):step===3?'같은 분류 · '+(peer?.name||'추가 발견 필요'):d.description,btn('지도',()=>point(d.point,d.name))+(step<5?action(['','현장 재조사','자료 비교','발견 연결','주석 완성'][step],(v,u,time)=>{check((u.study[d.id]||1)===step);u.study[d.id]=step+1;if(step===4){note(v,'연구 · '+d.name,time);const r=regions.indexOf(d.region);if(r>=0)u.coins[r*5+3]=1}},step===1?near:step===3?!!peer:true):'✓ 연구 완료'))
 },true);
 if(i===4){
 if(!here)h='시설을 살펴보려면 항구에 정박하세요.';
 else{const c=(await account.readShared('ports',p))?.content||{},limit=3+portGrowth(c,p).stage,b=c.build20||{},owner=ownership(c).ownerUid===uid;
 h=row(port(p)+' · '+count(b)+' / '+limit,'공사 24시간 · 소유권이 바뀌어도 유지 · '+(owner?'건설 가능':'과반 소유자만 건설 가능'),action('시설 정보 갱신',(v,u,time,c)=>{u.facilities[p]=Object.fromEntries(Object.entries(c.build20||{}).sort((a,b)=>a[1]-b[1]).slice(0,limit))},true,true));
 h+=Object.entries(builds).map(([k,name],j)=>{const cost=[100000,250000,500000][j%3];return row(name+' · '+benefits[j],b[k]?b[k]>t?date(b[k])+' 완공':Object.entries(b).sort((a,b)=>a[1]-b[1]).slice(0,limit).some(([id])=>id===k)?'완공':'성장 하락으로 중지':fmt(cost)+' D',!b[k]?action('건설',(v,u,time,c)=>{check(ownership(c).ownerUid===uid&&!c.build20?.[k]&&count(c.build20)<3+portGrowth(c,p).stage);pay(v,cost,time);(c.build20??={})[k]=time+DAY;u.facilities[p]={...c.build20}},owner&&count(b)<limit,true):((k==='bank'?link(14):k==='museum'&&b[k]<=t?'⚜ '+port(p):'')+action('철거 · 환급 없음',(v,u,time,c)=>{check(ownership(c).ownerUid===uid&&c.build20?.[k]===b[k]&&time>=b[k]+7*DAY);delete c.build20[k];delete u.facilities[p]?.[k]},owner&&t>=b[k]+7*DAY,true)))}).join('')}}
 if(i===5||i===16){
 const n=Object.values(s.ports).filter(x=>x[0]>=150).length,limit=n>=20?20:n>=10?10:n>=5?6:3;
 h=row(s.company||'상회 설립',s.company?'본사 '+port(s.hq)+' · 지점 '+(count(s.branches)-1)+' / '+limit:'정박 필요 · 방문 '+vis.length+'/10 · 교역품 '+goods.length+'/20',!s.company?'<input id="company20" placeholder="상호" maxlength="14">'+action('설립 10만 D',(v,u,time)=>{const name=document.querySelector('#company20').value.trim();check(!u.company&&name&&here&&vis.length>=10&&goods.length>=20,'상호와 설립 조건을 확인하세요.');pay(v,100000,time);u.company=name;u.hq=p;u.branches[p]=1;note(v,'상회 설립',time)},here&&vis.length>=10&&goods.length>=20):action('현지 지점 5만 D',(v,u,time)=>{check(!u.branches[p]&&count(u.branches)<=limit);pay(v,50000,time);u.branches[p]=1},here&&!s.branches[p]&&count(s.branches)<=limit));
 h+=Object.keys(s.branches).map(k=>row(port(k),OFFICERS.find(o=>o.id===s.managers[k])?.name||'지점장 없음',s.managers[k]?action('해임',(v,u,time)=>{const id=u.managers[k];check(id);(u.rest??={})[id]=time+DAY;delete u.managers[k];delete u.pairs?.[k]}):'')).join('');
 if(here&&s.branches[p]){h+=row('동행 '+role(a)+' × 현지 '+role(s.managers[p]),'지점장 역할에 따라 교역 매입 0.5% · 전투 수리 3% · 탐험 연구 단서',link(11));
 if(!s.managers[p])h+=owned.map(o=>row(o.name,role(o.id)+' · 해임 후 24시간 대기',action('지점장 임명',(v,u,time)=>{check(!u.managers[p]&&!hasManager(v,o.id)&&!Object.values(v.harborOfficers||{}).includes(o.id)&&o.id!==v.rumorProgress.active&&!(u.rest?.[o.id]>time));u.managers[p]=o.id;(u.pairs??={})[p]=role(o.id)},o.id!==a&&!hasManager(g,o.id)&&!Object.values(g.harborOfficers||{}).includes(o.id)&&!(s.rest?.[o.id]>t)))).join('')}
 }
 if(i===6){
 const round=Math.floor((day(t)-20805)/14),id=((round%7)+7)%7,path='real/restoration20/'+id,r=await read(path),goals={cash:3000000,timber:2000,clay:1500,copper:500},done=x=>count(x.people)>=3&&Object.entries(goals).every(([k,n])=>x[k]===n);
 h=row(wonders[id]+' · 공동 가상 복원',count(r.people)+'명 / 3명 · '+date((20805+(round+1)*14)*DAY-32400000)+' 교대 · 미완성 기여는 다음 같은 사업까지 유지합니다. 반환 불가 · 석재와 철은 도기와 구리로 대체합니다.');
 for(const [k,n] of Object.entries(goals)){
 const item=k==='clay'?'porcelain':k,q=Math.min(n-(r[k]||0),k==='cash'?Math.min(50000,g.money):Math.min(50,g.cargo[item]?.qty||0));
 h+=row(k==='cash'?'두카트':good(item),fmt(r[k])+' / '+fmt(n),action('기부 '+fmt(q),(v,u,time)=>{check(q>0&&Math.floor((day(time)-20805)/14)===round);if(k==='cash')pay(v,q,time);else consume(v,item,q);
 const next={...r,[k]:(r[k]||0)+q,rev:(r.rev||0)+1,by:uid,people:{...r.people,[uid]:true},round};
 (u.donated??={})[id]=1;return {extras:{[path]:next}}},q>0&&!done(r)))}
 h+=action('참여 명판 · 기념 카드 받기',(v,u,time)=>{check(done(r)&&r.people?.[uid]);note(v,'복원 · '+wonders[id],time)},done(r)&&r.people?.[uid]&&!s.log['복원 · '+wonders[id]]);
 }
 if(i===7)h=list(owned,o=>{
 const b=s.crew[o.id]||{visits:[],legs:0},cities=b.visits.filter(k=>o.name!=='장보고'||['busan','nagasaki','shanghai','macau','manila'].includes(k)),ready=a===o.id&&cities.length>=3&&b.legs>=2&&p===o.port;
 return row(o.name+' · '+(b.star?'전설':o.title),o.story+' · '+(o.name==='장보고'?'동아시아 ':'')+'동행 입항 '+cities.length+'/3 · 타지 교역 '+b.legs+'/2 · '+port(o.port)+'에서 '+good(o.challenge?.cargo||'timber')+' 1상자로 장비 복원 · '+o.effect,b.star?'주력 능력 ×1.1':action('장비 복원 · 전설 승급',(v,u,time)=>{check(!u.crew[o.id].star&&v.rumorProgress.active===o.id);consume(v,o.challenge?.cargo||'timber',1);u.crew[o.id].star=true;note(v,'전설 · '+o.name,time)},ready))
 },true);
 if(i===8){
 const c=s.challenge,kills=g.rankProgress?.pirateKills||0;
 h='<p>일주 도전은 리스본에서 출발해 대서양·인도양·태평양을 순서대로 거쳐 복귀합니다. 역방향도 가능해요. 구조·극지 통과 시 중단됩니다.</p>';
 h+=['거래 없이 일주','뗏목으로 다른 항구 도착','항해력 80일 내 일주','6권역 타지 교역','한 품목 이익 100만 D','운하 없이 일주','해적 30척 토벌'].map((label,id)=>{
 const active=c?.id===id,ok=active&&[c.returned,c.travel,c.returned&&g.day-c.start<=80,count(c.zones)>=6,Math.max(0,...Object.values(c.profit))>=1e6,c.returned,kills-c.kills>=30][id];
 return row(label,(s.wins[id]!=null?'최고 '+s.wins[id]+'일 · ':'')+(active?'진행 중 · '+fmt(g.day-c.start)+'일 · 관문 '+c.path.length+'/3 · '+count(c.zones)+'권역 · 해적 '+(kills-c.kills):''),
 active?action('완주 기록',(v,u,time)=>{check(u.challenge?.id===id&&ok);u.wins[id]=Math.min(u.wins[id]??Infinity,Math.ceil(v.day-c.start));note(v,label,time);delete u.challenge},ok)+action('포기',(v,u)=>{delete u.challenge}):action('등록',(v,u)=>{check(!u.challenge);u.challenge={id,start:v.day,origin:p,path:[],zones:{},profit:{},kills}},!c&&here&&(![0,2,5].includes(id)||p==='lisbon')&&(id!==1||g.shipTier===0))) }).join('')}
 if(i===9)h=ERAS.map(e=>{const n=e.id,arr=s.eras[n]||[],m=s.missions?.[n]||0;return row(e.name+(eraAt(t)?.id===n?' · 현재':''),'매입 '+arr.map(good).join(' · ')+' ('+arr.length+'/3) · 조합 의뢰 '+m+'/2',s.coins[29+n]?'◉ 시대 주화 · '+e.name+' 기념선':action('주화와 기념선 수집',(v,u,time)=>{check(!u.coins[29+n]);u.coins[29+n]=1;note(v,e.name+' 기념선',time)},arr.length===3&&m>=2))}).join('');
 if(i===10){
 const metrics=[['교역',g.trades,g.profit,goods.length,Object.values(s.goods).reduce((r,x)=>r+x[0],0),Object.values(s.goods).filter(x=>tier(x)>0).length],['탐험',dis.length,vis.length,count(s.study),count(s.books),count(s.wins)],['투자',count(s.invest),...([0,1,2].map(j=>Object.values(s.invest).reduce((r,x)=>r+x[j],0))),count(s.facilities)],['경영',count(s.branches),count(s.managers),s.made,count(s.dishes),s.garden.length],['수집',count(s.coins),owned.length,count(s.eras),count(s.log),count(s.crew)],['전투',g.rankProgress?.pirateKills,g.rankProgress?.fleetDefeats,g.rankProgress?.duelWins,g.shipTier,count(s.wins)],['협력',g.projectStats?.freight,g.guild?.completed,count(s.donated),count(s.race?.ports),count(s.ports)],['항해',g.day,vis.length,count(s.wins),count(s.ports),count(s.eras)],['퀴즈',s.answers,s.correct,s.quizMoney,s.streak,s.best],['선박',g.shipTier,g.fleetCount,capacity(g),count(s.wins),count(s.crew)]];
 const labels=['거래 이익 등록 판매량 숙련','발견 방문 연구 문명 도전','항구 투자 인출 배당 시설항','영업소 지점장 생산 요리 장식','주화 인물 시대 기록 동행','해적 격침 결투 선박 도전','수송 의뢰 복원 경쟁항 공헌항','일수 항구 도전 공헌 시대','응답 정답 보상 연속 최고','단계 선단 적재 도전 동행'];
 h=options(metrics.map(x=>x[0]));const [title,...values]=metrics[sort]||metrics[0];h+=values.map((v,j)=>{const goal=[[5000,1e8,250,50000,50],[300,90,200,6,7],[50,1e7,1e6,1e6,10],[20,15,5000,36,18],[36,50,6,200,40],[300,100,50,20,7],[100,100,7,10,90],[5000,90,7,90,6],[600,500,1e6,10,30],[20,5,700,7,40]][sort][j];return row(title+' · '+labels[sort].split(' ')[j]+' '+fmt(v),[...new Set([1,Math.ceil(goal*.25),Math.ceil(goal*.6),goal])].map(n=>((v||0)>=n?'🏅':'○')+fmt(n)).join(' · '))}).join('')}
 if(i===11){
 const b=s.branches[p],job=s.jobs?.[p];
 h=row(port(p)||'항해 중','지점에서 4시간 작업 · 1~100상자 · 수령할 때 적재 공간 필요',link(5));
 if(job)h+=row(good(job.id)+' '+job.n+'상자',date(job.end),action('수령',(v,u,time)=>{check(u.jobs[p]?.end===job.end&&time>=job.end&&capacity(v)-usedSpace(v)>=job.n,'화물 공간과 완료 시각을 확인하세요.');const x=v.cargo[job.id]??={qty:0,cost:0};x.qty+=job.n;x.cost+=job.cost;(u.lots[job.id]??=[]).push(['',job.n]);u.made=(u.made||0)+job.n;delete u.jobs[p]},here&&t>=job.end));
 else if(here&&b){h+='<label>주문 수량 <input id="qty20" type="number" min="1" max="100" value="10"></label>';
 h+=production.concat(s.facilities[p]?.workshop<=t?[['glass','porcelain']]:[]).map(r=>{const id=r.at(-1),mat=r.length>1?r[0]:null,fee=mat?10:GOODS[id].base;
 return row(good(id), (mat?good(mat)+' 1상자 + ':'')+fee+' D / 상자',action('주문',(v,u,time)=>{const n=Number(document.querySelector('#qty20').value);check(Number.isInteger(n)&&n>=1&&n<=100&&!u.jobs?.[p]);const cost=fee*n+(mat?Math.round((v.cargo[mat]?.cost||0)*n/(v.cargo[mat]?.qty||1)):0);if(mat)consume(v,mat,n);pay(v,n*fee,time);(u.jobs??={})[p]={id,cost,n,end:time+DAY/6}}))}).join('')}}
 if(i===12)h='<p>게임 속 기념 주화 · 권역마다 다섯 가지 활동으로 수집합니다.</p>'+regions.map((r,j)=>row(r,['입항','교역','공헌','연구','의뢰'].map((n,k)=>(s.coins[j*5+k]||(!k&&vis.some(x=>zone(x)===j))?'◉ ':'○ ')+n).join(' · '))).join('')+row('시대 기념 주화',ERAS.map(e=>(s.coins[29+e.id]?'◉ ':'○ ')+e.name).join(' · '),link(9));
 if(i===13)h=['이집트','메소포타미아','인더스','지중해','동아시아','중남미'].map((name,j)=>{
 const k=['alexandria','muscat','goa','athens','busan','callao'][j],r=PORT_BY_ID[k],targets=dis.filter(x=>distance([r.lon,r.lat],x.point)<1800),n=s.books[j]||0;
 const requirements=[true,targets.length>0,targets.length>=2,vis.includes(k),targets.some(x=>s.study[x.id]===5)];
 return row(name+' '+n+'/5', ['이야기 시작',port(k)+' 주변 1,800해리 내 발견', '같은 지역 발견 2건',port(k)+' 방문','해당 지역 연구 1건 완성','문명 카드 완성'][n]+' · '+(targets[0]?.name||r.fact),n<5?action('다음 장',(v,u,time)=>{check((u.books[j]||0)===n);u.books[j]=n+1;if(n===4)note(v,name+' 문명 카드',time)},requirements[n]):'✦')}).join('');
 if(i===14){
 h=options(['투자액','배당','인출','순회수율'])+'<p>업데이트 이후 확인된 현금 흐름 기준입니다. 과거 원금은 소급하지 않습니다.</p>';
 const ids=[...new Set([...(g.investedPorts||[]),...Object.keys(s.invest)])],items=ids.map(k=>{const [x,y,w]=s.invest[k]||[0,0,0];return {k,name:port(k),nums:[x,w,y,x?(w+y-x)*100/x:0]}});
 h+=list(items.sort((a,b)=>b.nums[sort]-a.nums[sort]),({k,name,nums:[x,w,y,r]})=>row(name,'투자 '+fmt(x)+' · 배당 '+fmt(w)+' · 인출 '+fmt(y)+' · 회수율 '+(x?r.toFixed(1)+'%':'집계 전'),btn('현재 지분',async()=>{const c=(await account.readShared('ports',k)).content,total=ownership(c).total,principal=c.investors?.[uid]||0;api.toast('원금 '+fmt(principal)+' D · 지분 '+(total?100*principal/total:0).toFixed(2)+'% · 전액 인출 손실 약 '+fmt(principal*.2)+' D')})),true)}
 if(i===15){
 const n=vis.filter(k=>island.includes(k)).length,limit=s.size||6,cost=limit===6?200000:500000;
 h=row('나의 섬 · 비공개','섬 방문 '+n+'/3 · 본사 '+(s.hq?port(s.hq):'필요'),link(5));
 if(s.hq&&n>=3){h+=row('정원 '+s.garden.length+'/'+limit,s.garden.join('  ·  '),action('마지막 장식 회수',(v,u)=>{u.garden.pop()},s.garden.length>0)+(limit<18?action('6칸 확장 '+fmt(cost)+' D',(v,u,time)=>{check((u.size||6)===limit);pay(v,cost,time);u.size=limit+6}):''));
 h+=regions.flatMap((r,j)=>['닻','분수','석상','정자'].map((name,k)=>{const id=r+' '+name;return action(id,(v,u)=>{check(!u.garden.includes(id)&&u.garden.length<limit);u.garden.push(id)},s.coins[j*5+k]&&!s.garden.includes(id)&&s.garden.length<limit)})).join('')}}
 if(i===17){
 const w=week(t);h='<p>타 권역 상품 10상자당 1점 · 상품별 하루 20점 · 새 판매항 5점 · 월요일 0시 교체</p>';
 for(const r of arenas(t)){const data=await read('real/race20/'+w+'/'+r),top=Object.entries(data).sort((a,b)=>b[1].score-a[1].score).slice(0,5);
 h+=row(regions[r]+' · 내 점수 '+(data[uid]?.score||0),top.map(([id,x],j)=>(j+1)+'위 '+x.name+' '+x.score+'점').join(' · ')||'참여자가 없습니다.')}
 for(const r of arenas(t-7*DAY)){const data=await read('real/race20/'+(w-1)+'/'+r);if(data[uid]?.score&&data[uid].score===Math.max(...Object.values(data).map(x=>x.score)))h+=action(regions[r]+' 우승 · 보급 5% 할인 받기',(v,u,time)=>{check(week(time)===w);(u.champion??={})[r]=w;note(v,regions[r]+' 무역왕',time)},s.champion?.[r]!==w)}
 }
 if(i===18){
 h=options(['이번 주','지난주','월별','일별'])+'<p>기록이 시작된 이후의 거래 기준 · 손익은 판매 대금에서 매입 원가를 뺀 금액입니다.</p>';
 const summary=o=>Object.entries(o).map(([k,v])=>k+' '+fmt(v)+' D').join(' · ')||'기록 없음';
 if(sort<2){const sum={};for(const [d,x] of Object.entries(s.days))if(Math.floor((+d+3)/7)===week(t)-sort)for(const [k,v] of Object.entries(x))sum[k]=(sum[k]||0)+v;
 h+=row('교역 손익 '+fmt(sum.손익)+' D · 순투자 '+fmt((sum.투자||0)-(sum.인출||0))+' D',summary(sum))}
 else h+=Object.entries(sort===2?s.months:s.days).reverse().map(([k,x])=>row(sort===2?k:new Date(k*DAY).toISOString().slice(0,10),summary(x))).join('')}
 if(i===19){if(!localStorage.getItem('legacy20-sort-19')&&z>=0)sort=z;h=options(regions)+cuisine.slice(sort*6,sort*6+6).map((text,j)=>{
 const [name,raw]=text.split(':'),ids=raw.split(' '),k=sort*6+j,repeat=s.dishes[k];
 return row(name+(repeat?' ✓':''),ids.map(good).join(' + ')+' 각 1상자 · '+regions[sort]+' 정박 필요',action(repeat?'다시 조리 · 보급 +0.5일':'요리 등록',(v,u,time)=>{check(!!u.dishes[k]===!!repeat&&here&&z===sort);for(const id of ids)consume(v,id,1);if(repeat){check(v.food+.5<=ship(v).supply,'보급 공간이 부족해요.');v.food+=.5;check(usedSpace(v)<=capacity(v),'적재 공간이 부족해요.')}else{u.dishes[k]=1;note(v,'요리 · '+name,time)}},here&&z===sort&&ids.every(id=>g.cargo[id]?.qty))) }).join('');
 }if(i===20)h=list(Object.entries(s.log).sort((a,b)=>b[1][0]-a[1][0]),([title,[time,d]])=>row(title,date(time)+' · 항해 '+d+'일째'),true);
 }catch(e){h='기록을 열지 못했습니다. '+esc(e.message)+btn('다시 확인',()=>render(i))}
 if(token!==seq)return;
 modal(i?names[i-1]:'수집과 경영',i?'항해 유산 · '+i+'/20':'선장 기록실','<style>#legacy20 article{border-bottom:1px solid #b4c6bb;padding:14px 2px}#legacy20 small{display:block;line-height:1.65;color:#425f57;margin:6px 0}#legacy20 button,#legacy20 input,#legacy20 select{min-height:44px;border:1px solid #9bb5a9;border-radius:7px;background:#f0f5ed;color:#174e54;padding:8px 12px;margin:3px;max-width:100%}#legacy20 button:disabled{opacity:.55}.legacy-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(128px,1fr))}#legacy20 form{display:flex}#legacy20 input{min-width:0}#legacy20 h3{margin:16px 0 5px}</style><section id="legacy20">'+(i?link(0,'← 수집과 경영'):'')+'<p id="business-result" role="status"></p>'+h+'</section>','wide');
 const host=document.querySelector('#legacy20');host.querySelectorAll('[data-l20]').forEach(b=>b.onclick=()=>Promise.resolve(handlers[b.dataset.l20]()).catch(e=>api.toast(e.message)));
 const pick=host.querySelector('select');if(pick)pick.onchange=()=>{sort=Number(pick.value);localStorage.setItem('legacy20-sort-'+i,String(sort));offset=0;render()};
 const form=host.querySelector('form');if(form)form.onsubmit=e=>{e.preventDefault();filter=form.querySelector('input').value;offset=0;render()};
 }
 return open;
}

