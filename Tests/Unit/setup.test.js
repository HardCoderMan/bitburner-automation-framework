import test from 'node:test';
import assert from 'node:assert/strict';
import {install,checksum} from '../../Tools/Installer/installer.js';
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
