import test from 'node:test';
import assert from 'node:assert/strict';
import {cloudIncomeKind} from '../../Core/Resources/income-worker.js';
import {creationCandidate,creationIdle,CREATION_PROGRAMS} from '../../Manager/Programs/program-create.js';
import {profileFor} from '../../Core/Supervisor/system.js';
test('sample direct starter, normal and batch hack workers only',()=>{
 const w={filename:'Worker/Hacking/worker.js',args:['foodnstuff',7]};
 assert.equal(cloudIncomeKind(w),'starter');
 assert.equal(cloudIncomeKind({...w,args:['n00dles','bootstrap']}),'starter');
 assert.equal(cloudIncomeKind({...w,args:['foodnstuff','bootstrap']}),null);
 assert.equal(cloudIncomeKind({...w,args:['foodnstuff',14]}),'normal');
 assert.equal(cloudIncomeKind({...w,args:['foodnstuff',9]}),null);
 assert.equal(cloudIncomeKind({filename:'Worker/Batch/batch-worker.js',args:['foodnstuff','hack']}),'batch');
 assert.equal(cloudIncomeKind({filename:'Worker/Batch/batch-worker.js',args:['foodnstuff','grow']}),null);
 assert.equal(cloudIncomeKind({filename:'Worker/Batch/batch-loop.js',args:['foodnstuff','hack']}),null);
});
test('free creation requires idle player, actual eligibility, unavailable purchase and explicit advanced profile',()=>{
 const r={id:'SQLInject.exe',owned:false,required:750,canBuy:false};
 assert.equal(creationCandidate([r],749),null);assert.equal(creationCandidate([r],750),r);
 assert.equal(creationCandidate([{...r,canBuy:true}],750),null);
 assert.equal(creationCandidate([{...r,canBuy:null}],750),null);
 assert.equal(creationCandidate([{...r,owned:true}],750),null);
 assert.equal(creationIdle(null,false),true);assert.equal(creationIdle({type:'FACTION'},false),false);
 assert.equal(creationIdle(null,null),false);assert.equal(creationIdle(null,true,true,{type:'General'}),false);
 assert.equal(creationIdle(null,true,true,{type:'Idle'}),true);
 assert.equal(CREATION_PROGRAMS.some(p=>p.id.toLowerCase().includes('flum')),false);
 assert.equal(profileFor(['--invest']).enabled['program-create'],false);
 assert.equal(profileFor(['--advanced']).enabled['program-create'],true);
});
