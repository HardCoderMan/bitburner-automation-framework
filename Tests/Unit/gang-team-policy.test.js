import test from 'node:test';
import assert from 'node:assert/strict';
import {gangTeamPlan} from '../../Manager/Gang/gang-manager.js';
const task=(name,baseWanted,baseRespect,baseMoney,difficulty=1)=>({name,isHacking:true,baseWanted,baseRespect,baseMoney,difficulty});
const tasks=[task('Ethical Hacking',-1,0,0),task('Respect',1,10,2),task('Money',1,1,20),task('Train Hacking',0,0,0)];
const g={isHacking:true,territoryWarfareEngaged:false,wantedPenalty:.89,wantedLevel:10,wantedLevelGainRate:1,respectForNextRecruit:10};
const members=[{name:'a',hack:400,task:'Money'},{name:'b',hack:300,task:'Money'},{name:'c',hack:200,task:'Ethical Hacking'},{name:'d',hack:500,task:'Territory Warfare'}];
test('normal recovery escalates one member while keeping current reducer',()=>{
 const r=gangTeamPlan(g,members,tasks);
 assert.deepEqual(r,[{name:'a',from:'Money',task:'Ethical Hacking'},{name:'b',from:'Money',task:'Respect'}]);
});
test('negative observed wanted gain retains reducer without extra escalation',()=>{
 const r=gangTeamPlan({...g,wantedLevelGainRate:-1,wantedPenalty:.94},members,tasks);
 assert.equal(r.length,2);assert.ok(r.every(x=>x.task==='Respect'));
});
test('emergency recovery acts on nonwarfare members; active warfare preserves all',()=>{
 const r=gangTeamPlan({...g,wantedPenalty:.79},members,tasks);
 assert.equal(r.length,2);assert.ok(r.every(x=>x.task==='Ethical Hacking'));
 assert.deepEqual(gangTeamPlan({...g,territoryWarfareEngaged:true},members,tasks),[]);
});
test('recovered penalty releases reducers; full team ranks money and malformed data stops',()=>{
 const r=gangTeamPlan({...g,wantedPenalty:.98,respectForNextRecruit:0},members,tasks);
 assert.deepEqual(r,[{name:'c',from:'Ethical Hacking',task:'Money'}]);
 assert.deepEqual(gangTeamPlan({...g,wantedPenalty:NaN},members,tasks),[]);
 assert.deepEqual(gangTeamPlan(g,[members[0],members[0]],tasks),[]);
});
