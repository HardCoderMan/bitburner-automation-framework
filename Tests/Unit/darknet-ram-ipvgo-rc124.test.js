import test from 'node:test';
import assert from 'node:assert/strict';
import {explore,explorerFits,EXPLORER} from '../../Worker/Darknet/explorer.js';
import {ownedPocket,chooseMove} from '../../Manager/IPvGO/ipvgo-manager.js';
const ready={isConnectedToCurrentServer:true,isOnline:true,hasSession:true};
test('Darknet admission uses actual free RAM and rejects invalid quotes',()=>{
 assert.equal(explorerFits(16,8,8),true);
 for(const values of [[16,9,8],[16,17,1],[16,-1,1],[16,0,0],[16,NaN,8]])assert.equal(explorerFits(...values),false);
});
test('managed exploration skips copy when RAM cannot fit',async()=>{
 let copies=0,launches=0;const notes=[];
 const ns={pid:1,getHostname:()=> 'home',getScriptRam:()=>8,getServerMaxRam:()=>16,getServerUsedRam:()=>10,dnet:{isDarknetServer:()=>false,probe:()=>['a'],getServerDetails:()=>ready},scp:async()=>{copies++;return true;},exec:()=>{launches++;return 2;}};
 await explore(ns,{depth:1,graph:new Set(['home'])},()=>{},()=>true,{note:(h,r)=>notes.push([h,r])});
 assert.equal(copies,0);assert.equal(launches,0);assert.deepEqual(notes,[['a','launch-failed']]);
});
test('managed exploration rechecks capacity and staged script RAM before exec',async()=>{
 for(const mismatch of [false,true]){
  let copied=false,launches=0;const notes=[];
  const ns={pid:1,getHostname:()=> 'home',getScriptRam:(p,h)=>h==='a'&&mismatch?9:8,getServerMaxRam:()=>16,getServerUsedRam:()=>copied&&!mismatch?12:0,dnet:{isDarknetServer:()=>false,probe:()=>['a'],getServerDetails:()=>ready},scp:async()=>{copied=true;return true;},fileExists:()=>false,exec:()=>{launches++;return 2;}};
  await explore(ns,{depth:1,graph:new Set(['home'])},()=>{},()=>true,{note:(h,r)=>notes.push([h,r])});
  assert.equal(copied,true);assert.equal(launches,0);assert.deepEqual(notes,[['a','launch-failed']]);
 }
});
const board=['.....','.XXX.','.X.X.','.X.X.','.XXX.'];
const mask=(b,points)=>b.map((r,x)=>Array.from(r,(_,y)=>points.some(([a,c])=>a===x&&c===y)));
test('IPvGO preserves small healthy friendly pockets instead of filling them',()=>{
 assert.equal(ownedPocket(board,2,2),true);assert.equal(ownedPocket(board,3,2),true);
 assert.equal(chooseMove(board,mask(board,[[2,2],[3,2]])),null);
 const move=chooseMove(board,mask(board,[[2,2],[0,0]]));assert.deepEqual([move.x,move.y],[0,0]);
});
test('IPvGO pocket heuristic rejects hostile, offline, weak or open regions',()=>{
 assert.equal(ownedPocket(['.....','.XXX.','.X.X.','.X.O.','.XXX.'],2,2),false);
 assert.equal(ownedPocket(['.....','.XXX.','.X.X.','.X.#.','.XXX.'],2,2),false);
 assert.equal(ownedPocket(['XXXXX','XXXXX','XX.XX','XX.XX','XXXXX'],2,2),false);
 assert.equal(ownedPocket(['.....','.....','.....','.....','.....'],2,2),false);
});
