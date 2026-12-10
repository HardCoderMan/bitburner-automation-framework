import test from 'node:test';
import assert from 'node:assert/strict';
import {tradingCashReserve} from '../../Core/Resources/program-savings.js';
import {resolveConfig} from '../../Core/Config/config.js';
import {writeState} from '../../Core/State/state.js';
import {createSupervisor} from '../../Core/Supervisor/supervisor.js';
import {createRegistry} from '../../Core/Registry/registry.js';
function fixture(){
 const files=new Map(),owned=new Set(['BruteSSH.exe','FTPCrack.exe','relaySMTP.exe','HTTPWorm.exe','SQLInject.exe']);
 const ns={getHostname:()=> 'home',getResetInfo:()=>({currentNode:4,lastNodeReset:1,lastAugReset:2}),fileExists:p=>files.has(p)||owned.has(p),read:p=>files.get(p)??'',write:async(p,s)=>{files.set(p,s);},hasTorRouter:()=>true,getServerMoneyAvailable:()=>57.1e6,getServerMaxRam:()=>128,cloud:{getServerNames:()=>Array.from({length:25},(_,i)=>'host-'+i),getServerLimit:()=>25}};
 return {ns,files,owned};
}
test('live trading cannot use the program earmark and does not double-count the base reserve',async()=>{
 const {ns,owned}=fixture(),cfg=resolveConfig();
 await writeState(ns,'system-profile',{enabled:{programs:true}});
 assert.ok(Math.abs(tradingCashReserve(ns,cfg,0)-55.71e6)<.01);
 assert.equal(tradingCashReserve(ns,cfg,100e6),100e6);
 owned.add('DarkscapeNavigator.exe');
 assert.ok(Math.abs(tradingCashReserve(ns,cfg,0)-18.5575e6)<.01);
 owned.add('Formulas.exe');assert.ok(Math.abs(tradingCashReserve(ns,cfg,0)-5.71e6)<.01);
});
test('no enabled program profile means no extra earmark; unreadable reserve blocks buys',async()=>{
 const {ns,files}=fixture(),cfg=resolveConfig();
 assert.equal(tradingCashReserve(ns,cfg,10e6),10e6);
 await writeState(ns,'system-profile',{enabled:{programs:false}});
 assert.equal(tradingCashReserve(ns,cfg,10e6),10e6);
 files.set('/BAF/State/system-profile.txt','{');
 assert.equal(tradingCashReserve(ns,cfg,10e6),null);
 assert.equal(tradingCashReserve(ns,cfg,NaN),null);
});
test('ordinary buyer queue serializes augmentation with growth without consuming queued interval',()=>{
 let now=1000,rows=[];const calls=[],entries=['programs','aug-purchase','cloud'].map(id=>({id,script:id+'.js',kind:'periodic',intervalMs:60000,enabled:true}));
 const ns={ps:()=>rows,fileExists:()=>true,getScriptRam:()=>2,getServerMaxRam:()=>128,getServerUsedRam:()=>rows.length*2,exec:(filename,h,t,...args)=>{calls.push(filename);rows.push({filename,args,pid:calls.length});return calls.length;}};
 const supervisor=createSupervisor(ns,createRegistry(entries),{clock:()=>now}),cfg=resolveConfig(),tick=()=>supervisor.tick(cfg,{flags:{}},{managedAdmission:true});
 assert.deepEqual(tick().map(x=>x.id),['programs']);assert.equal(supervisor.snapshot()['aug-purchase'],undefined);
 now+=15000;rows=[];assert.deepEqual(tick().map(x=>x.id),['aug-purchase']);assert.equal(supervisor.queueSnapshot().find(x=>x.id==='cloud').reason,'buyer');
 now+=15000;rows=[];assert.deepEqual(tick().map(x=>x.id),['cloud']);
});
