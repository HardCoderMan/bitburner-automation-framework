import test from 'node:test';
import assert from 'node:assert/strict';
import {xpTargetReservation,incomeTargetAllowed,incomeTargets,adaptiveXpTargets,SCHEDULER_TARGETS} from '../../Core/Resources/engine.js';
function fixture(raw=null,ps={}){
 return {fileExists:()=>raw!==null,read:()=>raw,serverExists:()=>true,hasRootAccess:()=>true,ps:h=>ps[h]??[]};
}
test('adaptive XP reserves its target before income admission',()=>{
 const ns=fixture(JSON.stringify({mode:'adaptive',target:'megacorp'}));
 assert.deepEqual(xpTargetReservation(ns),{ok:true,target:'megacorp'});
 assert.equal(incomeTargetAllowed(ns,'megacorp'),false);
 assert.equal(incomeTargetAllowed(ns,'ecorp'),true);
 assert.equal(incomeTargetAllowed(fixture(),'megacorp'),true);
});
test('corrupt and legacy unscoped active XP records block income deployment',()=>{
 for(const raw of ['{','null',JSON.stringify({mode:'adaptive'}),JSON.stringify({mode:'invalid',target:'n00dles'})]){
  const ns=fixture(raw);assert.equal(xpTargetReservation(ns).ok,false);
  assert.equal(incomeTargetAllowed(ns,'ecorp'),false);
 }
});
test('XP excludes all reserved scheduler targets and observed income targets across hosts',()=>{
 const ns=fixture(null,{home:[{filename:'/Worker/Hacking/worker.js',args:['foodnstuff',7]}],cloud:[{filename:'/Worker/Batch/batch-loop.js',args:['megacorp',14,64]},{filename:'batch-worker.js',args:['ecorp','hack']},{filename:'unrelated.js',args:['nwo']}]});
 assert.deepEqual([...incomeTargets(ns,['home','cloud','cloud'])].sort(),['ecorp','foodnstuff','megacorp']);
 const excluded=adaptiveXpTargets(ns,['home','cloud']);for(const t of SCHEDULER_TARGETS)assert.ok(excluded.has(t));assert.ok(excluded.has('megacorp'));assert.ok(excluded.has('ecorp'));assert.ok(!excluded.has('nwo'));
});
