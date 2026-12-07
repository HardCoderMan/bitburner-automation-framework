import test from 'node:test';
import assert from 'node:assert/strict';
import { update, restoreEntries } from '../../Tools/Updater/updater.js';
import { checksum } from '../../Tools/Installer/installer.js';
const path='/Core/Test/a.js', next='export const a=2;', old='export const a=1;';
function mock({existing=old, bad=false, active=false, fail=false}={}) {
 const files=new Map();if(existing!==null)files.set(path,existing);
 return {files,pid:7,ls:()=>[...files.keys()],scan:()=>[],ps:()=>active?[{filename:path}]:[],fileExists:p=>files.has(p),read:p=>files.get(p)??'',rm:p=>files.delete(p),write:async(p,t)=>{if(fail&&p===path&&t===next)throw Error('write failure');files.set(p,t);},wget:async(url,p)=>{files.set(p,url.split('?')[0].endsWith('manifest.json')?JSON.stringify({schema:1,version:'test',files:[{path:path.slice(1),checksum:checksum(next)}]}):bad?'bad':next);return true;}};
}
test('default check is nonmutating',async()=>{const ns=mock();assert.equal((await update(ns)).changed,1);assert.equal(ns.files.get(path),old);assert.equal(ns.files.size,1);});
test('apply updates and saves committed backup',async()=>{const ns=mock();const r=await update(ns,{apply:true});assert.equal(ns.files.get(path),next);const j=JSON.parse(ns.read(r.journal));assert.equal(j.status,'committed');assert.equal(j.entries[0].before,old);});
test('missing file is installed and recoverable',async()=>{const ns=mock({existing:null});const r=await update(ns,{apply:true});assert.equal(r.added,1);await restoreEntries(ns,JSON.parse(ns.read(r.journal)).entries);assert.equal(ns.files.has(path),false);});
test('checksum failure leaves old file',async()=>{const ns=mock({bad:true});await assert.rejects(update(ns,{apply:true}),/Checksum/);assert.equal(ns.files.get(path),old);});
test('active BAF blocks apply',async()=>{const ns=mock({active:true});await assert.rejects(update(ns,{apply:true}),/Stop BAF/);assert.equal(ns.files.get(path),old);});
test('write failure restores journal',async()=>{const ns=mock({fail:true});await assert.rejects(update(ns,{apply:true}),/write failure/);assert.equal(ns.files.get(path),old);const j=[...ns.files.values()].find(x=>x.includes('"status"'));assert.equal(JSON.parse(j).status,'restored');});
test('pending journal blocks update',async()=>{const ns=mock();ns.files.set('/BAF/update-journal-1.txt','{"status":"pending"}');await assert.rejects(update(ns),/Unfinished/);});
test('unchanged update creates no backup',async()=>{const ns=mock({existing:next});assert.equal((await update(ns,{apply:true})).journal,undefined);assert.equal(ns.files.size,1);});
test('restore refuses unexpected modifications',async()=>{const ns=mock({existing:'custom'});await assert.rejects(restoreEntries(ns,[{path,before:old,after:next}]),/Unexpected/);});
