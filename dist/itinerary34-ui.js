import {GOODS,PORT_BY_ID} from './data.js?v=2026.12.13-voyage';
import {goods34,routeOptions34,marketCache34,estimateRoute34,recommendReturn34,trackRoute34,planStore34} from './itinerary34.js?v=2026.12.13-voyage';
import {esc34 as e,fmt34 as fmt,date34} from './voyage-controls34.js?v=2026.12.13-voyage';

const name=id=>PORT_BY_ID[id]?.name||'현재 해역';
export function routesUI34(api,view,hub){
 const g=api.game;
 function routes(draft=null,stamp=null){
  const game=g(),ports=routeOptions34(game),source=game.port||null,saved=game.savedRoutes34||[];
  if(!Array.isArray(draft))draft=[{to:ports.find(p=>p.id!==source)?.id,cargo:[]}];
  const options=()=>({at:api.now(),uid:api.account.uid,read:marketCache34(api),point:api.portPoint,route:api.findPortRoute});
  const repaint=()=>routes(draft,stamp);
  const err=msg=>{throw Error(msg);};
  const page=view('교역로 설계','왕복·다구간 · 매매와 출항은 직접 확정',(b,get)=>{
   function leg(row,i){
    const from=i?draft[i-1].to:source;
    const owned=Object.keys(game.cargo||{}).filter(id=>game.cargo[id].qty>0);
    const goods=goods34(from,api.now());
    const choices=[...owned.map(id=>['own',id]),...goods.map(id=>['buy',id])];
    const lines=row.cargo.map((c,j)=>`<div class="act34">
    <select aria-label="${i+1}구간 상품 ${j+1}" data-product="${i}/${j}">${choices.map(([mode,id])=>'<option value="'+mode+'/'+id+'" '+(id===c.good&&c.owned===(mode==='own')?'selected':'')+'>'+(mode==='own'?'보유 ':'매입 ')+e(GOODS[id].name)+(mode==='own'?' · '+game.cargo[id].qty:'')+'</option>').join('')}</select>
    <input type="number" inputmode="numeric" aria-label="상자 수" min="1" max="1000" value="${e(c.qty)}" data-qty="${i}/${j}">상자
    ${b('제외',()=>{row.cargo.splice(j,1);repaint();})}</div>`).join('');
    return `<article class="sheet34"><b>${i+1}구간 · ${e(name(from))} → </b><select aria-label="${i+1}번째 목적지" data-stop="${i}">
    ${ports.filter(p=>p.id!==from).map(p=>'<option value="'+e(p.id)+'" '+(row.to===p.id?'selected':'')+'>'+e(p.name)+'</option>').join('')}</select>
    ${lines}<div class="act34">${b('＋ 상품',()=>{
     const first=choices.find(([,id])=>!row.cargo.some(c=>c.good===id));if(!first)return err('다른 상품을 선택하세요.');
     row.cargo.push({good:first[1],qty:1,owned:first[0]==='own'});repaint();
    },false,!choices.length||row.cargo.length>=5)}
    ${draft.length>1?b('구간 삭제',()=>{draft.splice(i,1);if(draft[i])draft[i].cargo=[];repaint();}):''}</div></article>`;
   }
   async function calculate(){
    const page=get();page.querySelector('[role=status]').textContent='운하·거리·시세 확인 중…';
    const version=JSON.stringify(draft);
    await api.sync?.();
    const r=await estimateRoute34(g(),draft,options());
    if(page.isConnected&&version===JSON.stringify(draft))result(r);
   }
   async function suggest(){
    const page=get();page.querySelector('[role=status]').textContent='돌아갈 때 실을 상품 확인 중…';
    const offers=await recommendReturn34(g(),draft,options());
    if(!page.isConnected)return;
    if(!offers.length)return err('추가 매입 공간·자금 또는 거래 가능한 상품을 확인하세요.');
    view('귀항 추천 화물','검색 시점 예상 순이익 · 최대 3종',btn=>
     offers.map(o=>'<p>'+btn(o.label,()=>{draft.push({to:source,cargo:[{good:o.good,qty:o.qty,owned:false}]});repaint();})+'</p>').join('')+btn('편집으로',repaint));
   }
   function result(r){
    view('교역로 예상 손익',date34(r.at)+' 기준 · 시세와 세금은 달라질 수 있어요.',btn=>{
     const table=rows=>rows.map(x=>'<p>'+e(GOODS[x.good].name)+' '+x.qty+'상자 · '+(x.mode==='buy'?'매입 ':'매도 ')+fmt(x.total)+' D · 세금 '+fmt(x.tax)+' D 포함</p>').join('');
     return `<h3>순이익 ${fmt(r.profit)} D · 하루 ${fmt(r.perDay)} D</h3>
     <p>총 ${r.days.toFixed(1)}일 · 실제 약 ${Math.ceil(r.days*2)}초 · 미판매 원가 ${fmt(r.remaining)} D · 예상 잔액 ${fmt(r.balance)} D</p>
     <small>보유품 매입 원가와 각 구간의 보급비·통행료를 한 번씩 차감합니다. 개인 계약의 약정금은 제외합니다.</small>
     ${stamp?'<p>저장 시점 순이익 '+fmt(stamp.profit)+' D · 차이 '+fmt(r.profit-stamp.profit)+' D</p>':''}
     ${r.legs.map((leg,i)=>`<article class="sheet34"><b>${i+1} · ${e(name(leg.from))} → ${e(name(leg.to))} · ${fmt(leg.net)} D</b>
     <p>${fmt(leg.distance)}해리 · ${leg.days.toFixed(1)}일 · 보급 ${leg.food.toFixed(1)}일분 ${fmt(leg.supplyCost)} D · 운하 ${leg.passages}개 ${fmt(leg.toll)} D</p>
     ${table(leg.buy)}${table(leg.sell)}<strong>${e(leg.warnings.join(' · '))}</strong></article>`).join('')}
     <div class="act34">${btn('운항 추적 시작',()=>{if(g().tradeRun34&&!g().tradeRun34.done)throw Error('먼저 진행 중인 항로의 추적을 종료하세요.');trackRoute34(g(),r);api.changed();repaint();},true)}
     ${btn('즐겨찾기 저장',()=>{planStore34(g(),draft,r,r.at);api.changed();repaint();})}${btn('편집으로',repaint)}</div>`;
    });
   }
   const t=game.tradeRun34,next=t?.legs?.[t.index];
   return `<div class="act34">${b('항해 계획서',hub)}${b('처음부터',()=>routes())}</div>
    ${t?`<article class="sheet34"><b>${t.done?'운항 완료':t.arrived?'최종 판매 대기':'진행 · '+e(name(next?.to))}</b>
     <p>계획 ${fmt(t.expected)} D · 판매 손익에서 예상 보급비와 통행료를 뺀 값 ${fmt(t.margin-t.cost)} D</p>
     ${t.outside?'<p>계획 외 거래·우회 구간은 집계에서 제외합니다.</p>':''}
     <div class="act34">${Object.entries(t.left||{}).filter(([k,n])=>n>0&&k.split('|')[0]===game.port).map(([k,n])=>{const [,mode,good]=k.split('|');return b(GOODS[good].name+' '+(mode==='buy'?'매입':'매도')+' '+n+'상자',()=>api.trade(mode,good));}).join('')}
     ${!t.arrived&&next?b('다음 구간 출항',()=>api.depart(next.to),true):''}${b('추적 종료',()=>{delete g().tradeRun34;api.changed();repaint();})}</div></article>`:''}
    <p>구간마다 출발지에서 사거나 보유 중인 상품을 골라 목적지에 전량 판매하는 견적입니다. 개인 계약용 상품은 따로 남겨 두세요.</p>
    ${draft.map(leg).join('')}
    <div class="act34">${b('＋ 기항지',()=>{draft.push({to:ports.find(p=>p.id!==draft.at(-1).to)?.id,cargo:[]});repaint();},false,draft.length>=4)}
    ${b('출발항으로',()=>{draft.push({to:source,cargo:[]});repaint();},false,!source||draft.length>=5||draft.at(-1).to===source)}
    ${b('귀항 화물 추천',suggest,false,!source||draft.length>=5||draft.at(-1).to===source)}
    ${b('견적 계산',calculate,true,!ports.length)}</div>
    <h3>즐겨찾기 ${saved.length}/5</h3>${saved.map((s,i)=>'<div class="act34">'+b(e(name(s.from))+' → '+s.draft.map(r=>name(r.to)).join(' → '),()=>{if(s.from!==source)throw Error('출발항 '+name(s.from)+'에서 불러오세요.');routes(structuredClone(s.draft),s);})+b('삭제',()=>{g().savedRoutes34.splice(i,1);api.changed();repaint();})+'</div>').join('')}`;
  });
  for(const node of page.querySelectorAll('[data-stop]'))node.onchange=()=>{
   const i=Number(node.dataset.stop);draft[i].to=node.value;
   if(draft[i+1])draft[i+1].cargo=[];
   for(let j=i+1;j<draft.length;j++)if(draft[j].to===draft[j-1].to)draft[j].to=ports.find(p=>p.id!==draft[j-1].to)?.id;
   repaint();
  };
  for(const node of page.querySelectorAll('[data-product]'))node.onchange=()=>{
   const [i,j]=node.dataset.product.split('/'),[mode,id]=node.value.split('/');
   Object.assign(draft[i].cargo[j],{good:id,owned:mode==='own'});
  };
  for(const node of page.querySelectorAll('[data-qty]'))node.oninput=()=>{
   const [i,j]=node.dataset.qty.split('/');draft[i].cargo[j].qty=Number(node.value);
  };
 }
 return routes;
}
