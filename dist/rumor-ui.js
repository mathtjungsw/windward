import {groupedRows} from './finished34.js?v=2026.12.18-legacy';
import {officerPortrait} from './officer-portrait.js?v=2026.12.18-legacy';
import {RUMOR_BY_ID} from './discoveries-catalog.js?v=2026.12.18-legacy';
import {collectionArt} from './art.js?v=2026.12.18-legacy';
import {PORT_BY_ID} from './data.js?v=2026.12.18-legacy';
import {DISCOVERIES} from './discoveries-catalog.js?v=2026.12.18-legacy';
import {OFFICERS, ITEMS} from './rumor-catalog.js?v=2026.12.18-legacy';
import {OFFICER_HISTORY} from './officer-history.js?v=2026.12.18-legacy';
import {equipmentComparison,comparisonMarkup} from './compare34.js?v=2026.12.18-legacy';
import {officerSnapshot,officerCombatEffect} from './officer-combat.js?v=2026.12.18-legacy';
import {rumorNote,rumorsAtTavern,readContractRumor,portEncounters,gearOnShip,equippedGear,isConsumable,itemLimit,activeCoupon,rumorRequirement,contractStatus,contractDescription,appendItemRecord,officerLevel} from './rumor-progress.js?v=2026.12.18-legacy';

import {readRumor} from './discoveries.js?v=2026.12.18-legacy';
import {fleetDisplayShips,vesselSpec} from './ship-rules.js?v=2026.12.18-legacy';
import {eraAvailable} from './era-cycle.js?v=2026.12.18-legacy';

const labels={all:'전체',pending:'미완료',complete:'완료'};
const inFilter=(filter,complete)=>filter==='all'||(filter==='complete')===!!complete;
const emptyMessage={all:'지금 표시할 소문이 없어요.',pending:'미완료 소문이 없어요.',complete:'완료한 소문이 없어요.'};
const headline=text=>text.length>28?text.slice(0,28).trimEnd()+'…':text;
const escape=text=>String(text??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const button=(label,attr='')=>`<button class="service-button" type="button" ${attr}>${escape(label)}</button>`;
const filterButtons=(scope,current)=>Object.entries(labels).map(([id,label])=>
  `<button type="button" data-${scope}-filter="${id}" aria-pressed="${id===current}">${label}</button>`).join('');
const portName=id=>PORT_BY_ID[id]?.name||id;
const fmt=n=>n.toLocaleString('ko-KR');

export function createRumorUI(api){
  const get=api.getState;
  let pending=false,tavernOpen=null,tavernPort=null,keptExtra=null;
  function syncTavernPort(port){
    if(tavernPort===port)return;
    tavernPort=port;tavernOpen=null;keptExtra=null;
  }
  function renderTavern(root){
    const game=get(),dock=game.port,tavernFilter=game.tavernRumorFilter||'pending';
    syncTavernPort(dock);
    const entries=rumorsAtTavern(game);
    for(const id of game.rumorProgress?.tavernHistory?.[dock]||[]){const row=RUMOR_BY_ID[id];if(row&&!entries.some(r=>r.id===id))entries.push(row);}
    const notes=new Map(rumorNote(game).map(note=>[note.id,note]));
    const extra=api.extraHarborRumor?.(game,keptExtra);
    if(extra&&!entries.some(entry=>entry.id===extra.id))entries.push(extra);
    if(!entries.some(entry=>entry.id===tavernOpen))tavernOpen=null;
    const section=document.createElement('section');
    section.className='rumor-panel';
    const rows=groupedRows(entries,tavernFilter,entry=>notes.get(entry.id)?.complete,(entry,i)=>{
      const note=notes.get(entry.id),open=tavernOpen===entry.id;
      if(!inFilter(tavernFilter,note?.complete))return '';
      return `<article class="tavern-rumor">${button(`소문 ${i+1}${note?.complete?' · 완료':note?' · 다시 보기':''}`,`data-tavern-rumor="${entry.id}" aria-expanded="${open}"`)}
        ${open?`<p class="tavern-rumor-text">${escape(entry.text)}${note&&!eraAvailable(entry,api.now?.())?'<small> · 이전에 들은 소문 · 현재는 해당 시대 아님</small>':''}</p>`:''}</article>`;
    },!!root.querySelector('.rumor-panel .resolved-list[open]'));
    section.innerHTML=`<div class="expansion-tabs"><button data-open20="3">발견 연구</button><button data-open20="19">세계 요리</button></div><h3>소문</h3><nav class="expansion-tabs rumor-note-tabs" aria-label="주점 소문 필터">${filterButtons('tavern',tavernFilter)}</nav>
      ${rows||(tavernFilter==='pending'&&entries.length?'<p>이 항구의 소문을 모두 마쳤어요.</p><button data-tavern-filter="complete">완료한 소문 보기</button>':`<p>${emptyMessage[tavernFilter]}</p>`)}`;
    const encounters=portEncounters(game);
    if(encounters.length){
      section.insertAdjacentHTML('beforeend',`<h3>이 항구에서 만날 사람</h3>${encounters.map(entry=>button(entry.title+(notes.get(entry.id)?.complete?' · ✓ 완료':''),`data-port-encounter="${entry.id}"`)).join('')}`);
    }
    const previous=root.querySelector('.rumor-panel');
    if(previous)previous.replaceWith(section);
    else root.append(section);
    section.querySelectorAll('[data-tavern-filter]').forEach(el=>{el.onclick=()=>{
      get().tavernRumorFilter=el.dataset.tavernFilter;
      api.changed();
      if(section.isConnected)renderTavern(root);
      root.querySelector('[data-tavern-filter="'+el.dataset.tavernFilter+'"]')?.focus({preventScroll:true});
    };});
    section.querySelectorAll('[data-port-encounter]').forEach(el=>{el.onclick=()=>{
      showContract(portEncounters(get()).find(entry=>entry.id===el.dataset.portEncounter));
    };});
    section.querySelectorAll('[data-tavern-rumor]').forEach(el=>{
      el.onclick=()=>{
        const id=el.dataset.tavernRumor;
        const current=get(),now=api.now?.(),entry=entries.find(row=>row.id===id),wasRead=notes.has(id);
        if(current.port!==dock||current.voyage)return api.toast('이 항구에 정상 정박한 뒤 소문을 들어 보세요.','error');
        if(!wasRead&&!eraAvailable(entry,now)){
          renderTavern(root);
          return api.toast('시대가 바뀌어 이 소문을 지금은 읽을 수 없어요.','error');
        }
        const availableExtra=api.extraHarborRumor?.(current,keptExtra);
        if(!wasRead&&!readRumor(current,id,availableExtra?.id,now)&&!readContractRumor(current,id)){
          return api.toast('이 항구에 정상 정박한 뒤 소문을 들어 보세요.','error');
        }
        if(availableExtra?.id===id){
          keptExtra=id;current.rumorProgress??={};
          const history=current.rumorProgress.tavernHistory??={};
          history[dock]=[...new Set([...(history[dock]||[]),id])];
        }
        tavernOpen=tavernOpen===id?null:id;
        if(!wasRead||availableExtra?.id===id)api.changed();
        if(section.isConnected)renderTavern(root);
        root.querySelector(`[data-tavern-rumor="${id}"]`)?.focus({preventScroll:true});
      };
    });
  }
  function showNote(practice=false){
    api.modal('소문노트','주점에서 읽은 이야기',`<nav class="expansion-tabs rumor-note-tabs" aria-label="소문 노트 필터">${filterButtons('note','all')}</nav><div class="rumor-note-list"></div>`,'medium');
    const root=document.querySelector('#modal-content'),list=root.querySelector('.rumor-note-list');
    function paint(filter){
      const open=new Set([...list.querySelectorAll('[data-note-entry] details[open]')].map(el=>el.parentElement.dataset.noteEntry));
      const notes=rumorNote(get()).filter(note=>inFilter(filter,note.complete));
      const rows=groupedRows(notes,filter,note=>note.complete,note=>`<article class="rumor-note-row" data-note-entry="${note.id}"><details${open.has(note.id)?' open':''}><summary>${escape(headline(note.text))}
      <small>${escape(note.sourceName||portName(note.port))} ${note.complete?'<strong class="rumor-complete">✓ 완료</strong>':''}</small>
      </summary><p>${escape(note.text)}</p></details></article>`,!!list.querySelector('.resolved-list[open]'));
      list.innerHTML=rows||`<p>${filter==='all'?'아직 읽은 소문이 없어요.':emptyMessage[filter]}</p>`;
      list.querySelectorAll('[data-note-entry] summary').forEach(summary=>{
       summary.addEventListener('click',()=>{
        if(!summary.parentElement.open)api.onReread?.();
       });
      });
      root.querySelectorAll('[data-note-filter]').forEach(el=>el.setAttribute('aria-pressed',el.dataset.noteFilter===filter));
    }
    root.querySelectorAll('[data-note-filter]').forEach(el=>{el.onclick=()=>paint(el.dataset.noteFilter);});
    paint(practice&&rumorNote(get()).some(note=>!note.complete)?'pending':'all');
  }
  function itemLocation(game,entry){
    if(equippedGear(game,'explore').some(item=>item.id===entry.id))return '장착 중 · 탐사 장비';
    if(equippedGear(game,'trade').some(item=>item.id===entry.id))return '장착 중 · 선단 교역 장비';
    const vessels=fleetDisplayShips(game);
    const index=vessels.findIndex(v=>gearOnShip(game,v.id)?.id===entry.id);
    if(index===-1)return '보유 '+contractStatus(game,entry).owned+'개';
    const vessel=vessels[index];
    const label=index?'동행선 '+index:'기함';
    return '장착 중 · '+label+' ('+vesselSpec(vessel).name+')';
  }
  function showDirectory(category){
    const entries=category==='officer'?OFFICERS:ITEMS, officer=category==='officer';
    const rows=entries.map(entry=>{
      const status=contractStatus(get(),entry);
      if(!status.started&&!status.owned)return '';
      const active=officer&&get().rumorProgress?.active===entry.id;
      return `<article class="rumor-note-row ${!officer&&status.owned?'item-card-row':''}">${!officer&&status.owned?`<img class="item-card-thumb" src="${collectionArt(entry.id)}" loading="lazy" width="80" height="60" alt="">`: ''}<div><strong>${escape(entry.name)}</strong><p>${escape(status.owned?(officer?(active?'동행 중':'고용 완료'):itemLocation(get(),entry)):status.done?'획득 가능':status.started?'의뢰 진행 중':'소문 확인')}</p>${status.owned?`<small>${escape(entry.effect)}</small>`:''}</div>${button('자세히',`data-directory-entry="${entry.id}"`)}</article>`;
    }).join('');
    api.modal(officer?'부선장 명부':'특수 아이템 가방',officer?'고용과 동행 기록':'보유 물품과 장착 위치',
      `${officer?'':`<p>교역 ${equippedGear(get(),'trade').length}/3 · 탐사 ${equippedGear(get(),'explore').length}/3</p>`}${rows||'<p>표시할 기록이 없어요.</p>'}`,'medium');
    const root=document.querySelector('#modal-content');
    root.querySelectorAll('[data-directory-entry]').forEach(el=>{el.onclick=()=>showContract(entries.find(entry=>entry.id===el.dataset.directoryEntry));});
  }
  function showContract(entry){
    if(!entry)return;
    const s=get(), status=contractStatus(s,entry), atTarget=s.port===entry.port&&!s.voyage;
    const req=rumorRequirement(s,entry);
    const equipped=entry.type==='flag'?!!s.rumorProgress?.flag:entry.type==='ship'?s.rumorProgress?.shipGear[s.flagshipId]===entry.id:
      entry.type==='trade'||entry.type==='explore'?equippedGear(s,entry.type).some(item=>item.id===entry.id):s.rumorProgress?.active===entry.id;
    const step=status.started?`<p>${status.done?'납품을 마쳤어요.':status.remaining.length?'남은 방문 · '+escape(status.remaining.map(portName).join(', ')):'필요한 항구에 모두 들렀어요.'}</p><p>보유 화물 ${status.cargo} / ${entry.challenge.qty}상자</p>`:'';
    const action=!status.started?'start':!status.done?'deliver':'claim';
    const actionText={start:'담당자 만나고 의뢰 시작',deliver:'화물 납품',claim:fmt(entry.cost)+' D · '+(entry.type?'구입':'고용')};
    const canAdvance=!entry.scenario&&atTarget&&status.known&&!pending&&
      (action!=='start'||!entry.minStage||s.shipTier+1>=entry.minStage)&&
      (action!=='deliver'||!status.remaining.length&&status.cargo>=entry.challenge.qty&&status.ready)&&
      (action!=='claim'||status.owned<itemLimit(entry));
    const locations={extension:'항구 조합의 진행 중 의뢰',activity:['I037','I046'].includes(entry.id)?'조건에 맞는 다음 해상 활동':'항구 조합의 위탁 의뢰',project:'공동 사업',facility:'항구 개발·확장','facility-pass':'항구 개발·확장','shore-consumable':'상륙 탐사','shore-pass':'지정 항구의 산길'};
    const location=locations[entry.type],inBag=['distance','supply','repair','coupon','trade-voucher'].includes(entry.type);
    const canUse=entry.type==='distance'?(entry.seaOnly?!s.port:true)&&!s.voyage:s.port||entry.type==='repair';
    const level=officerLevel(s,entry.id);
    const statusLine=!entry.type&&status.owned?`<p>숙련도 ${level}/5 · 경험 ${fmt(s.rumorProgress.officerXP?.[entry.id]||0)} · 능력 ${100+(level-1)*10}%</p>`:'';
    const profile=!entry.type?OFFICER_HISTORY[entry.id]:null;
    const portrait=officerPortrait(entry.id);
    const history=profile?`<div class="officer-history">${portrait}<div><strong>${escape(profile[0])}</strong><p>${escape(profile[1])} · ${escape(profile[2])}</p><a href="${escape(profile[3])}" target="_blank" rel="noopener noreferrer">역사 자료</a>${portrait?'<small> · 게임 삽화</small>':''}</div></div><details><summary>합류 이야기 · 창작</summary><p>${escape(entry.story)}</p></details>`:'';
    const gear=entry.type==='trade'||entry.type==='explore'?equippedGear(s,entry.type):[];
    const replacement=!equipped&&gear.length===3,eligible=status.owned&&(!entry.type||['trade','explore','flag','ship'].includes(entry.type));
    const at=api.now?.()??Date.now(),previews=new Map();
    function previewFor(replaceId){
      const view=equipmentComparison(s,entry,replaceId,api.salePreview,at);
      previews.set(replaceId,view);return view;
    }
    const view=eligible&&!replacement?previewFor():null;
    let preview=view?comparisonMarkup(view,equipped?'해제 후 변화':entry.type?'장착 후 변화':'동행 변경 후 변화'):'';
    if(profile&&view&&!view.error){
      const candidate={...s,rumorProgress:{...s.rumorProgress,active:equipped?null:entry.id}};
      const stats=officerCombatEffect(officerSnapshot(candidate,api.nav?.()));
      if(stats.accuracy||stats.reload)preview+='<p>조건 충족 시 '+[stats.accuracy?'명중 +'+stats.accuracy+'%p':'',stats.reload?'재장전 −'+Math.round(stats.reload*100)+'%':''].filter(Boolean).join(' · ')+'</p>';
    }
    function choice(item){
      const plan=previewFor(item.id);
      return '<div class="replace-choice">'+comparisonMarkup(plan,item.name+' 교체 시')+
        button(escape(item.name)+' 교체','data-rumor-action="equip" data-replace-id="'+item.id+'" '+(!plan.error&&s.port&&!pending?'':'disabled'))+'</div>';
    }
    const itemActions=!status.owned?'':entry.record?button('기록 펼치기','id="item-record-open"'):entry.id==='I052'&&api.onCanals?button('운하 지정하기','id="item-designate-canal"'):location?`<p>${escape(location)}에서 적용돼요.</p>`:inBag?button('사용 · '+status.owned+'개 보유',`data-rumor-action="use" ${canUse&&!pending?'':'disabled'}`):replacement?`<p>교체할 장비를 선택하세요.</p>${gear.map(choice).join('')}`:button(equipped?'해제':entry.type==='ship'?'기함에 장착':entry.type?'장착':'동행',`data-rumor-action="equip" ${!view?.error&&s.port&&!pending?'':'disabled'}`);
    const active=s.rumorProgress?.distanceGear?.[entry.id],voucher=s.rumorProgress?.vouchers?.[entry.tradeMode]===entry.id;
    api.modal(entry.name,entry.type?'특수 아이템':'부선장 합류',
      `${history}${entry.type&&status.owned?`<img class="discovery-hero" src="${collectionArt(entry.id,true)}" alt="${escape(entry.name)}">`: ''}<p><strong>${escape(entry.effect)}</strong></p>${statusLine}${preview}<p>첫 소문 · ${escape(portName(entry.tavern))} · 선박 ${req.stage}단계${req.ports?' · 방문 '+req.ports+'곳':''}</p><p>담당자 · ${escape(portName(entry.port))}</p><p>${escape(contractDescription(entry))}</p>${entry.minStage?'<p>이 의뢰에 필요한 선박 · '+entry.minStage+'단계 이상</p>':''}${step}${status.requirements.map(req=>`<p>${escape(req.text)} · ${Math.min(req.current,req.total)}/${req.total}</p>`).join('')}${entry.coupon&&activeCoupon(s,entry.coupon)?.id===entry.id||voucher?'<p>다음 해당 행동에 적용 대기 중</p>':''}${active?`<p>적용 중 · 남은 ${Math.ceil(active)}해리</p>`:''}${replacement?itemActions:''}<div class="dialog-actions">${status.owned>=itemLimit(entry)?'':button(actionText[action],`data-rumor-action="${action}" ${canAdvance?'':'disabled'}`)}${replacement?'':itemActions}${!entry.type&&api.depart&&s.knownPorts?.includes(entry.port)&&s.port!==entry.port?button('관련 항구로 항해','id="officer-depart"'):''}</div>`,'medium');
    const root=document.querySelector('#modal-content');
    if(matchMedia('(min-width:851px)').matches)root.querySelectorAll('.all-effects').forEach(section=>section.open=true);
    root.querySelector('#item-designate-canal')?.addEventListener('click',()=>api.onCanals());
    root.querySelector('#item-record-open')?.addEventListener('click',()=>showRecord(entry));
    root.querySelector('#officer-depart')?.addEventListener('click',()=>api.depart(entry.port));
    root.querySelectorAll('[data-rumor-action]').forEach(el=>{el.onclick=async()=>{
      if(pending)return;
      if(el.dataset.rumorAction==='equip'){
        const key=el.dataset.replaceId,prior=previews.get(key);
        if(prior&&JSON.stringify(equipmentComparison(get(),entry,key,api.salePreview,at))!==JSON.stringify(prior)){
          api.toast('선단이나 효과가 바뀌었어요. 새 수치를 확인해 주세요.');
          showContract(entry);return;
        }
      }
      pending=true;
      root.querySelectorAll('[data-rumor-action]').forEach(b=>b.disabled=true);
      try{await api.action(entry.id,el.dataset.rumorAction,el.dataset.replaceId);}
      finally{pending=false;if(el.isConnected)showContract(entry);}
    };});
  }
  function showRecord(entry){
    const game=get(),kind=entry.record,discovered=DISCOVERIES.filter(d=>Object.hasOwn(game.discoveries||{},d.id));
    const groups=Object.groupBy(DISCOVERIES,d=>d.region),kinds={ruin:'유적',relic:'유물',animal:'동물',treasure:'보물'};
    const ports=[...new Set(game.visited||[])].map(id=>PORT_BY_ID[id]).filter(Boolean);
    let rows=game.rumorProgress?.records?.[kind]||[],extras='';
    if(kind==='rumors')rows=rumorNote(game).map(row=>({source:row.sourceName||portName(row.port),text:row.text})).sort((a,b)=>a.source.localeCompare(b.source,'ko')).map(row=>({text:row.source+' · '+row.text}));
    if(kind==='coins')rows=Object.entries(Object.groupBy(ports,p=>p.region)).map(([name,visited])=>({text:name+' 기념 주화 · '+visited.length+'곳 ('+visited.map(p=>p.name).join(', ')+')'}));
    if(kind==='coasts'){
      rows=Object.entries(groups).map(([name,list])=>({text:name+' '+list.filter(d=>discovered.includes(d)).length+'/'+list.length+'종'}));
      extras=discovered.map(d=>`<details><summary>${escape(d.name)}</summary><p>${escape(d.description)}</p></details>`).join('');
    }
    if(kind==='exhibit'){
      rows=Object.entries(Object.groupBy(discovered,d=>d.kind)).map(([name,list])=>({text:(kinds[name]||name)+' · '+list.map(d=>d.name).join(', ')}));
      if(api.share&&ports.length)extras=`<label>공유할 확인 항구 <select id="item-record-port">${ports.map(p=>`<option value="${p.id}">${escape(p.name)}</option>`).join('')}</select></label>${button('확인 항구 카드 공유','id="item-record-share"')}`;
    }
    if(kind==='notes')extras='<form id="item-record-note"><label>지명·거점 메모 <input maxlength="240" required name="note"></label><button type="submit" data-usage-key="action-note-submit">메모 남기기</button></form>';
    api.modal(entry.name,'항해 기록',`<ul>${rows.map(row=>`<li>${escape(row.text)}${row.at?` <small>${new Date(row.at).toLocaleString('ko-KR')}</small>`:''}${kind==='routes'&&api.depart&&PORT_BY_ID[row.key]?.active&&game.knownPorts?.includes(row.key)&&game.port!==row.key?button('현재 위치에서 다시 출항',`data-record-route="${escape(row.key)}"`):''}</li>`).join('')||'<li>아직 기록이 없어요.</li>'}</ul>${extras}${button('아이템으로 돌아가기','id="item-record-back"')}`,'medium');
    const root=document.querySelector('#modal-content');
    root.querySelector('#item-record-back').onclick=()=>showContract(entry);
    root.querySelectorAll('[data-record-route]').forEach(b=>b.onclick=()=>api.depart(b.dataset.recordRoute));
    root.querySelector('#item-record-share')?.addEventListener('click',()=>{
      const port=PORT_BY_ID[root.querySelector('#item-record-port').value];
      if(port)api.share('지도 제작자의 기록 · '+port.name,{kind:'port',ref:{portId:port.id}});
    });
    root.querySelector('#item-record-note')?.addEventListener('submit',event=>{
      event.preventDefault();
      if(appendItemRecord(get(),'notes',String(Date.now()),event.currentTarget.elements.note.value)){api.changed();showRecord(entry);}
    });
  }
  return {renderTavern,syncTavernPort,showNote,showDirectory};
}
