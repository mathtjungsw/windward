import {GOODS,PORT_BY_ID} from './data.js?v=2026.12.18-legacy';
import {capacity,usedSpace,distance} from './engine.js?v=2026.12.18-legacy';
import {INLAND_PORTS,inlandFree} from './inland.js?v=2026.12.18-legacy';
import {marketKind} from './commerce.js?v=2026.12.18-legacy';
import {addGoal,contractGoal} from './plan34.js?v=2026.12.18-legacy';
import {installLedger34} from './economy34.js?v=2026.12.18-legacy';
import {weekAt,weekStart,projectLabels,WEEKLY_FIELDS,rankWeek} from './weekly34.js?v=2026.12.18-legacy';
import {CONTRACT_HOURS,isTradePort,contractGood,contractActive,dueAt,contractPort,contractRefundDue,contractPolicy,createTradeContract,moveTradeContract,contractWrites,freeContractSlot,availableCrates} from './trade-contracts.js?v=2026.12.18-legacy';

const safe=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>Math.round(n).toLocaleString('ko-KR');
const price=n=>fmt(n)+' D';
const clock=at=>new Date(at).toLocaleString('ko-KR',{timeZone:'Asia/Seoul',month:'short',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:false});
const button=(action,label)=>'<button type="button" data-contract-action="'+action+'">'+label+'</button>';
const option=(key,label)=>'<option value="'+safe(key)+'">'+safe(label)+'</option>';
const known=(game,id)=>game.visited.includes(id)||game.knownPorts?.includes(id);
const ownIds=s=>[...new Set([...Object.values(s?.buy||{}),...Object.values(s?.sell||{})].filter(Boolean))];
const timeLeft=(c,now)=>dueAt(c)<=now?'마감됨':Math.ceil((dueAt(c)-now)/60000)+'분 남음';
const views={offers:'공개 모집',invites:'받은 지정 계약',mine:'내 계약',create:'작성'};
const doneText={accept:'계약을 맡았어요.',decline:'계약을 거절했어요.',cancel:'예치금을 돌려받았어요.',refund:'남은 예치금을 돌려받았어요.',release:'마감된 계약을 정리했어요.',collect:'화물을 인수했어요.',goal:'항해 계획서에 담았어요.',create:'대금을 예치하고 발주했어요.'};
function installContracts(api){
 const {account:a,game,now,modal,toast}=api;
 const ref=path=>a.sdk.ref(a.db,'gameV2/'+path);
 const get=async path=>(await a.sdk.get(ref(path))).val();
 const fetchOne=async id=>({id,c:await get('tradeContracts/'+id)});
 let busy=false,opened=0,expiryTimer=null,lastCheck=0,currentUid='',offsets=[];
 const ready=()=>a.ready&&!a.lost&&a.sdk&&a.uid&&navigator.onLine;
 async function verifyPort(id,uids){
  const p=PORT_BY_ID[id],record=await a.readShared(marketKind(id),id);
  if(!uids.every(uid=>contractPolicy(p,record.content,uid)))throw Error('목적항 교역 제한이나 시설 상태를 확인하세요.');
 }
 async function mutate(g,time,id,action,input,expected){
  const uid=a.uid,ctx={uid,name:a.name,now:time,action};
  let before,next,basis=0,orderChange=0;
  if(action==='create'){
   await verifyPort(input.port,[uid]);
   const slot=freeContractSlot((await get('tradeSlots/'+uid))?.buy);
   next=createTradeContract(g,{...input,...ctx,slot});orderChange=next.escrow;
  }else{
   before=await get('tradeContracts/'+id);
   if(!before||before.rev!==expected)throw Error('계약이 갱신됐어요. 새 수량과 상태를 확인하세요.');
   if(action==='goal'){
    if(before.carrier!==uid||!contractActive(before)||dueAt(before)<=time)throw Error('진행 중인 내 계약만 담을 수 있어요.');
    addGoal(g,{kind:'contract',ref:id,label:PORT_BY_ID[before.port].name+' · '+GOODS[before.good].name+' 납품',goal:before.qty},time);
    contractGoal(g,id,before.delivered);
    return {message:doneText.goal};
   }
   if(action==='accept'){
    await verifyPort(before.port,[uid,before.owner]);
    ctx.slot=freeContractSlot((await get('tradeSlots/'+uid))?.sell);
   }
   const held=g.cargo[before.good];
   if(action==='deliver'&&held)basis=held.cost*input.qty/held.qty;
   next=moveTradeContract(g,before,{...ctx,qty:input?.qty,toWarehouse:input?.toWarehouse});
   if(action==='collect')orderChange=-input.qty*next.price;
   if(action==='refund'||action==='cancel')orderChange=-before.escrow;
   if(action==='deliver'||action==='release')contractGoal(g,id,next.delivered,next.status==='filled',action==='release');
  }
  const units=input?.qty||0;
  return {contractId:id,extras:contractWrites(id,before,next,uid,a.sdk.serverTimestamp()),basis,orderChange,units,sold:action==='deliver',
   message:action==='deliver'?fmt(units)+'상자 납품 · '+price(next.price*units)+' 수령':doneText[action]};
 }
 async function perform(id,action,input,expected,automatic=false){
  if(busy||!ready())return false;
  busy=true;
  try{
   const work=(g,_content,time)=>mutate(g,time,id,action,input,expected);
   const response=automatic?await a.atomicAction('personal',a.uid,work):await api.run('personal',a.uid,work);
   if(automatic&&response?.message)toast(response.message);
   return !!response;
  }finally{busy=false;}
 }
 async function checkDue(){
  if(!ready()||busy||a.busy||document.hidden)return;
  lastCheck=now();const uid=a.uid;
  const ids=ownIds(await get('tradeSlots/'+uid));
  if(!ids.length)return;
  const rows=await Promise.all(ids.map(fetchOne));
  if(uid!==a.uid)return;
  let earliest=Infinity;
  for(const {id,c} of rows){
   if(!c||!contractActive(c)&&c.status!=='declined')continue;
   if(contractRefundDue(c,now())){
    if(uid===c.owner||uid===c.carrier)await perform(id,uid===c.owner?'refund':'release',{},c.rev,true);
   }else if(dueAt(c)>now())earliest=Math.min(earliest,dueAt(c));
  }
  if(Number.isFinite(earliest)){
   clearTimeout(expiryTimer);expiryTimer=setTimeout(()=>checkDue().catch(()=>{}),Math.max(1500,earliest-now()+1000));
  }
 }
 const onCommitted=a.onCommitted;
 a.onCommitted=(g,rev)=>{
  onCommitted(g,rev);
  if(currentUid!==a.uid||now()-lastCheck>21600000){
   currentUid=a.uid;lastCheck=now();clearTimeout(expiryTimer);
   setTimeout(()=>{if(!busy)checkDue().catch(()=>{});},2500);
  }
 };
 window.addEventListener('online',()=>checkDue().catch(()=>{}));
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&now()-lastCheck>300000)void checkDue().catch(()=>{});});
 async function compose(body){
  const ports=[...new Set(game().visited)].filter(isTradePort).sort((a,b)=>PORT_BY_ID[a].name.localeCompare(PORT_BY_ID[b].name,'ko'));
  const goods=Object.keys(GOODS).filter(contractGood).sort((a,b)=>GOODS[a].name.localeCompare(GOODS[b].name,'ko'));
  body.innerHTML='<form id="contract-compose"><label>목적항<select name="port" required>'+ports.map(id=>option(id,PORT_BY_ID[id].name)).join('')+'</select></label>'+
   '<label>구매할 물품<select name="good" required>'+goods.map(id=>option(id,GOODS[id].name)).join('')+'</select></label>'+
   '<label>수량 (1~1,000상자)<input type="number" inputmode="numeric" name="qty" min="1" max="1000" value="10" required></label>'+
   '<label>상자당 두카트 (1~10,000)<input type="number" inputmode="numeric" name="price" min="1" max="10000" value="100" required></label>'+
   '<label>마감<select name="hours">'+CONTRACT_HOURS.map(h=>option(h,h+'시간 뒤')).join('')+'</select></label>'+
   '<label>공개 범위<select name="target">'+option('','전체 공개')+'</select></label><button type="button" id="contract-load">지정할 선장 불러오기</button>'+
   '<p><label><input type="checkbox" name="partial" checked> 같은 선장의 부분 납품 허용</label></p>'+
   '<p>한 명이 전담하며 수락 후 취소할 수 없어요. 만료 시 미사용분은 자동 반환돼요. 한 건당 100만 D, 미인수 계약 포함 발주 3건까지 가능해요.</p>'+
   '<p role="status" id="contract-quote"></p><button type="submit" class="primary-button">전액 예치하고 발주</button></form>';
  const form=body.querySelector('form'),fields=form.elements;
  const update=()=>{
   const total=Number(fields.qty.value)*Number(fields.price.value),available=game().money-total;
   body.querySelector('#contract-quote').textContent='예치 '+price(total)+' · 남는 금액 '+price(available)+' · 마감 '+clock(now()+Number(fields.hours.value)*3600000)+' (한국 시간)';
   form.querySelector('[type=submit]').disabled=!positiveAmount(total)||available<0||!ports.length;
  };
  const positiveAmount=n=>Number.isSafeInteger(n)&&n>0&&n<=1000000;
  fields.hours.value='24';form.oninput=update;update();
  let cursor=null;
  body.querySelector('#contract-load').onclick=async e=>{
   const trigger=e.currentTarget;trigger.disabled=true;
   try{
    const list=await api.directory(cursor);
    for(const row of list)if(row.id!==a.uid)fields.namedItem('target').insertAdjacentHTML('beforeend',option(row.id,row.name+'에게만'));
    cursor=list.at(-1)?.id;trigger.hidden=list.length<20;trigger.textContent='다음 선장 불러오기';
   }catch(err){toast(err.message,'error');}finally{trigger.disabled=false;}
  };
  form.onsubmit=async event=>{
   event.preventDefault();if(busy)return;
   const data=new FormData(form),button=form.querySelector('[type=submit]');button.disabled=true;
   const input={port:data.get('port'),good:data.get('good'),qty:Number(data.get('qty')),price:Number(data.get('price')),hours:Number(data.get('hours')),target:data.get('target'),partial:data.has('partial')};
   const ok=await perform(crypto.randomUUID(),'create',input);
   if(ok){if(form.isConnected)await openContracts('mine');}else update();
  };
 }
 function paintContract(id,c){
  const g=game(),owner=c.owner===a.uid,target=contractPort(c),visible=known(g,target),expired=contractRefundDue(c,now());
  const carrier=c.carrier===a.uid,port=PORT_BY_ID[target],left=c.qty-c.delivered;
  const near=target===g.port&&!g.inland?.field&&!g.voyage;
  const controls=[];
  if(c.status==='open'&&!expired){
   if(owner)controls.push(button('cancel','취소하고 돌려받기'));
   else{
    if(visible)controls.push(button('accept','조건 확인 후 수락'));
    if(c.target===a.uid)controls.push(button('decline','거절'));
   }
  }
  if(carrier&&c.status==='taken'&&!expired){
   if(near)controls.push('<label>납품 수량 <input type="number" min="1" max="'+left+'" value="'+(c.partial?Math.min(left,g.cargo[c.good]?.qty||left):left)+'" '+(!c.partial?'readonly':'')+'></label>',button('deliver','납품하고 받기'));
   controls.push(button('goal','항해 계획에 담기'));
  }
  if(owner&&availableCrates(c)){
   const n=availableCrates(c),free=capacity(g)-usedSpace(g);
   controls.push('<p>목적항 보관함 '+n+'상자 · 선단 여유 '+free+'칸</p>');
   if(near){
    controls.push('<label>인수 수량 <input type="number" min="1" max="'+n+'" value="'+Math.min(n,free>0?free:n)+'"></label>',button('collect','배로 인수'));
    if(INLAND_PORTS[target])controls.push(button('warehouse','창고로 인수 · 여유 '+inlandFree(g,target)+'칸'));
   }
  }
  if((carrier||owner&&availableCrates(c))&&visible&&!near)controls.push(button('depart','목적항으로 이동'));
  if(owner&&expired)controls.push(button('refund','미사용 예치금 반환'));
  if(carrier&&expired&&c.status==='taken')controls.push(button('release','마감 정리'));
  const status=expired?'마감 · 정산 대기':({open:'모집 중',taken:'수락됨',filled:'완납',closed:'종료',declined:'거절',expired:'마감'})[c.status];
  const km=g.position&&visible?fmt(distance(g.position,[port.lon,port.lat])):'';
  return '<article class="investigation-row" data-contract="'+safe(id)+'"><strong>'+safe(GOODS[c.good]?.name)+' · '+(visible?safe(port.name):safe(port.region||'미발견 항구')+' · 미발견')+'</strong>'+
   '<p>'+safe(c.name)+' 의뢰 · '+status+(c.carrierName?' · 담당 '+safe(c.carrierName):'')+'</p>'+
   '<p>납품 '+fmt(c.delivered)+' / '+fmt(c.qty)+'상자 · 개당 '+price(c.price)+' · 잔여 대금 '+price(c.escrow)+'</p>'+
   '<p>한국 시간 '+clock(dueAt(c))+' · '+timeLeft(c,now())+' · '+(c.partial?'부분 납품 가능':'전량 납품')+'</p>'+
   (!owner&&visible?'<p>선단에 '+(g.cargo[c.good]?.qty||0)+'상자 · 최대 적재 '+capacity(g)+'칸 · 직선 약 '+km+'해리</p>':'')+
   (!owner&&!visible?'<p>목적항을 발견해야 수락할 수 있어요.</p>':'')+
   '<div class="dialog-actions">'+controls.join('')+'</div></article>';
 }
 async function listContracts(mode){
  const uid=a.uid,s=a.sdk;
  if(mode==='mine')return ownIds(await get('tradeSlots/'+uid));
  if(mode==='invites')return Object.keys(await get('tradeInvites/'+uid)||{});
  const filters=[s.orderByChild('until'),s.limitToFirst(20)],offset=offsets.at(-1);
  filters.push(offset?s.startAfter(offset.until,offset.id):s.startAt(now()));
  const snapshot=await s.get(s.query(ref('tradeOffers'),...filters));
  const entries=[];snapshot.forEach(it=>{entries.push({id:it.key,until:it.val().until});});
  return entries.map(row=>row.id);
 }
 async function openContracts(mode='offers',paging=false){
  if(!ready())return toast('서버에 연결한 뒤 계약을 열어 주세요.');
  if(!paging)offsets=[];
  const generation=++opened;
  modal('선장 계약','항구 조합 · 발주 3건 / 수락 3건',
   '<div class="dialog-actions">'+Object.entries(views).map(([id,title])=>'<button data-contract-tab="'+id+'" aria-pressed="'+(mode===id)+'">'+title+'</button>').join('')+'</div>'+
   '<p>수락 후에는 취소할 수 없어요. 목적항에 직접 정박해 납품하세요. 선장 간 거래에는 교역 순위와 별도 보상이 적용되지 않아요.</p>'+
   '<div id="contracts-list" aria-live="polite">목록 확인 중…</div><div class="dialog-actions" id="contracts-pages"></div><button id="contracts-back">항구 조합으로</button>','wide');
  const body=document.querySelector('#contracts-list');
  document.querySelector('#contracts-back').onclick=api.guild;
  document.querySelectorAll('[data-contract-tab]').forEach(b=>b.onclick=()=>openContracts(b.dataset.contractTab));
  try{
   if(mode==='create')return await compose(body);
   if(!busy)await checkDue();
   const ids=await listContracts(mode),items=await Promise.all(ids.map(id=>fetchOne(id).catch(()=>null)));
   if(!body.isConnected||generation!==opened)return;
   const rows=items.filter(row=>row?.c&&PORT_BY_ID[row.c.port]&&GOODS[row.c.good]&&(mode==='mine'||row.c.status==='open'&&dueAt(row.c)>now()));
   body.innerHTML=rows.map(({id,c})=>paintContract(id,c)).join('')||'<p>현재 표시할 계약이 없어요.</p>';
   if(items.some(i=>!i))body.insertAdjacentHTML('beforeend','<p>다른 선장이 처리했거나 조회가 지연된 건이 있어요. 탭을 다시 눌러 주세요.</p>');
   if(mode==='offers'){
    const pages=document.querySelector('#contracts-pages');
    if(offsets.length)pages.insertAdjacentHTML('beforeend',button('previous','이전 20건'));
    if(ids.length===20)pages.insertAdjacentHTML('beforeend',button('next','다음 20건'));
    pages.onclick=async e=>{
     const action=e.target.closest('button')?.dataset.contractAction;
     if(action==='previous')offsets.pop();
     else if(action==='next'){
      const id=ids.at(-1),entry=await get('tradeOffers/'+id).catch(()=>null);
      offsets.push({id,until:entry?.until||dueAt(rows.at(-1)?.c||{created:now(),hours:0})});
     }else return;
     await openContracts(mode,true);
    };
   }
   body.onclick=async event=>{
    const b=event.target.closest('[data-contract-action]');if(busy||!b)return;
    const card=b.closest('[data-contract]'),id=card.dataset.contract,row=rows.find(r=>r.id===id);
    let action=b.dataset.contractAction;
    if(action==='depart')return api.depart(contractPort(row.c));
    if(action==='accept'&&!b.dataset.review){
     b.dataset.review='true';b.textContent='취소 불가 · 수락 확정';return;
    }
    const qty=Number(card.querySelector('input')?.value),toWarehouse=action==='warehouse';
    if(toWarehouse)action='collect';
    b.disabled=true;
    const ok=await perform(id,action,{qty,toWarehouse},row.c.rev);b.disabled=false;
    if(body.isConnected&&ok)await openContracts('mine');
   };
  }catch(error){if(body.isConnected)body.textContent='계약 목록을 확인하지 못했어요. 탭을 다시 눌러 주세요.';}
 }
 return openContracts;
}

export function installEconomy34(api){
 const {account:a,weeklyChart,modal,now}=api;
 installLedger34(api);
 const openContracts=installContracts(api);
 const load=async path=>(await a.sdk.get(a.sdk.ref(a.db,'gameV2/real/'+path))).val()||{};
 weeklyChart.renderProject=async(target,week,g)=>{
  const section=document.createElement('section');section.className='investigation-row';target.prepend(section);
  try{
   const rows=await load('weeklyLogs/'+week);
   const info=projectLabels(week,rows,[...g.visited,...g.knownPorts]);
   const mine=rows[a.uid]?.mask||0;
   section.innerHTML='<strong>'+safe(info.name)+' · '+(info.complete?'공동 탐험 완성':info.legs+'/8구간')+'</strong>'+
    '<p>참여 '+info.contributors.length+'명 · 서로 다른 구간 담당 '+Math.min(3,info.distinct)+'/3명 · 내가 기여한 구간 '+(mine.toString(2).split('1').length-1)+'개</p>'+
    '<details><summary>기념 해도와 구간 확인</summary><p>8구간을 잇고 각기 다른 구간을 맡은 선장이 3명 이상이면 참여자 모두 주간 확정 후 기념 해도를 받아요. 같은 구간 왕복은 한 번만 셉니다.</p>'+
    info.labels.map((row,i)=>'<p>'+(row.done?'✓ ':'○ ')+safe(row.text)+(mine&(1<<i)?' · 나':'')+'</p>').join('')+'</details>';
  }catch{section.textContent='공동 탐험 목표를 불러오지 못했어요.';}
 };
 async function openRanks(last=false,metric='growth'){
  if(!a.ready||!a.sdk)return api.toast('서버에 연결한 뒤 순위를 확인하세요.');
  const week=weekAt(now())-(last?1:0),start=weekStart(week);
  modal('주간 명예의 전당',clock(start)+' ~ '+clock(weekStart(week+1)-1)+' · 한국 시간',
   '<div class="dialog-actions"><button id="rank-life">누적</button><button id="rank-week" aria-pressed="'+!last+'">이번 주</button><button id="rank-last" aria-pressed="'+last+'">지난주</button></div>'+
   '<label>주간 순위<select id="week-metric">'+Object.entries(WEEKLY_FIELDS).map(([id,[name]])=>option(id,name)).join('')+'</select></label><div id="weekly-standings">확인 중…</div><p>매주 월요일 0시 기준 · 양수 실적만 순위에 올라요. 주간 기록은 종합 점수와 축복에 영향을 주지 않아요.</p>','medium');
  const root=document.querySelector('#weekly-standings'),select=document.querySelector('#week-metric');
  document.querySelector('#rank-life').onclick=()=>{document.querySelector('#modal')?.close();document.querySelector('.rank-card')?.scrollIntoView({block:'center'});};
  document.querySelector('#rank-week').onclick=()=>openRanks(false,select.value);
  document.querySelector('#rank-last').onclick=()=>openRanks(true,select.value);select.value=metric;
  try{
   const [rows,hall]=await Promise.all([load('weeklyLogs/'+week),last?load('weeklyHall/'+week):{}]);
   const render=()=>{
    const metric=select.value,label=WEEKLY_FIELDS[metric][1],ordered=rankWeek(rows,metric),mine=ordered.find(r=>r.uid===a.uid);
    const top=hall.at?hall.top?.[metric]||[]:ordered.slice(0,5);
    const at=hall.at||Math.max(0,...Object.values(rows).map(r=>r.at||0));
    const more=top.length===5?ordered.slice(5).filter(r=>r.score===top[4].score).length:0;
    root.innerHTML='<p>'+(last?(hall.at?'확정':'집계 중'):'이번 주')+(at?' · '+clock(at)+' 갱신':'')+'</p>'+
     (top.length?top.map(r=>'<p><strong>'+r.rank+'위 · '+safe(r.name)+'</strong>　'+fmt(r.score)+label+'</p>').join(''):'<p>아직 기록 없음</p>')+
     (more?'<p>같은 점수 '+more+'명 더 있음</p>':'')+'<p>내 기록 · '+(mine?mine.rank+'위 · '+fmt(mine.score)+label:'아직 기록 없음')+'</p>';
   };
   select.onchange=render;render();
  }catch{root.textContent='주간 순위를 읽지 못했어요. 다시 열어 주세요.';}
 }
 const entry=document.createElement('button');entry.id='rank-weekly-open';entry.className='service-button';entry.textContent='주간 명예의 전당';entry.onclick=()=>openRanks();
 document.querySelector('#my-rank-query')?.before(entry);
 document.documentElement.dataset.economy34='ready';
 document.addEventListener('economy34-open',e=>{if(e.detail==='contracts')openContracts();if(e.detail==='mine')openContracts('mine');if(e.detail==='weekly')openRanks();});
 return {openContracts,openRanks};
}
