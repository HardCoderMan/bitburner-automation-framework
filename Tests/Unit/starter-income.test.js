import test from 'node:test';
import assert from 'node:assert/strict';
import {chooseAction,isStarterTag,STARTER_POLICY,STANDARD_POLICY,main as worker} from '../../Worker/Hacking/worker.js';
import {snapshot,formatSnapshot} from '../../Analyzer/Income/starter-income.js';
const base={security:3,minSecurity:1,money:40,maxMoney:100,hackPercent:.01,maxThreads:4};
test('starter can earn before full preparation; cloud/manual retain previous thresholds',()=>{
 assert.deepEqual(chooseAction(base),{action:'hack',threads:4});
 assert.deepEqual(chooseAction(base,STANDARD_POLICY),{action:'grow'});
 assert.equal(isStarterTag(7),true);assert.equal(isStarterTag('bootstrap'),true);assert.equal(isStarterTag(14),false);assert.equal(isStarterTag(undefined),false);
});
test('starter prioritizes safety and replenishment; never asks for excessive threads',()=>{
 assert.deepEqual(chooseAction({...base,security:7}),{action:'weaken'});
 assert.deepEqual(chooseAction({...base,money:19}),{action:'grow'});
 assert.deepEqual(chooseAction({...base,hackPercent:0}),{action:'wait',reason:'zero-or-invalid-hack-fraction'});
 assert.deepEqual(chooseAction({...base,maxMoney:0}),{action:'wait',reason:'invalid-target'});
 assert.deepEqual(chooseAction({...base,hackPercent:.2}),{action:'hack',threads:1});
 assert.deepEqual(chooseAction({...base,maxThreads:1}),{action:'hack',threads:1});
});
test('starter loop invokes hack and reports actual returned reward',async()=>{
 const lines=[],calls=[];
 const ns={args:['foodnstuff',7],disableLog(){},getRunningScript:()=>({threads:4}),getServerSecurityLevel:()=>3,getServerMinSecurityLevel:()=>1,getServerMoneyAvailable:()=>40,getServerMaxMoney:()=>100,hackAnalyze:()=>.01,print:s=>lines.push(s),hack:async(t,o)=>{calls.push([t,o]);if(calls.length>1)throw Error('stop test');return 123;}};
 await assert.rejects(worker(ns),/stop test/);assert.deepEqual(calls[0],['foodnstuff',{threads:4}]);assert.ok(lines.some(s=>s.includes('earned 123')));
});
test('diagnostic reads starter workers and reports zero fraction and target capacity without mutations',()=>{
 const ns={scan:h=>h==='home'?['foodnstuff']:['home'],hasRootAccess:()=>true,serverExists:h=>h==='foodnstuff',ps:h=>h==='foodnstuff'?[{filename:'Worker/Hacking/worker.js',pid:3,args:['foodnstuff',7],threads:4},{filename:'Worker/Hacking/worker.js',pid:4,args:['foodnstuff',14],threads:1}]:[],getRunningScript:()=>({onlineMoneyMade:0}),getServerMoneyAvailable:()=>40,getServerMaxMoney:()=>100,getServerSecurityLevel:()=>3,getServerMinSecurityLevel:()=>1,hackAnalyze:()=>0,getMoneySources:()=>({sinceInstall:{hacking:0}})};
 const s=snapshot(ns);assert.equal(s.workers.length,1);assert.equal(s.hacking,0);assert.match(formatSnapshot(s).join('\n'),/money 40.00\/100.00 \(40.00%\)/);assert.match(formatSnapshot(s).join('\n'),/hack\/thread 0.00%/);
});
