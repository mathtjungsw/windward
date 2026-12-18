import test from 'node:test';
import assert from 'node:assert/strict';
import {initialState,supplyCost} from '../dist/engine.js';
import {init,favor,day,week,exchange,arrive,tier,ledger,consume,track} from '../dist/legacy20.js';
import {parseState} from '../dist/save-game.js';
import {GOODS,PORTS} from '../dist/data.js';
import {DISCOVERIES} from '../dist/discoveries-catalog.js';
import {facilities20,market20} from '../dist/commerce.js';
const t=Date.UTC(2026,11,18);
test('legacy goods retain registration without manufactured volume; FIFO excludes unknown and local boxes',()=>{
 const g=initialState();g.rankProgress={tradedGoods:['salt']};const s=init(g);assert.deepEqual(s.goods.salt,[0,0]);
 exchange(g,'lisbon','wine',100,'buy',4800,{qty:20,cost:1000},t);
 exchange(g,'lisbon','wine',21,'sell',1000,{qty:120,cost:5800},t);
 exchange(g,'porto','wine',99,'sell',5100,{qty:99,cost:4800},t);
 assert.equal(s.goods.wine[0],99);assert.equal(tier(s.goods.wine),0);
 assert.equal(tier([100,1]),1);assert.equal(tier([20000,15]),3);assert.equal(tier([20000,31]),4);
});
test('KST daily cap, fractional sales and Monday reset',()=>{
 const g=initialState();const a=Date.UTC(2026,11,20,14,59,59,999);assert.equal(day(a+1),day(a)+1);assert.equal(week(a+1),week(a)+1);
 for(const n of [5,4,1])favor(g,'lisbon',a,'trade',n);
 const s=init(g);assert.equal(s.ports.lisbon[0],1);
 for(let k=0;k<5;k++)favor(g,'lisbon',a,'guild');
 assert.equal(s.ports.lisbon[0],30);arrive(g,'lisbon',a+1);arrive(g,'lisbon',a+1);assert.equal(s.ports.lisbon[0],35);
});
test('cargo consumption, restoration and saved collection state',()=>{
 const g=initialState();g.cargo.wine={qty:10,cost:500};consume(g,'wine',3);assert.deepEqual(g.cargo.wine,{qty:7,cost:350});assert.throws(()=>consume(g,'wine',8));
 const s=init(g);s.ports.lisbon=[150];s.challenge={id:5,path:[]};g.voyage={passages:[{}]};track(g,[0,0],[1,0]);assert.equal(s.challenge,undefined);g.voyage=null;
 assert.deepEqual(parseState(JSON.stringify(g),initialState).legacy20,s);
});
test('bounded ledger and collection storage budget',()=>{
 const g=initialState(),s=init(g);
 for(let k=0;k<500;k++)ledger(g,t+k*86400000,'매도',100);assert.equal(Object.keys(s.days).length,35);assert.equal(Object.keys(s.months).length,12);
 for(const id of Object.keys(GOODS))s.goods[id]=[25000,63];
 for(const d of DISCOVERIES){s.study[d.id]=5;s.log['연구 · '+d.name]=[t,5000]}
 for(const p of PORTS){s.invest[p.id]=[1e8,1e8,1e8];s.ports[p.id]=[700,20805,30,1,100,50000]}
 const size=JSON.stringify(g).length;console.log('collection fixture chars',size);assert.ok(size<100000);
});
test('three default facilities and unlocked extra trade item',()=>{
 const c={build20:{market:1,bank:2,yard:3,light:4}};
 assert.equal(Object.keys(facilities20(c,'lisbon')).length,3);
 assert.equal(market20(PORTS[0],t,c).length,market20(PORTS[0],t,{}).length+1);
});
