import test from 'node:test';
import assert from 'node:assert/strict';
import {selectLiveMove} from '../../Core/Resources/joint-roi.js';
const hosts=[{host:'a'},{host:'b'}], initial=new Map([['a',{target:'x',value:100}],['b',{target:'y',value:50}]]);
test('migration never takes a currently assigned target and chooses greatest net gain',()=>{const r=selectLiveMove(hosts,['x','y','z'],initial,(h,t)=>t==='z'?(h.host==='a'?130:90):1000,()=>100);assert.equal(r.host,'b');assert.equal(r.target,'z');});
test('migration rejects insufficient gain and excessive prep',()=>{assert.equal(selectLiveMove(hosts,['z'],initial,()=>55,()=>1000),null);assert.equal(selectLiveMove(hosts,['z'],initial,()=>1000,()=>1800),null);});
