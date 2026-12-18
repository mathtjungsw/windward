import assert from 'node:assert/strict';
import fs from 'node:fs';
import {week,day} from '../dist/legacy20.js';
const ns='demo-windward20',t=Date.now(),round=Math.floor((day(t)-20805)/14),id=round%7;
const enc=o=>Buffer.from(JSON.stringify(o)).toString('base64url');
async function put(path,body,uid){
 const at=Math.floor(t/1000),token=uid?enc({alg:'none',typ:'JWT'})+'.'+enc({aud:ns,iss:'https://securetoken.google.com/'+ns,sub:uid,user_id:uid,iat:at,exp:at+3600,firebase:{sign_in_provider:'google.com',identities:{}}})+'.':'';
 const r=await fetch('http://127.0.0.1:9000/'+path+'.json?ns='+ns+(uid?'&auth='+token:''),{method:'PUT',headers:uid?{}:{Authorization:'Bearer owner'},body:JSON.stringify(body)});if(r.status===400)console.log((await r.text()).slice(0,300));return r.status;
}
assert.equal(await put('.settings/rules',JSON.parse(fs.readFileSync(process.argv[2]||'firebase.database.rules.json'))),200);
assert.equal(await put('gameV2',{accounts:{a:{name:'a'},b:{name:'b'}}}),200);
const path='gameV2/real/restoration20/'+id;
const statuses=await Promise.all(['a','b'].map(by=>put(path,{round,by,people:{[by]:true},cash:50000,rev:1},by)));
console.log(statuses);assert.deepEqual(statuses.sort(),[200,401]);
const race='gameV2/real/race20/'+week(t)+'/1/a';
assert.equal(await put(race,{name:'a',score:10},'a'),200);
assert.equal(await put(race,{name:'a',score:20},'b'),401);
console.log('PASS shared race and restoration');
