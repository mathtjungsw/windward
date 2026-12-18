import {PORTS,GOODS,PORT_BY_ID,harborMarket} from './data.js?v=2026.12.18-atlas';
import {HISTORICAL_BY_ID} from './historical-ships.js?v=2026.12.18-atlas';
import {DISCOVERIES,DISCOVERY_KINDS} from './discoveries-catalog.js?v=2026.12.18-atlas';
import {OFFICERS,ITEMS} from './rumor-catalog.js?v=2026.12.18-atlas';
import {ERAS,eraAt} from './era-cycle.js?v=2026.12.18-atlas';
import {capacity,usedSpace} from './engine.js?v=2026.12.18-atlas';
import {fleetShips,vesselSeaSpeed,SHIPS} from './ship-rules.js?v=2026.12.18-atlas';
import {INLAND_CITIES,knownTown} from './inland.js?v=2026.12.18-atlas';

const clean=x=>String(x||'').normalize('NFKC').toLowerCase().replace(/[^가-힣a-z0-9]/g,'');
const link=(label,id)=>({label,id});
const result=(text,...actions)=>({text,actions});
const topics=[
 [/이번주우승|무역왕|무역권보상/,'지난주 권역별 공동 1위는 이번 주 그 권역의 보급비를 5% 할인받습니다. 월요일 한국 자정에 바뀌며 신규 보급 할인 합계는 최대 10%입니다.','무역권 경쟁','legacy20'],
 [/연구가능|연구시대|재조사/,'수집과 경영 → 발견 연구에서 다음 조사 시대와 거리를 확인하고 계획서에 고정하세요. 육상 유물은 상륙해서 접근해야 해요.','발견 연구','legacy20'],
 [/지점장.*안|배치.*안/,'동행 중이거나 다른 항구에 파견된 부선장은 겸임할 수 없어요. 해임 뒤에는 24시간을 기다려야 해요.','내 상회','legacy20'],
 [/지점장|상회설립|생산과가공/,'선장 → 수집과 경영 → 내 상회에서 시작하세요. 방문항 10곳과 교역품 20종, 본사 비용 10만 D가 필요해요. 지점장은 동행·항구 파견을 겸할 수 없어요.','수집과 경영','legacy20'],
 [/항구공헌|교역품도감|항구시설|무역권경쟁|세계복원|주화첩|전설부선장|세계요리|세계일주도전|문명탐사|발견연구|업적관|섬저택|경제결산|항해연대기/,'선장 → 수집과 경영에서 수집과 발견, 항구와 상회, 선단과 공동 사업의 진행 상황과 조건을 확인하세요. 모바일은 더보기에서 선장을 펼치세요.','수집과 경영','legacy20'],
 [/최고가|판매처|어디.*팔|어디.*파는|비싸게|얼마에팔/,'화물에서 최고가 판매처를 열고 상품을 고르세요. 검색 시점의 세후 수령액과 항해 일수를 비교할 수 있어요. 입항할 때 시세가 달라질 수 있어요.','최고가 검색','sale'],
 [/특산품|특산물|프리미엄/,'항구 교역소에서 특산품을 확인하세요. 항구의 투자 단계와 남은 재고에 따라 구매 가능 여부가 달라져요.','교역소','trade'],
 [/세금징|징수선|세금걷|세금받|배당/,'세금 징수선은 지분이 있는 항구를 순회해 내 몫을 걷어요. 징수 내역과 다음 방문을 확인하세요.','징수선','taxCollector'],
 [/투자|세율|지분|소유항|블랙리스트/,'일반 항구는 지분이 50%를 넘으면 소유권을 얻어요. 투자금 인출 시 20%를 잃어요. 거래 제한과 세율은 출항 전에 확인하세요.','소유 항구','ports'],
 [/운하|수에즈|파나마/,'운하에서 자동 이용을 켜고 목적지를 다시 선택하세요. 개통 여부와 통행료, 실제 항로를 확인하세요.','운하','canals'],
 [/육상|상륙|내륙|수레|마차|승선|배로돌아/,'지도에서 상륙한 뒤 육지를 눌러 이동하세요. 산맥과 강은 돌아가야 해요. 상륙지 복귀 후 배에 오르세요.','육상 설명','guide:inland'],
 [/대포|포격|공격|해적|전투/,'대포가 보관함에 있으면 발사할 수 없어요. 선박에 장착한 뒤 표적의 보호 상태, 사거리와 재장전 시간을 확인하세요.','대포 장착','guns'],
 [/계약/,'조합 → 선장 계약에서 주문을 작성하거나 공개 모집을 확인하세요. 수락 전 목적항, 남은 시간과 운반 수량을 확인하세요.','선장 계약','contracts'],
 [/의뢰|조합|공동수송/,'항구 조합에서 목적지와 납품 조건, 기한을 확인하세요. 거래소 판매와 의뢰 납품은 별도 행동이에요.','항구 조합','guild'],
 [/선박맡|배맡|맡긴|배보관/,'정박 후 내 배 보기에서 맡길 배를 선택하세요. 인수할 때는 보관 항구를 확인하세요.','맡긴 배','storedShips'],
 [/왕복|교역로|무역루트|돈버|수익|돈벌/,'교역로 설계에서 출발지와 기항지, 화물을 고르고 하루당 순수익을 비교하세요. 보급비와 통행료도 확인하세요.','교역로 설계','routes'],
 [/보급|식량|굶/,'정박 후 선박·보급에서 식량을 채우세요. 자동 보급의 목표 일수와 남은 적재 공간도 확인하세요.','보급','supply'],
 [/퀴즈|도감|조사|유적|보물|동물|유물/,'발견 도감에서 내 수집 기록을 확인하세요. 흔적이 보여도 조사 범위까지 더 접근해야 해요. 이름을 입력하면 개별 단서를 알려드려요.','발견 도감','album'],
 [/소문/,'주점에서 들은 소문은 소문노트에서 다시 읽을 수 있어요. 미완료만 골라 다음 목표를 찾아보세요.','소문노트','note'],
 [/부선장|인물|고용/,'주점의 소문을 듣고 관련 임무를 진행하세요. 동행 중인 부선장과 항구에 파견한 인물은 구분돼요.','부선장 명부','officers'],
 [/장비|아이템|속도|느려|느린/,'가장 느린 배를 확인하고 선박을 개량하거나 항해 속도 장비를 살펴보세요.','아이템 가방','items'],
 [/항구찾|자동항해|직접조|이동|출항|입항/,'항구 찾기에서 발견한 항구를 고르세요. 직접 조종은 방향키와 WASD, 모바일 방향 패드를 사용해요.','항구 찾기','atlas'],
 [/주간|명예의전당/,'매주 월요일 한국 시간 자정에 새 주가 시작돼요. 누적 기록과 주간 기록은 따로 계산돼요.','주간 순위','weekly'],
 [/오늘|추천|뭐하지|뭐할|다음목표|초보/,'항해 계획서에서 다음 목표를 정하거나 시나리오를 따라가 보세요.','항해 계획서','plan'],
 [/직업/,'전문 직업 화면에서 조건과 효과, 전환 대기시간을 확인하세요.','직업','career'],
 [/박물관/,'전시 편집에서 소장품을 고른 후 미리보기와 공개 여부를 확인하세요.','개인 박물관','museum']
];
export function answer(question,g=null,manual=[]){
 const q=clean(question).slice(0,120),has=d=>!!g?.discoveries?.[d.id],era=g&&eraAt();
 const found=DISCOVERIES.filter(has).length;
 if(!q)return result('도감 이름이나 궁금한 기능을 입력해 주세요.');
 if(g&&/수집현황|몇개|몇종|몇곳|얼마나모|몇군데/.test(q)&&!/미발견/.test(q)){
  const r=g.rumorProgress||{};
  return result(['발견 도감 '+found+'/'+DISCOVERIES.length,'방문 항구 '+PORTS.filter(p=>g.visited.includes(p.id)).length+'/'+PORTS.length,'내륙 도시 '+Object.values(INLAND_CITIES).filter(t=>knownTown(g,t.id)).length+'/'+Object.keys(INLAND_CITIES).length,'부선장 '+OFFICERS.filter(o=>r.officers?.includes(o.id)).length+'/'+OFFICERS.length,'아이템 '+ITEMS.filter(o=>r.acquiredItems?.includes(o.id)||r.items?.[o.id]>0).length+'/'+ITEMS.length].join('\n'),link('도감','album'),link('남은 단서','clues'));
 }
 const kind=Object.keys(DISCOVERY_KINDS).find(k=>q.includes(DISCOVERY_KINDS[k].split('·')[0]));
 if(g&&/오늘뭐|뭐하지|다음목표/.test(q)){
  const goal=g.plans34?.active?.find(x=>!x.expired);
  if(goal)return result('진행 중인 목표　'+goal.label+' · '+goal.count+'/'+goal.goal,link('항해 계획서','plan'));
  if(g.food<2)return result('보급이 2일 미만이에요. 가까운 항구를 먼저 확인하세요.',link('항구 찾기','atlas'),link('보급','supply'));
  if(found===DISCOVERIES.length)return result('도감을 모두 채웠어요. 이번 주 공동 항해도에 참여하거나 박물관에 소장품을 전시해 보세요.',link('박물관','museum'),link('주간 순위','weekly'));
  return result('남은 발견물이 '+(DISCOVERIES.length-found)+'종이에요. 단서를 확인하거나 시나리오를 이어가세요.',link('미발견 단서','clues'),link('시나리오','stories'));
 }
 if(g&&/내화물|뭐싣|적재량/.test(q)&&!/팔|판매|최고가/.test(q)){
  const cargo=Object.entries(g.cargo||{}).filter(([,c])=>c.qty>0).map(([id,c])=>GOODS[id]?.name+' '+c.qty+'상자');
  return result('선단 적재 '+usedSpace(g)+'/'+capacity(g)+'칸\n'+(cargo.join(', ')||'일반 화물이 없어요.'),link('화물','cargo'),link('최고가 검색','sale'));
 }
 if(g&&/추천|좋은|도움/.test(q)&&/장비|아이템|부선장/.test(q)){
  const officer=q.includes('부선장'),r=g.rumorProgress||{},pattern=/속도|빠르/.test(q)?/속도/:/교역|판매|무역/.test(q)?/교역|매입|판매|거래/:/전투|해적/.test(q)?/해적|전투|명중|피해/:/./;
  const list=(officer?OFFICERS:ITEMS).filter(o=>(officer?r.officers?.includes(o.id):r.items?.[o.id]>0)&&pattern.test(o.effect));
  return result(list.length?'보유한 후보 중 최대 5개예요.\n'+list.slice(0,5).map(o=>o.name+' · '+o.effect).join('\n'):'조건에 맞는 보유 후보를 찾지 못했어요.',link(officer?'부선장 명부':'아이템 가방',officer?'officers':'items'));
 }
 if(g&&/미발견|못찾|남은도감|안찾|못모/.test(q)){
  const left=DISCOVERIES.filter(d=>!has(d)&&(!kind||d.kind===kind)),now=left.filter(d=>!d.era||d.era===era?.id);
  return result('남은 '+(DISCOVERY_KINDS[kind]||'도감')+' '+left.length+'종'+(era?' · 현재 시대 대상 '+now.length+'종':'')+(now.length?'\n추천 지역　'+[...new Set(now.map(d=>d.region))].slice(0,4).join(', '):''),link('미발견 단서','clues'));
 }
 const matches=DISCOVERIES.filter(d=>q.includes(clean(d.name))).sort((a,b)=>b.name.length-a.name.length);
 const part=q.replace(/(도감|어디|있어|찾아|위치|알려|주세요|찾는법|뭐야|어떻게|찾지|좀|줘|인가요)/g,'').replace(/[은는이가을를]$/,'');
 const ds=matches.length?[matches[0]]:part.length>=2?DISCOVERIES.filter(d=>clean(d.name).includes(part)):[];
 if(ds.length>1)return result('어떤 발견물을 찾으세요? 이름을 골라 주세요.',...ds.slice(0,6).map(d=>({label:d.name,ask:d.name})));
 if(ds.length){
  const d=ds[0],e=ERAS.find(e=>e.id===d.era),known=has(d);
  const hints=d.hintPorts.filter(id=>g?.visited.includes(id)).map(id=>PORT_BY_ID[id]?.name).filter(Boolean);
  return result([d.name+' · '+DISCOVERY_KINDS[d.kind],d.region+' · '+(d.medium==='land'?'육상 탐험':'해상 조사')+' · '+(e?e.name:'모든 시대'),known?d.description:(hints.length?hints.join('·')+' 주점에서 단서를 확인하세요.':d.medium==='land'?'내륙 도시 주점에서 주변 탐험 소문을 확인하세요.':'주변 해역에서 흔적을 찾아보세요.'),known?'내 도감에 등록된 지점입니다.':'발견 후 정확한 지점을 볼 수 있어요.'].join('\n'),...(known?[{label:'지도에서 보기',point:d.point,name:d.name}]:[]),link('소문노트','note'));
 }
 if(g&&/속도|느려|느린|느리/.test(q)){
  const list=fleetShips(g).map(v=>({name:HISTORICAL_BY_ID[v.kind]?.name||SHIPS[v.tier].name,n:vesselSeaSpeed(g,v)})).sort((a,b)=>a.n-b.n);
  return result('선단은 가장 느린 배를 따라갑니다. 외해 기준 속도예요.\n'+list.map((v,i)=>(i?'':'기준　')+v.name+' · '+v.n.toFixed(1)+'해리/일').join('\n'),link('내 배 보기','ship'),link('장비','items'));
 }
 if(g&&/보급|식량/.test(q)&&!/자동/.test(q))return result('보급 '+g.food.toFixed(1)+'일분 · 적재 '+usedSpace(g)+'/'+capacity(g)+'칸\n'+topics.find(t=>t[3]==='supply')[1],link('보급','supply'));
 if(/시대/.test(q))return result(era?era.name+' · '+era.years+'\n'+era.preview+'\n다음 시대　'+era.next.name:'시대는 한국 시간 자정에 바뀌어요. 현재 시대는 게임 상단에서 확인하세요.',link('세계 사건','events'));
 const gear=[...ITEMS,...OFFICERS].find(o=>q.includes(clean(o.name)));
 if(gear)return result(gear.name+' · '+gear.effect+'\n획득 단서는 주점과 읽은 소문에서 확인하세요.',link('소문노트','note'));
 const port=PORTS.filter(p=>q.includes(clean(p.name))&&clean(p.name).length>=2).sort((a,b)=>b.name.length-a.name.length)[0];
 if(port&&/위치|어디|가려면/.test(q)&&!/팔/.test(q))return result(port.name+' · '+port.region,...(g?.visited.includes(port.id)?[{label:'지도에서 보기',point:[port.lon,port.lat],name:port.name}]:[]),link('항구 찾기','atlas'));
 const t=topics.find(([re])=>re.test(q));
 const goods=Object.entries(GOODS).filter(([,o])=>!o.legacy&&q.includes(clean(o.name))&&(clean(o.name).length>=2||q.startsWith(clean(o.name)+'어디'))).sort((a,b)=>b[1].name.length-a[1].name.length)[0];
 if(goods&&/어디|구매|매입|파는곳/.test(q)&&!/팔|판매처/.test(q)){
  const [id,item]=goods;
  if(!g)return result('게임 안의 질문 버튼에서 방문 항구와 현재 시대에 맞는 구매처를 확인하세요.');
  const sellers=PORTS.filter(p=>g.visited.includes(p.id)&&(harborMarket(p).includes(id)||item.premium&&item.source===p.id));
  return result(item.name+' · 방문한 항구 중 취급 후보 '+sellers.length+'곳\n'+(sellers.map(p=>p.name).join(', ')||'다른 시대나 아직 방문하지 않은 지역도 확인해 보세요.')+'\n재고·투자 단계·개인 거래 제한은 교역소에서 확인하세요.',link('항구 찾기','atlas'));
 }
 if(t)return result(t[1],link(t[2],t[3]),...(t[3]==='plan'?[link('시나리오','stories')]:[]));
 const terms=question.split(/\s+/).map(clean).filter(x=>x.length>1);
 const hits=manual.flatMap(m=>m.body.filter(b=>!b.startsWith('#')).map(b=>({m,b,score:[...new Set([...terms,...m.keywords.map(clean).filter(k=>k.length>1&&q.includes(k))])].reduce((n,k)=>n+(clean(b).includes(k)?k.length:0),0)}))).sort((a,b)=>b.score-a.score);
 if(hits[0]?.score)return result(hits[0].b,link(hits[0].m.title,'guide:'+hits[0].m.id));
 return result('질문과 맞는 내용을 찾지 못했어요. 상품이나 도감 이름, 메뉴 이름으로 짧게 물어보세요.',link('설명서 검색','guide:'));
}
