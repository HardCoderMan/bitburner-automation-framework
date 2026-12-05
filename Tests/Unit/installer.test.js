import test from 'node:test';
import assert from 'node:assert/strict';
import {install,checksum,validateManifest} from '../../Tools/Installer/installer.js';
const path='Core/Test/a.js', text='export const a=1;';
function mock({existing, bad=false, fail=false}={}){const files=new Map();if(existing!==undefined)files.set('/'+path,existing);return {files,pid:1,fileExists:p=>files.has(p),read:p=>files.get(p)??'',rm:p=>files.delete(p),write:async(p,t)=>files.set(p,t),wget:async(url,p)=>{if(fail&&url.endsWith('.js'))return false;files.set(p,url.endsWith('manifest.json')?JSON.stringify({schema:1,version:'test',files:[{path,checksum:checksum(text)}]}):bad?'bad':text);return true;}};}
test('installs verified missing files',async()=>{const ns=mock();assert.equal((await install(ns)).missing,1);assert.equal(ns.files.get('/'+path),text);});
test('check does not install',async()=>{const ns=mock();await install(ns,{check:true});assert.equal(ns.files.size,0);});
test('existing identical file retained',async()=>{const ns=mock({existing:text});assert.equal((await install(ns)).missing,0);});
test('conflict does not overwrite',async()=>{const ns=mock({existing:'old'});await assert.rejects(install(ns),/differs/);assert.equal(ns.files.get('/'+path),'old');});
test('checksum mismatch rejects',async()=>{const ns=mock({bad:true});await assert.rejects(install(ns),/Checksum/);assert.equal(ns.files.size,0);});
test('download failure rejects',async()=>{const ns=mock({fail:true});await assert.rejects(install(ns),/Download failed/);assert.equal(ns.files.size,0);});
test('invalid path rejects',()=>assert.throws(()=>validateManifest({schema:1,version:'x',files:[{path:'Core/../a.js',checksum:'12345678'}]})));
test('invalid ref rejects',async()=>assert.rejects(install(mock(),{ref:'../x'}),/Invalid ref/));
