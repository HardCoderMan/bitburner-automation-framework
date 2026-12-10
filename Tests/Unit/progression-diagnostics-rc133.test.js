import test from 'node:test';
import assert from 'node:assert/strict';
import {resolveConfig} from '../../Core/Config/config.js';
import {bestHacknetPayback} from '../../Manager/Hacknet/hacknet-manager.js';
test('existing configurations retain 24 hour ROI; bounded override is explicit',()=>{
 assert.equal(resolveConfig().resources.hacknetRoiHours,24);
 assert.equal(resolveConfig({resources:{cashReserveFraction:.1}}).resources.hacknetRoiHours,24);
 assert.equal(resolveConfig({resources:{hacknetRoiHours:72}}).resources.hacknetRoiHours,72);
 for(const x of [0,721,NaN,-1,'72'])assert.throws(()=>resolveConfig({resources:{hacknetRoiHours:x}}));
});
test('rejected money-node opportunity reports best finite marginal payback',()=>{
 const a={type:'core',index:0,cost:100,payback:90000},b={type:'ram',index:1,cost:200,payback:172800};
 assert.equal(bestHacknetPayback([null,{cost:1,payback:Infinity},b,a]),a);
 assert.equal(bestHacknetPayback([{cost:0,payback:1},{cost:1,payback:-1}]),null);
});
test('ROI override never implicitly authorizes faction switching, augmentation purchases or reset',()=>{
 const c=resolveConfig({resources:{hacknetRoiHours:72}});
 assert.equal(c.automation.autoSwitchFactionWork,false);
 assert.equal(c.automation.autoPurchaseAugmentations,false);
 assert.equal(c.automation.autoInstallAugmentations,false);
});
