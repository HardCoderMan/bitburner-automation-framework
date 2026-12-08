import test from 'node:test';
import assert from 'node:assert/strict';
import {inspectResourceOwnership} from '../../Analyzer/Performance/performance-analyzer.js';
const row=(host,processes,max=128,used=16)=>({host,max,used,processes});
const p=(pid,filename,args)=>({pid,filename,args,threads:1});
const parent=p(10,'Worker/Batch/batch-loop.js',['megacorp',14,4]);
const child=p(11,'Worker/Batch/batch-worker.js',['megacorp','hack',0,'10:1',1]);
const normal=p(12,'Worker/Hacking/worker.js',['foodnstuff',7]);
const noXp={ok:true,target:null};
test('ownership audit counts parent allocation, external cloud processes and shared scheduler targets',()=>{
 const r=inspectResourceOwnership([row('home',[normal]),row('a',[parent,child,p(14,'manual.js',[])]),row('b',[normal])],['a'],100,noXp);
 assert.equal(r.status,'PASS');assert.equal(r.observed,3);assert.equal(r.planned,18);assert.equal(r.foreign,1);
});
test('ownership audit rejects active target overlap and unverified child',()=>{
 const r=inspectResourceOwnership([row('a',[parent,child]),row('home',[p(20,'Worker/XP/xp-worker.js',['megacorp','XPBOOST-V3',4,1])]),row('b',[child])],['a'],100,{ok:true,target:'megacorp'});
 assert.equal(r.status,'FAIL');assert.ok(r.issues.some(x=>x.includes('Target conflict')));assert.ok(r.issues.some(x=>x.includes('Unverified batch child')));
});
test('ownership audit rejects invalid RAM, duplicate targets on cloud and overallocated process plan',()=>{
 const r=inspectResourceOwnership([row('a',[p(1,parent.filename,['megacorp',14,128])],8,9),row('b',[p(2,parent.filename,['megacorp',14,128])])],['a','b'],100,noXp);
 assert.equal(r.status,'FAIL');assert.ok(r.issues.some(x=>x.includes('Invalid RAM')));assert.ok(r.issues.some(x=>x.includes('Target conflict')));assert.ok(r.issues.some(x=>x.includes('budget')));
});
