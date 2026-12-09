import test from 'node:test';
import assert from 'node:assert/strict';
import {install,checksum,setupStartPlan,setupProgress,createSetupDisplay} from '../../Tools/Installer/installer.js';
const core='Core/Test/a.js', tools=['Tools/Updater/updater.js','Tools/Rollback/rollback.js'];
function mock({bad=false,conflict=false,missing=false}={}){
 const remote=new Map([core,...tools].map(p=>[p,`// ${p}`]));
 const manifest={schema:1,version:'test',files:[{path:core,checksum:checksum(remote.get(core))}],tools:tools.map(path=>({path,checksum:checksum(remote.get(path))}))};
 if(missing)delete manifest.tools;
 if(bad)remote.set(tools[0],'corrupt');
 remote.set('manifest.json',JSON.stringify(manifest));
 const files=new Map(conflict?[[`/${tools[0]}`,'custom']]:[]);
 return {files,pid:4,fileExists:p=>files.has(p),read:p=>files.get(p),rm:p=>files.delete(p),write:async(p,v)=>files.set(p,v),wget:async(url,p)=>{const key=url.split('/main/')[1];if(!remote.has(key))return false;files.set(p,remote.get(key));return true;}};
}
test('setup installs core and both release tools',async()=>{const ns=mock();assert.equal((await install(ns,{setup:true})).files,3);assert.deepEqual([...ns.files.keys()].sort(),[core,...tools].map(p=>'/'+p).sort());assert.equal((await install(ns,{setup:true})).missing,0);});
test('setup check writes no installed files',async()=>{const ns=mock();assert.equal((await install(ns,{setup:true,check:true})).missing,3);assert.equal(ns.files.size,0);});
test('setup rejects corrupt tools before installation',async()=>{const ns=mock({bad:true});await assert.rejects(install(ns,{setup:true}),/Checksum/);assert.equal(ns.files.size,0);});
test('setup preserves conflicting tools',async()=>{const ns=mock({conflict:true});await assert.rejects(install(ns,{setup:true}),/Existing file differs/);assert.deepEqual([...ns.files.values()],['custom']);});
test('setup requires tool manifest',async()=>{const ns=mock({missing:true});await assert.rejects(install(ns,{setup:true}),/release tools/);assert.equal(ns.files.size,0);});

test('setup reports verified and installed counts without changing preview behavior',async()=>{
 const ns=mock(),events=[];await install(ns,{setup:true,check:true,onProgress:e=>events.push(e)});
 assert.deepEqual(events,[{phase:'VERIFYING',done:0,total:3},{phase:'VERIFYING',done:3,total:3}]);assert.equal(ns.files.size,0);
 events.length=0;await install(ns,{setup:true,onProgress:e=>events.push(e)});
 assert.deepEqual(events.slice(-2),[{phase:'INSTALLING',done:0,total:3},{phase:'INSTALLING',done:3,total:3}]);
});
test('auto-start uses replacement RAM and refuses existing installations or occupied Home',()=>{
 const ready={installed:true,missing:141,total:141,processes:[{pid:1}],pid:1,max:8,used:3.5,current:3.5,next:8};
 assert.equal(setupStartPlan(ready),null);
 assert.match(setupStartPlan({...ready,missing:0}),/fresh/);
 assert.match(setupStartPlan({...ready,processes:[{pid:1},{pid:2}]}),/idle/);
 assert.match(setupStartPlan({...ready,next:8.1}),/RAM/);
 assert.match(setupStartPlan({...ready,next:NaN}),/RAM/);
});

test('setup presentation reports real counts and handles zero/invalid totals',()=>{
 assert.equal(setupProgress({phase:'VERIFYING',done:70,total:141}).percent,49);
 assert.equal(setupProgress({phase:'INSTALLING',done:0,total:0}).percent,100);
 assert.equal(setupProgress({phase:'VERIFYING',done:142,total:141}).percent,null);
});
test('standalone text fallback is bounded and completes without UI dependencies',()=>{
 const lines=[],d=createSetupDisplay({tprint:s=>lines.push(s)},{check:false});
 for(let n=0;n<=100;n++)d.report({phase:'VERIFYING',done:n,total:100});
 for(let n=0;n<=100;n++)d.report({phase:'INSTALLING',done:n,total:100});
 d.done('INSTALLED','141 verified',['baf: ready']);d.fail('late');
 assert.ok(lines.length<=15);assert.ok(lines.some(s=>s.includes('100%')));assert.ok(lines.some(s=>s.includes('baf: ready')));assert.ok(!lines.some(s=>s.includes('late')));
});
