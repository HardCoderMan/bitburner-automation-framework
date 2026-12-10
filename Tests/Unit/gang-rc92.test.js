import test from 'node:test';
import assert from 'node:assert/strict';
import {gangRecruitOutcome,gangEquipmentOutcome,gangAscensionVerified,requireGangAdmission} from '../../Manager/Gang/gang-manager.js';
test('recruitment requires exact roster growth or unchanged rejection',()=>{
 assert.equal(gangRecruitOutcome(['A'],['A','B'],'B',true),'confirmed');
 assert.equal(gangRecruitOutcome(['A'],['A'],'B',false),'rejected');
 for(const [a,b,ack] of [[['A'],['B'],true],[['A'],['A','B'],false],[['A'],['A'],true],[['A'],['A','B','B'],true]])assert.equal(gangRecruitOutcome(a,b,'B',ack),'unknown');
});
test('equipment acknowledgement requires exact inventory delta',()=>{
 const a={name:'A',upgrades:['old'],augmentations:[]};
 assert.equal(gangEquipmentOutcome(a,{...a,upgrades:['old','new']},'new',true),'confirmed');
 assert.equal(gangEquipmentOutcome(a,a,'new',false),'rejected');
 assert.equal(gangEquipmentOutcome(a,{...a,upgrades:['new']},'new',true),'unknown');
 assert.equal(gangEquipmentOutcome(a,a,'new',true),'unknown');
});
test('ascension confirmation checks all relevant multiplier increases',()=>{
 const a={name:'A',hack_asc_mult:1,str_asc_mult:1,def_asc_mult:1,dex_asc_mult:1,agi_asc_mult:1};
 assert.equal(gangAscensionVerified(a,{...a,hack_asc_mult:2},true),true);
 assert.equal(gangAscensionVerified(a,a,true),false);
 assert.equal(gangAscensionVerified(a,{...a,str_asc_mult:2,def_asc_mult:2,dex_asc_mult:2,agi_asc_mult:2},false),true);
 assert.equal(gangAscensionVerified(a,{...a,str_asc_mult:2},false),false);
 assert.throws(()=>requireGangAdmission(()=>false),/safety gate/);
});
