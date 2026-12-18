import {createViewTrail,quickKeys,applyQuickKeys} from './navigation34.js?v=2026.12.18-legacy';
import {quantityPad,tradeLimit,tradeReserve} from './trade-selector34.js?v=2026.12.18-legacy';
import {SHIPS,shipTier,fleetCount,fleetLimit,upgradeCost} from './ship-rules.js?v=2026.12.18-legacy';
import {shipArtPath} from './art.js?v=2026.12.18-legacy';
import {NEW_PORT_HISTORY} from './world-catalog.js?v=2026.12.18-legacy';
import {PORTS,PORT_BY_ID,GOODS} from './data.js?v=2026.12.18-legacy';
import {PORT_HISTORY} from './port-history.js?v=2026.12.18-legacy';
import {RELEASE,RELEASES} from './release-notes.js?v=2026.12.18-legacy';
import {findMenus} from './menu-finder.js?v=2026.12.18-legacy';
import {autoSupplyDays,supplyRoom,ship,capacity,usedCargo,usedSpace,supplySpace,supplyCost,maxBuyQuantity,price,sellPrice,tradingPort,buy,sell,resupply,unloadSupply,upgradeShip,voyageEstimate,canDepart,distance,nearestHarbor,settleSupply} from './engine.js?v=2026.12.18-legacy';
import {isTypingTarget} from './controls.js?v=2026.12.18-legacy';
import {validCard} from './social-core.js?v=2026.12.18-legacy';

const $=selector=>document.querySelector(selector);
const fmt=n=>Math.round(n).toLocaleString('ko-KR');
const escape=value=>String(value).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const read=(storage,key,fallback)=>{try{return JSON.parse(storage.getItem(key))??fallback;}catch{return fallback;}};
const write=(storage,key,value)=>{try{storage.setItem(key,JSON.stringify(value));}catch{/* Device storage may be unavailable. */}};
const defaultPreferences=()=>({folds:{},hand:'right',width:315,letters:true,placeNames:true});
const SIGNAL_LABELS={hello:'안녕하세요',thanks:'고마워요',fairwind:'순항하세요'};

export function createUX(api){
  const {getState,getAccount,getNav,getSelection,getPlan,getVisibleShips,getChat,storage}=api;
  const mobile=matchMedia('(max-width:850px)');
  const panel=$('#port-panel'),market=$('#market'),cargo=$('#cargo-list'),modal=$('#modal');
  const panelHome=document.createComment('항구 정보 원래 위치');panel.before(panelHome);
  const sheet=document.createElement('dialog');sheet.id='quick-sheet';sheet.setAttribute('aria-labelledby','quick-title');
  sheet.innerHTML='<header><strong id="quick-title">항구·보급</strong><button id="quick-help" type="button" aria-label="현재 화면 도움말">?</button><button id="quick-expand" type="button" aria-label="창 확장 또는 축소">↕</button><button id="quick-close" type="button">닫기</button></header><div id="quick-content"></div>';
  document.body.append(sheet);
  const bar=document.createElement('nav');bar.id='quick-bar';bar.setAttribute('aria-label','모바일 바로가기');
  bar.innerHTML='<button id="quick-nav" type="button">항해</button><button id="quick-port" type="button">항구·보급</button><button id="quick-tavern" type="button">주점</button><button id="quick-more" type="button">더보기</button>';
  $('.game-layout').append(bar);
  const action=document.createElement('section');action.id='action-strip';action.setAttribute('aria-label','현재 항해 상태');
  action.innerHTML='<span id="action-status"></span><button id="action-home" type="button">내 배</button><button id="action-context" type="button">항구</button>';
  $('.chart').before(action);
  const settings=document.createElement('button');settings.id='ux-settings';settings.className='service-button';settings.textContent='조작·화면 설정';$('.navigation-mode .fold-body').append(settings);
  const notes=document.createElement('button');notes.type='button';notes.id='update-notes';notes.className='world-badge';notes.innerHTML='업데이트 <small id="update-new" hidden>NEW</small>';$('.header-end').insertBefore(notes,$('#help-btn'));
  const story=document.createElement('details');story.id='port-story';story.innerHTML='<summary>항구와 상품 이야기</summary><div id="port-story-content"></div>';$('#port-description').after(story);
  const draft=document.createElement('section');draft.id='trade-draft';draft.hidden=true;draft.setAttribute('aria-label','거래 수량과 금액');$('#trade-content').append(draft);
  const navHome=document.createComment('조종 영역 원래 위치');$('#manual-pad').before(navHome);
  let prefs=defaultPreferences(),tradeDraft=null,sheetFocus=null,patchBusy=false,lastStoryId=null;
  const prefKey=()=>`windward-ui-v1:${getAccount().uid||'guest'}`;
  const pendingKey=()=>`windward-note-pending:${getAccount().uid||'guest'}`;
  const storePrefs=()=>write(storage,prefKey(),prefs);
  // Hints are local to this captain on this device. Warnings and costs remain visible.
  const guide=document.createElement('div');guide.className='guide-actions';
  $('#mode-hint').after(guide);
  const tradeHelp=document.createElement('div');tradeHelp.className='guide-actions';
  $('#trade-content .trade-heading').before(tradeHelp);
  const storyOpen=new Map();
  function renderHints(mode,walking){
    const setup=(host,id,section,detail='')=>{
      const version=1,done=prefs.hints?.[id]===version;
      if(host===guide)$('#mode-hint').hidden=done;
      if(host.dataset.hint===id+'-'+done)return;
      host.dataset.hint=id+'-'+done;host.hidden=done;
      if(done){host.replaceChildren();return;}
      host.innerHTML=(detail?'<small>'+detail+'</small>':'')+'<button type="button" data-guide-more>자세히</button><button type="button" data-guide-dismiss>확인</button>';
      host.querySelector('[data-guide-more]').onclick=()=>api.onGuide?.('',section);
      host.querySelector('[data-guide-dismiss]').onclick=()=>{
        prefs.hints={...prefs.hints,[id]:version};storePrefs();renderHUD();
      };
    };
    setup(guide,(walking?'land-':'sea-')+mode,walking?'inland':'navigation');
    setup(tradeHelp,'market','trade','수량을 정하면 세금을 포함한 예상 금액을 볼 수 있어요.');
  }
  const tools=()=>getState();
  const trail=createViewTrail({modal,sheet,blocked:()=>getAccount().economicUncertain||getAccount().busy,
    identity:()=>[getAccount().uid,tools().port,tools().inland?.field?.town,!!tools().inland?.field,!!tools().voyage].join('|'),
    reopenSheet(saved){
      if(saved.mode==='more'){
        openMore();
        const search=$('#quick-menu-search');
        search.value=saved.search;search.oninput({});
        $('#quick-content').querySelectorAll('.quick-category').forEach((row,i)=>row.open=!!saved.groups[i]);
      }else{
        openPort(saved.mode,false);
        if(saved.tab)document.getElementById(saved.tab)?.click();
        const handle=panel.querySelector('.panel-content');
        if(handle)handle.scrollTop=saved.panel;
      }
      sheet.classList.toggle('expanded',saved.expanded);
      $('#quick-content').scrollTop=saved.top;
    }});
  const compactMode=document.createElement('button');compactMode.type='button';compactMode.id='compact-mode';
  compactMode.onclick=()=>api.onMode(compactMode.dataset.mode);action.append(compactMode);
  const compactSave=document.createElement('button');compactSave.type='button';compactSave.id='compact-save';
  compactSave.setAttribute('aria-label','저장 및 랭킹 상태');compactSave.textContent='저장';compactSave.onclick=()=>$('#save-status').click();action.append(compactSave);
  const details=document.createElement('button');details.id='field-details-toggle';details.type='button';details.textContent='상세';details.setAttribute('aria-expanded','false');
  $('#field-controls').prepend(details);
  details.onclick=()=>{const active=$('#field-controls').classList.toggle('show-details');details.textContent=active?'접기':'상세';details.setAttribute('aria-expanded',String(active));};
  const sailingDetail=document.createElement('button');sailingDetail.id='voyage-details';sailingDetail.type='button';sailingDetail.textContent='상세';$('#sailing-banner .sail-head').append(sailingDetail);
  sailingDetail.onclick=()=>{
    const game=tools(),v=game.voyage;if(!v)return;
    const estimate=voyageEstimate(game,v,v.travelled);
    api.onModal('현재 항로','항해 정보','<p>'+escape($('#sail-title').textContent)+'</p><p>'+fmt(v.total-v.travelled)+'해리 · '+estimate.days.toFixed(1)+'일 · 약 '+Math.ceil(estimate.seconds)+'초 남음</p><p>예상 보급 소모 '+estimate.food.toFixed(1)+'일분 · 남은 보급 '+game.food.toFixed(1)+'일분</p><p>'+escape($('#weather-value').textContent)+'</p>'+(v.passages?.length?'<p>운하 '+v.passages.length+'곳 · 출항 시 통행료 '+fmt(v.tollTotal||0)+' D</p>':''),'small');
  };

  function restorePanel(){
    if(panel.parentNode!==$('#quick-content'))return;
    const home=mobile.matches?$('#mobile-panels'):$('#desktop-panels');
    if(home){const before=mobile.matches?$('#chat-panel'):home.firstChild;home.insertBefore(panel,before?.parentNode===home?before:null);}else panelHome.after(panel);
    panel.classList.remove('quick-cargo-only','quick-tavern-only');
  }
  function closeSheet(){if(sheet.open)sheet.close();restorePanel();}
  sheet.addEventListener('close',()=>{if(!sheet.open){restorePanel();if(sheetFocus?.isConnected&&!modal.open)sheetFocus.focus({preventScroll:true});}});
  $('#quick-close').onclick=trail.back;
  $('#quick-help').onclick=()=>api.onHelp();
  $('#quick-expand').onclick=()=>sheet.classList.toggle('expanded');
  $('#action-home').onclick=api.onHome;
  $('#quick-more').onclick=()=>openMore();
  $('#action-context').onclick=()=>tools().inland?.field?$('#chart-landfall').click():tools().port?openPort('port'):api.onAtlas();
  notes.onclick=()=>patchNotes(true);
  settings.onclick=showSettings;

  function openSheet(title,mode){
    api.onStop();if(!sheet.open)sheetFocus=document.activeElement;
    $('#quick-title').textContent=title;
    if(!sheet.open)sheet.showModal();
    trail.openedSheet(mode);
  }
  function openPort(mode='port',selectDock=true){
    const s=tools();if(selectDock&&s.port&&mode!=='target')api.onSelect(s.port,false);
    api.onTab(mode==='supply'?'ship':mode==='tavern'?'tavern':'trade');
    if(!mobile.matches){panel.scrollIntoView({block:'nearest'});if(mode==='cargo')cargo.scrollIntoView({block:'nearest'});return;}
    if(panel.parentNode!==$('#quick-content'))$('#quick-content').replaceChildren(panel);
    panel.classList.toggle('quick-cargo-only',mode==='cargo');
    panel.classList.toggle('quick-tavern-only',mode==='tavern');
    $('#quick-content').scrollTop=0;
    openSheet(mode==='cargo'?'내 화물':mode==='supply'?'선박·보급':mode==='target'?'선택한 항구':mode==='tavern'?((PORT_BY_ID[s.port]?.name||'')+' 주점').trim():'항구·보급',mode);
  }
  const quickLabels={tavern:'주점',cargo:'화물',port:'항구·보급',guild:'항구 조합',items:'아이템 가방',ownedPorts:'소유 항구',ship:'내 배 보기'};
  function currentQuick(){
    const selected=Array.isArray(prefs.quick)&&prefs.quick.length===2&&new Set(prefs.quick).size===2&&prefs.quick.every(k=>Object.hasOwn(quickLabels,k))?prefs.quick:['port','tavern'];
    return selected;
  }
  const quickButtons=[$('#quick-nav'),$('#quick-port'),$('#quick-tavern')];
  function applyQuick(){
    const game=tools();
    const keys=prefs.contextQuick?quickKeys(game,api.quickState?.()||{}):['map',...currentQuick()];
    bar.classList.toggle('contextual',!!prefs.contextQuick);
    applyQuickKeys(quickButtons,keys,quickLabels,key=>{
      if(['move','resume','stop','depart','return','board','townTrade','townTavern','landCargo'].includes(key))api.quickAction?.(key);
      else navigate(key);
    });
  }
  function editQuick(){
    closeSheet();
    const [left,right]=currentQuick();
    const picker=(slot,key)=>`<label>${slot===1?'왼쪽':'오른쪽'} 자리 <select id="quick-edit-${slot}">${Object.entries(quickLabels).map(([id,title])=>`<option value="${id}" ${id===key?'selected':''}>${title}</option>`).join('')}</select></label>`;
    api.onModal('모바일 바로가기 편집','고정 구성과 상황별 전환','<label class="settings-row"><input id="quick-context" type="checkbox" '+(prefs.contextQuick?'checked':'')+'> 이동·정박에 따라 버튼 바꾸기</label><p>상황별 전환을 끄면 아래 고정 구성을 사용해요. 더보기는 항상 유지해요.</p>'+picker(1,left)+picker(2,right)+'<div class="dialog-actions"><button id="quick-edit-save">저장</button><button id="quick-edit-reset">기본값</button></div><p id="quick-edit-status" role="status"></p>','small');
    $('#quick-edit-save').onclick=()=>{
      const choices=[$('#quick-edit-1').value,$('#quick-edit-2').value];
      if(choices[0]===choices[1])return $('#quick-edit-status').textContent='다른 버튼 두 개를 선택하세요.';
      prefs.contextQuick=$('#quick-context').checked;prefs.quick=choices;storePrefs();applyQuick();api.onClose();api.onToast('모바일 바로가기를 바꿨어요.');
    };
    $('#quick-edit-reset').onclick=()=>{$('#quick-context').checked=false;$('#quick-edit-1').value='port';$('#quick-edit-2').value='tavern';};
  }
  const menuGroups=[
    ['항해',[['plan','항해 계획서'],['atlas','항구 찾기'],['journal','항해일지'],['ship','내 배 보기'],['globe','세계지도·지구본'],['sea','해상 활동'],['guns','대포·수리'],['combat','선장 전투']]],
    ['교역·항구',[['cargo','화물'],['routes','교역로 설계'],['contracts','개인 무역 계약'],['saleSearch','내 물품 최고가 판매처'],['port','항구·보급'],['tavern','주점'],['guild','항구 조합'],['business','항구 투자·활동'],['ownedPorts','소유 항구 현황'],['projects','공동 사업']]],
    ['탐험',[['collection','발견 도감'],['note','소문노트'],['shore','상륙 탐사'],['story','항해자의 이야기'],['items','아이템 가방']]],
    ['선장',[['legacy20','수집과 경영'],['captains','선장 목록'],['rank','랭킹'],['weekly','주간 명예의 전당'],['career','내 직업'],['officers','부선장 명부'],['mail','외교 서신'],['chat','채팅'],['suggestions','개선 제안 게시판']]],
  ];
  const menuItems=new Map(menuGroups.flatMap(([,rows])=>rows));
  menuItems.set('map','지도에서 내 위치');
  const defaultPins=['guild','items','atlas','officers'];
  const currentPins=()=>Array.isArray(prefs.morePins)&&prefs.morePins.length===4&&new Set(prefs.morePins).size===4&&prefs.morePins.every(key=>menuItems.has(key))?prefs.morePins:defaultPins;
  const moreButton=(key,name)=>'<button type="button" data-menu="'+key+'">'+escape(name)+'</button>';
  function editMore(){
    const options=currentPins().map((pin,index)=>'<label>'+(index+1)+'번 자리 <select data-pin="'+index+'">'+[...menuItems].map(([id,name])=>'<option value="'+id+'" '+(id===pin?'selected':'')+'>'+escape(name)+'</option>').join('')+'</select></label>').join('');
    api.onModal('더보기 고정 메뉴 편집','네 자리에 원하는 메뉴를 선택하세요.',options+'<div class="dialog-actions"><button id="save-menu-pins">저장</button><button id="reset-menu-pins">기본값</button></div><p id="menu-pin-status" role="status"></p>','small');
    const fields=[...document.querySelectorAll('[data-pin]')];
    $('#reset-menu-pins').onclick=()=>fields.forEach((field,index)=>field.value=defaultPins[index]);
    $('#save-menu-pins').onclick=()=>{
      const keys=fields.map(field=>field.value);
      if(new Set(keys).size!==4){$('#menu-pin-status').textContent='서로 다른 메뉴 네 개를 선택하세요.';return;}
      prefs.morePins=keys;storePrefs();api.onClose();openMore();
    };
  }
  function navigate(key){
    if(key==='legacy20'){closeSheet();document.dispatchEvent(new CustomEvent('legacy20'));return;}
    if(['map','rank','chat','globe'].includes(key))closeSheet();
    if(['plan','routes','career','themes','events','museum','clues','weekly','contracts'].includes(key)){
      document.dispatchEvent(new CustomEvent(['weekly','contracts'].includes(key)?'economy34-open':'voyages34-open',{detail:key}));return;
    }
    const actions={
      map:()=>{api.onHome();$('.chart').scrollIntoView({block:'nearest'});},
      cargo:()=>openPort('cargo'),port:()=>openPort('port'),
      tavern:()=>tools().port&&!tools().voyage?openPort('tavern'):api.onToast('항구에 정박한 뒤 주점을 이용할 수 있어요.'),
      trade:()=>openPort('port'),editQuick,editMore,menuFinder:api.onMenuFinder,note:api.onNote,era:api.onEra,mail:api.onMail,
      story:api.onStory,sea:api.onSea,guild:api.onGuild,projects:api.onProjects,shore:api.onShore,
      officers:api.onOfficers,items:api.onItems,saleSearch:api.onSaleSearch,suggestions:api.onSuggestions,
      ownedPorts:api.onOwnedPorts,business:api.onBusiness,guns:api.onGuns,combat:api.onCombat,
      collection:api.onCollection,ship:api.onShip,captains:api.onCaptains,atlas:api.onAtlas,
      journal:api.onJournal,settings:showSettings,help:api.onHelp
    };
    if(Object.hasOwn(actions,key))return actions[key]?.();
    if(key==='globe'){const toggle=$('.minimap-card .fold-heading button[aria-expanded=false]');if(toggle)toggle.click();}
    if(key==='chat')api.onChat(true);
    $({globe:'.minimap-card',rank:'.rank-card',chat:'#chat-panel'}[key])?.scrollIntoView({block:'nearest'});
  }
  function openMore(){
    restorePanel();
    const root=$('#quick-content'),unread=api.onMailUnread?.()||0;
    const label=(id,text)=>id==='mail'&&unread?text+' · '+Math.min(99,unread)+(unread>99?'+':''):text;
    const pins=currentPins().map(id=>moreButton(id,label(id,menuItems.get(id)))).join('');
    const sections=menuGroups.map(([title,rows])=>'<details class="quick-category"><summary>'+title+'</summary><div class="quick-links">'+rows.map(([id,name])=>moreButton(id,label(id,name))).join('')+'</div></details>').join('');
    root.innerHTML='<div class="quick-directory"><label for="quick-menu-search">메뉴 검색</label><input id="quick-menu-search" type="search" placeholder="세금, 대포, 소문" autocomplete="off"><div id="quick-search-results" aria-live="polite" hidden></div><div id="quick-menu-default"><div class="quick-pin-heading"><strong>고정 메뉴</strong>'+moreButton('editMore','편집')+'</div><div class="quick-links">'+pins+'</div>'+sections+'<details class="quick-category"><summary>설정·도움말</summary><div class="quick-links">'+moreButton('editQuick','하단 바로가기 편집')+moreButton('settings','조작·화면 설정')+moreButton('help','도움말')+moreButton('era','현재 시대')+moreButton('menuFinder','설명서 검색')+'</div></details></div></div>';
    openSheet('더보기','more');
    root.scrollTop=0;
    root.querySelector('.quick-directory').onclick=event=>{
      const target=event.target.closest('[data-menu]');
      if(target)navigate(target.dataset.menu);
    };
    const search=$('#quick-menu-search');
    const aliases={map:'globe',sale:'saleSearch',album:'collection',ports:'ownedPorts',stories:'story',canals:'projects',storedShips:'ship',shipyard:'ship',taxCollector:'ownedPorts',supply:'port'};
    const refresh=()=>{
      const query=search.value.trim(),results=$('#quick-search-results');
      $('#quick-menu-default').hidden=!!query;results.hidden=!query;
      if(!query)return;
      const key=query.replace(/\s/g,'').toLowerCase();
      const ids=new Set(findMenus(query).map(([id])=>aliases[id]||id));
      for(const [id,name] of menuItems)if(name.replace(/\s/g,'').toLowerCase().includes(key))ids.add(id);
      results.innerHTML=[...ids].map(id=>menuItems.has(id)?moreButton(id,menuItems.get(id)):'').join('')||'<p>일치하는 메뉴가 없어요.</p>';
    };
    search.oninput=event=>{if(!event.isComposing)refresh();};
    search.oncompositionend=refresh;
  }
  const pcNav=document.createElement('nav');
  pcNav.className='pc-menu-groups';pcNav.setAttribute('aria-label','주 메뉴');
  for(const [title,rows] of menuGroups){
    const details=document.createElement('details');
    details.innerHTML='<summary>'+title+'</summary><div>'+rows.filter(([id])=>id!=='atlas').map(([id,name])=>moreButton(id,name)).join('')+'</div>';
    details.onclick=event=>{
      if(event.target.closest('summary'))for(const other of pcNav.querySelectorAll('details[open]'))if(other!==details)other.open=false;
      const button=event.target.closest('[data-menu]');
      if(button){details.open=false;navigate(button.dataset.menu);}
    };
    details.onkeydown=event=>{if(event.key==='Escape'&&details.open){event.preventDefault();details.open=false;details.querySelector('summary').focus();}};
    pcNav.append(details);
  }
  $('.main-nav').before(pcNav);
  pcNav.append($('#atlas-btn'));
  document.addEventListener('click',event=>{
    if(!pcNav.contains(event.target))for(const group of pcNav.querySelectorAll('details[open]'))group.open=false;
  });
  function layout(){
    closeSheet();if(mobile.matches)$('main').insertBefore($('#manual-pad'),$('#mobile-panels'));else navHome.after($('#manual-pad'));
    $('.chart').tabIndex=0;$('.chart').setAttribute('aria-label','항해 지도 · 방향키 또는 W 위 S 아래 A 왼쪽 D 오른쪽');
  }
  mobile.addEventListener('change',layout);layout();

  function applyPreferences(){
    applyQuick();
    document.documentElement.dataset.helmHand=prefs.hand==='left'?'left':'right';
    document.documentElement.style.setProperty('--user-port-width',`${Math.min(420,Math.max(280,Number(prefs.width)||315))}px`);
    document.querySelectorAll('.fold-heading button[aria-controls]').forEach(b=>{
      const id=b.getAttribute('aria-controls'),body=document.getElementById(id),folded=!!prefs.folds[id];if(!body)return;
      body.hidden=folded;b.closest('.fold-heading').parentElement.classList.toggle('is-collapsed',folded);b.textContent=folded?'+ 펼치기':'− 접기';b.setAttribute('aria-expanded',String(!folded));
    });
    if(prefs.folds.chat)api.onChat(false);api.onMapLabels?.();
    api.onRankVisibility?.(!$('#body-rank-card')?.hidden);
  }
  function loadPreferences(){
    const saved=read(storage,prefKey(),{});prefs={...defaultPreferences(),contextQuick:!!getAccount().uid&&Object.keys(saved||{}).length===0&&tools().visited.length<=1,...saved,folds:{...(saved?.folds||{})}};applyPreferences();renderHUD();retryAck();
  }
  document.addEventListener('click',e=>{
    const b=e.target.closest?.('.fold-heading button[aria-controls],#chat-close');if(!b||!getAccount().uid)return;
    if(b.getAttribute('aria-controls')==='body-minimap-card'&&b.closest('.minimap-card')?.dataset.compact==='yes')b.closest('.minimap-card').dataset.previousFold=String(b.getAttribute('aria-expanded')==='false');
    prefs.folds[b.id==='chat-close'?'chat':b.getAttribute('aria-controls')]=b.getAttribute('aria-expanded')==='false';storePrefs();
  });
  function showSettings(){
    api.onModal('조작·화면 설정','항해 환경','<p>PC는 방향키 또는 W 위 · S 아래 · A 왼쪽 · D 오른쪽으로 조종해요. Space는 정지·일시 정지예요.</p><p>지도에 초점이 있을 때 H 내 배 · T 교역 · B 보급 · U 업데이트를 사용할 수 있어요.</p><div class="settings-row"><strong>모바일 조작 위치</strong><button data-hand="left">왼손</button><button data-hand="right">오른손</button></div><div class="settings-row"><strong>PC 정보 영역</strong><button data-width="280">좁게</button><button data-width="315">기본</button><button data-width="420">넓게</button></div><button id="change-quick" class="service-button">하단 버튼 · 고정 / 상황별 선택</button><label class="settings-row"><input id="letter-keys" type="checkbox"> WASD와 글자 단축키 사용</label><label class="settings-row"><input id="place-names" type="checkbox"> 지도 지명 표시</label><label class="settings-row"><input id="auto-supply" type="checkbox"> 항구 도착 시 자동 보급</label><div class="settings-row" id="auto-supply-goal"><label>보급 목표 <select id="auto-supply-mode"><option value="max">최대치</option><option value="days">목표 일수</option></select></label><label id="auto-supply-days-row">보급 일수 <input id="auto-supply-days" type="number" min="1" step="1" inputmode="numeric"></label><span id="auto-supply-feedback" role="status"></span></div><button class="service-button" id="reset-ux">화면 설정 초기화</button>');
    $('#change-quick').onclick=editQuick;
    const paint=()=>{modal.querySelectorAll('[data-hand]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.hand===prefs.hand)));modal.querySelectorAll('[data-width]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.width)===prefs.width)));$('#letter-keys').checked=prefs.letters;$('#place-names').checked=prefs.placeNames;$('#auto-supply').checked=api.getState().autoSupply===true;};
    const update=()=>{storePrefs();applyPreferences();paint();};
    modal.querySelectorAll('[data-hand]').forEach(b=>b.onclick=()=>{prefs.hand=b.dataset.hand;update();});
    modal.querySelectorAll('[data-width]').forEach(b=>b.onclick=()=>{prefs.width=Number(b.dataset.width);update();});
    $('#letter-keys').onchange=e=>{prefs.letters=e.target.checked;update();};
    $('#place-names').onchange=e=>{prefs.placeNames=e.target.checked;update();};
    const mode=$('#auto-supply-mode'),days=$('#auto-supply-days'),dayRow=$('#auto-supply-days-row'),feedback=$('#auto-supply-feedback');
    const renderSupply=()=>{
      const game=tools();
      mode.value=autoSupplyDays(game.autoSupplyTarget)?'days':'max';
      mode.disabled=false;
      dayRow.hidden=mode.value!=='days';
      days.disabled=dayRow.hidden;
      days.value=game.autoSupplyDays||game.autoSupplyTarget||Math.max(1,Math.floor(ship(game).supply));
    };
    $('#auto-supply').onchange=e=>{tools().autoSupply=e.target.checked;renderSupply();api.onSave();};
    mode.onchange=()=>{
      const game=tools();
      game.autoSupplyTarget=mode.value==='days'?Number(days.value):null;
      feedback.textContent='';
      renderSupply();
      api.onSave();
    };
    days.onchange=()=>{
      const value=autoSupplyDays(days.valueAsNumber);
      if(value===null){feedback.textContent='1 이상의 정수 일수를 입력하세요.';renderSupply();return;}
      tools().autoSupplyDays=value;
      tools().autoSupplyTarget=value;
      feedback.textContent='';
      api.onSave();
    };
    renderSupply();
    $('#reset-ux').onclick=()=>{prefs=defaultPreferences();api.onChat(true);update();};paint();
  }
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&!e.isComposing&&!modal.open&&!sheet.open&&!isTypingTarget(e.target)){api.onStop();return;}
    if(e.defaultPrevented||e.repeat||e.isComposing||e.ctrlKey||e.altKey||e.metaKey||modal.open||sheet.open||isTypingTarget(e.target)||!prefs.letters||document.activeElement!==$('.chart'))return;
    const key=String(e.key).toLowerCase(),act={h:api.onHome,t:()=>openPort(),b:()=>openPort('supply'),u:()=>patchNotes(true)}[key];if(act){e.preventDefault();act();}
  });

  function renderHUD(){
    const s=tools(),v=s.voyage,p=PORT_BY_ID[s.port],name=PORT_BY_ID[v?.target]?.name||'선택한 해역';
    const remaining=v?voyageEstimate(s,v,v.travelled):null;
    applyQuick();
    const liveMode=api.controlMode?.()||s.controlMode;
    renderHints(liveMode,!!s.inland?.field);
    compactMode.dataset.mode=liveMode==='manual'?'auto':'manual';
    compactMode.textContent=liveMode==='manual'?'자동 이동':'직접 조종';
    compactMode.setAttribute('aria-label',compactMode.textContent+'으로 전환');
    const visit=s.inland?.field,route=visit||v?null:getPlan()?.route,estimate=remaining||(route?voyageEstimate(s,route):null);
    const net=estimate?s.food-estimate.food-((v||route)?.returnFood||0)-ship(s).reserve:0;
    const reserve=estimate?(net< -1e-8?'보급 부족 '+(Math.ceil(-net*10)/10).toFixed(1)+'일':'보급 여유 '+(Math.max(0,Math.floor(net*10)/10)).toFixed(1)+'일'):'보급 '+s.food.toFixed(1)+'일';
    const weather=$('#weather-value');
    weather.textContent=visit?$('#field-bear').textContent||'육상 탐험':v?.kind?'구조 이동':reserve;
    weather.classList.toggle('caution',!v?.kind&&net< -1e-8);
    $('#weather-caption').textContent=visit?'상륙지 안내':estimate?'도착 시 예비분 제외':'현재 보급';
    $('#action-status').title=weather.textContent;
    compactSave.classList.toggle('save-warning',$('#save-status').classList.contains('save-warning'));
    $('#action-status').textContent=s.inland?.field?'육상 탐험 · 지도를 눌러 이동':p?`${p.name} 정박 · 교역 가능 · 보급 ${s.food.toFixed(1)}일분`:v?`${name} ${v.kind?'구조 이동':'항해'} · ${remaining.days.toFixed(1)}일 / 약 ${Math.ceil(remaining.seconds)}초 · ${reserve}`:`해상 · 보급 ${s.food.toFixed(1)}일분${s.food<=ship(s).reserve?' · 보급항을 확인하세요':''}`;
    if(mobile.matches){
      const label=$('#action-status');
      label.textContent=s.inland?.field?'육상 탐험':p?p.name+' 정박':v?name+' · '+(v.kind?'구조 중':reserve):'해상 · '+reserve;
    }
    $('#action-context').textContent=s.inland?.field?'육상 지도':p?'교역·보급':'항구 찾기';
    $('#action-home').textContent=s.inland?.field?'내 위치':'내 배 위치';
    $('#update-new').hidden=!getAccount().uid||getAccount().seenVersion===RELEASE||read(storage,pendingKey(),null)===RELEASE;
  }
  function renderShip(){
    const s=tools(),spec=ship(s),docked=!!tradingPort(s),next=SHIPS[shipTier(s)+1];
    const freeFood=Math.max(0,Math.min(spec.supply-s.food,supplyRoom(s)));
    const target=autoSupplyDays(s.autoSupplyTarget)||spec.supply;
    const targetNeed=Math.max(0,target-s.food),targetAmount=Math.min(targetNeed,freeFood),targetCost=supplyCost(s,targetAmount);
    const targetLabel=targetNeed<1e-8?'목표 보급량 충족':targetAmount<1e-8?'적재·보급 한도에 도달했어요':(targetAmount<targetNeed-1e-8?'공간·선박 한도 · ':'')+(s.food+targetAmount).toFixed(1)+'일분까지 채우기 · +'+targetAmount.toFixed(1)+'일분 · '+fmt(targetCost)+' D';
    $('#ship-content').innerHTML=`<p class="modal-meta">자동 보급 · ${s.autoSupply?(autoSupplyDays(s.autoSupplyTarget)?'목표 '+fmt(s.autoSupplyTarget)+'일분':'최대치'):'꺼짐'}</p><section class="target-supply"><label>보급 목표 <input id="port-supply-goal" type="number" min="1" value="${autoSupplyDays(s.autoSupplyTarget)||''}" placeholder="최대치" inputmode="numeric"> 일분</label><label><input id="port-supply-auto" type="checkbox" ${s.autoSupply?'checked':''}> 입항할 때도 이 목표로 자동 보급</label><button id="supply-target" type="button" class="primary-button" ${docked&&targetAmount>1e-8&&targetCost<=s.money?'':'disabled'}>${targetLabel}</button>${targetAmount>1e-8&&targetCost>s.money?'<p>보급할 두카트가 부족해요.</p>':''}</section><div class="ship-card"><img class="port-ship-image" src="${shipArtPath(shipTier(s))}" alt="${escape(spec.name)}"><h3>${spec.name} · ${shipTier(s)+1}/20단계 · ${fleetCount(s)}척</h3><p>해상 하루 ${spec.speed}해리 · 강 하루 ${spec.riverSpeed}해리<br>${Number.isFinite(spec.offshore)?'해안에서 '+spec.offshore+'해리 이내 · ':''}보급 ${s.food.toFixed(1)} / ${spec.supply}일분 · 적재 ${usedSpace(s)} / ${capacity(s)}칸</p><p>비현금 보급 크레딧 ${fmt(s.supplyCreditValue||0)} D 상당</p><button class="service-button" id="supply-one" ${docked&&freeFood>1e-8?'':'disabled'}>보급 +1일분 <span>${supplyCost(s,Math.min(1,freeFood))} D</span></button><button class="service-button" id="supply-btn" ${docked&&freeFood>1e-8?'':'disabled'}>가득 채우기 · +${freeFood.toFixed(1)}일분 <span>${supplyCost(s,freeFood)} D</span></button><button class="service-button" id="supply-unload" ${docked&&s.food>0?'':'disabled'}>보급 1일분 내려 보관</button><button class="service-button" id="upgrade-btn">내 배 보기 · 개량/선단 <span>${next?fmt(upgradeCost(s))+' D':'최대 개량'}</span></button>${PORT_BY_ID[s.port]?.depot?'<button class="service-button" id="depot-supply-open">공동 창고에서 보급</button>':''}${!PORT_BY_ID[s.port]?.depot||PORT_BY_ID[s.port].promotionLevel>=2?'<button class="service-button" id="guild-open">항구 조합</button>':''}<button class="service-button" id="shore-open">상륙 탐사</button><p>최대 ${fleetLimit(s)}척 보유 가능 · 구조는 방문한 항구로 귀환해요.</p></div>`;
    $('#guild-open')?.addEventListener('click',()=>api.onGuild?.());
    $('#depot-supply-open')?.addEventListener('click',()=>api.onDepot?.(s.port));
    $('#shore-open').onclick=()=>api.onShore?.();
    const supply=amount=>{const result=resupply(s,amount);if(!result.ok){api.onToast(result.error,'error');return;}api.onToast(`보급 ${result.amount.toFixed(1)}일분 · ${result.cost} D`);api.onSave();};
    $('#port-supply-goal').onchange=event=>{
      const input=event.currentTarget,goal=input.value===''?null:autoSupplyDays(input.valueAsNumber);
      if(input.value!==''&&!goal){api.onToast('1 이상의 정수 일수를 입력하세요.');return;}
      s.autoSupplyTarget=goal;s.autoSupplyDays=goal;api.onSave();renderShip();
    };
    $('#port-supply-auto').onchange=event=>{s.autoSupply=event.target.checked;api.onSave();};
    $('#supply-target').onclick=()=>supply(targetAmount);
    $('#supply-one').onclick=()=>supply(1);$('#supply-btn').onclick=()=>supply(Infinity);
    $('#supply-unload').onclick=()=>{if(unloadSupply(s,1)){api.onToast('보급을 항구에 보관했어요.');api.onSave();}};
    $('#upgrade-btn').onclick=()=>api.onShip?.();
  }

  function renderPortStory(p){
    const key=p?`${p.id}:${tools().visited.includes(p.id)}`:'';
    if(p){const summary=$('#port-description');summary.textContent=[p.country,GOODS[p.specialty]?.name&&'대표 상품 '+GOODS[p.specialty].name].filter(Boolean).join(' · ')||p.fact||'항구 정보';}
    if(lastStoryId===key)return;
    if(lastStoryId)storyOpen.set(lastStoryId,story.open);
    story.open=storyOpen.get(key)===true;lastStoryId=key;story.hidden=!p;
    if(!p){$('#port-story-content').replaceChildren();return;}
    const h=NEW_PORT_HISTORY[p.id]||PORT_HISTORY[p.id];$('#port-story-content').innerHTML=`<p>${escape(h?.text||p.fact||p.name)}</p>${p.fact&&h?.text&&p.fact!==h.text?'<p>'+escape(p.fact)+'</p>':''}${h?.eraNote?`<p>${escape(h.eraNote)}</p>`:''}${h?.sources?.length?`<ul>${h.sources.map(s=>`<li><a href="${escape(s.url)}" target="_blank" rel="noopener">${escape(s.label)}</a></li>`).join('')}</ul>`:''}<button type="button" id="port-favorite">즐겨찾기</button>${tools().visited.includes(p.id)?'<button type="button" id="port-share">항구 정보 공유</button>':''}`;
    const star=$('#port-favorite');const paint=()=>star.textContent=tools().favorites.includes(p.id)?'★ 즐겨찾기 해제':'☆ 즐겨찾기';paint();
    star.onclick=()=>{const list=tools().favorites;if(list.includes(p.id))tools().favorites=list.filter(id=>id!==p.id);else if(list.length<20)list.push(p.id);else{api.onToast('즐겨찾기는 20곳까지예요.');return;}paint();api.onSave();};
    $('#port-share')?.addEventListener('click',()=>share(`항구 정보 · ${p.name} · ${p.sea}`,{kind:'port',ref:{portId:p.id}}));
  }

  function trade(mode,id){
    if(api.onTrade)return api.onTrade(mode,id);
    const port=tradingPort(tools());if(!port||mode==='buy'&&port.id!==getSelection())return;
    tradeDraft={mode,id,port:port.id,qty:1,done:false};renderDraft();draft.scrollIntoView({block:'nearest'});
  }
  function renderDraft(){
    if(!tradeDraft){draft.hidden=true;return;}
    const s=tools(),t=tradeDraft,p=tradingPort(s);if(!p||t.port!==p.id){tradeDraft=null;draft.hidden=true;return;}
    const g=GOODS[t.id],owned=s.cargo[t.id],unit=t.mode==='buy'?price(p.id,t.id,s.day):sellPrice(p.id,t.id,s.day),max=tradeLimit(s,t.mode,t.id,Infinity,qty=>({total:qty*unit})).max;
    const target=getPlan()?Math.min(ship(s).supply,voyageEstimate(s,getPlan().route).food+ship(s).reserve):Math.min(ship(s).supply,autoSupplyDays(s.autoSupplyTarget)||10);
    t.qty=Math.min(max,Math.max(1,Math.floor(t.qty)||1));const total=t.qty*unit,profit=owned?t.qty*(unit-owned.cost/owned.qty):0;
    const {cost:reserve,space}=tradeReserve(s,target);
    const fieldFocused=document.activeElement?.id==='inline-qty';draft.hidden=false;
    draft.innerHTML=`<div class="trade-draft-head"><strong>${g.name} ${t.mode==='buy'?'구매':'판매'} · ${p.name}</strong><button id="inline-close">닫기</button></div><p>상자당 ${unit} D · 보유 ${owned?.qty||0}상자 · ${t.mode==='buy'?'구매':'판매'} 가능 ${max}상자</p><div class="quick-qty trade-options-34"><button data-step="-1">−</button><input id="inline-qty" aria-label="거래 수량" inputmode="numeric" pattern="[0-9]*" value="${t.qty}" ${!max?'disabled':''}><button data-step="1">+</button>${quantityPad(max,'qty')}</div>${t.mode==='buy'?`<button class="service-button" id="reserve-max">보급 여유를 남기고 최대 <small>보급비 ${reserve} D · 공간 ${space}칸 남김</small></button>`:''}<p id="inline-total">${fmt(total)} D · 거래 후 ${fmt(s.money+(t.mode==='buy'?-total:total))} D${t.mode==='sell'?` · ${profit<0?'예상 손실':'예상 이익'} ${fmt(Math.abs(profit))} D`:''}</p><p>거래 후 적재 ${usedSpace(s)+(t.mode==='buy'?t.qty:-t.qty)} / ${capacity(s)}칸</p><button class="primary-button" id="inline-confirm" ${!max||t.done?'disabled':''}>${t.mode==='buy'?'구매':'판매'} 확정</button><p id="inline-result" role="status">${escape(t.message||'')}</p>`;
    const input=$('#inline-qty');if(fieldFocused)input.focus({preventScroll:true});
    input.oninput=()=>{t.qty=Number(input.value);t.done=false;$('#inline-confirm').disabled=!Number.isInteger(t.qty)||t.qty<1||t.qty>max;const quantity=Math.min(max,Math.max(0,Math.floor(t.qty)||0));$('#inline-total').textContent=`${fmt(quantity*unit)} D · ${quantity}상자`;};
    const choose=q=>{t.qty=q;t.done=false;renderDraft();};
    draft.querySelectorAll('[data-qty]').forEach(b=>b.onclick=()=>choose(Number(b.dataset.qty)));
    draft.querySelectorAll('[data-step]').forEach(b=>{b.disabled=!max;b.onclick=()=>choose(Math.min(max,Math.max(1,t.qty+Number(b.dataset.step))));});
    $('#reserve-max')?.addEventListener('click',()=>{const q=tradeLimit(s,t.mode,t.id,Infinity,qty=>({total:qty*unit}),target).max;if(q>0)choose(q);else api.onToast('보급 여유를 남기면 더 살 수 없어요.');});
    $('#inline-close').onclick=()=>{tradeDraft=null;draft.hidden=true;};
    $('#inline-confirm').onclick=()=>{
      if(t.done||tradingPort(s)?.id!==t.port||t.mode==='buy'&&getSelection()!==t.port)return;
      const quantity=Number(input.value);if(!Number.isInteger(quantity)||quantity<1||quantity>max){api.onToast('수량은 1 이상의 정수로 입력하세요.');return;}
      t.done=true;const r=(t.mode==='buy'?buy:sell)(s,t.id,quantity);
      if(!r.ok){t.done=false;api.onToast(r.error,'error');return;}
      t.message=`${g.name} ${r.qty}상자 ${t.mode==='buy'?'구매':'판매'} · ${fmt(r.total)} D`;s.log.unshift({day:s.day,text:t.message,type:'trade'});s.log=s.log.slice(0,50);api.onToast(t.message);api.onSave();renderDraft();
    };
  }

  function patchNotes(all){
    const account=getAccount(),pending=read(storage,pendingKey(),null);
    if(!all&&(account.seenVersion===RELEASE||pending===RELEASE))return;
    const newest=RELEASES[0],list=all?RELEASES:[newest];
    const body=list.map((r,i)=>`<details class="release-card" ${i===0?'open':''}><summary><small>${escape(r.date)} · ${escape(r.id)}</small><strong>${escape(r.title)}</strong></summary>${(all?Object.entries(r.changes):[['이번 변경',r.summary]]).map(([k,entries])=>`<h3>${escape(k)}</h3><ul>${entries.map(t=>`<li>${escape(t)}</li>`).join('')}</ul>`).join('')}${i?'<p>당시 공개된 내용이에요.</p>':''}</details>`).join('');
    api.onModal('업데이트','바람의 항로',`${body}${!all?'<button class="service-button" id="release-all">지난 업데이트까지 보기</button>':''}${account.uid&&account.seenVersion!==RELEASE?'<button class="primary-button" id="release-confirm">확인하고 항해하기</button>':''}`);
    $('#release-all')?.addEventListener('click',()=>patchNotes(true));
    $('#release-confirm')?.addEventListener('click',()=>{write(storage,pendingKey(),RELEASE);renderHUD();api.onClose();retryAck();});
  }
  async function retryAck(){
    const a=getAccount();if(!a.uid||!a.ready||patchBusy||a.seenVersion===RELEASE||read(storage,pendingKey(),null)!==RELEASE||!navigator.onLine)return;
    patchBusy=true;try{await a.acknowledge(RELEASE);write(storage,pendingKey(),null);renderHUD();}catch{/* Keep pending acknowledgement for reconnection. */}finally{patchBusy=false;}
  }
  window.addEventListener('online',retryAck);

  function confirmSea(point){
    const s=tools();if(s.controlMode==='auto'){api.onPlan(null,point,false);openPort('target',false);return;}
    api.onModal('바다로 이동','직접 조종',`<p>선택한 지점까지 ${fmt(distance(s.position,point))}해리예요. 바다에서 보급이 부족하면 가까운 항구로 구조돼요.</p><button class="primary-button" id="sea-confirm">여기로 이동</button>`);
    $('#sea-confirm').onclick=()=>{api.onClose();api.onManual(point);};
  }
  function migration(){
    const s=tools(),nav=getNav();if(!s.transitionPending||!nav)return;
    const safe=nearestHarbor(s,nav),route=safe&&nav.route(s.position,[safe.port.lon,safe.port.lat],{maxOffshore:ship(s).offshore});
    const candidate={...s,food:Math.min(s.food,ship(s).supply)};
    if(route&&canDepart(candidate,route).ok){settleSupply(s);api.onSave();return;}
    if(modal.open){modal.addEventListener('close',migration,{once:true});return;}
    api.onModal('기존 항해 기록을 이어갑니다','항해 규칙 전환','<p>새 보급·연안 규칙으로 안전하게 돌아가기 어려운 위치예요. 가장 가까운 항구까지 한 번 무료로 이동할 수 있어요.</p><button class="primary-button" id="migration-return">안전하게 항구로 돌아가기</button>');
    $('#migration-return').onclick=()=>{if(api.onRescue(true))api.onClose();};
  }

  function share(text,card){
    api.onModal('전체 채팅에 공유','선장 간 정보 공유',`<p>${escape(text)}</p><button class="primary-button" id="share-send">보내기</button>`);
    const button=$('#share-send');button.onclick=async()=>{button.disabled=true;const r=await getChat().send(text,card);if(r.ok){api.onToast('전체 채팅에 보냈어요.');if(button.isConnected)api.onClose();}else{button.disabled=false;api.onToast(r.error,'error');}};
  }
  function signal(peer){
    if(!getVisibleShips().some(s=>s.uid===peer.uid))return;
    api.onModal(peer.name,'시야 안 선장 · '+(peer.offline?'오프라인':'접속 중'),'<button class="service-button" id="visible-captain-attack">이 선장 공격하기</button><p>항구에 정박한 배는 공격할 수 없어요.</p><p>인사는 전체 채팅에 표시돼요.</p>'+Object.entries(SIGNAL_LABELS).map(([code,label])=>`<button class="service-button" data-signal="${code}">${label}</button>`).join(''));
    $('#visible-captain-attack').onclick=()=>{api.onClose();api.onCombatTarget?.(peer.uid);};
    modal.querySelectorAll('[data-signal]').forEach(b=>b.onclick=()=>{if(!getVisibleShips().some(s=>s.uid===peer.uid)){api.onToast('선장이 시야에서 벗어났어요.');return;}const code=b.dataset.signal;share(`${peer.name} 선장님, ${SIGNAL_LABELS[code]}!`,{kind:'signal',ref:{code,targetUid:peer.uid,targetName:peer.name}});});
  }
  function card(message){
    if(!['port','route'].includes(message.kind)||!validCard(message))return null;
    const b=document.createElement('button');b.className='chat-card-link';b.dataset.usageKey='action-chat-card';b.type='button';b.textContent='공유 정보 보기';b.onclick=()=>{
      const p=PORT_BY_ID[message.ref.portId||message.ref.toPortId],from=PORT_BY_ID[message.ref.fromPortId];if(!p)return;
      api.onShareRecord?.(message,from,p);const known=p.active&&tools().knownPorts.includes(p.id)&&(!from||tools().knownPorts.includes(from.id));
      api.onModal(p.name,from?`${from.name} → ${p.name}`:'항구 정보',`<p>${escape((NEW_PORT_HISTORY[p.id]||PORT_HISTORY[p.id])?.text||p.fact)}</p>${from?`<p>공유 선장의 관측 거리 ${fmt(message.ref.observedNm)}해리</p>`:''}${!p.active?'<p>이전 항구의 기록이에요. 현재 주요 항구 목록에서는 제외됐어요.</p>':''}${known?'<button class="primary-button" id="shared-target">내 항해 미리보기</button>':'<p>항구를 발견하면 목적지로 선택할 수 있어요.</p>'}`);
      $('#shared-target')?.addEventListener('click',()=>{api.onClose();api.onSelect(p.id);});
    };return b;
  }

  return {trail,applyQuick,navigate,get placeNames(){return prefs.placeNames;},get letterKeys(){return prefs.letters;},isBlocking:()=>sheet.open,beforeDialog:api.onStop,loadPreferences,renderHUD,renderShip,renderPortStory,renderDraft,trade,openPort,closeSheet,patchNotes,confirmSea,migration,signal,card,share,settings:showSettings};
}
