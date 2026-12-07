import test from 'node:test';
import assert from 'node:assert/strict';
import {selectColdJointPlan} from '../../Core/Resources/joint-roi.js';
const hosts=[{host:'a',quota:2},{host:'b',quota:2}], targets=['X','Y'];
const initial=new Map([['a',{target:'X'}],['b',{target:'Y'}]]);
const curve=(h,t)=>h.host==='a'&&t==='Y'?[0,10,20,30]:h.host==='b'&&t==='X'?[0,9,18,27]:[0,1,2,3];
test('cold joint admission selects a positive feasible unique target plan',()=>{const r=selectColdJointPlan(hosts,targets,initial,4,curve);assert.ok(r.gain>=5);assert.ok(r.used<=4);assert.equal(r.plan.get('a').target,'Y');assert.equal(r.plan.get('b').target,'X');assert.equal([...r.plan.values()].reduce((n,p)=>n+p.value,0),r.value);assert.equal(initial.get('a').target,'X');assert.equal(hosts[0].quota,2);});
test('cold joint admission rejects no gain and below threshold',()=>{assert.equal(selectColdJointPlan(hosts,targets,initial,4,()=>[0,1,2,3]),null);assert.equal(selectColdJointPlan(hosts,targets,initial,4,curve,10000),null);});
test('cold joint admission rejects insufficient slots and invalid curves',()=>{assert.throws(()=>selectColdJointPlan(hosts,targets,initial,3,curve));assert.throws(()=>selectColdJointPlan(hosts,targets,initial,4,()=>[0,NaN,2]));assert.throws(()=>selectColdJointPlan(hosts,targets,initial,4,curve,-1));});
