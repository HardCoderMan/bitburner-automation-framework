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
