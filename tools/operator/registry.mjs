import {PORTS as base,PORT_BY_ID} from '../../dist/data.js';
import {openPortVisitCount} from '../../dist/public-stats.js';
const standard=base.slice();
export function PORTS(registry,now=Date.now()){
 if(!registry||typeof registry!=='object')throw Error('개항 자료 확인 대기');
 const ports=new Map(standard.map(p=>[p.id,p]));
 for(const [id,p] of Object.entries(registry)){
  const port=Object.hasOwn(PORT_BY_ID,id)&&PORT_BY_ID[id];
  if(!port||!Number.isInteger(p?.level)||p.level<1)continue;
  if(port.depot&&(p.kind!=='depot'||!Number.isSafeInteger(p.opensAt)||p.opensAt>now))continue;
  ports.set(id,port);
 }
 return [...ports.values()];
}
export {openPortVisitCount};
