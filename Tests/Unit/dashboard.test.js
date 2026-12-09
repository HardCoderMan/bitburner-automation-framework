import test from 'node:test';
import assert from 'node:assert/strict';
import {incomeRates,snapshot} from '../../Core/UI/dashboard.js';
test('income rates include liquidation change, not purchases as loss',()=>{const a={time:0,reset:1,cash:100,stock:{value:0},source:{hacking:0,stock:0}};const b={time:2000,reset:1,cash:60,stock:{value:70},source:{hacking:20,stock:-60}};const r=incomeRates(a,b);assert.equal(r.hacking,10);assert.equal(r.stock,5);assert.equal(r.wealth,15);});
test('income reset and unavailable counters are handled',()=>{assert.equal(incomeRates({time:0,reset:1},{time:1,reset:2}),null);const r=incomeRates({time:0,reset:1,cash:1},{time:1000,reset:1,cash:2});assert.equal(r.hacking,null);assert.equal(r.wealth,null);});
test('snapshot discovers unique cloud and zero RAM servers',()=>{const ns={cloud:{getServerNames:()=>['cloud']},scan:h=>h==='home'?['cloud','zero']:['home'],getServerMaxRam:h=>h==='zero'?0:8,getServerUsedRam:()=>2,hasRootAccess:()=>true,ps:()=>[],getServerMoneyAvailable:()=>10,getHackingLevel:()=>5};const s=snapshot(ns);assert.equal(s.network.length,3);assert.equal(s.network.filter(x=>x.cloud).length,1);assert.equal(s.stock,null);});

import {runtimeLabels,valueTone} from '../../Core/UI/presentation.js';
test('income rates exclude unknown epochs and invalid numeric observations',()=>{
 const a={time:0,reset:1,cash:10,stock:{value:2},source:{hacking:10}},b={time:1000,reset:1,cash:NaN,stock:{value:Infinity},source:{hacking:12}};
 const r=incomeRates(a,b);assert.equal(r.hacking,2);assert.equal(r.cash,null);assert.equal(r.stock,null);assert.equal(r.wealth,null);
 assert.equal(incomeRates({...a,reset:undefined},{...b,reset:undefined}),null);assert.equal(incomeRates(a,{...b,time:NaN}),null);
});
test('runtime labels distinguish unknown, stalled, backoff and neutral states',()=>{
 assert.equal(runtimeLabels(null).admission,'UNKNOWN');
 const r=runtimeLabels({income:{status:'stalled'},tick:{status:'backoff',message:'inventory'}});assert.deepEqual(r,{income:'STALLED',admission:'BACKOFF',detail:'inventory'});
 assert.equal(valueTone(r.income),'warning');assert.equal(valueTone(r.admission),'warning');assert.equal(valueTone('Measuring…'),'muted');
});

import {cloudAssignment,capacitySummary,sortCloudRows,hacknetCapacity,portfolioRateLabel,usageTone} from '../../Core/UI/presentation.js';
test('cloud assignments show verified normal, starter and batch parent targets',()=>{
 const p=(target,tag)=>({filename:'Worker/Hacking/worker.js',args:[target,tag]});
 assert.equal(cloudAssignment([p('joesguns',7)]),'joesguns');
 assert.equal(cloudAssignment([p('nectar-net',14)]),'nectar-net');
 assert.equal(cloudAssignment([{filename:'Worker/Batch/batch-loop.js',args:['iron-gym',14,4]}]),'iron-gym');
 assert.equal(cloudAssignment([p('manual',99)]),null);
 assert.equal(cloudAssignment([p('a',7),p('b',14)]),'a, b');
});
test('cloud capacity and natural ordering distinguish slot completion, RAM max and empty fleets',()=>{
 const rows=[{host:'cloud-10',max:64,used:32,processes:[],target:null},{host:'cloud-2',max:32,used:0,processes:[],target:'a'}];
 assert.deepEqual(sortCloudRows(rows).map(r=>r.host),['cloud-2','cloud-10']);
 assert.deepEqual(sortCloudRows(rows,'ram',true).map(r=>r.host),['cloud-10','cloud-2']);
 const s=capacitySummary(rows,64,2);assert.equal(s.min,32);assert.equal(s.max,64);assert.equal(s.maxed,1);assert.equal(s.fleetMaxed,false);
 assert.equal(capacitySummary([{max:64}],64,2).allExistingMaxed,true);assert.equal(capacitySummary([{max:64}],64,1).fleetMaxed,true);assert.equal(capacitySummary([],64,0).fleetMaxed,false);assert.equal(capacitySummary(rows,null,2).maxed,null);
});
test('Hacknet node and server caps are distinct; cache is required for server max',()=>{
 const node={level:200,ram:64,cores:16,production:1};
 const server={level:300,ram:8192,cores:128,cache:14,production:2};
 assert.equal(hacknetCapacity([node],Infinity).allExistingMaxed,true);assert.equal(hacknetCapacity([node],Infinity).fleetMaxed,false);
 assert.equal(hacknetCapacity([server],1).maxed,0);assert.equal(hacknetCapacity([{...server,cache:15}],1).fleetMaxed,true);
 assert.equal(hacknetCapacity([node,server],2).maxed,null);assert.equal(hacknetCapacity([],0).allExistingMaxed,false);
});
test('locked portfolio never claims to measure; usage tones describe capacity',()=>{
 assert.equal(portfolioRateLabel(false,10,String),'LOCKED');assert.equal(portfolioRateLabel(null,10,String),'N/A');assert.equal(portfolioRateLabel(true,null,String),'Measuring…');assert.equal(portfolioRateLabel(true,-1,String),'-1');
 assert.equal(usageTone(0,64),'muted');assert.equal(usageTone(32,64),'success');assert.equal(usageTone(60,64),'warning');assert.equal(usageTone(1,0),'muted');
});

import {programAttemptSummary} from '../../Core/UI/presentation.js';
test('program budget display is compact and distinguishes actual purchase from a deferred attempt',()=>{
 const record={status:'active',data:{id:'Formulas.exe',ok:false,reason:'budget: need $5000000000; available $184669189',at:123}};
 const format=n=>'$'+(n/1e6).toFixed(1)+'m';
 assert.deepEqual(programAttemptSummary(record,format),{id:'Formulas.exe',at:123,status:'WAITING BUDGET',detail:'Available $184.7m / $5000.0m required'});
 assert.equal(programAttemptSummary({status:'stale',data:record.data},format),null);
 assert.equal(programAttemptSummary({...record,data:{...record.data,ok:true,reason:'purchased'}},format).status,'PURCHASED');
});

import {chartSeries} from '../../Core/UI/presentation.js';
test('chart selects signed metrics, bounded windows and preserves missing periods',()=>{
 const rows=[{time:0,cash:100},{time:100000,cash:-40},{time:102000,cash:20},{time:104000,cash:null},{time:106000,cash:-10},{time:120000,cash:0},{time:122000,cash:null}];
 const m=chartSeries(rows,'cash',2);
 assert.equal(m.start,2000);assert.equal(m.min,-40);assert.equal(m.max,20);assert.equal(m.current,null);assert.equal(m.count,4);assert.equal(m.avg,-7.5);assert.equal(m.segments.length,3);
 assert.equal(chartSeries(rows,'cash',5).high,100);
 assert.equal(chartSeries(rows,'stock',2),null);assert.equal(chartSeries(rows,'invalid',2),null);
 const zero=chartSeries([{time:1,hacking:0}],'hacking');assert.equal(zero.min,0);assert.equal(zero.max,1);
});
