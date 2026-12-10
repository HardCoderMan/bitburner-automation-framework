import test from 'node:test';
import assert from 'node:assert/strict';
import {purchaseBlocker} from '../../Manager/Augmentation/purchase-manager.js';
const offer=(name,price=5e6,rep=100,required=100,prereqs=[])=>({name,faction:'CyberSec',price,rep,required,prereqs});
test('only eligible NeuroFlux is explicitly reported as policy-disabled',()=>{
 assert.match(purchaseBlocker([offer('NeuroFlux Governor'),offer('Other',1,0,100)],[],1e7,false),/automatic NeuroFlux purchases are disabled/);
});
test('permitted but unaffordable offers remain budget-blocked',()=>{
 assert.match(purchaseBlocker([offer('Other',2e7),offer('NeuroFlux Governor')],[],1e7,false),/remaining budget/);
 assert.match(purchaseBlocker([offer('NeuroFlux Governor')],[],1,true),/remaining budget/);
});
test('unmet reputation and prerequisites are not budget failures',()=>{
 assert.match(purchaseBlocker([offer('Other',1,0,100),offer('Another',1,100,100,['Missing'])],[],1e7,false),/reputation, prerequisites or ownership/);
});
