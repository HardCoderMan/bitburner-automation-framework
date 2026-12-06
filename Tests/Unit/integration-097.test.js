import test from 'node:test';import assert from 'node:assert/strict';
import {batchQuota,waveLimit} from '../../Core/Resources/batch-budget.js';
import {resolveConfig} from '../../Core/Config/config.js';
import {summarize} from '../../Analyzer/Performance/performance-analyzer.js';
test('25 clouds share 6400 wave processes',()=>{assert.equal(batchQuota(6400,25),64);assert.equal(batchQuota(12800,25),128);assert.equal(batchQuota(6400,1),128);});
test('wave bound respects timing and RAM',()=>{assert.equal(waveLimit(64,20,10000,10),20);assert.equal(waveLimit(64,100,99,10),9);assert.equal(waveLimit(64,100,9,10),0);});
test('config validates wave budget',()=>{assert.equal(resolveConfig().batch.processBudget,6400);for(const n of [0,99,12801,100.5])assert.throws(()=>resolveConfig({batch:{processBudget:n}}));});
test('performance uses weighted RAM utilization',()=>{assert.deepEqual(summarize([{max:100,used:10,processes:2,batch:1},{max:900,used:450,processes:8,batch:6}]),{max:1000,used:460,processes:10,batch:7,utilization:46});assert.equal(summarize([]).utilization,0);});

import {main as commands} from '../../Core/Commands/commands.js';
test('performance command dispatches read-only analyzer',async()=>{const calls=[];await commands({args:['performance'],getHostname:()=> 'home',fileExists:()=>true,getScriptRam:()=>4,getRunningScript:()=>({ramUsage:4,threads:1}),getServerMaxRam:()=>16,getServerUsedRam:()=>4,tprint(){},spawn:(...a)=>calls.push(a)});assert.equal(calls[0][0],'/Analyzer/Performance/performance-analyzer.js');});
