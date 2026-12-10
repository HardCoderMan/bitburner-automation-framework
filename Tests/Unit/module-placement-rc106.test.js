import test from 'node:test';
import assert from 'node:assert/strict';
import {chooseModulePlacement,REMOTE_ADVICE_BROKER,REMOTE_ADVICE_JOB} from '../../Core/Resources/module-placement.js';
import {inspectRemoteLease,remoteRamAvailableToConsumer,REMOTE_RAM_TTL} from '../../Core/Resources/remote-ram-lease.js';
import {validAdviceSample} from '../../Manager/Faction/remote-advice.js';
import {adviceOwner} from '../../Worker/Faction/advice-job.js';
import {createSupervisor} from '../../Core/Supervisor/supervisor.js';
import {createRegistry} from '../../Core/Registry/registry.js';
import {resolveConfig} from '../../Core/Config/config.js';
const module={id:'faction-advice',script:'Manager/Faction/faction-advice.js',kind:'periodic',args:['--once'],intervalMs:60000,enabled:true};
test('allowlist prefers Home and only admits strictly smaller fitting broker',()=>{
 assert.equal(chooseModulePlacement(module,8,8,4,true).script,module.script);
 assert.equal(chooseModulePlacement(module,8,5,4,true).script,REMOTE_ADVICE_BROKER);
 for(const cost of [0,6,8,NaN])assert.equal(chooseModulePlacement(module,8,5,cost,true),null);
 assert.equal(chooseModulePlacement({...module,id:'faction'},8,5,4,true),null);
 assert.equal(chooseModulePlacement(module,8,5,4,false),null);
});
test('Supervisor fallback uses one logical interval and no duplicate primary',()=>{
 let now=1000;const rows=[],calls=[];
 const ns={ps:()=>rows,fileExists:p=>[module.script,REMOTE_ADVICE_BROKER,REMOTE_ADVICE_JOB].includes(p),getScriptRam:p=>p===module.script?8:p===REMOTE_ADVICE_BROKER?4:0,getServerMaxRam:()=>16,getServerUsedRam:()=>10,exec:(filename,h,t,...args)=>{calls.push(filename);rows.push({filename,args,pid:1});return 1;}};
 const s=createSupervisor(ns,createRegistry([module]),{clock:()=>now}),cfg=resolveConfig({resources:{homeReserveGb:0}});
 assert.equal(s.tick(cfg,{flags:{}},{managedAdmission:true})[0].placement,'remote-broker');
 now+=60000;assert.equal(s.tick(cfg,{flags:{}},{managedAdmission:true}).length,0);assert.deepEqual(calls,[REMOTE_ADVICE_BROKER]);
});
test('two broker identities block lease and orphaned advice child fences host',()=>{
 const a={filename:REMOTE_ADVICE_BROKER,pid:7,args:['--once']},b={filename:'Manager/Contract/contract-broker.js',pid:8,args:['--once']};
 const rec={status:'active',data:{lease:{pid:7,host:'iron-gym',ram:4,token:'x',created:1000,expires:1000+REMOTE_RAM_TTL}}};
 assert.equal(inspectRemoteLease(rec,[a],1001).status,'reserved');
 assert.equal(inspectRemoteLease(rec,[a,b],1001).status,'unknown');
 assert.equal(remoteRamAvailableToConsumer({ps:h=>h==='home'?[]:[{filename:REMOTE_ADVICE_JOB}]},'iron-gym'),false);
 const sup={filename:'Core/Supervisor/supervisor.js',pid:1,args:['--managed']};
 assert.equal(adviceOwner([sup,a],7),true);assert.equal(adviceOwner([sup,a,b],7),false);
});
test('remote advice payload validates identity, freshness and bounded sample before publishing',()=>{
 const opts={pid:7,token:'x',epoch:'e',started:1000,now:2000},value={pid:7,token:'x',epoch:'e',at:1500,input:{members:['CyberSec'],level:50,cash:100,city:'Sector-12',servers:{CSEC:{requiredHackingSkill:20,backdoorInstalled:false,hasAdminRights:true}},hacknet:null}};
 assert.equal(validAdviceSample(value,opts),true);
 assert.equal(validAdviceSample({...value,epoch:'old'},opts),false);
 assert.equal(validAdviceSample({...value,at:999},opts),false);
 assert.equal(validAdviceSample({...value,input:null},opts),false);
 assert.equal(validAdviceSample({...value,input:{...value.input,servers:{CSEC:{requiredHackingSkill:'20'}}}},opts),false);
});
