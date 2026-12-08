import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {waveLimit} from '../../Core/Resources/batch-budget.js';
test('batch timing source does not use DOM-like window identifier',()=>{
 for(const p of ['../../Manager/Hacking/cloud-batch-manager.js','../../Core/Resources/batch-budget.js']){
  const source=readFileSync(new URL(p,import.meta.url),'utf8');
  assert.doesNotMatch(source,/\bwindow\b/);
 }
});
test('renamed wave slot parameter retains independent quota, timing and RAM bounds',()=>{
 assert.equal(waveLimit(128,3,1000,4),3);
 assert.equal(waveLimit(2,128,1000,4),2);
 assert.equal(waveLimit(128,128,15,4),3);
 assert.equal(waveLimit(128,128,0,4),0);
 assert.equal(waveLimit(128,NaN,1000,4),0);
});
