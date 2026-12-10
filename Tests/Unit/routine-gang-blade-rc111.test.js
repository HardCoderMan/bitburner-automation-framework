import test from 'node:test';
import assert from 'node:assert/strict';
import {advancedEntry,sameManagerEntry,ADVANCED_LIGHT_PATHS} from '../../Core/Resources/advanced-entrypoints.js';
import {recruitGang} from '../../Manager/Gang/recruit-policy.js';
import {recoverBlade} from '../../Manager/Bladeburner/recovery-policy.js';
const gang='Manager/Gang/gang-manager.js',blade='Manager/Bladeburner/bladeburner-manager.js';
test('routine Gang and Bladeburner routing retains full advanced modes and logical identity',()=>{
 for(const [p,mode,light] of [[gang,'--recruit','Manager/Gang/gang-recruit.js'],[blade,'--recover','Manager/Bladeburner/bladeburner-recover.js']]){
  assert.equal(advancedEntry(p,[mode]),light);assert.equal(advancedEntry(p,[]),light);assert.equal(advancedEntry(p,['--manage']),p);assert.equal(sameManagerEntry(p,light),true);assert.ok(ADVANCED_LIGHT_PATHS.includes(light));
 }
 assert.equal(advancedEntry(blade,['--blackop']),blade);assert.equal(advancedEntry(gang,['--warfare']),gang);
});
test('routine recruit verifies membership and permission before mutation',()=>{
 const members=[],log={success:()=>{}},api={canRecruitMember:()=>members.length<2,getMemberNames:()=>[...members],recruitMember:n=>{members.push(n);return true;}};
 assert.equal(recruitGang(api,log,()=>true),2);assert.deepEqual(members,['BAF-1','BAF-2']);
 assert.throws(()=>recruitGang({...api,canRecruitMember:()=>true},log,()=>false),/safety gate/);
 assert.throws(()=>recruitGang({...api,canRecruitMember:()=>true,recruitMember:()=>true},log,()=>true),/unverified/);
});
test('routine recovery preserves active operations and rechecks current stamina and permission',()=>{
 const log={info:()=>{},success:()=>{}},ns={getHostname:()=> 'home',fileExists:()=>false};
 let action={type:'Operation',name:'Investigation'},calls=0,ratio=.4;
 const b={getCurrentAction:()=>action,startAction:(type,name)=>{calls++;action={type,name};return true;}};
 const ctx=()=>({b,stamina:40,max:100,current:action,permitted:()=>true,freshStamina:()=>ratio});
 assert.equal(recoverBlade(ns,log,ctx(),'--recover'),true);assert.equal(calls,0);
 action=null;ratio=.8;assert.equal(recoverBlade(ns,log,ctx(),'--recover'),true);assert.equal(calls,0);
 ratio=.4;assert.equal(recoverBlade(ns,log,{...ctx(),permitted:()=>false},'--recover'),true);assert.equal(calls,0);
 assert.equal(recoverBlade(ns,log,ctx(),'--recover'),true);assert.equal(calls,1);assert.equal(action.name,'Hyperbolic Regeneration Chamber');
});
