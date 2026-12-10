import test from 'node:test';
import assert from 'node:assert/strict';
import {sameBladeAction,startVerifiedBladeAction,investSkill} from '../../Manager/Bladeburner/bladeburner-manager.js';
test('action identity distinguishes unknown, idle and conflicting action',()=>{
 assert.equal(sameBladeAction(null,null),true);
 assert.equal(sameBladeAction(undefined,undefined),false);
 assert.equal(sameBladeAction({type:'Contract',name:'A'},{type:'Contracts',name:'A'}),true);
 assert.equal(sameBladeAction({type:'Operation',name:'A'},{type:'Operation',name:'B'}),false);
});
test('action mutation requires fresh permission, eligibility and exact prior identity',()=>{
 let calls=0,current=null;
 const b={getCurrentAction:()=>current,startAction:(type,name)=>{calls++;current={type,name};return true;}};
 assert.equal(startVerifiedBladeAction(b,null,'General','Diplomacy',()=>false),false);
 assert.equal(startVerifiedBladeAction(b,null,'General','Diplomacy',()=>true,()=>false),false);
 current={type:'Operation',name:'A'};
 assert.equal(startVerifiedBladeAction(b,null,'General','Diplomacy',()=>true),false);
 current=null;assert.equal(startVerifiedBladeAction(b,null,'General','Diplomacy',()=>true),true);assert.equal(calls,1);
});
test('contradictory action acknowledgement stops the pass',()=>{
 const b={getCurrentAction:()=>null,startAction:()=>true};
 assert.throws(()=>startVerifiedBladeAction(b,null,'General','Diplomacy',()=>true),/unverified/);
 b.startAction=()=>false;assert.equal(startVerifiedBladeAction(b,null,'General','Diplomacy',()=>true),false);
});
test('skill upgrade requires observed level delta',()=>{
 let level=1,calls=0;const b={getSkillNames:()=>['Cloak'],getSkillPoints:()=>100,getSkillUpgradeCost:()=>2,getSkillLevel:()=>level,upgradeSkill:()=>{calls++;level++;return true;}},log={success(){}};
 assert.equal(investSkill(b,log,()=>false),false);assert.equal(calls,0);
 assert.equal(investSkill(b,log),true);assert.equal(level,2);
 b.upgradeSkill=()=>true;assert.throws(()=>investSkill(b,log),/unverified/);
});
