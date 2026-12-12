import test from 'node:test';
import assert from 'node:assert/strict';
import {Window} from 'happy-dom';
import {initialState,usedSpace} from '../dist/engine.js';
import {ACTIVE_PORT_BY_ID,PORT_BY_ID} from '../dist/data.js';
import {ITEM_BY_ID} from '../dist/rumor-catalog.js';
import {fleetCapacity,ship} from '../dist/ship-rules.js';
import {normalizeRumorProgress,performContractAction} from '../dist/rumor-progress.js';
import {bindMarket,marketForm,tradeLimit,tradeReserve,quantityOptions} from '../dist/trade-selector34.js';
import {quickKeys,applyQuickKeys,createViewTrail} from '../dist/navigation34.js';
import {equipmentComparison,comparisonMarkup} from '../dist/compare34.js';
import {createQualityMonitor,createTrail,litCellColor} from '../dist/chart-detail34.js';
import {groupedRows} from '../dist/finished34.js';
import {createPublicationStatus,visitSummary,noticeKey} from '../dist/status34.js';
import {findMenus} from '../dist/menu-finder.js';

test('quantities de-duplicate maximum, half and presets and reject invalid counts',()=>{
 assert.deepEqual(quantityOptions(0),[]);
 assert.deepEqual(quantityOptions(1),[{n:1,label:'최대 1'}]);
 assert.deepEqual(quantityOptions(5).map(x=>x.label),['1','절반 2','최대 5']);
 for(const max of [2,10,50,100,999,1000]){
   const values=quantityOptions(max).map(x=>x.n);
   assert.equal(values.at(-1),max);assert.equal(values.length,new Set(values).size);
   assert.ok(values.every(x=>x>0&&x<=max));
 }
});

test('limits include tax, reserve slots, food cost, availability and actual cargo',()=>{
 const s=initialState();s.food=0;s.money=139;
 const quote=n=>({total:n*20+Math.ceil(n*2.5)});
 assert.equal(tradeLimit(s,'buy','wine',Infinity,quote).max,6);
 s.money=134;assert.equal(tradeLimit(s,'buy','wine',Infinity,quote).max,5);
 assert.equal(tradeLimit(s,'buy','wine',2,quote).max,2);
 const reserve=tradeReserve(s,10);assert.equal(reserve.space,5);assert.ok(reserve.cost>0);
 const left=tradeLimit(s,'buy','wine',Infinity,quote,10);
 assert.equal(left.max,Math.min(fleetCapacity(s)-usedSpace(s)-reserve.space,Math.floor((134-reserve.cost)/22.5)));
 assert.equal(s.food,0);assert.equal(s.money,134);
 s.cargo.wine={qty:1001,cost:6000};assert.equal(tradeLimit(s,'sell','wine',0,quote).max,1000);
 assert.equal(tradeLimit(s,'sell','silk',0,quote).max,0);
});

test('market requires valid numbers, keeps invalid manual input and commits a quote once',async()=>{
 const win=new Window(),root=win.document.body,game=initialState(),order={mode:'buy',id:'wine',qty:1};
 let results=[];root.innerHTML=marketForm(game,'buy');
 bindMarket(root,{game,order,stock:10,quote:n=>({total:n*25}),body:()=>'',submit:q=>results.push(q)});
 const input=root.querySelector('#market-qty'),confirm=root.querySelector('#market-confirm');
 for(const value of ['','0','1.5','-1','1001']){
   input.value=value;input.dispatchEvent(new win.Event('input'));assert.equal(confirm.disabled,true,value);
 }
 input.value='5';input.dispatchEvent(new win.Event('input'));assert.equal(confirm.disabled,false);
 confirm.click();confirm.click();await Promise.resolve();
 assert.deepEqual(results,[{total:125}]);
 await win.happyDOM.close();
});

test('field actions win over docked ship, stop wins over transient town, held touch cannot become a new action',async()=>{
 const s=initialState();
 assert.deepEqual(quickKeys(s,{}),['depart','trade','tavern']);
 s.inland={field:{town:'rome'}};assert.deepEqual(quickKeys(s,{}),['move','townTrade','townTavern']);
 assert.equal(quickKeys(s,{onRoad:true})[0],'stop');
 delete s.inland.field.town;assert.equal(quickKeys(s,{landing:true})[1],'board');
 delete s.inland;s.voyage={};assert.equal(quickKeys(s,{paused:true})[0],'resume');
 const win=new Window(),b=win.document.createElement('button'),actions=[];
 const draw=key=>applyQuickKeys([b],[key],{},id=>actions.push(id));draw('stop');b.onpointerdown();draw('depart');
 b.onclick({detail:1});assert.deepEqual(actions,[]);b.onclick({detail:0});assert.deepEqual(actions,['depart']);
 await win.happyDOM.close();
});

test('a nested help panel returns to the same open list with search input and event listeners',async()=>{
 const win=new Window(),root=win.document.body;
 root.innerHTML='<dialog><h2 id="modal-title"></h2><p id="modal-eyebrow"></p><div id="modal-content"></div></dialog><dialog></dialog>';
 const [modal,sheet]=root.querySelectorAll('dialog'),content=root.querySelector('#modal-content');
 const trail=createViewTrail({modal,sheet,identity:()=>1,blocked:()=>false,reopenSheet:()=>{}});
 trail.show('소문노트');modal.showModal();root.querySelector('#modal-title').textContent='소문노트';
 content.innerHTML='<div class="rumor-note-list"><details open><summary>기록</summary><input value="항구"><button></button></details></div>';
 const button=content.querySelector('button');let count=0;button.onclick=()=>count++;
 trail.show('카드');content.innerHTML='설명';root.querySelector('#modal-title').textContent='카드';trail.back();
 assert.equal(content.querySelector('input').value,'항구');assert.ok(content.querySelector('details').open);button.click();assert.equal(count,1);
 trail.back();assert.equal(modal.open,false);await win.happyDOM.close();
});

test('equipment preview on a copied state matches real ship, career and capacity math and prevents overflow',()=>{
 const game=initialState();game.rumorProgress=normalizeRumorProgress(game);game.career34={id:'merchant'};
 const p=game.rumorProgress;p.items={I001:1,I023:1};p.acquiredItems=['I001','I023'];
 const snapshot=structuredClone(game);
 const sails=equipmentComparison(game,ITEM_BY_ID.I001),rack=equipmentComparison(game,ITEM_BY_ID.I023);
 assert.equal(sails.error,'');assert.equal(rack.error,'');assert.deepEqual(game,snapshot);
 assert.match(comparisonMarkup(rack,'선반'),/실제 빈칸/);
 assert.equal(rack.rows.find(x=>x.label==='일반 상품 구매 할인').after,1);
 performContractAction(game,'I001','equip');assert.equal(sails.rows.find(x=>x.label==='선단 해상 속도').after,ship(game).speed);
 performContractAction(game,'I023','equip');assert.equal(rack.rows.find(x=>x.label==='총 적재량').after,fleetCapacity(game));
 game.cargo.wine={qty:fleetCapacity(game)-usedSpace(game),cost:0};
 assert.match(equipmentComparison(game,ITEM_BY_ID.I023).error,/적재 공간/);
});

test('completed rows collapse only in all, and every role has one searchable destination',()=>{
 const rows=[{done:true,label:'A'},{done:false,label:'B'}],render=f=>groupedRows(rows,f,x=>x.done,x=>x.label);
 assert.equal(render('pending'),'B');assert.equal(render('complete'),'A');assert.match(render('all'),/^B<details[^>]*><summary>완료 1건/);
 assert.equal(findMenus('미니맵')[0][0],'globe');
 for(const [q,id] of [['내 직업','career'],['개인 무역 계약','contracts'],['교역로 설계','routes']])assert.equal(findMenus(q)[0][0],id);
});

test('rank and album confirmations ignore previous revisions and other accounts; visits count active ports once',()=>{
 const s=createPublicationStatus();s.changed('A','save',10,'저장 완료',101);s.changed('A','rank',10,'반영 완료',101);
 s.changed('A','save',11,'저장 완료',120);s.changed('A','rank',10,'반영 완료',125);
 assert.equal(s.read('A').rank.state,'대기 중');assert.equal(s.read('A').rank.at,101);
 s.changed('B','save',1,'저장 완료',201);s.changed('A','rank',11,'반영 완료',210);
 assert.deepEqual(s.read('A'),{});assert.equal(s.read('B').rank.at,undefined);
 const old=Object.keys(PORT_BY_ID).find(id=>!ACTIVE_PORT_BY_ID[id]);
 const summary=visitSummary(['lisbon','lisbon',old,'unknown']);
 assert.equal(summary.current,1);assert.equal(summary.past,1);
 assert.equal(noticeKey('보급 2.4일분이 필요해요.','error'),noticeKey('보급 3.4일분이 필요해요.','error'));
 assert.notEqual(noticeKey('거래 200 D'),noticeKey('거래 201 D'));
});

test('quality changes after two 3s intervals below 25fps, hidden time cannot trigger fallback, trail is capped and breaks on jumps',()=>{
 const events=[],quality=createQualityMonitor(step=>events.push(step));
 for(let i=0;i<=3000;i+=50)quality.sample(i);
 quality.sample(3500,false);quality.sample(6000);
 assert.deepEqual(events,[]);
 for(let i=6050;i<=18000;i+=50)quality.sample(i);
 assert.deepEqual(events,[1,2]);
 const layer={setAttribute(k,v){this[k]=v;},removeAttribute(k){delete this[k];}},trail=createTrail(layer,p=>p);
 for(let i=0;i<25;i++)trail.sample(165*i,'sea',[i,i]);
 assert.equal(layer.points.split(' ').length,20);
 trail.sample(4400,'sea',[1500,200]);assert.equal(layer.points,undefined);
 trail.sample(4600,'land',[1501,200]);assert.equal(layer.points,undefined);
 const terrain={kind:()=>1,geo:()=>[31,28]};
 assert.notEqual(litCellColor(0,4,2,terrain,false),litCellColor(0,4,2,terrain,true));
});
