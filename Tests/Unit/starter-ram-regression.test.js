import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {rootPlan,discover} from '../../Core/Resources/root-plan.js';
import {MODULES} from '../../Core/Registry/modules.js';
const source=p=>readFileSync(new URL('../../'+p,import.meta.url),'utf8');
test('starter and growth paths avoid local identifiers colliding with expensive contract API',()=>{
 for(const p of ['Core/Bootstrap/bootstrap.js','Manager/Root/root-manager.js','Manager/Home/home-growth.js','Core/Resources/root-plan.js','Core/Bootstrap/ownership.js']){
  assert.doesNotMatch(source(p),/\b(?:const|let|var)\s+attempt\b/);
  assert.doesNotMatch(source(p),/\battempt\s*\./);
 }
});
test('bootstrap imports lightweight root planning, helpers import ownership only',()=>{
 assert.match(source('Core/Bootstrap/bootstrap.js'),/from '\.\.\/Resources\/root-plan\.js'/);
 assert.doesNotMatch(source('Core/Bootstrap/bootstrap.js'),/from ['"][^'"\n]*root-manager\.js/);
 for(const p of ['cloud-seed','program-phase','stop-workers']){
  assert.match(source('Core/Bootstrap/'+p+'.js'),/from '\.\/ownership\.js'/);
  assert.doesNotMatch(source('Core/Bootstrap/'+p+'.js'),/from '\.\/bootstrap\.js'/);
 }
});
test('shared root planner includes newly unlocked hosts and runs every minute',()=>{
 const ns={scan:h=>h==='home'?['new']:['home'],fileExists:f=>f==='BruteSSH.exe'||f==='FTPCrack.exe',hasRootAccess:h=>h==='home',getServerNumPortsRequired:()=>2};
 assert.deepEqual(discover(ns),['home','new']);assert.deepEqual(rootPlan(ns).eligible,['new']);
 assert.equal(MODULES.find(m=>m.id==='root').intervalMs,60000);
});
