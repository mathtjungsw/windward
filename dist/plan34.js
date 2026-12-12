// Keep goals local to the captain. Transactions update this state on the same game copy.
const MAX=10;
const allowed=new Set(['port','town','buy','sell','discovery','officer','item','rumor','guild','contract']);
const short=value=>String(value??'').slice(0,128);
const equal=(a,b)=>a.kind===b.kind&&a.ref===b.ref&&(a.good||'')===(b.good||'');
export function goals34(game){return game.plans34??={serial:0,active:[],done:[],pin:true};}
export function addGoal(game,input,at=Date.now()){
 const p=goals34(game),{kind}=input;
 const row={kind,ref:short(input.ref),label:short(input.label),goal:input.goal??1,count:0,at};
 if(input.good)row.good=short(input.good);
 if(!allowed.has(kind)||!row.ref||!row.label||!Number.isSafeInteger(row.goal)||row.goal<1||row.goal>1000000000)throw Error('목표 조건과 수량을 확인하세요.');
 const old=p.active.find(x=>!x.expired&&equal(x,row));
 if(old){
  if(['buy','sell'].includes(kind)){
   old.goal=row.goal;
   if(old.count>=old.goal)finish(game,old,at);
  }
  return old.id;
 }
 if(p.active.length>=MAX)throw Error('진행 중인 목표는 10개까지예요. 먼저 목표 하나를 정리하세요.');
 row.id=++p.serial;
 p.active.push(row);
 return row.id;
}
export function finish(game,row,now){
 const p=goals34(game),i=p.active.indexOf(row);
 if(i<0)return false;
 p.active.splice(i,1);p.done.unshift({...row,count:row.goal,completed:now});p.done.length=Math.min(p.done.length,MAX);
 return true;
}
export function progressGoal(game,kind,ref,n=1,now=Date.now(),good=null,receipt=null){
 for(const r of (game.plans34?.active||[]).slice()){
  if(r.kind!==kind||r.ref!==ref||r.expired||good&&r.good!==good||receipt&&receipt===r.last)continue;
  if(receipt)r.last=receipt;
  r.count+=n;if(r.count>=r.goal)finish(game,r,now);
 }
}
export function contractGoal(game,id,delivered,done=false,expired=false){
 const row=game.plans34?.active.find(r=>r.kind==='contract'&&r.ref===id);
 if(!row)return false;
 row.count=Math.min(delivered,row.goal);row.expired=!!expired;
 if(done)finish(game,row,Date.now());
 return true;
}
export function syncGoal34(game,now,rumorDone){
 for(const row of (game.plans34?.active||[]).slice()){
  const {kind,ref}=row,p=game.rumorProgress;
  if(kind==='guild'){
   const end=game.guild?.history?.find(h=>h.id===ref&&h.at>=row.at);
   if(end?.state==='complete')finish(game,row,now);
   else if(end||!game.guild?.active?.some(a=>a.id===ref&&a.deadline>=now))row.expired=true;
  }
  if(kind==='discovery'&&game.discoveries?.[ref]||kind==='officer'&&p?.officers?.includes(ref)||
    kind==='item'&&(p?.acquiredItems?.includes(ref)||p?.items?.[ref]>0)||kind==='rumor'&&rumorDone?.(ref))finish(game,row,now);
 }
}
export function plannedTrade(game,port,good,qty,mode,actual,old,now,revision){
 progressGoal(game,mode,port,qty,now,good,[mode,port,good,revision,now].join('/'));
 const run=game.tradeRun34;
 if(!run||run.done)return;
 const leg=run.legs[run.index],sell=mode==='sell';
 const key=port+'|'+mode+'|'+good;
 const left=run.left?.[key]||0;
 if(!leg||!left||port!==run.port){run.outside=(run.outside||0)+1;return;}
 const amount=Math.min(qty,left);
 run.left[key]-=amount;
 if(qty>amount)run.outside=(run.outside||0)+1;
 if(sell)run.margin+=actual.total*amount/qty-old.cost*amount/old.qty;
 else run.purchases+=actual.total*amount/qty;
 if(run.arrived&&Object.entries(run.left).every(([k,v])=>!k.startsWith(port+'|sell|')||v===0))run.done=true;
}
export function planArrival34(game,v,at,supply){
 if(!v?.target||['rescue','transition'].includes(v.kind))return;
 progressGoal(game,'port',v.target,1,at);
 const r=game.tradeRun34;
 if(!r||r.arrived||r.done)return;
 const next=r.legs[r.index];
 if(next?.to!==v.target){r.outside=(r.outside||0)+1;r.detour=true;return;}
 r.cost+=supply+(v.tollTotal||0);
 r.port=v.target;
 if(r.index+1<r.legs.length)r.index++;
 else {
  r.arrived=true;
  r.done=Object.entries(r.left||{}).every(([k,n])=>!k.startsWith(r.port+'|sell|')||n===0);
 }
}
