import {answer} from './navigator-help.js?v=2026.12.18-legacy';
export function installNavigator({button,game,modal,point,menu,guide,help}){
 let cache;
 button.textContent='질문';button.setAttribute('aria-label','항해사에게 질문');button.style.width='auto';button.style.paddingInline='6px';
 button.onclick=()=>{
  modal('항해사에게 질문','내 기록과 게임 설명서로 답해요',
  '<div id="navigator-help"><form style="display:flex;gap:6px"><input style="flex:1;min-width:0;font-size:16px" aria-label="게임 질문" maxlength="120" required placeholder="예) 정향 어디서 사?"><button class="primary-button">묻기</button></form><div role="status" style="white-space:pre-line;line-height:1.7;overflow-wrap:anywhere;margin:15px 0"></div><div class="answers"></div><hr><div class="examples"></div><p>질문은 이 기기에서만 처리합니다. 게임 밖의 일반 지식이나 자유 대화는 지원하지 않아요.</p></div>','medium');
  const host=document.querySelector('#navigator-help'),input=host.querySelector('input'),output=host.querySelector('[role=status]'),buttons=host.querySelector('.answers');
  const add=(el,text,action)=>{const b=document.createElement('button');b.type='button';b.className='service-button';b.textContent=text;b.onclick=action;b.style.cssText='margin:3px;min-height:44px;white-space:normal';el.append(b)};
  let serial=0;
  async function ask(q){
   if(!q.trim())return;
   const id=++serial;input.value=q;output.textContent='확인 중…';buttons.replaceChildren();
   let info=answer(q,game());
   if(info.actions[0]?.id==='guide:'){
    cache??=fetch('guide/search-index.json').then(r=>r.json()).catch(()=>{cache=null;return []});
    const data=await cache;if(id!==serial||!host.isConnected)return;
    info=answer(q,game(),data);
   }
   output.textContent=info.text;
   for(const a of info.actions)add(buttons,a.label,()=>{
    if(a.ask)return ask(a.ask);
    if(a.point)return point(a.point,a.name);
    if(a.id.startsWith('guide:'))return guide(a.id==='guide:'?q:'',a.id.slice(6));
    menu(a.id);
   });
   input.blur();host.closest('#modal-content').scrollTop=0;
  }
  host.querySelector('form').onsubmit=e=>{e.preventDefault();ask(input.value)};
  const examples=host.querySelector('.examples');
  for(const q of ['내 수집 현황','미발견 유적','피라미드 위치','배가 왜 느려?','보급 며칠 남았어?','화물 어디서 팔아?','정향 어디서 사?','지금 시대','대포가 안 돼','오늘 뭐 하지?'])add(examples,q,()=>ask(q));
  add(examples,'게임 방법',help);
 };
}
