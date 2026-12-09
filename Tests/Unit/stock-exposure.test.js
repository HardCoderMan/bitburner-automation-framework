import test from 'node:test';
import assert from 'node:assert/strict';
import {orderBookStatus,liveOrderStatus,validPosition,longShareCapacity,stockAdmission} from '../../Core/Resources/stock-exposure.js';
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
