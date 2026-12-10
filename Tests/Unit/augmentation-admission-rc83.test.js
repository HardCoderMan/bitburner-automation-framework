import test from 'node:test';
import assert from 'node:assert/strict';
import {managedSupervisorPid,autoAugmentationDecision,verifiedAugmentationPurchase} from '../../Manager/Augmentation/augmentation-policy.js';
import {resetAuthorized} from '../../Manager/Augmentation/reset-manager.js';
const sup=(pid=7,args=['--managed'],threads=1)=>({filename:'Core/Supervisor/supervisor.js',pid,args,threads});
const profile={status:'active',data:{enabled:{'aug-purchase':true,'aug-reset':true}}};
const policy={autoPurchaseAugmentations:true,autoInstallAugmentations:true,augmentationResetMinimum:3};
test('augmentation controller requires unique exact managed identity',()=>{
 assert.equal(managedSupervisorPid([sup()]),7);
 for(const p of [[],[sup(7,[])],[sup(7,['--managed','--once'])],[sup(7,['--managed'],2)],[sup(),sup(8,[])],[sup(0)]])assert.equal(managedSupervisorPid(p),null);
});
test('automatic augmentation needs both opt-ins and valid controller',()=>{
 for(const id of ['aug-purchase','aug-reset']){
 assert.equal(autoAugmentationDecision(profile,policy,id,[sup()]),'AUTHORIZED');
 assert.equal(autoAugmentationDecision(profile,{},id,[sup()]),'CONFIG DISABLED');
 assert.equal(autoAugmentationDecision({status:'stale'},policy,id,[sup()]),'PROFILE DISABLED');
 assert.equal(autoAugmentationDecision(profile,policy,id,[sup(),sup(8)]),'SUPERVISOR UNAVAILABLE');
 }
});
test('verify purchase from exact multiset including repeatable NeuroFlux',()=>{
 assert.equal(verifiedAugmentationPurchase(['NeuroFlux Governor','A'],['A','NeuroFlux Governor','NeuroFlux Governor'],'NeuroFlux Governor'),true);
 assert.equal(verifiedAugmentationPurchase(['A'],['A','B'],'B'),true);
 for(const after of [['A'],['A','C'],['A','B','C'],['B'],null])assert.equal(verifiedAugmentationPurchase(['A'],after,'B'),false);
});
test('automatic reset threshold is strict and manual reset needs explicit confirmation',()=>{
 assert.equal(resetAuthorized('--auto',false,policy,2),false);
 assert.equal(resetAuthorized('--auto',false,policy,3),true);
 assert.equal(resetAuthorized('--auto',false,{...policy,autoInstallAugmentations:'yes'},3),false);
 assert.equal(resetAuthorized('--auto',false,{...policy,augmentationResetMinimum:0},3),false);
 assert.equal(resetAuthorized('--install',false,policy,3),false);
 assert.equal(resetAuthorized('--install',true,policy,1),true);
 assert.equal(resetAuthorized('--install',true,policy,1.5),false);
});
