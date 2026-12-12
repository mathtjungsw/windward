export const esc34=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const fmt34=n=>Math.round(n).toLocaleString('ko-KR');
export function date34(t){return new Date(t).toLocaleString('ko-KR',{timeZone:'Asia/Seoul',month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'});}
export function btn34(text,click,primary=false){
 const n=document.createElement('button');n.type='button';n.textContent=text;n.onclick=click;
 if(primary)n.className='primary-button';
 return n;
}
export function controls34(api){
 const style=document.createElement('style');
 style.textContent=`
 #modal-content .vv34{line-height:1.62;overflow-wrap:anywhere;font-size:15px}
 .vv34 .sheet34,.vv34 details{background:rgba(236,236,212,.34);border:1px solid #b5c5b7;border-radius:8px;padding:12px;margin:10px 0;min-width:0}
 .vv34 h3,.vv34 p{margin:6px 0}.vv34 summary{cursor:pointer;font-weight:600}
 .vv34 .act34,.vv34-links{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin:7px 0}
 .vv34 .act34 button,.vv34-links button,.vv34 button,.vv34 select,.vv34 input{min-height:42px;max-width:100%;min-width:0;white-space:normal;height:auto;padding:7px 10px;line-height:1.4;border:1px solid #91a99c;border-radius:6px;background:#f3f5e9;color:#24575c}
 .vv34 button.primary-button,.vv34-links button.primary-button{background:#24666d;color:white}
 .vv34 input[type=number]{width:6em}.vv34 input[type=checkbox]{min-height:auto;width:auto}
 .vv34 button:disabled{opacity:.6}.vv34 [role=status]{color:#904621;font-weight:600}
 .vv34 .sheet34 b{color:#76511d}.vv34 select{background:#fffdf6}
 .vv34 .tiles34{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,155px),1fr));gap:10px}
 .vv34 .tiles34>article{margin:0;text-align:center}.vv34 .tiles34 img,.vv34 .tiles34 svg{width:100%;height:132px;object-fit:contain;border-radius:5px}
 #pin-plan34{position:absolute;z-index:6;top:82px;left:14px;max-width:52%;text-overflow:ellipsis;white-space:nowrap;overflow:hidden;background:#fff9e7e8;color:#634712;border:1px solid #b49959;border-radius:8px;padding:6px 9px;font-size:13px}
 @media(max-width:850px){#pin-plan34{top:9px;left:10px;max-width:66%}.vv34 .act34 button{min-height:44px}}
 `;document.head.append(style);
 function view(title,subtitle,render,size='medium'){
  const actions=[];
  const b=(text,fn,primary=false,disabled=false)=>{
   const i=actions.push(fn)-1;
   return '<button type="button" data-vv34="'+i+'" '+(primary?'class="primary-button" ':'')+(disabled?'disabled':'')+'>'+esc34(text)+'</button>';
  };
  let root;
  const body=render(b,()=>root);
  api.modal(title,subtitle,'<section class="vv34">'+body+'<p role="status"></p></section>',size);
  root=document.querySelector('#modal-content .vv34');
  root.addEventListener('click',async e=>{
   const el=e.target.closest('[data-vv34]');if(!el||el.disabled||!root.contains(el))return;
   el.disabled=true;
   try{await actions[Number(el.dataset.vv34)](e,el);}
   catch(error){if(root.isConnected){root.querySelector('[role=status]').textContent=error.message;root.querySelector('[role=status]').scrollIntoView({block:'nearest'});}else api.toast(error.message,'error');}
   finally{el.disabled=false;}
  });
  return root;
 }
 return view;
}
