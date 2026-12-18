import {displayCase} from './heritage.js?v=2026.12.18-atlas';
import {ownedPieces34,piece34,cleanGallery34,publicMuseum34,THEMES34,themeProgress34,collectTheme34} from './themes34.js?v=2026.12.18-atlas';
import {DISCOVERIES,DISCOVERY_BY_ID} from './discoveries-catalog.js?v=2026.12.18-atlas';
import {collectionArt} from './art.js?v=2026.12.18-atlas';
import {officerPortrait} from './officer-portrait.js?v=2026.12.18-atlas';
import {OFFICER_BY_ID} from './rumor-catalog.js?v=2026.12.18-atlas';
import {historicalArt} from './historical-ship-art.js?v=2026.12.18-atlas';
import {TITLE_BY_ID} from './title-effects.js?v=2026.12.18-atlas';
import {voyageWeek} from './weekly-chart.js?v=2026.12.18-atlas';
import {esc34 as e} from './voyage-controls34.js?v=2026.12.18-atlas';

const ROOT='gameV2/real/';
const cover=p=>p.kind==='mate'&&!OFFICER_BY_ID[p.id]?.scenario?officerPortrait(p.id):
 ['ship','find','item'].includes(p.kind)?'<img alt="" loading="lazy" src="'+e(p.kind==='ship'?historicalArt(p.id):collectionArt(p.id))+'">':'<h2 aria-hidden="true">✧</h2>';
export function museumUI34(api,view,clue){
 const a=api.account,g=api.game;
 let saved='',chain=Promise.resolve();
 function committed(game,revision){
  if(!game.museum34||!a?.ready||!a.sdk||!a.uid)return;
  const uid=a.uid,profile=publicMuseum34(game,revision,a.sdk.serverTimestamp());
  const key=uid+JSON.stringify({...profile,revision:0});
  chain=chain.then(async()=>{
   if(a.uid!==uid||saved===key)return;
   const sdk=a.sdk,ref=sdk.ref(a.db,ROOT+'museum34/'+uid);
   try{
    const result=await sdk.runTransaction(ref,old=>old?.revision>revision?undefined:profile,{applyLocally:false});
    if(result.committed)saved=key;
   }catch{}
  });
  return chain;
 }
 function themes(){
  const game=g();
  view('테마 수집','기존 수집도 포함 · 박물관에 전시하는 장식 보상',b=>
   '<div class="act34">'+b('내 도감',api.album)+b('내 박물관',()=>museum())+'</div>'+
   THEMES34.map(t=>{
    const r=themeProgress34(game,t);
    return '<details class="sheet34" '+(r.ready&&!r.taken?'open':'')+'><summary>'+e(t.name)+' · '+r.n+'/'+r.ids.length+(r.taken?' ✓':'')+'</summary><p>'+e(t.reward)+'</p><div class="act34">'+r.ids.map((id,i)=>r.missing.includes(id)?b('단서 '+(i+1),()=>clue(id,themes)):'<span>✓ '+e(DISCOVERY_BY_ID[id].name)+'</span>').join('')+
     b(r.taken?'수령 완료':'전시 보상 받기',()=>api.run((s,c,now)=>collectTheme34(s,t.id,now),themes),true,r.taken||!r.ready)+'</div></details>';
   }).join(''));
 }
 function layout(p){
  const pieces=Object.values(p.pieces||{}).slice(0,6).map(piece34).filter(Boolean);
  return (p.bio?'<p>'+e(p.bio)+'</p>':'')+'<article class="sheet34">도감 '+Number(p.count||0)+'/'+DISCOVERIES.length+' · 최초 발견 '+e(p.first||'날짜 기록 없음')+
   (p.rare&&DISCOVERY_BY_ID[p.rare]?'<p>희귀 발견 · '+e(DISCOVERY_BY_ID[p.rare].name)+'</p>':'')+
   (p.ship?'<p>대표 선박 · '+e(piece34('ship-'+p.ship)?.name)+'</p>':'')+
   (p.title?'<span>'+e(TITLE_BY_ID[p.title]?.name)+'</span>':'')+(p.flag?' · 수집 기념 깃발':'')+'</article>'+
   '<div class="tiles34">'+pieces.map(o=>'<article class="sheet34">'+cover(o)+'<strong>'+e(o.name)+'</strong><p>'+e(o.effect)+'</p></article>').join('')+'</div>'+
   (pieces.length?'':'<p>아직 진열한 전시품이 없어요.</p>');
 }
 async function museum(uid=a.uid,name='내'){
  if(!uid||uid===a.uid){
   const game=g(),settings=game.museum34||{pieces:[],bio:''};
   const p=publicMuseum34({...game,museum34:{...settings,visible:true}},0,0);
   view('개인 박물관',settings.visible?'공개 설정 · 다른 선장에게 보이는 전시':'비공개 · 나만 보는 전시',b=>
    '<div class="act34">'+b('전시 편집',()=>edit(),true)+b('테마 수집',themes)+(settings.visible?b('전시 비공개로',()=>publish({...settings,visible:false},[])):'')+'</div>'+layout(p));
   return;
  }
  if(!/^[a-zA-Z0-9_-]{1,128}$/.test(uid))return;
  const loading=view('개인 박물관',name+' 선장',()=>'<p>전시를 불러오는 중…</p>');
  try{
   const sdk=a.sdk,likeRef=sdk.ref(a.db,ROOT+'museumLikes34/'+uid+'/'+a.uid);
   const p=(await sdk.get(sdk.ref(a.db,ROOT+'museum34/'+uid))).val();
   if(!p?.visible)throw Error();const showcase=(await sdk.get(sdk.ref(a.db,ROOT+'showcase25/'+uid)).catch(()=>null))?.val();
   let liked=(await sdk.get(likeRef)).val()===true;
   if(!loading.isConnected)return;
   view('개인 박물관',name+' 선장',b=>layout(p)+displayCase(showcase,e)+'<div class="act34">'+b(liked?'♥ 좋아요 취소':'♡ 좋아요',async(_,el)=>{
    const target=!liked;
    await sdk.update(sdk.ref(a.db,ROOT+'museumLikes34/'+uid),{[a.uid]:target||null});
    liked=target;el.textContent=liked?'♥ 좋아요 취소':'♡ 좋아요';
   })+'</div>');
  }catch{if(loading.isConnected)loading.textContent='공개된 전시가 없거나 연결을 확인할 수 없어요.';}
 }
 async function publish(settings,awards){
  const result=await api.run(s=>{
   s.museum34=settings.visible?cleanGallery34(s,settings,awards):{...s.museum34,visible:false};
   return {quiet:true};
  });
  if(!result)return;
  await committed(g(),a.revision);
  const check=a.uid+JSON.stringify({...publicMuseum34(g(),a.revision,a.sdk.serverTimestamp()),revision:0});
  if(saved!==check){api.toast('내 전시는 저장됐어요. 공개 설정 반영 대기 중 · 다시 저장해 주세요.','error');return;}
  api.toast(settings.visible?'박물관을 공개했어요.':'전시가 비공개로 바뀌었어요.');
  museum();
 }
 async function weekly(){
  const sdk=a.sdk,uid=a.uid,last=voyageWeek(api.now())-1;
  const [explore,hall]=await Promise.allSettled([
   sdk.get(sdk.query(sdk.ref(a.db,ROOT+'weeklyAwards/'+uid),sdk.orderByKey(),sdk.limitToLast(6))),
   sdk.get(sdk.ref(a.db,ROOT+'weeklyHall/'+last+'/top'))
  ]);
  const ids=[];
  if(explore.status==='fulfilled')for(const wk of Object.keys(explore.value.val()||{}))ids.push('chart-'+wk);
  if(hall.status==='fulfilled')for(const [metric,top] of Object.entries(hall.value.val()||{})){
   const row=Object.values(top||{}).find(x=>x?.uid===uid);
   if(row)ids.push('hall-'+last+'-'+metric+'-'+row.rank);
  }
  return ids;
 }
 function edit(){
  const game=g(),old=game.museum34||{},items=ownedPieces34(game);
  const awards=(old.pieces||[]).filter(id=>/^(chart|hall)-/.test(id));
  const chosen=(old.pieces||[]).filter(id=>items.includes(id)||awards.includes(id));
  let text=old.bio||'',category='all',extra=false;
  function draw(){
   const page=view('전시 편집','최대 6개 · 소개 글은 80자 이내로 작성하세요.',(b,root)=>{
    const setBio=()=>{text=root().querySelector('[data-bio]').value;};
    const build=()=>cleanGallery34(g(),{bio:text,pieces:[...chosen],visible:true},awards);
    const toggle=id=>{setBio();if(chosen.includes(id))chosen.splice(chosen.indexOf(id),1);
     else{if(chosen.length>=6)throw Error('먼저 다른 전시품을 빼 주세요.');chosen.push(id);}draw();};
    return `<label>소개 <input data-bio type="text" maxlength="80" value="${e(text)}"></label><h3>선택 ${chosen.length}/6</h3>
    <div class="act34">${chosen.map(id=>b('− '+piece34(id).name,()=>toggle(id))).join('')}</div>
    <div class="act34">${b('미리보기',()=>{setBio();const p=publicMuseum34({...g(),museum34:build()},0,0);view('전시 미리보기','위치와 미발견 단서는 공개되지 않아요.',back=>layout(p)+back('편집으로',draw));})}
    ${b('저장하고 공개',()=>{setBio();return publish(build(),awards);},true)}${b('취소',()=>museum())}</div>
    <div class="act34">${[['all','전체'],['find','발견물'],['mate','부선장'],['item','아이템'],['ship','선박'],['theme','테마']].map(([id,label])=>b(label,()=>{setBio();category=id;draw();},category===id)).join('')}
    ${b('주간 기념품',async()=>{setBio();if(!extra){for(const key of await weekly())if(!awards.includes(key)&&piece34(key))awards.push(key);extra=true;}if(page.isConnected){category='weekly';draw();}},category==='weekly')}</div>
    <div class="act34">${[...items,...awards].filter(k=>category==='all'||(category==='weekly'?awards.includes(k):k.startsWith(category+'-'))).map(key=>{const p=piece34(key);return b((chosen.includes(key)?'✓ ':'')+p.name+(['chart','hall'].includes(p.kind)?' · '+p.effect:''),()=>toggle(key));}).join('')||'전시할 기록이 없어요.'}</div>`;
   });
  }
  draw();
 }
 return {museum,themes,committed};
}
