import test from 'node:test';
import assert from 'node:assert/strict';
import {compareAssignments,optimizeAssignments} from '../../Core/Resources/target-assignment.js';
import {execFileSync} from 'node:child_process';
import {VERSION} from '../../Core/Version/version.js';
import {readFileSync} from 'node:fs';
test('global comparison shows gain and switches without mutating original plan',()=>{
 const hosts=[{host:'a'},{host:'b'}],targets=['x','y'];
 const baseline=new Map([['a',{target:'x',value:1}],['b',{target:'y',value:1}]]);
 const optimum=optimizeAssignments(hosts,targets,(h,t)=>h.host==='a'&&t==='y'?9:h.host==='b'&&t==='x'?8:1);
 const result=compareAssignments(baseline,optimum);
 assert.equal(result.baseline,2);assert.equal(result.candidate,17);assert.equal(result.gainPercent,750);assert.equal(result.changes.length,2);assert.equal(baseline.get('a').target,'x');
});
test('comparison handles zero baseline and idle hosts without misleading percent',()=>{
 const r=compareAssignments(new Map(),new Map([['a',{target:'x',value:10}]]));assert.equal(r.gainPercent,null);assert.deepEqual(r.changes,[{host:'a',from:null,to:'x'}]);
});
test('release version gate accepts matching tag and rejects incorrect tag',()=>{
 const run=t=>execFileSync(process.execPath,['Tools/Release/verify-tag.mjs',t],{stdio:'pipe'});
 assert.match(run(`v${VERSION}`).toString(),/Version checks passed/);assert.throws(()=>run('v0.0.0'));
});
test('npm publication prevented and website sitemap agrees with canonical',()=>{
 const pkg=JSON.parse(readFileSync('package.json'));assert.equal(pkg.private,true);
 const html=readFileSync('site/index.html','utf8'),xml=readFileSync('site/sitemap.xml','utf8');assert.ok(html.includes(`rel="canonical" href="${pkg.homepage}"`));assert.ok(xml.includes(`<loc>${pkg.homepage}</loc>`));
});
