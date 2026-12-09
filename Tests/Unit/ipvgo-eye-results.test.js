import test from 'node:test';
import assert from 'node:assert/strict';
import {protectedEye,chooseMove,validBoard,goCounterSnapshot,goCounterDelta} from '../../Manager/IPvGO/ipvgo-manager.js';
const valid=b=>b.map(r=>[...r].map(v=>v==='.'));
test('conservative eye preservation avoids filling two eyes of a single friendly group',()=>{
 const b=['XXXXX','X.XXX','XXXXX','XXX.X','XXXXX'];
 assert.equal(protectedEye(b,1,1),true);assert.equal(protectedEye(b,3,3),true);
 assert.equal(chooseMove(b,valid(b)),null);
});
test('eye heuristic does not classify disconnected or uncertain chains as protected',()=>{
 const b=['.X.','X.X','.X.'];
 assert.equal(protectedEye(b,1,1),false);
 const capture=['.X.','XO.','.X.'];
 assert.deepEqual([chooseMove(capture,valid(capture)).x,chooseMove(capture,valid(capture)).y],[1,2]);
});
test('board/mask validation distinguishes malformed data from no available move',()=>{
 const b=['...','...','...'];
 assert.equal(validBoard(b,valid(b)),true);
 assert.equal(validBoard(b,[[true]]),false);
 assert.equal(validBoard(['.Z','..'],[[true,true],[true,true]]),false);
 assert.equal(chooseMove(b,[[true]]),null);
});
test('observed result counters measure actual completed matches not new boards',()=>{
 const a=goCounterSnapshot({Netburners:{wins:2,losses:1}}),b=goCounterSnapshot({Netburners:{wins:4,losses:2},Tetrads:{wins:1,losses:0}});
 assert.deepEqual(goCounterDelta(a,b),{wins:3,losses:1,completed:4,winRate:.75,rows:[{opponent:'Netburners',wins:2,losses:1},{opponent:'Tetrads',wins:1,losses:0}]});
 assert.equal(goCounterDelta(a,a).winRate,null);
 assert.equal(goCounterDelta(b,a),null);assert.equal(goCounterDelta(a,null),null);
 assert.equal(goCounterSnapshot({Netburners:{wins:NaN,losses:1}}),null);
});
