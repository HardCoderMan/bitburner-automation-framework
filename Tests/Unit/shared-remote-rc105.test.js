import test from 'node:test';
import assert from 'node:assert/strict';
import {boosterHostEligible} from '../../Core/Resources/engine.js';
import {remoteRamAvailableToScheduler,REMOTE_RAM_KEY,REMOTE_RAM_TTL} from '../../Core/Resources/remote-ram-lease.js';
import {writeState} from '../../Core/State/state.js';
import {remoteHostRows,prepareRemoteCapacity} from '../../Core/Resources/manager-placement.js';
const starter=(pid,threads=2)=>({filename:'Worker/Hacking/worker.js',pid,threads,args:['n00dles',7]});
test('remote reservation is shared by Scheduler and both booster modes; surviving child remains fenced',async()=>{
 const now=Date.now(),files=new Map(),home=[{filename:'Manager/Contract/contract-broker.js',pid:9,args:['--once']}],rows={'iron-gym':[],'foodnstuff':[]};
 const ns={getHostname:()=> 'home',getResetInfo:()=>({currentNode:4,lastNodeReset:1,lastAugReset:2}),fileExists:p=>files.has(p),read:p=>files.get(p)??'',write:async(p,s)=>{files.set(p,s);},ps:h=>h==='home'?home:rows[h]??[],serverExists:()=>true,hasRootAccess:()=>true,cloud:{getServerNames:()=>[]}};
 await writeState(ns,REMOTE_RAM_KEY,{lease:{pid:9,host:'iron-gym',ram:8,token:'x',created:now,expires:now+REMOTE_RAM_TTL}});
 for(const mode of ['adaptive','full']){assert.equal(boosterHostEligible(ns,'iron-gym',mode),false);assert.equal(boosterHostEligible(ns,'foodnstuff',mode),true);}
 assert.equal(remoteRamAvailableToScheduler(ns,'iron-gym'),false);
 home.length=0;rows['iron-gym']=[{filename:'Worker/Contract/contract-job.js',pid:10,args:[]}];
 assert.equal(boosterHostEligible(ns,'iron-gym','adaptive'),false);assert.equal(boosterHostEligible(ns,'iron-gym','full'),false);
 rows['iron-gym']=[];assert.equal(boosterHostEligible(ns,'iron-gym','adaptive'),true);
});
test('multiple starter identities are not reclaimed; another contract child blocks dispatch',()=>{
 let rows=[starter(1),starter(2)],kills=0;
 const ns={ps:()=>rows,hasRootAccess:()=>true,serverExists:()=>true,getServerMaxRam:()=>8,getServerUsedRam:()=>8,getScriptRam:()=>2,kill:()=>{kills++;return true;}};
 assert.equal(remoteHostRows(ns,['iron-gym'],[])[0].reclaim,0);
 const opt={allowed:()=>true,cloudHosts:()=>[]};
 assert.equal(prepareRemoteCapacity(ns,'iron-gym',4,opt).ok,false);assert.equal(kills,0);
 rows=[{filename:'Worker/Contract/contract-job.js',pid:3,args:[]}];
 assert.equal(prepareRemoteCapacity(ns,'iron-gym',4,opt).reason,'blocked');assert.equal(kills,0);
});

test('unavailable remote process inventory fails closed for cooperating consumers',()=>{
 const ns={ps:()=>{throw Error('inventory unavailable');},serverExists:()=>true,hasRootAccess:()=>true,cloud:{getServerNames:()=>[]}};
 assert.equal(remoteRamAvailableToScheduler(ns,'iron-gym'),false);
 assert.equal(boosterHostEligible(ns,'iron-gym','adaptive'),false);
 assert.equal(boosterHostEligible(ns,'iron-gym','full'),false);
});
