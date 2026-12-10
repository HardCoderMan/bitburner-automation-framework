import test from 'node:test';
import assert from 'node:assert/strict';
import {investmentBuyer,investmentBusy} from '../../Core/Resources/investment-admission.js';
import {protectedPlayerCash,tradingCashReserve} from '../../Core/Resources/program-savings.js';
import {purchaseWithinPolicy} from '../../Core/Resources/spending.js';
import {resolveConfig} from '../../Core/Config/config.js';
import {writeState} from '../../Core/State/state.js';
import {createRegistry} from '../../Core/Registry/registry.js';
import {createSupervisor} from '../../Core/Supervisor/supervisor.js';

const gang='Manager/Gang/gang-manager.js',sleeve='Manager/Sleeve/sleeve-manager.js',programs='Manager/Programs/program-manager.js';
const module=(id,script,args)=>({id,script,args,kind:'periodic',intervalMs:1000,enabled:true});
const entries=[module('gang',gang,['--develop']),module('sleeve',sleeve,['--manage']),module('programs',programs,['--once'])];
test('only advanced cash spending modes enter the investment queue',()=>{
 assert.equal(investmentBuyer('gang',['--develop']),true);
 assert.equal(investmentBuyer('gang',['--recruit']),false);
 assert.equal(investmentBuyer('gang',['--manage']),false);
 assert.equal(investmentBuyer('sleeve',['--manage']),true);
 assert.equal(investmentBuyer('sleeve',['--recover']),false);
 assert.equal(investmentBusy(entries,[{filename:gang,args:['--recruit']}]),false);
 assert.equal(investmentBusy(entries,[{filename:'/'+sleeve,args:['--manage']}]),true);
 assert.equal(investmentBusy(entries,[{filename:programs,args:['--manual']}]),true);
});
test('advanced cash buyers share the ordinary supervisor admission queue',()=>{
 let now=1000;const ps=[],calls=[];
 const ns={ps:()=>[...ps],fileExists:()=>true,getScriptRam:()=>2,getServerMaxRam:()=>128,getServerUsedRam:()=>ps.length*2,exec:(filename,h,t,...args)=>{calls.push(filename);ps.push({filename,args,pid:calls.length});return calls.length;}};
 const s=createSupervisor(ns,createRegistry(entries),{clock:()=>now}),tick=()=>s.tick(resolveConfig(),{flags:{}},{managedAdmission:true});
 tick();assert.deepEqual(calls,[gang]);assert.equal(Object.hasOwn(s.snapshot(),'sleeve'),false);
 now+=15000;tick();assert.deepEqual(calls,[gang]);
 ps.length=0;now+=15000;tick();assert.deepEqual(calls,[gang,sleeve]);
 ps.length=0;now+=15000;tick();assert.deepEqual(calls,[gang,sleeve,programs]);
});
function fixture(){
 const files=new Map(),owned=new Set(['BruteSSH.exe','FTPCrack.exe','relaySMTP.exe','HTTPWorm.exe']);
 let cash=50e6;
 const ns={getHostname:()=> 'home',getResetInfo:()=>({currentNode:4,lastNodeReset:1,lastAugReset:2}),fileExists:p=>files.has(p)||owned.has(p),read:p=>files.get(p)??'',write:async(p,s)=>{files.set(p,s);},hasTorRouter:()=>true,getServerMoneyAvailable:()=>cash,getServerMaxRam:()=>128,cloud:{getServerNames:()=>Array.from({length:25},(_,i)=>'host-'+i),getServerLimit:()=>25}};
 return {ns,files,setCash:n=>cash=n};
}
test('shared program cash floor blocks discretionary spending and preserves stock contract',async()=>{
 const {ns,setCash}=fixture(),cfg=resolveConfig();
 await writeState(ns,'system-profile',{enabled:{programs:true}});
 assert.equal(protectedPlayerCash(ns,cfg),50e6);
 assert.equal(tradingCashReserve(ns,cfg,0),50e6);
 assert.equal(purchaseWithinPolicy(ns,cfg,1000,()=>assert.fail('protected cash spent'),{extraReserve:protectedPlayerCash(ns,cfg)}).ok,false);
 setCash(300e6);
 assert.equal(protectedPlayerCash(ns,cfg),280e6);
 let calls=0;
 assert.equal(purchaseWithinPolicy(ns,cfg,20e6,()=>++calls,{extraReserve:protectedPlayerCash(ns,cfg)}).ok,true);
 assert.equal(purchaseWithinPolicy(ns,cfg,20e6+1,()=>++calls,{extraReserve:protectedPlayerCash(ns,cfg)}).ok,false);
 assert.equal(calls,1);
});
test('disabled program policy imposes only base floor; unreadable profile blocks discretionary admission',async()=>{
 const {ns,files}=fixture(),cfg=resolveConfig();
 assert.equal(protectedPlayerCash(ns,cfg),5e6);
 await writeState(ns,'system-profile',{enabled:{programs:false}});
 assert.equal(protectedPlayerCash(ns,cfg),5e6);
 files.set('/BAF/State/system-profile.txt','malformed');
 assert.equal(protectedPlayerCash(ns,cfg),null);
});
