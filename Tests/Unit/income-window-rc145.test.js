import test from 'node:test';
import assert from 'node:assert/strict';
import {incomeFleetSignature,createWindowEvidence} from '../../Analyzer/Income/income-analyzer.js';
const parent={filename:'Worker/Batch/batch-loop.js',args:['foodnstuff',14,3],threads:1};
const child={filename:'Worker/Batch/batch-worker.js',args:['foodnstuff','hack',0,'1:1',0],threads:9};
const row=(host='cloud-worker-0',ram=512,processes=[parent])=>({host,ram,processes});
test('canonical fleet signatures ignore only ephemeral batch children and retain allocation changes',()=>{
 const a=incomeFleetSignature([row(),row('cloud-worker-1',256,[])]);
 assert.equal(a,incomeFleetSignature([row('cloud-worker-1',256,[]),row('cloud-worker-0',512,[parent,child])]));
 assert.notEqual(a,incomeFleetSignature([row(),row('cloud-worker-1',512,[])]));
 assert.notEqual(incomeFleetSignature([row()]),incomeFleetSignature([row('cloud-worker-0',512,[{...parent,args:['foodnstuff',14,4]}])]));
 assert.equal(incomeFleetSignature([row('cloud-worker-0',512,[parent,parent])]),null);
 assert.equal(incomeFleetSignature([row('cloud-worker-0',512,[{filename:'other.js'}])]),null);
});
test('window detects even reverted changes and refuses missing samples',()=>{
 const e=createWindowEvidence(),obs=(signature,level=10,reset='epoch')=>e.observe({signature,level,reset});
 obs('a');obs('a');assert.equal(e.snapshot().status,'SAMPLED_STABLE');
 obs('b');obs('a');assert.equal(e.snapshot().status,'FLEET_CHANGED');assert.equal(e.snapshot().changes,2);
 obs(null);assert.equal(e.snapshot().status,'UNAVAILABLE');
});
test('level and epoch changes are explicit',()=>{
 const e=createWindowEvidence();e.observe({signature:'a',level:10,reset:'a'});e.observe({signature:'a',level:11,reset:'a'});
 assert.equal(e.snapshot().status,'SKILL_CHANGED');e.observe({signature:'a',level:11,reset:'b'});assert.equal(e.snapshot().status,'RESET_CHANGED');
});
