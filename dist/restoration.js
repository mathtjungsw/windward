const fmt=n=>n.toLocaleString('ko-KR');
export function donationLimit(stock,total,goal){
 return Math.max(0,Math.min(stock,goal-total));
}
export function validDonation(text,max){
 return /^[0-9]+$/.test(text)&&Number(text)>0&&Number(text)<=max;
}
export function quantityPanel(item,name,stock,total,goal){
 const max=donationLimit(stock,total,goal);
 if(!max)return '<small>'+(total>=goal?'목표 달성':'화물 없음')+'</small>';
 return `<details class="restore-box" data-item="${item}" name="restore">
 <summary>수량 선택 · 최대 ${fmt(max)}상자</summary>
 <div class="stepper"><button type="button" aria-label="한 상자 줄이기">−</button>
 <input type="text" inputmode="numeric" aria-label="${name} 기부 수량" value="${Math.min(50,max)}">
 <button type="button" aria-label="한 상자 늘리기">＋</button></div>
 <div class="presets">${[50,100,500,max].map((n,i)=>`<button type="button" data-qty="${n}" ${n>max?'disabled':''}>${i===3?'최대':n}</button>`).join('')}</div>
 <small aria-live="polite"></small><button type="button" class="give"></button></details>`;
}
export function wireDonation(box,{stock,total,goal,name,title,submit}){
 const max=donationLimit(stock,total,goal),input=box.querySelector('input'),send=box.querySelector('.give');
 const [minus,plus]=box.querySelectorAll('.stepper button'),hint=box.querySelector('small');
 function update(){
  const q=Number(input.value),ok=validDonation(input.value,max);
  minus.disabled=!ok||q<=1;plus.disabled=!ok||q>=max;send.disabled=!ok;
  input.setAttribute('aria-invalid',String(!ok));
  hint.textContent=ok?`기부 후 보유 ${fmt(stock-q)}상자 · ${name} 복원율 ${Math.floor((total+q)*1000/goal)/10}%`:`1~${fmt(max)} 사이의 정수를 입력하세요.`;
  send.textContent=ok?`${name} ${fmt(q)}상자 기부`:'수량 확인';
 }
 function set(q){input.value=q;update()}
 input.oninput=update;
 minus.onclick=()=>set(Number(input.value)-1);
 plus.onclick=()=>set(Number(input.value)+1);
 for(const b of box.querySelectorAll('[data-qty]'))b.onclick=()=>set(b.dataset.qty);
 send.onclick=()=>{
  if(!validDonation(input.value,max))return;
  const q=Number(input.value);
  if(confirm(`${title} · ${name} ${fmt(q)}상자 기부\n기부 후 보유 ${fmt(stock-q)}상자 · 목표까지 ${fmt(goal-total-q)}상자\n기부한 물품은 돌려받을 수 없어요. 기부할까요?`))submit(q);
 };
 update();
}
