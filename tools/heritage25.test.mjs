import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {initialState,Navigator,ship} from '../dist/engine.js';
import {PORT_BY_ID,GOODS} from '../dist/data.js';
import {init,exchange,track,week,arrive} from '../dist/legacy20.js';
import {moveLots,badges,books,pair,missions,migration25,settle25,publicCard} from '../dist/heritage.js';
import {DISCOVERIES} from '../dist/discoveries-catalog.js';
import {OFFICERS} from '../dist/rumor-catalog.js';
import {INLAND_CITIES} from '../dist/inland.js';
const t=Date.UTC(2026,11,18);
test('ship warehouse origins survive partial sale and reload',()=>{
 const g=initialState();g.inland={warehouses:{a:{}}};const c=g.inland.warehouses.a;
 exchange(g,'lisbon','wine',120,'buy',6000,{qty:0},t);g.cargo.wine={qty:120,cost:6000};
 moveLots(g,g.cargo,c,'wine',30);c.wine={qty:30,cost:1500};delete g.cargo.wine;
 exchange(g,'porto','wine',90,'sell',6000,{qty:90,cost:4500},t);
 const copy=structuredClone(g);moveLots(copy,copy.inland.warehouses.a,copy.cargo,'wine',10);
 exchange(copy,'porto','wine',10,'sell',800,{qty:10,cost:500},t);
 assert.equal(copy.legacy20.goods.wine[0],100);assert.deepEqual(copy.legacy20.warehouseLots.a.wine,[['lisbon',20]]);
});
test('two directions require crossings not static proximity, rescue bypass excluded',()=>{
 for(const dir of [-1,1]){
 const g=initialState(),s=init(g);s.challenge={path:[],id:2,start:0};
 track(g,[-30,20],[-30,21]);assert.equal(s.challenge.path.length,0);
 for(const x of dir===1?[68,170,-30]:[-30,170,68])track(g,[x-dir,0],[x+dir,0]);
 arrive(g,'lisbon',t);assert.ok(s.challenge.returned);
 }
});
test('all medals, stories, ports, artwork, six sets',()=>{
 assert.equal(new Set(badges().map(x=>x.id)).size,200);
 assert.equal(OFFICERS.length,50);
 for(const o of OFFICERS){assert.ok(PORT_BY_ID[o.port]);assert.ok(GOODS[o.challenge?.cargo||'timber'])}
 for(const [,p,k,a,b] of books){assert.ok(PORT_BY_ID[p]&&INLAND_CITIES[k]);for(const id of [a,b])assert.ok(DISCOVERIES.find(x=>x.id===id))}
 for(const id of missions.flat())assert.ok(GOODS[id]);
 assert.equal(fs.readdirSync('dist/assets/atlas25/coins').length,72);
 for(const f of ['civil','cuisine','garden','ships','captains','admirals','gear'])assert.ok(fs.statSync('dist/assets/atlas25/'+f+'.webp').size);
});
test('private gallery filters, migration and inactive branch effects',()=>{
 const g=initialState(),s=init(g);delete s.v25;s.eras[3]=['wine'];migration25(g);migration25(g);assert.equal(s.oldEra[3],1);
 s.garden=['유럽 닻'];s.featured=[1,2,3,4];assert.deepEqual(publicCard(s).garden,[]);assert.equal(publicCard(s).badges.length,0);
 g.rumorProgress={active:'O001',officers:['O001','O002']};s.managers.lisbon='O002';assert.ok(pair(g,'lisbon').buy);g.port=null;assert.deepEqual(pair(g,'lisbon'),{});
});
test('weekly ties settle once and expire',async()=>{
 const g=initialState();let reads=0;const a={ready:true,uid:'a',sdk:{ref:()=>0,get:async()=>{reads++;return {val:()=>({a:{score:3},b:{score:3}})}}}};
 await settle25(a,g,t);await settle25(a,g,t);assert.equal(reads,2);assert.deepEqual(Object.values(g.legacy20.champion),[week(t),week(t)]);
});
test('base fleet route durations, 3 samples each direction',()=>{
 const json=f=>JSON.parse(fs.readFileSync('dist/assets/'+f+'.json'));
 const nav=new Navigator(json('navigation'),json('rivers')),g=initialState();g.shipTier=g.fleetShips[0].tier=19;
 const stops=['lisbon','cape','perth','sydney','papeete','valparaiso','ushuaia','recife','lisbon'];
 for(let i=0;i<2;i++){
 const sample=[];for(let j=0;j<3;j++){
 let total=0;for(let k=1;k<stops.length;k++){
 const point=id=>[PORT_BY_ID[id].lon,PORT_BY_ID[id].lat];const r=nav.route(point(stops[k-1]),point(stops[k]));assert.ok(r);total+=r.total;
 }
 sample.push(Math.ceil(total/ship(g).speed))}
 console.log('standard sailing days',sample);stops.reverse();
 }
});

import {donationLimit,validDonation} from '../dist/restoration.js';
test('restoration accepts full cargo up to remaining need and rejects malformed quantities',()=>{
 for(const q of [1,49,50,51,500,1500,2000]){
  assert.equal(donationLimit(2000,2000-q,2000),q);
  assert.ok(validDonation(String(q),q));
  assert.ok(!validDonation(String(q+1),q));
 }
 assert.equal(donationLimit(1200,1200,1500),300);
 assert.equal(donationLimit(0,0,500),0);
 assert.equal(donationLimit(500,500,500),0);
 for(const q of ['','0','-1','1.1','1e2',' 5','1a'])assert.ok(!validDonation(q,2000));
});
