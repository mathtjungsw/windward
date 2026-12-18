import test from 'node:test';
import assert from 'node:assert/strict';
import {initialState} from '../dist/engine.js';
import {answer} from '../dist/navigator-help.js';
import {DISCOVERIES} from '../dist/discoveries-catalog.js';
test('navigator only shows map markers from the current captain',()=>{
 const g=initialState();
 for(const d of DISCOVERIES){
  assert.ok(!answer(d.name,g).actions.some(a=>a.point));
  g.discoveries[d.id]={foundAt:1};
  assert.deepEqual(answer(d.name,g).actions[0].point,d.point,d.name);
  delete g.discoveries[d.id];
 }
});
test('navigator routes questions without mutating the save',()=>{
 const g=initialState(),before=JSON.stringify(g);
 for(const [q,id] of Object.entries({'화물 어디서 팔아':'sale','정향 어디서 사':'atlas','내 수집 현황':'album','배가 느려':'ship','보급 며칠 남아':'supply','대포 공격':'guns','오늘 뭐 하지':'clues','부선장 추천':'officers','세금징수선':'taxCollector'}))assert.equal(answer(q,g).actions[0].id,id,q);
 assert.equal(JSON.stringify(g),before);
});
