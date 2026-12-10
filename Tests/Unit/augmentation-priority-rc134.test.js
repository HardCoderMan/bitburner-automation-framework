import test from 'node:test';
import assert from 'node:assert/strict';
import {resolveConfig} from '../../Core/Config/config.js';
import {augmentationRanks,eligible,progressionFactionTarget} from '../../Manager/Augmentation/augmentation-policy.js';
import {retainFactionWork,factionWorkTransition} from '../../Manager/Faction/faction-manager.js';
const offer=(name,faction,price,required=10,rep=0,prereqs=[])=>({name,faction,price,required,rep,prereqs});
test('owner preference selects reachable prerequisite before unrelated cheaper REP target',()=>{
 const rows=[offer('Preferred','A',100,20,0,['Prereq']),offer('Prereq','B',10,5),offer('Other','C',20,1)];
 assert.equal(progressionFactionTarget(rows,[],100).name,'Other');
 assert.equal(progressionFactionTarget(rows,[],100,'Preferred').name,'Prereq');
 assert.equal(progressionFactionTarget(rows,['Prereq'],100,'Preferred').name,'Preferred');
 assert.equal(progressionFactionTarget(rows,[],1,'Preferred').name,'Prereq');
 assert.equal(progressionFactionTarget(rows,[],100,'Unknown').name,'Other');
});
test('purchase ranking shares priority and protects affordability and prerequisites',()=>{
 const rows=[offer('Preferred','A',100,10,10,['Prereq']),offer('Prereq','B',10,10,10),offer('Expensive','C',200,10,10)];
 assert.equal(eligible(rows,[],200)[0].name,'Expensive');
 assert.equal(eligible(rows,[],200,{preferred:'Preferred'})[0].name,'Prereq');
 assert.equal(eligible(rows,['Prereq'],200,{preferred:'Preferred'})[0].name,'Preferred');
 assert.equal(eligible(rows,['Prereq'],50,{preferred:'Preferred'}).length,0);
 assert.equal(augmentationRanks([offer('Broken','A',1,1,0,['Missing'])],[],'Broken').size,0);
});
test('explicit preference can overcome lower-priority retention but cannot override work permission',()=>{
 const current={type:'FACTION',factionName:'C',factionWorkType:'hacking'},record={status:'active',data:{faction:'C',kind:'hacking'}},rows=[offer('Preferred','A',100),offer('Other','C',20)];
 const best=progressionFactionTarget(rows,[],100,'Preferred');
 assert.equal(retainFactionWork(current,rows,best,100),true);
 assert.equal(retainFactionWork(current,rows,best,100,augmentationRanks(rows,[],'Preferred')),false);
 assert.equal(factionWorkTransition(current,current,record,false),false);
 assert.equal(factionWorkTransition(current,current,{status:'missing'},true),false);
});
test('config preserves defaults and rejects duplicate or oversized priority lists',()=>{
 const c=resolveConfig({automation:{preferredAugmentations:'Preferred;Prereq'}});
 assert.equal(c.automation.preferredAugmentations,'Preferred;Prereq');
 assert.equal(c.automation.autoSwitchFactionWork,false);
 assert.equal(c.automation.autoPurchaseAugmentations,false);
 assert.equal(resolveConfig().automation.preferredAugmentations,'');
 assert.throws(()=>resolveConfig({automation:{preferredAugmentations:'A;A'}}));
 assert.throws(()=>resolveConfig({automation:{preferredAugmentations:'A'.repeat(121)}}));
});
