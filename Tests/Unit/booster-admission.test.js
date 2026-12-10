import test from 'node:test';
import assert from 'node:assert/strict';
import {boosterHostEligible,incomeWorkerPresent} from '../../Core/Resources/engine.js';
import {reconcileRepHost} from '../../Booster/Rep/rep-booster.js';
import {launchXpHost} from '../../Booster/Hacker/hacker-booster.js';
const script='Worker/Share/share-ram.js',tag='rep-booster';
const share={filename:script,args:[tag],pid:1,threads:2};
const money={filename:'/Worker/Hacking/worker.js',args:['foodnstuff',7],pid:2,threads:2};
function fixture({ps=[share],other=0,copy=true,kill=true}={}){
 const s={ps:[...ps],other,allowed:true,hook:null,calls:[],copy,kill};
 const ns={ps:()=>s.ps.slice(),getServerMaxRam:()=>16,getServerUsedRam:()=>s.other+s.ps.reduce((n,p)=>n+p.threads*2,0),
 getScriptRam:()=>2,scp:async()=>{s.calls.push('copy');if(s.hook)s.hook(s);return s.copy;},
 kill:pid=>{s.calls.push('kill:'+pid);if(s.kill)s.ps=s.ps.filter(p=>p.pid!==pid);return s.kill;},
 exec:(...args)=>{s.calls.push(['exec',...args]);return 123;}};
 return {s,ns,opts:{host:'n00dles',script,tag,mode:'adaptive',ram:2,reserve:0,allowed:()=>s.allowed}};
}
test('booster host eligibility excludes cloud only in adaptive mode',()=>{
 const ns={ps:()=>[],serverExists:h=>h!=='gone',hasRootAccess:h=>h!=='locked',cloud:{getServerNames:()=>['cloud']}};
 assert.equal(boosterHostEligible(ns,'cloud','adaptive'),false);assert.equal(boosterHostEligible(ns,'cloud','full'),true);
 assert.equal(boosterHostEligible(ns,'gone','full'),false);assert.equal(boosterHostEligible(ns,'locked','full'),false);
});
test('normalizes money worker paths',()=>assert.equal(incomeWorkerPresent([money]),true));
test('REP copy failure preserves existing workers',async()=>{
 const {s,ns,opts}=fixture({copy:false});const r=await reconcileRepHost(ns,opts);
 assert.equal(r.status,'copy-failed');assert.equal(r.threads,2);assert.deepEqual(s.calls,['copy']);
});
test('REP lock changes after copy: no stop or launch',async()=>{
 const {s,ns,opts}=fixture();s.hook=v=>{v.allowed=false;};assert.equal((await reconcileRepHost(ns,opts)).status,'blocked');assert.deepEqual(s.calls,['copy']);
});
test('REP money worker arrives during copy; only REP share is released',async()=>{
 const {s,ns,opts}=fixture();s.hook=v=>{v.ps.push(money);};
 assert.equal((await reconcileRepHost(ns,opts)).status,'idle');assert.deepEqual(s.calls,['copy','kill:1']);assert.deepEqual(s.ps,[money]);
});
test('REP recalculates RAM after copy without touching unrelated workers',async()=>{
 const foreign={...share,pid:3,args:['manual']};const {s,ns,opts}=fixture({ps:[share,foreign]});s.hook=v=>{v.other=2;};
 const r=await reconcileRepHost(ns,opts);assert.equal(r.threads,5);assert.deepEqual(s.calls,['copy','kill:1',['exec',script,'n00dles',5,tag]]);
});
test('REP failed stop prevents duplicate launch',async()=>{
 const {s,ns,opts}=fixture({kill:false});assert.equal((await reconcileRepHost(ns,opts)).status,'stop-failed');assert.deepEqual(s.calls,['copy','kill:1']);
});
test('XP lock change during copy prevents launch',async()=>{
 const {s,ns,opts}=fixture({ps:[]});s.hook=v=>{v.allowed=false;};assert.equal(await launchXpHost(ns,{...opts,args:['target']}),0);assert.deepEqual(s.calls,['copy']);
});
test('XP uses fresh RAM after copy',async()=>{
 const {s,ns,opts}=fixture({ps:[]});s.hook=v=>{v.other=12;};assert.equal(await launchXpHost(ns,{...opts,args:['target']}),2);assert.deepEqual(s.calls,['copy',['exec',script,'n00dles',2,'target']]);
});
test('XP does not launch after failed copy',async()=>{
 const {s,ns,opts}=fixture({ps:[],copy:false});assert.equal(await launchXpHost(ns,{...opts,args:['target']}),0);assert.deepEqual(s.calls,['copy']);
});
