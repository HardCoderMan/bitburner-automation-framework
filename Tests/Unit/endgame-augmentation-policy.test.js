import test from 'node:test';
import assert from 'node:assert/strict';
import {endgameOffer,progressionFactionTarget,eligible,factionTargets} from '../../Manager/Augmentation/augmentation-policy.js';
import {autoPurchaseAllowed} from '../../Manager/Augmentation/purchase-manager.js';
const pill={name:'The Red Pill',faction:'Daedalus',rep:100,required:1000,price:0,prereqs:[]};
const aug={name:'A',faction:'CyberSec',rep:10,required:20,price:10,prereqs:[]};
test('reachable Red Pill reputation is prioritized without enabling purchase',()=>{
 assert.equal(progressionFactionTarget([aug,pill],[],100).name,'The Red Pill');
 assert.equal(progressionFactionTarget([aug,pill],['The Red Pill'],100).name,'A');
 assert.equal(progressionFactionTarget([aug,{...pill,prereqs:['missing']}],[],100).name,'A');
 assert.equal(endgameOffer([{...pill,rep:1000}],[]).required,1000);
 assert.equal(eligible([{...pill,rep:1000}],[],100).length,0);
 assert.equal(factionTargets([pill],[]).length,0);
});
test('scheduled augmentation buying requires both permissions and unique managed supervisor',()=>{
 const p={status:'active',data:{enabled:{'aug-purchase':true}}},cfg={autoPurchaseAugmentations:true},sup={filename:'Core/Supervisor/supervisor.js',args:['--managed']};
 assert.equal(autoPurchaseAllowed(p,cfg,[sup]),true);
 assert.equal(autoPurchaseAllowed(p,{},[sup]),false);
 assert.equal(autoPurchaseAllowed({status:'stale',data:p.data},cfg,[sup]),false);
 assert.equal(autoPurchaseAllowed({status:'active',data:{enabled:{}}},cfg,[sup]),false);
 assert.equal(autoPurchaseAllowed(p,cfg,[]),false);
 assert.equal(autoPurchaseAllowed(p,cfg,[sup,sup]),false);
});
