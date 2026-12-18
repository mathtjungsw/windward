import {ACTIVE_PORT_BY_ID,PORT_BY_ID} from './data.js?v=2026.12.18-legacy';
import {openPortVisitCount} from './public-stats.js?v=2026.12.18-legacy';

export function visitSummary(visited){
 const old=[...new Set(visited)].filter(id=>Object.hasOwn(PORT_BY_ID,id)&&!Object.hasOwn(ACTIVE_PORT_BY_ID,id));
 return {current:openPortVisitCount(visited),total:Object.keys(ACTIVE_PORT_BY_ID).length,past:old.length};
}
export function createPublicationStatus(){
 let owner,revision=-1;
 const parts={};
 function changed(uid,key,version,state,at){
   if(!uid)return;
   if(uid!==owner){
     if(key!=='save')return;
     owner=uid;revision=-1;
     for(const k in parts)delete parts[k];
   }
   if(key==='save'){
     if(version<revision)return;
     revision=version;
     for(const name of ['rank','album'])parts[name]={...parts[name],state:'대기 중'};
   }else if(version<revision)return;
   parts[key]={state,at:typeof at==='number'&&at>0?at:parts[key]?.at};
 }
 return {changed,read:uid=>owner===uid?parts:{}};
}
const time=at=>Number.isFinite(at)&&at>0?new Date(at).toLocaleString('ko-KR',{timeZone:'Asia/Seoul',month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false}):'시간 확인 중';
export function publicationMarkup(parts,overall,visited){
 const row=(label,status)=>'<div><strong>'+label+'</strong><span>'+ (status?.state||'확인 중')+'</span><small>'+time(status?.at)+'</small></div>';
 const {current,total,past}=visitSummary(visited);
 return '<section class="publication-status">'+row('클라우드 기록',parts.save)+row('개인 랭킹',parts.rank)+row('공개 도감',parts.album)+
   '<div><strong>종합 랭킹</strong><span>별도 정기 집계</span><small>'+(overall?time(overall):'종합 순위에서 확인')+'</small></div></section>'+
   '<p>운영 항구 방문 '+current+'/'+total+'곳 · 과거 방문 '+past+'곳</p><p class="modal-meta">한국 시각 기준 마지막 확인 기록이에요. 기기에만 저장된 변경은 연결 후 반영됩니다.</p>';
}
export function noticeKey(text,type,target=''){
 const reason=/^보급 .*일분이 필요해요/.test(text)?'supply':text.replace(/[0-9,.]+(?=\s*(?:해리|일분|초|칸))/g,'#');
 return type+'|'+target+'|'+reason;
}
export function createNotices(container){
 const waiting=[],active=new Map();
 let receipts=0;
 window.addEventListener('resize',()=>{
   if(window.innerWidth<=850&&active.size>1){
     const latest=[...active.values()].at(-1);
     clearTimeout(latest.timer);latest.el.remove();latest.el=null;active.delete(latest.key);waiting.unshift(latest);
   }
   next();
 });
 function next(){
   const max=window.innerWidth<=850?1:2;
   while(waiting.length&&active.size<max){
     const item=waiting.shift();
     item.el=document.createElement('div');
     item.el.className='toast '+item.type;
     item.el.dataset.noticeKey=item.key;
     item.el.setAttribute('role',item.type==='error'?'alert':'status');
     container.append(item.el);
     active.set(item.key,item);
     paint(item);
   }
 }
 function paint(item){
   item.el.textContent=item.text;
   clearTimeout(item.timer);
   item.timer=setTimeout(()=>{
     if(active.get(item.key)!==item)return;
     item.el.remove();active.delete(item.key);next();
   },item.type==='error'?5200:3900);
 }
 return (message,type='',target='')=>{
   const text=String(message),key=type==='receipt'?'receipt-'+(++receipts):noticeKey(text,type,target),old=active.get(key)||waiting.find(row=>row.key===key);
   if(old){old.text=text;if(old.el)paint(old);return;}
   const item={text,type,key};
   if(type==='error')waiting.splice(waiting.findIndex(row=>row.type!=='error')<0?waiting.length:waiting.findIndex(row=>row.type!=='error'),0,item);
   else if(type==='receipt'||waiting.length<8)waiting.push(item);
   next();
 };
}
