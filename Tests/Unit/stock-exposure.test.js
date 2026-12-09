import test from 'node:test';
import assert from 'node:assert/strict';
import {orderBookStatus,liveOrderStatus,validPosition,longShareCapacity,stockAdmission,stockPurchaseBudget,affordableStockQuote} from '../../Core/Resources/stock-exposure.js';
test('order book distinguishes verified empty, open, locked and unavailable',()=>{
 const symbols=['AAA','BBB'];
 assert.deepEqual(orderBookStatus({},symbols),{status:'empty',symbols:[]});
 assert.deepEqual(orderBookStatus({AAA:[{shares:1}],BBB:[]},symbols),{status:'open',symbols:['AAA']});
 for(const raw of [null,[],new Map(),{AAA:null},{CCC:[]}])assert.equal(orderBookStatus(raw,symbols).status,'unknown');
 const ns={getResetInfo:()=>({currentNode:4,ownedSF:new Map()}),stock:{getOrders:()=>{throw Error('locked');}}};
 assert.equal(liveOrderStatus(ns,symbols).status,'locked');
 ns.getResetInfo=()=>({currentNode:8,ownedSF:new Map()});
 assert.equal(liveOrderStatus(ns,symbols).status,'unknown');
});
test('combined short and long positions constrain remaining shares',()=>{
 assert.equal(longShareCapacity(100,[20,10,40,12]),40);
 assert.equal(longShareCapacity(100,[80,10,40,12]),0);
 assert.equal(longShareCapacity(100,[NaN,10,0,0]),0);
 assert.equal(validPosition([1,0,0,0]),false);
});
test('existing shorts and orders block buys without authorizing liquidation',()=>{
 const empty={status:'empty',symbols:[]},p=[[1,10,0,0]];
 assert.equal(stockAdmission(empty,p).buy,true);
 assert.equal(stockAdmission({status:'locked',symbols:[]},p).buy,true);
 assert.equal(stockAdmission({status:'open',symbols:['AAA']},p).buy,false);
 assert.equal(stockAdmission(empty,[[0,0,1,10]]).buy,false);
 assert.equal(stockAdmission({status:'unknown',symbols:[]},p).sell,false);
 assert.equal(stockAdmission(empty,[[NaN,0,0,0]]).sell,false);
});

const row=(symbol,shares,bid=10)=>({symbol,position:[shares,shares?10:0,0,0],bid});
const policy={cash:1000,reserve:200,fraction:.5,perStock:.5,maxPositions:2};
test('portfolio budget uses current equity, reserve and per-symbol exposure',()=>{
 assert.equal(stockPurchaseBudget([row('A',10),row('B',0)],'B',policy),225);
 assert.equal(stockPurchaseBudget([row('A',10),row('B',10)],'B',{...policy,cash:895}),123.75);
 assert.equal(stockPurchaseBudget([row('A',10),row('B',0)],'B',{...policy,maxPositions:1}),0);
 assert.equal(stockPurchaseBudget([row('A',10),row('B',0)],'A',{...policy,maxPositions:1}),125);
});
test('invalid portfolio exposure or cash cannot admit a purchase',()=>{
 for(const rows of [[row('A',1,NaN),row('B',0)],[row('A',1),row('A',0)],[{...row('A',1),position:[1,10,1,10]},row('B',0)],[row('A',2,Number.MAX_VALUE),row('B',0)]])
 assert.equal(stockPurchaseBudget(rows,'B',policy),0);
 assert.equal(stockPurchaseBudget([row('B',0)],'B',{...policy,cash:NaN}),0);
});
test('quote sizing reduces oversized orders to an affordable execution quote',()=>{
 assert.deepEqual(affordableStockQuote(100,310,n=>100+3*n,100),{shares:70,cost:310});
 assert.deepEqual(affordableStockQuote(10,1000,n=>100+3*n,100),{shares:10,cost:130});
 assert.equal(affordableStockQuote(100,100,n=>100+3*n,100),null);
 assert.equal(affordableStockQuote(100,310,()=>NaN,100),null);
 assert.equal(affordableStockQuote(100,101,n=>100+3*n,100),null);
});
