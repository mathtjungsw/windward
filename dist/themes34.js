import {DISCOVERIES,DISCOVERY_BY_ID} from './discoveries-catalog.js?v=2026.12.13-voyage';
import {OFFICERS,ITEMS} from './rumor-catalog.js?v=2026.12.13-voyage';
import {HISTORICAL_BY_ID} from './historical-ships.js?v=2026.12.13-voyage';
import {fleetShips,storedShips} from './ship-rules.js?v=2026.12.13-voyage';
import {activeTitle} from './title-effects.js?v=2026.12.13-voyage';

export const THEMES34=[
 ['ancient','고대 문명의 흔적','고대 기록가 칭호','ruin-carthage relic-amphora ruin-butrint relic-seal'],
 ['wonder','세계의 불가사의','불가사의 기념 해도','ruin-rapanui ruin-nanmadol ruin-mahabalipuram era-goreme'],
 ['cities','사라진 왕국','왕국 문장 장식','ruin-kilwa ruin-carthage ruin-nanmadol ruin-butrint'],
 ['book','역사 서적','고문헌 수집가 칭호','book-nanjung book-rihla book-marco-polo book-hunminjeongeum book-florentine book-gutenberg'],
 ['nature','자연경관','자연경관 깃발','nature-jeju-lava nature-giants-causeway era-geiranger-fjord era-nile-delta'],
 ['treasure','전설의 보물','보물함 장식','treasure-azores treasure-gulf treasure-malacca treasure-atacama treasure-socotra field-95657'],
 ['animal','희귀 동물','동물 도감 표장','animal-seal-med animal-hector animal-iguana animal-dugong animal-otter'],
 ['science','과학 발전','관측 기구 장식','book-elements book-fabrica book-revolutions book-sidereus relic-astrolabe'],
 ['mountain','주요 산맥과 고지대','산맥 기념 해도','era-kamchatka era-kilauea-shield era-canaima era-sete-cidades era-geiranger-fjord'],
 ['sea','바다와 인간의 역사','항해사 깃발','relic-compass relic-chart ruin-anse ruin-kilwa book-geographia']
].map(([id,name,reward,list])=>({id,name,reward,ids:list.split(' '),version:1}));
export function themeProgress34(g,theme){
 const ids=[...new Set(theme.ids.filter(x=>Object.hasOwn(DISCOVERY_BY_ID,x)))],missing=ids.filter(id=>!g.discoveries?.[id]);
 return {ids,missing,n:ids.length-missing.length,ready:ids.length>=4&&!missing.length,taken:!!g.themes34?.[theme.id]};
}
export function collectTheme34(g,id,now){
 const theme=THEMES34.find(t=>t.id===id);
 if(!theme)throw Error('주제를 확인하세요.');
 const {ready,taken}=themeProgress34(g,theme);
 if(taken||!ready)throw Error(taken?'이미 받은 전시 보상이에요.':'이 주제의 발견물을 모두 조사하세요.');
 (g.themes34??={})[id]={at:now,version:theme.version};return {message:theme.reward+' 획득 · 박물관에 전시할 수 있어요.'};
}
export const owns34=(game,id)=>!!game.rumorProgress?.acquiredItems?.includes(id)||game.rumorProgress?.items?.[id]>0;
export const shipKinds34=g=>[...new Set([...fleetShips(g),...storedShips(g)].map(v=>v.kind).filter(id=>id&&Object.hasOwn(HISTORICAL_BY_ID,id)))];
export function ownedPieces34(g){
 return [...DISCOVERIES.filter(d=>g.discoveries?.[d.id]).map(d=>'find-'+d.id),...OFFICERS.filter(o=>g.rumorProgress?.officers?.includes(o.id)).map(o=>'mate-'+o.id),
 ...ITEMS.filter(t=>owns34(g,t.id)).map(t=>'item-'+t.id),...shipKinds34(g).map(id=>'ship-'+id),
 ...THEMES34.filter(t=>g.themes34?.[t.id]).map(t=>'theme-'+t.id)];
}
export function piece34(key){
 if(typeof key!=='string')return null;
 const kind=key.split('-')[0],id=key.slice(kind.length+1);
 const row=kind==='find'?DISCOVERIES.find(d=>d.id===id):kind==='mate'?OFFICERS.find(o=>o.id===id):kind==='item'?ITEMS.find(i=>i.id===id):
  kind==='ship'&&Object.hasOwn(HISTORICAL_BY_ID,id)?HISTORICAL_BY_ID[id]:kind==='theme'?THEMES34.find(t=>t.id===id):null;
 if(row)return {kind,id,name:row.name,effect:kind==='find'?'난도 '+row.tier+' · 명성 '+row.fame:row.reward||row.effect||row.role||''};
 if(kind==='chart'&&/^\d{1,6}$/.test(id))return {kind,id,name:'공동 탐험 기념 해도',effect:'제'+id+'주 공동 탐험 참여'};
 const match=id.match(/^(\d{1,6})-([\w-]+)-(\d+)$/);
 if(kind==='hall'&&match)return {kind,id,name:'주간 명예의 전당',effect:'제'+match[1]+'주 · '+match[3]+'위'};
 return null;
}
export function cleanGallery34(g,values,authorized=[]){
 const pieces=values.pieces||[],bio=(values.bio||'').trim();
 if(!Array.isArray(pieces)||pieces.length>6||new Set(pieces).size!==pieces.length)throw Error('서로 다른 전시품을 최대 6개 선택하세요.');
 const owned=new Set(ownedPieces34(g));
 if(pieces.some(key=>!piece34(key)||!owned.has(key)&&!authorized.includes(key)))throw Error('내가 획득한 전시품만 선택할 수 있어요.');
 if(bio.length>80||/[<>\r\n]|https?:|www\./i.test(bio))throw Error('소개는 링크와 태그 없이 80자 이내로 입력하세요.');
 return {pieces:[...pieces],bio,visible:!!values.visible};
}
export function publicMuseum34(g,revision,stamp){
 const settings=g.museum34;
 const base={revision,updatedAt:stamp,visible:!!settings?.visible};
 if(!base.visible)return base;
 const owned=new Set(ownedPieces34(g));
 const pieces=(Array.isArray(settings.pieces)?settings.pieces:[]).filter(id=>owned.has(id)||(/^(chart|hall)-/.test(id)&&piece34(id))).slice(0,6);
 // Early saves used voyage-relative times. Never present those as a 1970 discovery.
 const date=d=>{
  const value=g.discoveries[d.id]?.foundAt;
  return Number.isSafeInteger(value)&&value>=Date.UTC(2026,0,1)?value:Infinity;
 };
 const found=DISCOVERIES.filter(d=>g.discoveries?.[d.id]);
 const first=Math.min(...found.map(date));
 const rare=found.sort((a,b)=>b.tier-a.tier||date(a)-date(b)||a.id.localeCompare(b.id))[0];
 const title=activeTitle(g),vessels=shipKinds34(g);
 const result={...base,count:found.length};
 if(Number.isFinite(first)&&first>0&&first<8e15)result.first=new Date(first+32400000).toISOString().slice(0,10);
 if(pieces.length)result.pieces=pieces;
 if(rare)result.rare=rare.id;
 if(title?.id)result.title=title.id;
 if(g.albumRewards?.flag)result.flag='album';
 if(vessels.length)result.ship=vessels.find(id=>pieces.includes('ship-'+id))||vessels[0];
 if(settings.bio)result.bio=settings.bio;
 return result;
}
