import test from 'node:test';
import assert from 'node:assert/strict';
import {freshHacknetQuote} from '../../Manager/Hacknet/hash-engine.js';
import {reclaimHomeShare} from '../../Core/Supervisor/supervisor.js';
test('fresh Hacknet quote rejects changed cost, stale node limit and invalid operations',()=>{
 let count=1,cost=20;
 const h={numNodes:()=>count,maxNumNodes:()=>3,getPurchaseNodeCost:()=>cost,getLevelUpgradeCost:(i,n)=>cost*n,getRamUpgradeCost:()=>cost,getCoreUpgradeCost:()=>cost,getCacheUpgradeCost:()=>cost};
 const buy={type:'buy',cost:20},level={type:'level',index:0,n:2,cost:40};
 assert.equal(freshHacknetQuote(h,buy),20);assert.equal(freshHacknetQuote(h,level),40);
 assert.equal(freshHacknetQuote(h,buy,1),null);cost=21;
 assert.equal(freshHacknetQuote(h,buy),null);assert.equal(freshHacknetQuote(h,level),null);
 assert.equal(freshHacknetQuote(h,{type:'core',index:2,cost:21}),null);
 assert.equal(freshHacknetQuote(h,{type:'cache',index:0,cost:21}),21);
 assert.equal(freshHacknetQuote(h,{type:'unknown',cost:21}),null);
 assert.equal(freshHacknetQuote(h,{...level,n:0}),null);
});
test('RAM reclaim refuses impossible ownership accounting and invalid process identity',()=>{
 const share={filename:'Worker/Share/share-ram.js',args:['baf-home-share'],threads:6,pid:1};
 let used=8,rows=[share];const killed=[];
 const ns={ps:()=>rows,getServerMaxRam:()=>16,getServerUsedRam:()=>used,getScriptRam:()=>2,kill:p=>{killed.push(p);return true;}};
 assert.equal(reclaimHomeShare(ns,10,2),false);assert.deepEqual(killed,[]);
 used=16;rows=[{...share,pid:0}];assert.equal(reclaimHomeShare(ns,8,2),false);
 rows=[share,share];assert.equal(reclaimHomeShare(ns,8,2),false);assert.deepEqual(killed,[]);
});
test('RAM reclaim revalidates process identity and actual free capacity before each kill',()=>{
 const share={filename:'Worker/Share/share-ram.js',args:['baf-home-share'],threads:4,pid:1};
 let reads=0;const killed=[];
 const ns={ps:()=>++reads===1?[share]:[{...share,args:['manual']}],getServerMaxRam:()=>16,getServerUsedRam:()=>16,getScriptRam:()=>2,kill:p=>{killed.push(p);return true;}};
 assert.equal(reclaimHomeShare(ns,6,2),false);assert.deepEqual(killed,[]);
});
