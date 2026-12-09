import test from 'node:test';
import assert from 'node:assert/strict';
import {progressionPlan,transitionAdvice,daemonReadiness} from '../../Manager/Progression/progression.js';
import {CREATION_PROGRAMS,creationCandidate} from '../../Manager/Programs/program-create.js';
test('unlock plan includes persistent Formulas and starting RAM, prioritizes current unfinished goal',()=>{
 const plan=progressionPlan(4,new Map([[1,1],[4,0]]));
 assert.equal(plan[0].node,4);assert.ok(plan.some(p=>p.node===5&&p.target===1));
 assert.equal(plan.some(p=>p.node===1),false);
 assert.ok(progressionPlan(4,new Map()).some(p=>p.node===1));
 const advice=transitionAdvice(plan,daemonReadiness(null,200),true).join(' ');
 assert.match(advice,/finish this BitNode/);assert.match(advice,/OWNED/);assert.match(advice,/does not grant/);assert.match(advice,/No transition recommended/);
 assert.match(transitionAdvice(plan,{ready:false,reason:'locked'},false).join(' '),/not sold on Darkweb/);
});
test('free utility creation uses actual eligibility, excludes special exit and purchase-only Darkscape',()=>{
 for(const id of ['AutoLink.exe','DeepscanV1.exe','ServerProfiler.exe','DeepscanV2.exe'])assert.ok(CREATION_PROGRAMS.some(p=>p.id===id));
 for(const id of ['b1t_flum3.exe','DarkscapeNavigator.exe'])assert.equal(CREATION_PROGRAMS.some(p=>p.id===id),false);
 assert.equal(creationCandidate([{id:'unknown',required:null,canBuy:null}],1000),null);
});
