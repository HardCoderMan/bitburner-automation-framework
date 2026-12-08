import test from 'node:test';
import assert from 'node:assert/strict';
import {validateTakeoverSnapshot,preflightLegacyRestore} from '../../Core/Supervisor/system.js';
const entry={host:'home',filename:'scheduler.js',threads:1,args:[]};
const snapshot=processes=>({status:'active',data:{restored:false,processes}});
test('legacy restoration admits only canonical home legacy managers, startup last, without mutating stored list',()=>{
 const original=[{...entry,filename:'startup.js'},entry];
 assert.deepEqual(validateTakeoverSnapshot(snapshot(original)).map(p=>p.filename),['scheduler.js','startup.js']);
 assert.equal(original[0].filename,'startup.js');
});
test('legacy restoration rejects foreign paths, remote invocations, invalid threads and unsafe args',()=>{
 for(const p of [{...entry,filename:'user.js'},{...entry,filename:'../startup.js'},{...entry,host:'n00dles'},{...entry,threads:0},{...entry,threads:1.5},{...entry,args:[{}]},{...entry,args:[NaN]}])
  assert.throws(()=>validateTakeoverSnapshot(snapshot([p])),/Invalid legacy recovery entry/);
 assert.throws(()=>validateTakeoverSnapshot(snapshot([entry,entry])),/Duplicate/);
});
test('restore preflight rejects missing or invalid scripts before returning a plan',()=>{
 for(const ns of [{fileExists:()=>false,getScriptRam:()=>2},{fileExists:()=>true,getScriptRam:()=>NaN},{fileExists:()=>true,getScriptRam:()=>0}])
  assert.throws(()=>preflightLegacyRestore(ns,snapshot([entry])),/Missing or invalid/);
 assert.deepEqual(preflightLegacyRestore({fileExists:()=>true,getScriptRam:()=>2},snapshot([entry])),[entry]);
});
