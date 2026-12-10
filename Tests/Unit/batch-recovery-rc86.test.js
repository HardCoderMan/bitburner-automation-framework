import test from 'node:test';
import assert from 'node:assert/strict';
import {launchBatchGroup,validBatchTiming,batchChildPids} from '../../Core/Resources/batch-budget.js';
test('complete group retains all PIDs and never cancels',()=>{
 const r=launchBatchGroup([1,2,3,4],x=>x,()=>assert.fail('unexpected stop'));
 assert.deepEqual(r,{complete:true,pids:[1,2,3,4]});
});
test('partial group retains every returned PID even if cancellation fails or throws',()=>{
 const stopped=[];
 const r=launchBatchGroup([1,2,3,4],x=>x===3?0:x,p=>{stopped.push(p);if(p===1)throw Error('cannot stop');return false;});
 assert.deepEqual(r,{complete:false,pids:[1,2]});assert.deepEqual(stopped,[1,2]);
 const thrown=launchBatchGroup([1,2],x=>{if(x===2)throw Error('launch failed');return 1;},()=>true);
 assert.deepEqual(thrown,{complete:false,pids:[1]});
});
test('reject invalid returned PID and do not start further jobs',()=>{
 const started=[];
 const r=launchBatchGroup([1,2,3],x=>{started.push(x);return x===2?1:x;},()=>false);
 assert.deepEqual(r,{complete:false,pids:[1]});assert.deepEqual(started,[1,2]);
});
test('restart detects same-target children, not unrelated workers; reject invalid timings',()=>{
 const child=(pid,target)=>({filename:'/Worker/Batch/batch-worker.js',pid,args:[target,'hack',10,'old:1',1]});
 assert.deepEqual(batchChildPids([child(4,'n00dles'),child(5,'foodnstuff'),child(0,'n00dles'),{filename:'manual.js',pid:6,args:['n00dles']}],'n00dles'),[4]);
 assert.equal(validBatchTiming(100,320,400),true);
 for(const t of [[NaN,320,400],[100,Infinity,400],[100,320,0],[500,320,400]])assert.equal(validBatchTiming(...t),false);
});
