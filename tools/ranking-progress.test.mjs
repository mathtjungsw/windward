import test from 'node:test';
import assert from 'node:assert/strict';
import {initialState,parseSavedGame} from '../dist/engine.js';
import {gameStats} from '../dist/public-stats.js';
import {recordTrade,recordPirateKill,recordBattleWin} from '../dist/rank-progress.js';
import {syncFleet} from '../dist/ship-rules.js';
import {RANK_METRICS,RANK_DEFINITIONS,formatRankScore} from '../dist/rank-metrics.js';
import {rankFleet} from '../dist/social-core.js';
import {ISLAND_PORT_IDS} from '../dist/island-ports.js';
test('new rank progress counts distinct goods and actual profit, preserving it through reconnect',()=>{const s=initialState();recordTrade(s,'wine','buy',0,1000);recordTrade(s,'wine','sell',150.9,2000);recordTrade(s,'wine','sell',80,3000);recordTrade(s,'silk','buy',0,4000);recordTrade(s,'silk','sell',-50,5000);const stats=gameStats(s);assert.equal(stats.tradedGoodCount,2);assert.equal(stats.bestTradeProfit,150);assert.equal(s.rankProgress.since,1000);assert.deepEqual(parseSavedGame(s).rankProgress,s.rankProgress);});
test('existing verified islands, collection and mixed fleet count without inventing historical kills or trade records',()=>{const s=initialState();s.visited=['lisbon','london','london','nagasaki','busan'];s.pirateFame=4000;syncFleet(s,[{id:'large',tier:16},{id:'raft',tier:0}],'large');const stats=gameStats(s);assert.equal(stats.islandPorts,2);assert.equal(stats.fleetGrowth,18);assert.equal(stats.pirateKills,0);assert.equal(stats.bestTradeProfit,0);assert.equal(stats.tradedGoodCount,0);assert.ok(ISLAND_PORT_IDS.has('london'));assert.equal(ISLAND_PORT_IDS.has('vancouver'),false);assert.equal(ISLAND_PORT_IDS.has('venice'),false);assert.ok(ISLAND_PORT_IDS.has('mombasa'));s.boughtLisbonWine=true;assert.equal(gameStats(s).tradedGoodCount,1,'existing wine purchase flag is positive evidence');});
test('duel wins and actual free-battle defeats are separate; timeouts and retreat are not sinkings',()=>{const s=initialState();recordPirateKill(s,1000);recordBattleWin(s,{winner:'me',loser:'them',mode:'duel',players:{them:{hp:60}}},'me',2000);recordBattleWin(s,{winner:'me',loser:'them',mode:'free',players:{them:{hp:60}}},'me',3000);recordBattleWin(s,{winner:'me',loser:'them',mode:'free',players:{them:{hp:0}}},'me',4000);recordBattleWin(s,{winner:'them',loser:'me',mode:'free',players:{me:{hp:0}}},'me',5000);assert.equal(s.rankProgress.pirateKills,1);assert.equal(s.rankProgress.duelWins,1);assert.equal(s.rankProgress.fleetDefeats,1);});
test('six groups expose twenty-two rankings with the proper units and ties, including independent port counters',()=>{assert.equal(RANK_METRICS.length,22);assert.equal(new Set(RANK_METRICS).size,22);assert.equal(new Set(RANK_DEFINITIONS.map(m=>m.group)).size,6);assert.equal(formatRankScore({pirateKills:2},'pirateKills'),'2척');assert.equal(formatRankScore({fleetGrowth:18},'fleetGrowth'),'18단계');const rows=rankFleet([{id:'a',name:'A',ownedPortCount:3},{id:'b',name:'B',ownedPortCount:3},{id:'c',name:'C',ownedPortCount:1}],'ownedPortCount');assert.deepEqual(rows.map(r=>r.rank),[1,1,3]);});
test('invalid new counters are rejected while original funds and progress remain unchanged',()=>{const s=initialState();recordPirateKill(s,1000);const before=structuredClone(s);assert.throws(()=>parseSavedGame({...s,rankProgress:{...s.rankProgress,pirateKills:-1}}));assert.throws(()=>parseSavedGame({...s,rankProgress:{...s.rankProgress,tradedGoods:['invented-item']}}));assert.deepEqual(s,before);assert.equal(parseSavedGame(s).money,2400);});

test('visit ranking excludes closed ports while keeping their saved visits',()=>{
 const game=initialState();
 game.visited=['lisbon','tangier','porto','lisbon'];
 assert.equal(gameStats(game).visited,2);
 assert.ok(parseSavedGame(game).visited.includes('tangier'));
});
