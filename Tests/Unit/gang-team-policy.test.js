import test from 'node:test';
import assert from 'node:assert/strict';
import {gangTeamPlan,gangDevelopmentReady,safeAscensionCandidate,equipmentScore,developGang} from '../../Manager/Gang/gang-manager.js';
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

test('gang development requires verified inactive warfare and valid wanted penalty',()=>{
 assert.equal(gangDevelopmentReady(g),true);
 for(const patch of [{territoryWarfareEngaged:true},{territoryWarfareEngaged:undefined},{wantedPenalty:NaN},{wantedPenalty:1.1}])assert.equal(gangDevelopmentReady({...g,...patch}),false);
});
test('ascension ranks nonwarfare members and requires recovered wanted penalty',()=>{
 const names=['a','b','c','d','e','f'],api={getMemberInformation:name=>({task:name==='a'?'Territory Warfare':'Money'}),getAscensionResult:name=>({hack:name==='a'?4:name==='b'?2:1})};
 assert.equal(safeAscensionCandidate(api,{...g,wantedPenalty:.98},names),'b');
 assert.equal(safeAscensionCandidate(api,g,names),null);
 assert.equal(safeAscensionCandidate(api,{...g,wantedPenalty:.98,territoryWarfareEngaged:true},names),null);
 assert.equal(equipmentScore(true,{hack:Infinity}),0);
 assert.equal(equipmentScore(true,{hack:1.5}),.5);
});

test('development with unknown or active warfare performs no equipment or ascension calls',()=>{
 const ns={getHostname:()=> 'home',fileExists:()=>false,getResetInfo:()=>({currentNode:2,lastAugReset:0,lastNodeReset:0}),getServerMoneyAvailable:()=>1e12,gang:{getMemberNames:()=>['a'],getMemberInformation:()=>assert.fail('unsafe development'),purchaseEquipment:()=>assert.fail('unsafe purchase')}};
 for(const territoryWarfareEngaged of [undefined,true])assert.deepEqual(developGang(ns,{...g,territoryWarfareEngaged},{info(){}}),{ascended:0,bought:0});
});
