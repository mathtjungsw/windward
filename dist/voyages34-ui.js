import {PORT_BY_ID,ACTIVE_PORT_BY_ID,GOODS} from './data.js?v=2026.12.18-atlas';
import {SHIPS,fleetShips,vesselSpec} from './ship-rules.js?v=2026.12.18-atlas';
import {collectorVisits} from './tax-collector.js?v=2026.12.18-atlas';
import {DISCOVERIES,DISCOVERY_BY_ID,DISCOVERY_KINDS} from './discoveries-catalog.js?v=2026.12.18-atlas';
import {OFFICERS,ITEMS} from './rumor-catalog.js?v=2026.12.18-atlas';
import {rumorNote,rumorRequirement} from './rumor-progress.js?v=2026.12.18-atlas';
import {knownTown,INLAND_CITIES} from './inland.js?v=2026.12.18-atlas';
import {ERAS,eraAt,eraAvailable} from './era-cycle.js?v=2026.12.18-atlas';
import {regionalEvent} from './market-events.js?v=2026.12.18-atlas';
import {tradeQuote} from './market-rules.js?v=2026.12.18-atlas';
import {executeTrade,portMarketItem,taxRate,captainTradeQuote,permitted} from './commerce.js?v=2026.12.18-atlas';
import {CAREERS34,career,careerName,careerWait,qualify34,setCareer34,docked34,finance34,refit34,refitCost34,coastalRefit} from './careers34.js?v=2026.12.18-atlas';
import {goals34,addGoal,syncGoal34,planArrival34} from './plan34.js?v=2026.12.18-atlas';
import {event34,worldAction34} from './world34.js?v=2026.12.18-atlas';
import {routesUI34} from './itinerary34-ui.js?v=2026.12.18-atlas';
import {routeOptions34,goods34} from './itinerary34.js?v=2026.12.18-atlas';
import {museumUI34} from './museum34-ui.js?v=2026.12.18-atlas';
import {owns34} from './themes34.js?v=2026.12.18-atlas';
import {esc34 as e,fmt34 as fmt,date34,btn34,controls34} from './voyage-controls34.js?v=2026.12.18-atlas';

const $=s=>document.querySelector(s),portName=id=>PORT_BY_ID[id]?.name||'항구';
const services={venice:'금융 상담',amsterdam:'세후 시세 분석',nagasaki:'연안 선박 개량',alexandria:'문헌 단서',lisbon:'첫 왕복 교역',manila:'대형 계약',zanzibar:'동물 탐사 준비',istanbul:'동서 항로 비교'};
export function createVoyages34(api){
 const g=api.game,view=controls34(api),routes=routesUI34(api,view,plan);
 const {themes,museum,committed}=museumUI34(api,view,clue);
 const now=api.now;
 const notes=()=>rumorNote(g());
 const depart=id=>{if(g().inland?.field)return api.toast('먼저 상륙지로 돌아와 배에 오르세요.');return api.depart(id);};
 const known=id=>!!ACTIVE_PORT_BY_ID[id]&&(g().knownPorts?.includes(id)||g().visited?.includes(id));
 const sync=()=>{
  const game=g();if(!game)return;
  qualify34(game,ACTIVE_PORT_BY_ID);
  const p=game.plans34;
  if(p?.active?.length){
   let done;
   syncGoal34(game,now(),id=>(done??=new Set(notes().filter(x=>x.complete).map(x=>x.id))).has(id));
  }
  const pin=$('#pin-plan34');
  if(pin){
   const row=p?.active?.find(x=>!x.expired);
   pin.hidden=!row||!p.pin;
   if(!pin.hidden)pin.textContent='⚑ '+row.label+' · '+row.count+'/'+row.goal;
  }
 };
 const pin=btn34('항해 계획서',plan);pin.id='pin-plan34';pin.hidden=true;$('.chart')?.append(pin);
 function panel(selected){
  const host=$('#port-coordinates');if(!host)return;
  const p=ACTIVE_PORT_BY_ID[selected];
  if(!p||!known(selected))return;
  const holder=document.createElement('div');holder.className='vv34-links';holder.id='vv34-port';
  $('#vv34-port')?.remove();
  if(services[p.id])holder.append(btn34(services[p.id],()=>local(p.id)));
  holder.append(btn34('＋ 계획',()=>addPort(p.id)));
  host.append(holder);
 }
 function arrive(v){
  const game=g(),r=game.tradeRun34;
  planArrival34(game,v,now(),r?.legs?.[r.index]?.supplyCost||0);
 }
 function add(input){
  try{addGoal(g(),input,now());api.changed();plan();}
  catch(error){api.toast(error.message,'error');}
 }
 function addPort(id){add({kind:'port',ref:id,label:portName(id)+' 입항'});}
 function tradeGoal(kind,good,id=g().port,quantity=1){
  if(!id||!GOODS[good])return;
  const label=portName(id)+' · '+GOODS[good].name+' '+(kind==='buy'?'구매':'판매');
  view(label,'새로 거래한 수량을 누적해요.',(b,get)=>`<label>목표 <input type="number" min="1" max="1000000" value="${Math.max(1,Number(quantity)||1)}"> 상자</label>
  <p>같은 목표가 있으면 완료한 수량을 유지하며 목표량만 변경합니다.</p>`+b('목표 저장',()=>add({kind,ref:id,good,label,goal:Number(get().querySelector('input').value)}),true));
 }
 function readNote(row){
  view(row.sourceName||portName(row.port),'내가 읽은 소문',(b)=>'<p>'+e(row.text)+'</p><div class="act34">'+b('계획에 담기',()=>add({kind:'rumor',ref:row.id,label:'소문 · '+row.text.slice(0,22)}),true,row.complete)+b('소문노트',api.note)+b('계획서',plan)+'</div>');
 }
 function follow(row){
  const {kind,ref,good}=row;
  if(kind==='town'){if(!g().inland?.field)throw Error('상륙 후 육상 도시를 선택하세요.');api.close();return api.fieldGo(ref);}
  if(kind==='rumor'){const n=notes().find(x=>x.id===ref);if(n)readNote(n);else api.note();return;}
  if(kind==='guild')return api.guild();
  if(kind==='contract')return document.dispatchEvent(new CustomEvent('economy34-open',{detail:'mine'}));
  if(['discovery','officer','item'].includes(kind))return clue(ref);
  if(!known(ref))throw Error('현재 이용할 수 없는 항구예요.');
  if(good&&g().port===ref&&!g().inland?.field)return api.trade(kind,good);
  if(!good&&g().port===ref)throw Error('출항 후 다시 입항하면 달성돼요.');
  return depart(ref);
 }
 function plan(){
  sync();
  const p=goals34(g()),all=routeOptions34(g()),towns=Object.values(INLAND_CITIES).filter(t=>knownTown(g(),t.id));
  const move=(i,d)=>{const rows=p.active;rows.splice(i+d,0,...rows.splice(i,1));api.changed();plan();};
  const root=view('나만의 항해 계획서','진행 '+p.active.length+'/10 · 직접 확인 후 출항',(b,get)=>{
   const tools=(g().legacy20?.pin?b('고정 연구 · '+(DISCOVERIES.find(x=>x.id===g().legacy20.pin)?.name||'발견 연구'),()=>document.dispatchEvent(new CustomEvent('legacy20',{detail:3}))):'')+'<div class="act34">'+b('교역로 설계',()=>routes())+b('미발견 단서',()=>missing())+b('세계 사건',events)+b('직업',careers)+b('박물관',()=>museum())+b('테마 수집',themes)+'</div>';
   const rows=p.active.map((r,i)=>{
    const blocked=['buy','sell','port'].includes(r.kind)&&!known(r.ref)?'휴항':r.expired?'만료·취소':r.kind==='discovery'&&!eraAvailable(DISCOVERY_BY_ID[r.ref]||{},now())?'다른 시대':r.kind==='buy'&&!goods34(r.ref,now()).includes(r.good)?'현재 매입 불가':'';
    return `<article draggable="true" data-order="${i}" class="sheet34"><b>${i+1}. ${e(r.label)}</b> · ${r.count}/${r.goal} ${blocked}
    <div class="act34">${b('확인',()=>follow(r),true,!!r.expired)}${r.good?b('수량',()=>tradeGoal(r.kind,r.good,r.ref,r.goal)):''}
    ${b('↑',()=>move(i,-1),false,!i)}${b('↓',()=>move(i,1),false,i===p.active.length-1)}
    ${b('제외',()=>{p.active.splice(i,1);api.changed();plan();})}</div></article>`;
   }).join('');
   const guild=g().guild?.active||[],myNotes=notes().filter(n=>!n.complete);
   return tools+(rows||'<p>항구의 ‘＋ 계획’, 거래 창, 소문노트, 내 도감에서 목표를 담아 보세요.</p>')+
   '<div class="act34">'+b(p.pin?'지도 표시 끄기':'첫 목표 지도에 표시',()=>{p.pin=!p.pin;api.changed();plan();})+'</div>'+
   `<details class="sheet34"><summary>목표 추가 · 항구와 육상 도시</summary><div class="act34">
   <select aria-label="목적지" id="plan-place">${all.map(port=>'<option value="port/'+e(port.id)+'">'+e(port.name)+'</option>').join('')}${towns.map(t=>'<option value="town/'+e(t.id)+'">육상 · '+e(t.name)+'</option>').join('')}</select>
   ${b('목표에 추가',()=>{const [kind,ref]=get().querySelector('#plan-place').value.split('/');if(kind==='town')add({kind,ref,label:INLAND_CITIES[ref].name+' 도착'});else addPort(ref);},false,!all.length&&!towns.length)}</div></details>
   <details class="sheet34"><summary>수락한 의뢰와 읽은 소문</summary><div class="act34">
   ${guild.map(x=>b(portName(x.target)+' · 의뢰 추적',()=>add({kind:'guild',ref:x.id,label:portName(x.target)+' 조합 의뢰'}))).join('')}
   ${myNotes.map(n=>b(n.text.slice(0,22)+'…',()=>readNote(n))).join('')||'진행 중인 소문이 없어요.'}</div></details>
   <details class="sheet34"><summary>최근 완료 ${p.done.length}건</summary>${p.done.map(r=>'<p>'+e(r.label)+' · '+date34(r.completed)+'</p>').join('')}</details>`;
  });
  let from;
  root.querySelectorAll('[data-order]').forEach(node=>{
   node.ondragstart=()=>{from=Number(node.dataset.order);};
   node.ondragover=ev=>ev.preventDefault();
   node.ondrop=ev=>{ev.preventDefault();if(Number.isInteger(from))move(from,Number(node.dataset.order)-from);};
  });
 }
 function careers(){
  const game=g(),enabled=qualify34(game,ACTIVE_PORT_BY_ID),wait=careerWait(game,now());
  const pending=s=>collectorVisits(s.taxCollector,now()).some(x=>x.pending);
  const why=!enabled?'기함 6단계와 현재 운영 항구 10곳 방문 후 열립니다.':!docked34(game)?'항구 정박 후 선택하세요.':wait?'다음 변경 · '+date34(now()+wait):pending(game)?'징수선이 밀린 세금을 먼저 정산해야 해요.':'선택 가능 · 다음 변경은 72시간 뒤입니다.';
  view('선장의 전문 직업','현재 '+careerName(game)+' · 1개 선택',b=>'<p>'+why+'</p><div class="tiles34">'+CAREERS34.map(c=>'<article class="sheet34"><strong>'+c.name+'</strong><p>'+c.effect+'</p>'+b(career(game,c.id)?'선택 중':'선택',()=>{
   view(c.name+' 직업을 선택할까요?','다시 바꾸려면 현실 72시간이 지나야 해요.',btn=>'<p>'+c.effect+'</p><div class="act34">'+btn('확정',()=>api.run((s,ledger,at)=>setCareer34(s,c.id,at,ACTIVE_PORT_BY_ID,pending(s)),careers),true)+btn('취소',careers)+'</div>','small');
  },false,!enabled||!docked34(game)||wait>0||career(game,c.id)||pending(game))+'</article>').join('')+'</div>');
 }
 function missing(kind='discovery',filter=''){
  const game=g(),port=kind==='port',town=kind==='town',find=kind==='discovery';
  const set=find?DISCOVERIES.filter(x=>!game.discoveries?.[x.id]&&(!filter||x.kind===filter)):port?Object.values(ACTIVE_PORT_BY_ID).filter(x=>!game.visited.includes(x.id)):town?Object.values(INLAND_CITIES).filter(x=>!knownTown(game,x.id)):kind==='officer'?OFFICERS.filter(x=>!game.rumorProgress?.officers?.includes(x.id)):ITEMS.filter(x=>!owns34(game,x.id));
  const back=()=>missing(kind,filter);
  view('미발견 단서','남은 항목 '+set.length+'개 · 원할 때만 더 보기',b=>
   '<div class="act34">'+[['discovery','도감'],['port','항구'],['town','내륙 도시'],['officer','부선장'],['item','아이템']].map(([k,title])=>b(title,()=>missing(k),k===kind)).join('')+'</div>'+
   (find?'<div class="act34">'+Object.entries(DISCOVERY_KINDS).map(([key,title])=>b(title,()=>missing(kind,key),filter===key)).join('')+'</div>':'')+
   (set.length?'<div class="act34">'+set.map((x,i)=>b((i+1)+' · '+(find?DISCOVERY_KINDS[x.kind]+' '+(x.medium==='land'?'육상':'해상'):port&&known(x.id)?x.name+' 미입항':port||town?'지역 단서':'획득 단서'),()=>clue(x.id,back,kind))).join('')+'</div>':'<p>이 분류를 모두 완료했어요.</p>'));
 }
 function clue(id,back=plan,kind=''){
  const game=g(),d=DISCOVERY_BY_ID[id],officer=OFFICERS.find(x=>x.id===id),item=ITEMS.find(x=>x.id===id);
  kind=kind||(d?'discovery':item?'item':officer?'officer':'port');
  const town=kind==='town'?INLAND_CITIES[id]:null,p=kind==='port'?ACTIVE_PORT_BY_ID[id]:null,gear=officer||item,x=d||gear||town||p;
  if(!x)return;
  const field=d?.medium==='land'||town;
  const area=x.region||PORT_BY_ID[x.port]?.region||PORT_BY_ID[x.tavern]?.region||'세계 각지';
  const current=eraAt(now()),period=x.era?ERAS.find(z=>z.id===x.era):null;
  const available=!current||!period||current.id===period.id;
  const knownPorts=Object.values(ACTIVE_PORT_BY_ID).filter(a=>a.region===area&&known(a.id));
  const group=notes().filter(n=>!n.complete&&PORT_BY_ID[n.port]?.region===area);
  const personal=gear?'획득 목표':field?'육상 탐험':p?'항구 입항':'해상 탐험';
  const title=personal+(d?' · '+DISCOVERY_KINDS[d.kind]+' · 난도 '+d.tier:'');
  const locations=knownPorts.slice(0,3);
  const hub=d?.fieldCity&&knownTown(game,d.fieldCity)?INLAND_CITIES[d.fieldCity]:null;
  view(title,period?period.name+' · '+(available?'현재 가능':'다음 기회 '+date34(current.end+((period.id-current.id+5)%6)*86400000)):'모든 시대',b=>
   '<p>'+(gear?'선박 '+rumorRequirement(game,gear).stage+'단계 이상 · 추가 조건은 만남에서 확인하세요.':field?'상륙 후 육상 흔적과 거점을 살피세요.':p?'항구가 가까워지면 정보가 열려요.':'주점의 소문과 해상의 흔적을 살피세요.')+'</p>'+
   '<details class="sheet34"><summary>단서 더 보기</summary><p>권역 · '+e(area)+(hub?' · 발견한 거점 '+e(hub.name):'')+'</p>'+
   (p&&known(id)?b(p.name+' 입항',()=>depart(id)):'')+
   (hub&&g().inland?.field?b('거점으로 이동',()=>follow({kind:'town',ref:hub.id})):'')+
   '<p>이 권역에서 내가 아는 출발항</p><div class="act34">'+(locations.map(a=>b(a.name,()=>depart(a.id))).join('')||'아직 아는 출발항이 없어요.')+'</div>'+
   '<div class="act34">'+(group.length>1?group.map(n=>b(n.text.slice(0,22)+'…',()=>readNote(n))).join(''):'연결할 단서가 충분하지 않아요.')+'</div>'+b('소문노트',api.note)+'</details>'+
   '<div class="act34">'+b('계획에 담기',()=>add({kind,ref:id,label:e(area)+' · '+title}),true)+b('돌아가기',back)+'</div>');
 }
 function local(id){
  const game=g(),here=docked34(game,id);
  const route=(to,good)=>routes([{to,cargo:[{good,qty:1,owned:false}]}]);
  const compare=()=>compare34(id);
  view(portName(id)+' · '+services[id],'이 도시의 고유 서비스',b=>{
   if(!here)return '<p>항구에 정박하면 이용할 수 있어요.</p>'+b('항구로 이동',()=>depart(id));
   if(id==='venice')return '<p>오늘 자정 전 다음 베네치아 자동 징수 한 번의 수수료를 5%에서 4%로 낮춥니다. 투자자 우대와 중복되지 않아요.</p>'+b('금융 상담',()=>api.run((s,c,t)=>finance34(s,t),api.close),true);
   if(id==='lisbon')return '<p>와인 1상자를 포르투에서 팔고 건어물 1상자를 리스본으로 가져와 보세요.</p>'+b('거리·식량·순이익 계산',()=>routes([{to:'porto',cargo:[{good:'wine',qty:1,owned:false}]},{to:'lisbon',cargo:[{good:'driedfish',qty:1,owned:false}]}]),true);
   if(id==='alexandria'||id==='zanzibar'){
    const n=notes().find(n=>!n.complete&&n.port===id);
    return '<p>'+(id==='alexandria'?'고대 문헌을 찾는 상인들의 단서':'관측을 떠나기 전에 해역의 단서와 탐험 장비를 확인하세요.')+'</p><div class="act34">'+(n?b('이곳에서 들은 미완료 소문',()=>readNote(n)):'')+b('권역과 지형 확인',()=>missing('discovery',id==='alexandria'?'book':'animal'))+'</div>';
   }
   if(id==='nagasaki')return '<p>일반 선박의 연안 속도 +2%p · 기본 가산 최대 20%. 해상 속도는 가장 느린 배를 따릅니다.</p>'+fleetShips(game).map((v,i)=>{
    const cost=refitCost34(v,SHIPS);
    return '<p>'+b((i+1)+' · '+vesselSpec(v).name+' · '+(coastalRefit(game,v)?'완료':cost?fmt(cost)+' D':'대상 제외'),()=>view('연안 개량 확인',vesselSpec(v).name,confirm=>'<p>위 선박에 연안 개량을 적용합니다. 이미 상한이면 추가 속도 효과가 없어요.</p>'+confirm(fmt(cost)+' D 지불',()=>api.run(s=>refit34(s,v.id,SHIPS,cost),()=>local(id)),true)),false,!cost||coastalRefit(game,v)||game.money<cost)+'</p>';
   }).join('');
   if(id==='manila')return '<p>100상자 이상 대형 계약은 납품 기한과 필요 적재량을 확인하세요.</p><div class="act34">'+b('개인 무역 계약',()=>document.dispatchEvent(new CustomEvent('economy34-open',{detail:'contracts'})))+b('항구 조합',api.guild)+'</div>';
   return '<p>'+(id==='istanbul'?'두 도착지의 운하 통행료와 거리를 비교하세요.':'동일 상품의 매도 실수령과 다음 시대 판매 목록을 비교하세요.')+'</p>'+b('비교 시작',compare,true);
  });
 }
 function compare34(id){
  const ports=routeOptions34(g()).filter(p=>p.id!==id),count=Math.min(ports.length,id==='istanbul'?2:3);
  view(services[id],'발견한 교역항 비교',(b,get)=>!count?'먼저 다른 교역항을 발견하세요.':
   '<select id="compare-good34" aria-label="상품">'+goods34(id,now()).map(k=>'<option value="'+k+'">'+e(GOODS[k]?.name)+'</option>').join('')+'</select>'+
   Array.from({length:count},(_,i)=>'<p><select aria-label="비교 항구" data-port34>'+ports.map((p,j)=>'<option value="'+e(p.id)+'" '+(i===j?'selected':'')+'>'+e(p.name)+'</option>').join('')+'</select></p>').join('')+
   b('현재 견적 비교',async()=>{
    const node=get(),good=node.querySelector('#compare-good34').value,at=now(),items=[];
    for(const input of node.querySelectorAll('[data-port34]')){
     const p=PORT_BY_ID[input.value],path=await api.findPortRoute(g(),api.portPoint(p));
     const {content:c={},revision}=await api.account.readShared(p.promotionLevel>=2?'projects':'ports',p.id);
     const allowed=permitted(c,api.account.uid),quote=captainTradeQuote(g(),p.id,good,1,'sell',portMarketItem(c,p.id,good,revision),at,taxRate(c,api.account.uid,p.id,g()));
     items.push('<article class="sheet34">'+e(p.name)+' · '+(allowed?fmt(quote.total)+' D/상자':'교역 제한')+'<p>'+(path?fmt(path.total)+'해리 · 통행료 '+fmt(path.tollTotal||0)+' D':'항로 없음')+'</p>다음 시대 매입 '+(goods34(p.id,eraAt(at)?.end||at).includes(good)?'가능':'불가')+'</article>');
    }
    node.querySelector('#compare-result34').innerHTML=date34(at)+' 조회 · 예상 실수령'+items.join('');
   },true)+'<div id="compare-result34"></div>');
 }
 function events(){
  const at=now(),spec=event34(at),market=regionalEvent(at),game=g(),prior=game.worldRequest34;
  const active=spec&&prior?.day===spec.day;
  const reward=spec?.reward||0;
  view('세계 사건','한국 자정에 새 의뢰가 열립니다.',b=>{
   const event=market?'<article class="sheet34"><b>'+e(market.name||'지역 시세 변동')+' · '+(market.active?'진행 중':'예고')+'</b><p>'+market.ports.map(portName).join(' · ')+' · '+e(GOODS[market.good]?.name)+(market.type==='supply'?' 구매 5% 할인':' 판매 10% 증가')+'</p>'+date34(market.start)+' ~ '+date34(market.end)+'</article>':'<p>현재 예고·진행 중인 지역 시세 사건이 없어요.</p>';
   if(!spec)return event+'시대 동기화 후 다시 열어 주세요.';
   return event+'<h3>'+e(spec.name)+' · 특별 의뢰</h3><p>'+(spec.survey?'수락한 뒤 도감 한 종을 새로 발견해 보고하세요.':portName(spec.from)+'에서 구할 수 있는 '+GOODS[spec.good].name+' '+spec.qty+'상자를 납품하세요.')+'</p><p>보고 항구 · '+portName(spec.to)+' · '+date34(spec.end)+'까지</p><p>'+(spec.survey?'':'현지 판매 금액 + ')+'보수 '+reward+' D · 기한을 넘겨도 명성 손실 없음</p><div class="act34">'+
    (active?prior.done?'✓ 오늘 보고 완료':game.port!==spec.to?b('보고 항구로 이동',()=>depart(spec.to),true,!known(spec.to)):b(spec.survey?'조사 보고':'납품 견적 확인',async()=>{
     if(spec.survey)return api.run((s,c,t)=>worldAction34(s,t,'report',spec.day),events);
     const {content:c={},revision}=await api.account.readShared('ports',spec.to),uid=api.account.uid;
     if(!permitted(c,uid))throw Error('현재 이 항구에서 교역할 수 없어요.');
     const q=captainTradeQuote(g(),spec.to,spec.good,spec.qty,'sell',portMarketItem(c,spec.to,spec.good,revision),now(),taxRate(c,uid,spec.to,g()));
     view('납품 확인',portName(spec.to),btn=>'<p>'+GOODS[spec.good].name+' '+spec.qty+'상자를 넘기고 판매 대금 '+fmt(q.total)+' D와 보수 '+reward+' D를 받습니다.</p>'+btn('납품 확정',()=>api.runPort(spec.to,(s,content,t,rev)=>worldAction34(s,t,'report',spec.day,()=>executeTrade(s,content,uid,spec.to,spec.good,spec.qty,'sell',q,t,rev)),events),true));
    },true,!docked34(game)):b('오늘의 의뢰 수락',()=>api.run((s,c,t)=>worldAction34(s,t,'accept',spec.day),events),true,!docked34(game)))+
    (!spec.survey&&known(spec.from)&&spec.from!==game.port?b('매입항으로',()=>depart(spec.from)):'')+b('시대 보기',api.era)+'</div>'+(!docked34(game)?'<p>의뢰 수락과 보고는 항구에 정박한 뒤 이용하세요.</p>':'');
  });
 }
 const entries={plan,routes:()=>routes(),clues:()=>missing(),career:careers,events,museum:()=>museum(),themes};
 document.addEventListener('voyages34-open',ev=>{
  const d=ev.detail;
  if(d?.clue)return clue(d.clue,api.album);
  if(d?.museum)return museum(d.museum,d.name);
  if(Object.hasOwn(entries,d))entries[d]();
 });
 const root=$('#modal-content');
 function enrich(){
  if(!root||root.querySelector('.vv34'))return;
  function addLinks(target,links,where='after'){
   if(!target||target.dataset.voyageAttached)return;
   target.dataset.voyageAttached='1';const bar=document.createElement('div');bar.className='vv34-links';
   for(const [label,cb] of links)bar.append(btn34(label,()=>cb()));
   target[where](bar);
  }
  addLinks(root.querySelector('#weekly-chart-open'),[['항해 계획서',plan],['교역로 설계',entries.routes],['세계 사건',events]],'before');
  addLinks(root.querySelector('#album-rewards')?.parentElement,[['테마 수집',themes],['미발견 단서',entries.clues],['내 박물관',entries.museum]]);
  addLinks(root.querySelector('#sale-search-form'),[['다구간 교역로 설계',entries.routes]],'before');
  addLinks(root.querySelector('#roster-online')?.parentElement,[['내 직업',careers],['내 박물관',entries.museum]]);
  addLinks(root.querySelector('#atlas-route-status'),[['남은 항구 단서',()=>missing('port')],['육상 도시 단서',()=>missing('town')]]);
  const t=$('#modal-title')?.textContent;
  if(ERAS.some(x=>x.name===t))addLinks(root.firstElementChild,[['세계 사건·특별 의뢰',events]]);
  const market=root.querySelector('#market-confirm');
  if(market){
   const good=Object.keys(GOODS).find(id=>t===GOODS[id].name+' 구매'||t===GOODS[id].name+' 판매');
   if(good)addLinks(market,[['거래 목표에 담기',()=>tradeGoal(t.endsWith('구매')?'buy':'sell',good,g().port,root.querySelector('#market-qty')?.value)]]);
  }
  for(const note of root.querySelectorAll('[data-note-entry]'))addLinks(note.querySelector('details > p'),[['계획에 담기',()=>{const n=notes().find(x=>x.id===note.dataset.noteEntry);if(n&&!n.complete)add({kind:'rumor',ref:n.id,label:'소문 · '+n.text.slice(0,24)});else api.toast('이미 마친 소문이에요.');}]]);
  for(const b of root.querySelectorAll('[data-charter-id]')){
   const x=g().guild?.active?.find(c=>c.id===b.dataset.charterId);
   if(x)addLinks(b.closest('article'),[['의뢰 계획에 추가',()=>add({kind:'guild',ref:x.id,label:portName(x.target)+' 의뢰'})]]);
  }
 }
 if(root&&typeof window.MutationObserver==='function')new window.MutationObserver(enrich).observe(root,{childList:true,subtree:true});
 return {sync,panel,arrive,committed,...entries};
}
