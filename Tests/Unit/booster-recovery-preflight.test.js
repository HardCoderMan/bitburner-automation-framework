import test from 'node:test';
import assert from 'node:assert/strict';
import {boosterRecoveryPlan,preflightBoosterRecovery} from '../../Core/Resources/engine.js';
import {purchaseWithinPolicy} from '../../Core/Resources/spending.js';
import {resolveConfig} from '../../Core/Config/config.js';
const p={filename:'scheduler.js',host:'home',threads:1,args:[]};
test('managed booster empty recovery lists valid; legacy startup last',()=>{
 assert.deepEqual(boosterRecoveryPlan({mode:'adaptive',processes:[]},'xp'),[]);
 assert.deepEqual(boosterRecoveryPlan({mode:'full',managers:[{...p,filename:'startup.js'},p]},'rep').map(x=>x.filename),['scheduler.js','startup.js']);
});
test('booster recovery rejects arbitrary scripts, remote hosts, invalid args and duplicate records',()=>{
 for(const bad of [{...p,filename:'foreign.js'},{...p,host:'n00dles'},{...p,threads:0},{...p,args:[{}]}]){
  assert.throws(()=>boosterRecoveryPlan({mode:'full',processes:[bad]},'xp'));
 }
 assert.throws(()=>boosterRecoveryPlan({mode:'full',processes:[p,p]},'xp'),/Duplicate/);
 assert.throws(()=>boosterRecoveryPlan({mode:'adaptive',managers:[p]},'rep'));
});
test('booster recovery preflight fails before returning a plan if script is missing or managed Supervisor conflicts',()=>{
 const state={mode:'full',processes:[p]};
 assert.throws(()=>preflightBoosterRecovery({ps:()=>[],getScriptRam:()=>0,fileExists:()=>false},state,'xp'),/Missing/);
 assert.throws(()=>preflightBoosterRecovery({ps:()=>[{filename:'/Core/Supervisor/supervisor.js'}]},state,'xp'),/conflicts/);
 assert.equal(preflightBoosterRecovery({ps:()=>[],getScriptRam:()=>2,fileExists:()=>true},state,'xp').length,1);
});
test('invalid cash policy never calls purchase or shared port even with coordinated ROI',()=>{
 const ns={getHostname:()=> 'home',getResetInfo:()=>({currentNode:1,lastNodeReset:1,lastAugReset:1}),fileExists:()=>false,getServerMoneyAvailable:()=>1000,getPortHandle:()=>{throw Error('unexpected port');}};
 const c=resolveConfig({resources:{coordinatedRoi:true}});
 for(const options of [{extraReserve:-1},{extraReserve:NaN},{remaining:'100'},{fraction:2},null]){
  assert.equal(purchaseWithinPolicy(ns,c,10,()=>assert.fail('unexpected purchase'),options).reason,'invalid purchase policy');
 }
});
