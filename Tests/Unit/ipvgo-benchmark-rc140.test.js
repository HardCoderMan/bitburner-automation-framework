import test from 'node:test';
import assert from 'node:assert/strict';
import {benchmarkResult} from '../../Manager/IPvGO/ipvgo-manager.js';
const before={Netburners:{wins:10,losses:2},SlumSnakes:{wins:0,losses:0}};
const after={Netburners:{wins:17,losses:15},SlumSnakes:{wins:0,losses:0}};
test('verified benchmark requires exact game count, idle board and opponent',()=>{
 assert.equal(benchmarkResult(before,after,'Netburners',20,20,'None'),true);
 assert.equal(benchmarkResult(before,after,'Netburners',20,20,'Black'),false);
 assert.equal(benchmarkResult(before,after,'Netburners',19,20,'None'),false);
 assert.equal(benchmarkResult(before,after,'SlumSnakes',20,20,'None'),false);
});
test('benchmark rejects unexpected results and missing counters',()=>{
 assert.equal(benchmarkResult(before,{...after,SlumSnakes:{wins:1,losses:0}},'Netburners',20,20,'None'),false);
 assert.equal(benchmarkResult(before,null,'Netburners',20,20,'None'),false);
 assert.equal(benchmarkResult(before,before,'Netburners',1,1,'None'),false);
});
