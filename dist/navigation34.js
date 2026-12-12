const field=game=>game.inland?.field;
export function quickKeys(game,actions){
 const f=field(game);
 if(f){
   if(actions.onRoad)return ['stop','return','landCargo'];
   if(f.town)return ['move','townTrade','townTavern'];
   return ['move',actions.landing?'board':'return','landCargo'];
 }
 if(game.voyage)return [actions.paused?'resume':'stop','atlas','cargo'];
 if(game.port)return ['depart','trade','tavern'];
 return [actions.manual?'stop':'map','atlas','cargo'];
}
const quickNames={stop:'정지',resume:'재개',return:'상륙지 복귀',landCargo:'화물',move:'이동',townTrade:'교역',townTavern:'주점',board:'승선',map:'항해',atlas:'항구 찾기',cargo:'화물',depart:'출항',trade:'교역',tavern:'주점'};
const usage={stop:'id-manual-stop',resume:'id-pause-btn',atlas:'id-atlas-btn',move:'id-quick-nav',depart:'id-atlas-btn',map:'id-quick-nav',landCargo:'attr-menu-cargo',townTrade:'attr-menu-trade',trade:'attr-menu-trade',cargo:'attr-menu-cargo',townTavern:'id-tavern-tab',tavern:'id-tavern-tab',guild:'attr-menu-guild',items:'attr-menu-items',ownedPorts:'attr-menu-owned-ports',ship:'attr-menu-ship',port:'id-quick-port'};
export function applyQuickKeys(buttons,keys,labels,act){
 buttons.forEach((button,i)=>{
   const key=keys[i];
   if(button.dataset.shortcut===key)return;
   button.dataset.shortcut=key;
   button.textContent=quickNames[key]||labels[key]||key;
   button.dataset.usageKey=usage[key]||'action-other';
   button.onpointerdown=()=>{button.heldAction=key;};
   button.onpointercancel=()=>{delete button.heldAction;};
   button.onclick=event=>{
     const current=event.detail===0||button.heldAction===undefined||button.heldAction===key;
     delete button.heldAction;
     if(current)act(key);
   };
 });
}

// The browser gets only a marker. Live view nodes and their event handlers stay in this tab.
export function createViewTrail({modal,sheet,identity,blocked,reopenSheet}){
 const root=modal.querySelector('#modal-content'),title=modal.querySelector('#modal-title'),eyebrow=modal.querySelector('#modal-eyebrow');
 const stack=[];
 let fromSheet=null,marker=false,retiring=false,base='',last='',lastButton=null;
 const isOpen=()=>modal.open||sheet.open;
 const onBrowser=typeof window!=='undefined'&&!!window.history?.pushState;
 const sameSession=()=>identity()===base;
 const remember=()=>{
   if(!onBrowser||marker||retiring||!isOpen())return;
   try{
     if(!window.history.state?.windwardView)window.history.pushState({windwardView:true},'');
     marker=true;
   }catch{}
 };
 const clear=()=>{
   stack.length=0;fromSheet=null;last='';lastButton=null;
   if(!marker)return;
   marker=false;
   if(onBrowser&&window.history.state?.windwardView){
     retiring=true;
     try{window.history.back();}catch{retiring=false;}
   }
 };
 const closed=()=>{if(!isOpen())clear();};
 const sheetState=()=>{
   const host=sheet.querySelector('#quick-content'),panel=host.querySelector('#port-panel');
   return {mode:sheet.dataset.mode,expanded:sheet.classList.contains('expanded'),top:host.scrollTop,panel:panel?.querySelector('.panel-content')?.scrollTop||0,
      tab:panel?.querySelector('[role=tab][aria-selected=true],.tab.active')?.id,search:host.querySelector('#quick-menu-search')?.value||'',
      groups:[...host.querySelectorAll('.quick-category')].map(row=>row.open)};
 };
 function openedSheet(mode){
   sheet.dataset.mode=mode;
   if(!modal.open){stack.length=0;last='';base=identity();fromSheet=null;}
   remember();
 }
 function show(next){
   if(sheet.open&&!modal.open)fromSheet=sheetState();
   if(!modal.open||!sameSession()){stack.length=0;last='';base=identity();}
   const prior=title.textContent;
   const safeList=root.querySelector('.rumor-note-list,[data-inland-note],[data-directory-entry],.atlas-search,.atlas-grid,[data-note-entry],.quick-directory,[data-story],.album-grid,[data-album-filter],.fleet-equipment,[data-fleet-view]')||
       /도감|단서|수집|내 배와 동행|명부|아이템 가방|항해일지|항해 계획서|소문노트|테마|박물관|항구 찾기|항해자의 이야기|선장 목록|저장 상태|개인 기록/.test(prior);
   // Never restore a confirmation or a previously quoted transaction.
   if(last&&prior!==next&&safeList&&!root.querySelector('#market-confirm,#guild-quote,.confirm-action')&&!blocked()){
     const selected=root.ownerDocument.activeElement;
     const chosen=root.contains(lastButton)?lastButton:root.contains(selected)?selected:null;
     stack.push({title:prior,eyebrow:eyebrow.textContent,size:modal.dataset.size,focus:chosen,top:root.scrollTop,
       nodes:[...root.childNodes],onclick:root.onclick,oninput:root.oninput,onchange:root.onchange});
     if(stack.length>10)stack.shift();
   }
   root.onclick=null;root.oninput=null;root.onchange=null;
   if(prior!==next)root.scrollTop=0;
   last=next;lastButton=null;
 }
 function back(){
   if(blocked())return;
   if(!sameSession())clear();
   const previous=modal.open&&stack.pop();
   if(previous){
     root.replaceChildren(...previous.nodes);
     root.onclick=previous.onclick;root.oninput=previous.oninput;root.onchange=previous.onchange;
     title.textContent=last=previous.title;eyebrow.textContent=previous.eyebrow;modal.dataset.size=previous.size||'medium';
     delete modal.dataset.investigation;
     root.scrollTop=previous.top;
     if(previous.focus?.isConnected)previous.focus.focus?.({preventScroll:true});
     return;
   }
   if(modal.open){
     const saved=fromSheet;fromSheet=null;
     modal.close();
     if(saved&&sameSession()&&window.matchMedia('(max-width:850px)').matches)reopenSheet(saved);
   }else if(sheet.open)sheet.close();
   if(!isOpen())clear();
 }
 root.addEventListener('click',e=>{lastButton=e.target.closest?.('button,summary,a,input,select');},true);
 modal.addEventListener('close',closed);
 sheet.addEventListener('close',closed);
 for(const dialog of [modal,sheet])dialog.addEventListener('cancel',event=>{event.preventDefault();back();});
 if(onBrowser)window.addEventListener('popstate',()=>{
   if(retiring){retiring=false;remember();return;}
   if(!marker||!isOpen())return;
   marker=false;back();remember();
 });
 return {show,back,openedSheet,opened:remember,clear};
}
