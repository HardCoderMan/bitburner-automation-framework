import test from 'node:test';
import assert from 'node:assert/strict';
import {progressionPlan,transitionAdvice,daemonReadiness,verifiedSourceFiles,sourceFilePlan} from '../../Manager/Progression/progression.js';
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

test('invalid or contradictory Source-File inventory never certifies completed goals',()=>{
 for(const owned of [null,[[4,NaN]],[[4,1],[4,2]],[[0,1]],[[4,-1]],['broken']]){
  assert.equal(verifiedSourceFiles(4,owned),null);assert.deepEqual(progressionPlan(4,owned),[]);assert.deepEqual(sourceFilePlan(4,owned),[]);
 }
 assert.ok(verifiedSourceFiles(12,new Map([[12,50]])));
 assert.match(transitionAdvice(null,{ready:true},true).join(' '),/no unlock or transition recommendation/);
});
test('daemon readiness requires a verified root flag and valid hacking requirements',()=>{
 const d={hasAdminRights:true,requiredHackingSkill:100};
 assert.equal(daemonReadiness(d,100).ready,true);
 for(const patch of [{hasAdminRights:'true'},{hasAdminRights:undefined},{requiredHackingSkill:-1},{requiredHackingSkill:NaN}])assert.equal(daemonReadiness({...d,...patch},100).ready,false);
 assert.equal(daemonReadiness(d,-1).ready,false);
});
