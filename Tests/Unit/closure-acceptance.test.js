import test from 'node:test';
import assert from 'node:assert/strict';
import {evaluateAcceptance,sampleAcceptanceRam} from '../../Core/Diagnostics/acceptance.js';
const base={rows:[{present:true,ram:2}],configError:null,profile:{status:'active'},health:{supervisors:1,legacy:0,missing:[],duplicates:[],healthy:true,paused:false},journals:{committed:1,restored:0,issues:[]},cloud:{observed:1,budget:100},contractCoverage:{supported:30,total:30,missing:[]},ram:{max:128,free:64,supervisor:20}};
const status=(b,id)=>evaluateAcceptance(b).find(x=>x.id===id).status;
test('acceptance rejects inconsistent RAM samples',()=>{
 for(const ram of [{max:NaN,free:1,supervisor:2},{max:8,free:9,supervisor:2},{max:8,free:-1,supervisor:2},{max:8,free:1,supervisor:Infinity}])assert.equal(status({...base,ram},'home-ram'),'FAIL');
 assert.equal(status(base,'home-ram'),'PASS');
});
test('acceptance rejects invalid cloud budget and count rather than reporting PASS',()=>{
 for(const cloud of [{observed:NaN,budget:100},{observed:1,budget:0},{observed:-1,budget:100}])assert.equal(status({...base,cloud},'cloud-budget'),'FAIL');
 assert.equal(status({...base,cloud:null},'cloud-budget'),'PENDING');
 assert.equal(status({...base,cloud:{observed:101,budget:100}},'cloud-budget'),'WARN');
});

test('runtime admission failure cannot pass acceptance even with an otherwise healthy process snapshot',()=>{
 for(const state of ['failed','backoff'])assert.equal(status({...base,runtime:{tick:{status:state}}},'process-health'),'FAIL');
 assert.equal(status({...base,runtime:{tick:{status:'ok'}}},'process-health'),'PASS');
});
test('actual RAM sample does not clamp invalid usage into a valid zero-free sample',()=>{
 let used=9;const ns={getServerMaxRam:()=>8,getServerUsedRam:()=>used,getScriptRam:()=>2};
 assert.equal(status({...base,ram:sampleAcceptanceRam(ns)},'home-ram'),'FAIL');
 used=-1;assert.equal(status({...base,ram:sampleAcceptanceRam(ns)},'home-ram'),'FAIL');
 used=8;assert.equal(status({...base,ram:sampleAcceptanceRam(ns)},'home-ram'),'PASS');
});
