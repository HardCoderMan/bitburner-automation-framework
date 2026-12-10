import test from 'node:test';
import assert from 'node:assert/strict';
import {stockIntent,journalStockTrade,acknowledgeStockIntent} from '../../Core/Resources/stock-journal.js';
const intent={token:'1-100-1',symbol:'ECP',side:'buy',shares:2,before:[0,0,0,0],at:100};
function fixture(){const files=new Map();let epoch=2;return {ns:{getHostname:()=> 'home',getResetInfo:()=>({currentNode:4,lastNodeReset:1,lastAugReset:epoch}),fileExists:p=>files.has(p),read:p=>files.get(p)??'',write:async(p,s)=>{files.set(p,s);}},reset:()=>epoch++,files};}
test('confirmed or rejected intent is resolved; callback observes pending journal first',async()=>{
 const {ns}=fixture();
 assert.equal(await journalStockTrade(ns,intent,()=>true,()=>{assert.equal(stockIntent(ns).status,'pending');return 10;}),10);
 assert.equal(stockIntent(ns).status,'ready');
 assert.equal(await journalStockTrade(ns,{...intent,token:'1-100-2'},()=>true,()=>null),null);
 assert.equal(stockIntent(ns).status,'ready');
});
test('ambiguous execution survives restart, blocks further mutation and cannot replay',async()=>{
 const {ns}=fixture();
 await assert.rejects(journalStockTrade(ns,intent,()=>true,()=>{throw Error('unknown');}),/unknown/);
 assert.equal(stockIntent(ns).status,'pending');
 await assert.rejects(journalStockTrade(ns,{...intent,token:'2-200-1'},()=>true,()=>assert.fail('replay')),/not ready/);
 assert.equal(await acknowledgeStockIntent(ns,'bad',[2,10,0,0],()=>true),false);
 assert.equal(await acknowledgeStockIntent(ns,intent.token,[2,10,0,0],()=>false),false);
 assert.equal(await acknowledgeStockIntent(ns,intent.token,[2,10,0,0],()=>true),true);
 assert.equal(stockIntent(ns).status,'ready');
});
test('reset and failed write prevent unsafe mutation',async()=>{
 const {ns,reset,files}=fixture();
 await assert.rejects(journalStockTrade(ns,intent,()=>true,()=>{throw Error('interrupted');}));
 reset();assert.equal(stockIntent(ns).status,'ready');
 ns.write=async()=>{};await assert.rejects(journalStockTrade(ns,intent,()=>true,()=>assert.fail('write not verified')),/verification/);
 files.set('/BAF/State/stock-live-intent.txt','{');assert.equal(stockIntent(ns).status,'unknown');
});
