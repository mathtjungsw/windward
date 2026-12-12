import {capacity,usedSpace,supplyCost,autoSupplyDays} from './engine.js?v=2026.12.13-voyage';
import {ship,supplySpace} from './ship-rules.js?v=2026.12.13-voyage';

const fmt=n=>Math.round(n).toLocaleString('ko-KR');
export function quantityOptions(max){
 if(!Number.isInteger(max)||max<1)return [];
 const half=Math.floor(max/2);
 return [...new Set([1,5,10,50,100,half,max].filter(n=>n>0&&n<=max))].sort((a,b)=>a-b)
   .map(n=>({n,label:n===max?'최대 '+fmt(n):n===half?'절반 '+fmt(n):fmt(n)}));
}
export function tradeReserve(game,goal){
 const target=Math.min(ship(game).supply,Math.max(0,Number(goal)||0));
 const days=Math.max(0,target-game.food);
 return {space:days>0?supplySpace({...game,food:target})-supplySpace(game):0,cost:days>0?supplyCost(game,days):0,days};
}
// Prices use the same item snapshot, timestamp and tax/discount functions as confirmation.
export function tradeLimit(game,mode,id,stock,quote,goal=0){
 const reserve=tradeReserve(game,mode==='buy'?goal:0);
 const room=Math.max(0,capacity(game)-usedSpace(game)-reserve.space);
 const balance=game.money-reserve.cost;
 let max=Math.min(1000,mode==='sell'?game.cargo[id]?.qty||0:Math.min(room,stock));
 let why='';
 if(!max)why=mode==='sell'?'판매할 화물이 없어요.':stock<=0?'남은 재고가 없어요.':reserve.space?'보급 자리를 남기면 빈칸이 없어요.':'적재 공간이 부족해요.';
 else if(mode==='buy'){
   try{
     let lo=0,hi=max;
     while(lo<hi){
       const mid=Math.ceil((lo+hi)/2);
       if(quote(mid).total<=balance)lo=mid;else hi=mid-1;
     }
     max=lo;
     if(!max)why=reserve.cost?'보급비를 남기면 두카트가 부족해요.':'세금 포함 구매 금액이 부족해요.';
   }catch(error){why=error.message;max=0;}
 }
 return {max,reserve,why};
}
export function quantityPad(max,attr){
 return quantityOptions(max).map(({n,label})=>'<button type="button" data-'+attr+'="'+n+'">'+label+'</button>').join('');
}
export function marketForm(game,mode){
 const target=Math.min(Math.floor(ship(game).supply),autoSupplyDays(game.autoSupplyTarget)||10);
 return '<div class="cargo-selector"><label for="market-qty">거래 수량 <small id="qty-limit"></small></label>'+
   '<div class="quantity-step"><button type="button" data-adjust="-1" aria-label="한 상자 빼기">−</button><input id="market-qty" type="number" min="1" step="1" inputmode="numeric"><button type="button" data-adjust="1" aria-label="한 상자 추가">＋</button></div>'+
   '<div class="dialog-actions trade-quantity-options"></div>'+
   (mode==='buy'?'<div class="reserve-tools"><label><input type="checkbox" id="qty-protect"> 보급 자리·비용 남기기</label><label><input id="qty-days" type="number" min="1" max="'+Math.floor(ship(game).supply)+'" value="'+target+'" inputmode="numeric" aria-label="남겨 둘 보급 일수">일</label></div><small id="qty-reserve"></small>':'')+
   '<div id="market-quote" aria-live="polite"></div><button id="market-confirm" data-trade-mode="'+mode+'" class="primary-button" disabled>거래 확인</button><p id="business-result" role="status">견적은 5초 동안 유효해요. 변경 시 다시 확인합니다.</p></div>';
}
export function bindMarket(root,{game,order,stock,quote,body,submit}){
 const find=selector=>root.querySelector(selector),input=find('#market-qty'),pad=find('.trade-quantity-options'),confirm=find('#market-confirm'),reserve=find('#qty-protect'),days=find('#qty-days');
 const buying=order.mode==='buy',verb=buying?'구매':'판매';
 let current=null,limit=0,processing=false;
 if(reserve){
   reserve.checked=!!order.protect;
   if(order.days!=null)days.value=order.days;
   days.disabled=!reserve.checked;
   reserve.onchange=()=>{days.disabled=!reserve.checked;updateBounds();};
   days.oninput=()=>updateBounds();
 }
 function updateBounds(first=false){
   order.protect=!!reserve?.checked;
   order.days=days?.value;
   const invalid=order.protect&&(!Number.isInteger(+days.value)||+days.value<1||+days.value>Number(days.max));
   const bounds=tradeLimit(game,order.mode,order.id,stock,quote,order.protect?+order.days:0);
   limit=invalid?0:bounds.max;
   const reason=invalid?'보급 일수를 1~'+days.max+' 사이 정수로 입력하세요.':bounds.why;
   if(reserve)find('#qty-reserve').textContent=order.protect&&!invalid?'추가 보급용 '+bounds.reserve.space+'칸 · '+fmt(bounds.reserve.cost)+' D 확보 · 실제 보급은 따로 해주세요.':'';
   input.max=limit;input.disabled=!limit;
   if(first)input.value=order.qty;
   find('#qty-limit').textContent=reason||'최대 '+fmt(limit)+'상자';
   pad.innerHTML=quantityPad(limit,'market-qty');
   update();
 }
 function update(){
   if(processing)return;
   const qty=input.valueAsNumber;
   current=null;
   const panel=find('#market-quote');
   panel.textContent=limit?'1~'+fmt(limit)+' 사이 정수를 입력하세요.':'';
   find('[data-adjust="-1"]').disabled=!limit||!(qty>1);
   find('[data-adjust="1"]').disabled=!limit||qty>=limit;
   confirm.disabled=true;confirm.textContent=verb+' 확정';
   if(!Number.isInteger(qty)||qty<1||qty>limit)return;
   try{
     order.qty=qty;
     const q=quote(qty);
     const money=game.money+(buying?-q.total:q.total);
     const slots=usedSpace(game)+(buying?qty:-qty);
     panel.innerHTML=body(q)+'<div class="trade-after">거래 후 '+fmt(money)+' D · 적재 '+fmt(slots)+' / '+fmt(capacity(game))+'칸<br>빈칸 '+fmt(capacity(game)-slots)+' · 현재 보급 '+game.food.toFixed(1)+'일분</div>';
     confirm.textContent=fmt(qty)+'상자 '+verb+' · '+fmt(q.total)+' D '+(buying?'지불':'수령');
     current=q;
     confirm.disabled=false;
   }catch(error){panel.textContent=error.message;}
 }
 input.oninput=input.onchange=update;
 root.querySelectorAll('[data-adjust]').forEach(b=>b.onclick=()=>{input.value=Math.min(limit,Math.max(1,(Math.floor(input.valueAsNumber)||0)+Number(b.dataset.adjust)));update();});
 pad.onclick=event=>{const key=event.target.closest('[data-market-qty]');if(key){input.value=key.dataset.marketQty;update();}};
 confirm.onclick=async()=>{
   if(processing||!current||input.valueAsNumber!==order.qty)return;
   processing=true;
   for(const node of root.querySelectorAll('button,input'))node.disabled=true;
   confirm.textContent='거래 확인 중…';
   await submit(current,order.qty,confirm);
 };
 updateBounds(true);
}
