import test from 'node:test';
import assert from 'node:assert/strict';
import {chooseMove,goTimingSummary} from '../../Manager/IPvGO/ipvgo-manager.js';
import {checkpointPaper} from '../../Manager/Stock/stock-manager.js';

test('both explicit IPvGO strategies preserve legality; unknown strategy rejected',()=>{
 const board=['.....','.....','.....','.....','.....'],valid=board.map((r,x)=>Array.from(r,(_,y)=>x===2&&y===3));
 for(const strategy of ['baseline','reply']){const move=chooseMove(board,valid,strategy);assert.deepEqual([move.x,move.y],[2,3]);}
 assert.equal(chooseMove(board,valid,'unknown'),null);
 assert.deepEqual(chooseMove(board,valid),chooseMove(board,valid,'reply'));
});
test('selection timing reports only observed samples and rejects invalid data',()=>{
 assert.deepEqual(goTimingSummary([]),{count:0,mean:null,max:null});
 assert.deepEqual(goTimingSummary([0,3,6]),{count:3,mean:3,max:6});
 assert.equal(goTimingSummary([1,-1]),null);
 assert.equal(goTimingSummary([NaN]),null);
});
const state={cash:100,realized:0,trades:0,ticks:1,positions:{}},symbols=['ECP'];
test('paper checkpoint verifies previous snapshot and exact persisted result',async()=>{
 let raw='',writes=0;const ns={read:()=>raw,write:async(p,v)=>{raw=v;writes++;}};
 const saved=await checkpointPaper(ns,'paper.txt',state,symbols,'');
 assert.equal(saved,JSON.stringify(state));assert.equal(raw,saved);
 const next={...state,ticks:2};
 assert.equal(await checkpointPaper(ns,'paper.txt',next,symbols,saved),JSON.stringify(next));assert.equal(writes,2);
});
test('paper checkpoint rejects external edits, invalid state and failed persistence',async()=>{
 let raw='foreign',writes=0;const ns={read:()=>raw,write:async()=>{writes++;}};
 assert.equal(await checkpointPaper(ns,'paper.txt',state,symbols,''),null);assert.equal(writes,0);
 assert.equal(await checkpointPaper(ns,'paper.txt',{...state,cash:NaN},symbols,'foreign'),null);assert.equal(writes,0);
 assert.equal(await checkpointPaper(ns,'paper.txt',state,symbols,'foreign'),null);assert.equal(writes,1);assert.equal(raw,'foreign');
});
