import test from 'node:test';
import assert from 'node:assert/strict';
import {bestAction,needsFieldAnalysis,chooseSkill,blackOpReady,bladeActionReplaceable} from '../../Manager/Bladeburner/bladeburner-manager.js';
const row={type:'Contract',name:'Tracking',count:1,low:.95,high:1,rep:2,time:1000};
test('only whole remaining actions and valid success bounds are eligible',()=>{
 assert.equal(bestAction([row]),row);
 for(const patch of [{count:.99},{count:Infinity},{low:.89},{high:.8},{high:1.1},{high:NaN}])assert.equal(bestAction([{...row,...patch}]),null);
});
test('field analysis requires uncertainty spanning productive threshold',()=>{
 assert.equal(needsFieldAnalysis([{...row,low:.75,high:.95}]),true);
 for(const patch of [{count:.5},{low:.4,high:.7},{low:.95,high:1},{low:.89,high:.91},{low:NaN}])assert.equal(needsFieldAnalysis([{...row,...patch}]),false);
});
test('one affordable approved skill selected deterministically',()=>{
 const rows=[{name:'Overclock',cost:4},{name:'Cloak',cost:4},{name:'Digital Observer',cost:8},{name:'Unknown',cost:1}];
 assert.equal(chooseSkill(rows,4).name,'Cloak');
 assert.equal(chooseSkill(rows,3),null);
 assert.equal(chooseSkill(rows,NaN),null);
});
test('BlackOp explicit safety threshold still requires full health, near-full stamina and certain success',()=>{
 const r={rank:100,requiredRank:100,stamina:99,max:100,hp:100,maxHp:100,low:1,count:1};
 assert.equal(blackOpReady(r),true);
 for(const patch of [{low:.999},{stamina:98},{hp:99},{rank:99},{count:.99}])assert.equal(blackOpReady({...r,...patch}),false);
});

test('low stamina must not authorize replacing an active or unknown Bladeburner action',()=>{
 assert.equal(bladeActionReplaceable(null),true);
 assert.equal(bladeActionReplaceable({type:'Idle'}),true);
 assert.equal(bladeActionReplaceable({type:'General',name:'Hyperbolic Regeneration Chamber'}),true);
 assert.equal(bladeActionReplaceable({type:'General',name:'Field Analysis'},true),true);
 for(const action of [undefined,{}, {type:'Operation',name:'Investigation'},{type:'BlackOp',name:'X'},{type:'General',name:'Field Analysis'}])assert.equal(bladeActionReplaceable(action),false);
});
test('impossible health or stamina cannot authorize BlackOp',()=>{
 const r={rank:100,requiredRank:100,stamina:100,max:100,hp:100,maxHp:100,low:1,count:1};
 assert.equal(blackOpReady({...r,stamina:101}),false);
 assert.equal(blackOpReady({...r,hp:101}),false);
});
