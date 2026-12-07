import test from 'node:test';
import assert from 'node:assert/strict';
import {jointRoi} from '../../Core/Resources/joint-roi.js';
import {readFileSync} from 'node:fs';
const hs=[{host:'a',quota:2},{host:'b',quota:2}], initial=new Map([['a',{target:'X'}],['b',{target:'Y'}]]);
test('joint model improves feasible plans without mutating input',()=>{const r=jointRoi(hs,['X','Y'],initial,4,(h,t)=>h.host==='a'&&t==='Y'?[0,10,20,30]:h.host==='b'&&t==='X'?[0,9,18,27]:[0,1,2,3]);assert.ok(r.value>r.baseline);assert.ok(r.used<=4);assert.equal(new Set([...r.plan.values()].map(x=>x.target)).size,2);assert.equal(initial.get('a').target,'X');assert.equal(hs[0].quota,2);});
test('joint model retains feasible assignment when nothing improves',()=>{const r=jointRoi(hs,['X','Y'],initial,4,()=>[0,1,2,3]);assert.equal(r.value,4);assert.equal(r.used,4);assert.throws(()=>jointRoi(hs,['X','Y'],initial,3,()=>[0,1,2,3]));});
test('release metadata and license agree',()=>{const pkg=JSON.parse(readFileSync('package.json','utf8'));assert.equal(pkg.license,'MIT');assert.equal(pkg.private,true);assert.ok(readFileSync('LICENSE','utf8').includes('Copyright (c) 2026 Soner Taşcı'));assert.ok(readFileSync('.github/CODEOWNERS','utf8').includes('@HardCoderMan'));});
