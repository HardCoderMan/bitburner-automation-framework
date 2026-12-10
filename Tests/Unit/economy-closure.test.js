import test from 'node:test';
import assert from 'node:assert/strict';
import {managedUnlockTarget,managedProgramReserve,scheduledProgramStep,unlockReserve} from '../../Core/Resources/program-savings.js';
import {managedHomeUpgradeNeeded,MANAGED_HOME_LIMIT} from '../../Core/Resources/growth-policy.js';
import {writeState} from '../../Core/State/state.js';
import {recordGrowthAttempt,growthAttemptRows} from '../../Core/Logger/investments.js';
function fixture(){
 const owned=new Set(['BruteSSH.exe','FTPCrack.exe','relaySMTP.exe','HTTPWorm.exe','SQLInject.exe']),files=new Map();
 const ns={getHostname:()=> 'home',getResetInfo:()=>({currentNode:4,lastNodeReset:1,lastAugReset:2}),hasTorRouter:()=>true,fileExists:p=>owned.has(p)||files.has(p),getServerMaxRam:()=>128,cloud:{getServerNames:()=>Array.from({length:25},(_,i)=>'cloud-'+i),getServerLimit:()=>25},read:p=>files.get(p)??'',write:async(p,s)=>{files.set(p,s);}};
 return {ns,owned};
}
test('reported 57.1m cash case prioritizes 50m access unlock before 5b Formulas',async()=>{
 const {ns,owned}=fixture();await writeState(ns,'system-profile',{enabled:{programs:true}});
 const quote=id=>id==='DarkscapeNavigator.exe'?50e6:5e9;
 await writeState(ns,'program-attempt',{id:'Formulas.exe',ok:false,reason:'budget: need $5000000000; available $51549385'});
 assert.equal(scheduledProgramStep(ns,quote).id,'DarkscapeNavigator.exe');
 assert.equal(managedProgramReserve(ns,51.39e6),50e6);
 owned.add('DarkscapeNavigator.exe');
 assert.equal(scheduledProgramStep(ns,quote).id,'Formulas.exe');
 assert.equal(managedProgramReserve(ns,51.39e6),12847500);
 assert.equal(managedProgramReserve(ns,4e9),4e9);
 owned.add('Formulas.exe');assert.equal(managedProgramReserve(ns,51.39e6),0);
});
test('unsupported quote cannot prevent other program selection; rejected target has bounded savings',async()=>{
 const {ns}=fixture();await writeState(ns,'system-profile',{enabled:{programs:true}});
 assert.equal(managedUnlockTarget(ns,{quote:id=>id==='DarkscapeNavigator.exe'?Infinity:5e9}).id,'Formulas.exe');
 await writeState(ns,'program-attempt',{id:'DarkscapeNavigator.exe',ok:false,reason:'API rejected'});
 assert.equal(managedProgramReserve(ns,51.39e6),12847500);
 await writeState(ns,'system-profile',{enabled:{programs:false}});
 assert.equal(managedProgramReserve(ns,51.39e6),0);
});
test('Home investment beyond 128 is demand-based after 256 and respects cap',()=>{
 assert.equal(managedHomeUpgradeNeeded(128,40),true);
 assert.equal(managedHomeUpgradeNeeded(256,40,['share']),false);
 assert.equal(managedHomeUpgradeNeeded(256,200),true);
 assert.equal(managedHomeUpgradeNeeded(256,40,['faction']),true);
 assert.equal(managedHomeUpgradeNeeded(MANAGED_HOME_LIMIT,MANAGED_HOME_LIMIT),false);
});
test('growth attempt snapshots are separate and do not invent absent pass records',async()=>{
 const {ns}=fixture();
 assert.equal(await recordGrowthAttempt(ns,'cloud',{budget:1e6,quote:2e6,reason:'Budget',actions:0,spent:0}),true);
 assert.equal(await recordGrowthAttempt(ns,'hacknet',{budget:3e6,actions:1,spent:20000,reason:'Completed'}),true);
 const rows=growthAttemptRows(ns);assert.equal(rows.find(r=>r.id==='cloud').data.quote,2e6);
 assert.equal(rows.find(r=>r.id==='hacknet').data.actions,1);
 assert.equal(rows.find(r=>r.id==='home-auto-ram').data,null);
});
test('far savings are bounded; affordable finite unlock retains its price only',()=>{
 assert.equal(unlockReserve(50e6,5e9),12.5e6);
 assert.equal(unlockReserve(55e6,50e6),50e6);
 assert.equal(unlockReserve(30e6,50e6),7.5e6);
});
