export const completedList=(items,expanded=false)=>items.length?
 '<details class="resolved-list"'+(expanded?' open':'')+'><summary>완료 '+items.length+'건</summary>'+items.join('')+'</details>':'';

export function groupedRows(items,filter,isComplete,render,expanded=false){
 const active=[],completed=[];
 items.forEach((item,i)=>{
   const done=!!isComplete(item);
   if(filter==='pending'&&done||filter==='complete'&&!done)return;
   (done?completed:active).push(render(item,i));
 });
 return active.join('')+(filter==='all'?completedList(completed,expanded):completed.join(''));
}

// Inland tavern and guild lists already have active event listeners. Change
// visibility in place, preserving any scroll, read progress and details state.
export function bindGroups(root,selector){
 const history=root.querySelector('.resolved-list'),active=root.querySelectorAll(selector);
 const buttons=root.querySelectorAll('[data-completion-filter]');
 if(!buttons.length)return;
 const empty=root.querySelector('[data-group-empty]');
 for(const button of buttons)button.onclick=()=>{
   const filter=button.dataset.completionFilter;
   for(const item of buttons)item.setAttribute('aria-pressed',String(button===item));
   for(const row of active)row.hidden=filter==='complete';
   if(history){history.hidden=filter==='pending';history.open=filter==='complete';}
   if(empty)empty.hidden=filter==='all'||(filter==='complete'?!!history:!!active.length);
 };
}

export function groupTabs(name){
 return '<nav class="expansion-tabs" aria-label="'+name+'">'+
 [['all','전체'],['pending','미완료'],['complete','완료']].map(([id,name])=>'<button type="button" data-completion-filter="'+id+'" aria-pressed="'+(id==='all')+'">'+name+'</button>').join('')+
 '</nav><p data-group-empty hidden>해당하는 기록이 없어요.</p>';
}
