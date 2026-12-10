import test from 'node:test';
import assert from 'node:assert/strict';
import {hacknetRoiRejection} from '../../Manager/Hacknet/hacknet-manager.js';
import {ordinaryOptions} from '../../Manager/Hacknet/hacknet-seed.js';
const h={numNodes:()=>1,maxNumNodes:()=>1,getNodeStats:()=>({level:1,ram:1,cores:1,production:1}),getLevelUpgradeCost:()=>86401,getRamUpgradeCost:()=>Infinity,getCoreUpgradeCost:()=>Infinity};
test('fallback honors configured horizon and never bypasses the budget',()=>{
 assert.deepEqual(ordinaryOptions(h,100000),[]);
 assert.equal(ordinaryOptions(h,100000,86401)[0].kind,'level');
 assert.equal(ordinaryOptions(h,100000,172800)[0].cost,86401);
 assert.deepEqual(ordinaryOptions(h,86400,172800),[]);
 assert.deepEqual(ordinaryOptions(h,100000,NaN),[]);
});
test('near-boundary rejection shows positive excess and modeled marginal gain',()=>{
 const s=hacknetRoiRejection({payback:86400.01,gain:.09088,type:'level',index:0},86400);
 assert.match(s,/over 1s/);
 assert.match(s,/modeled gain \$0\.09088\/s/);
 assert.match(s,/level node 0/);
});
