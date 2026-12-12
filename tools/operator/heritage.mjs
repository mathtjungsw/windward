// Content curation runs locally. No search term or image is written to the game.
const met='https://collectionapi.metmuseum.org/public/collection/v1/';
const european='https://api.europeana.eu/record/v2/';
const entries=new Map();
const text=v=>String(Array.isArray(v)?v[0]||'':v||'').replace(/<[^>]*>/g,'').replace(/\s+/g,' ').trim().slice(0,300);
const url=u=>/^https?:\/\//i.test(text(u))?text(u):null;
async function retrieve(path,eu=false){
 const key=String(path),hit=entries.get(key);
 if(hit?.expires>Date.now())return hit.result;
 const result=(async()=>{
  if(eu&&!process.env.EUROPEANA_API_KEY)throw Error('Europeana 키가 설정되지 않았어요. 키 없이 Met 자료를 검색할 수 있어요.');
  const r=await fetch(path,{signal:AbortSignal.timeout(20000),headers:eu?{'X-Api-Key':process.env.EUROPEANA_API_KEY}:{}});
  if(!r.ok)throw Error(r.status===429?'자료 요청 한도에 도달했습니다. 잠시 후 다시 시도하세요.':'자료 제공 기관 응답 '+r.status);
  return r.json();
 })();
 if(entries.size>=120)entries.delete(entries.keys().next().value);
 entries.set(key,{result,expires:Date.now()+1800000});
 try{return await result}catch(e){entries.delete(key);throw e}
}
export function metCard(row){
 const image=url(row.primaryImageSmall||row.primaryImage);
 return {provider:'met',id:String(row.objectID),institution:'The Metropolitan Museum of Art',title:text(row.title),
  author:text(row.artistDisplayName),date:text(row.objectDate),region:text(row.culture||row.country||row.geographyType),
  source:url(row.objectURL),access:row.isPublicDomain?'Public domain':'권리 검토 필요',image:row.isPublicDomain?image:null,
  decision:row.isPublicDomain&&image&&row.objectURL?'원문 대조 후 채택 검토':'이미지 보류',credit:text(row.creditLine)};
}
export function euCard(item){
 return {provider:'europeana',id:text(item.id||item.about),institution:text(item.dataProvider||item.provider),title:text(item.title||item.dcTitle),
  author:text(item.dcCreator),date:text(item.year||item.dcDate),region:text(item.country),access:text(item.rights)||'권리 미확인',
  source:url(item.guid)||'https://www.europeana.eu/item'+text(item.id||item.about),decision:'소장처 원문과 개별 이미지 권리 대조 전 보류'};
}
export async function record({provider,id}){
 if(provider==='met'&&/^[0-9]{1,10}$/.test(id))return metCard(await retrieve(met+'objects/'+id));
 if(provider!=='europeana'||!/^\/[\w-]+\/[\w.-]+$/.test(id)||id.includes('..'))throw Error('자료 번호를 확인하세요.');
 const r=await retrieve(european+id.slice(1)+'.json',true);
 const obj=r.object||{},orig=obj.proxies?.find(p=>!p.europeanaProxy)||{},ag=obj.aggregations?.[0]||{};
 const extract=value=>value&&typeof value==='object'&&!Array.isArray(value)?Object.values(value).flat():value;
 return {...euCard({id,title:extract(orig.dcTitle),dcCreator:extract(orig.dcCreator),dcDate:extract(orig.dcDate),dataProvider:extract(ag.edmDataProvider),rights:extract(ag.edmRights)}),original:url(ag.edmIsShownAt)};
}
export async function search({provider,query,page=1,startYear,endYear,region,type}){
 if(startYear!=null&&endYear!=null&&startYear>endYear)throw Error('연대 범위를 확인하세요.');
 const start=(page-1)*10;
 if(provider==='europeana'){
  const u=new URL('search.json',european);
  u.searchParams.set('query',[query,region,type].filter(Boolean).join(' '));
  if(startYear!=null||endYear!=null)u.searchParams.set('qf','YEAR:['+(startYear??'*')+' TO '+(endYear??'*')+']');
  u.searchParams.set('rows','10');u.searchParams.set('start',String(start+1));u.searchParams.set('profile','rich');
  const r=await retrieve(u,true);
  return {total:r.totalResults,page,items:[...new Map((r.items||[]).map(t=>[t.id,euCard(t)])).values()]};
 }
 const u=new URL('search',met);u.searchParams.set('q',[query,type].filter(Boolean).join(' '));
 if(region)u.searchParams.set('geoLocation',region);
 if(startYear!=null||endYear!=null){u.searchParams.set('dateBegin',String(startYear??-5000));u.searchParams.set('dateEnd',String(endYear??new Date().getUTCFullYear()));}
 const ids=[...new Set((await retrieve(u)).objectIDs||[])],items=[];
 for(let i=start;i<Math.min(start+10,ids.length);i+=2){
  const rows=await Promise.allSettled(ids.slice(i,i+2).map(id=>record({id:String(id),provider:'met'})));
  if(rows.some(r=>r.status==='rejected'&&r.reason.message.includes('한도')))throw Error('요청 한도에 도달했습니다. 잠시 후 이어서 검색하세요.');
  for(const r of rows)items.push(r.status==='fulfilled'?r.value:{decision:'기관 응답 확인 필요'});
 }
 return {total:ids.length,page,items};
}
