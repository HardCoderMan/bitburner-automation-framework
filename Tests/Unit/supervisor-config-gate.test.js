import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createConfigGate} from '../../Core/Supervisor/supervisor.js';

function fixture(){
 let raw;
 const messages=[];
 const ns={getHostname:()=> 'home',fileExists:()=>raw!==undefined,read:()=>raw,tprint:s=>messages.push(s)};
 return {read:createConfigGate(ns),set:s=>{raw=s;},messages};
}
test('supervisor config gate pauses on blank or malformed edit and resumes without rewriting it',()=>{
 const f=fixture();
 f.set('{"batch":{"globalQuotas":true}}');
 assert.equal(f.read().batch.globalQuotas,true);
 f.set('');
 assert.equal(f.read(),null);
 f.set('{');
 assert.equal(f.read(),null);
 assert.equal(f.messages.length,1);
 f.set('{"batch":{"globalQuotas":true}}');
 assert.equal(f.read().batch.globalQuotas,true);
 assert.match(f.messages[1],/configuration valid/);
});
test('invalid config is not replaced by permissive or default settings',()=>{
 const f=fixture();
 for(const raw of ['{"version":2}','{"unknown":true}','null','{"batch":{"globalQuotas":"true"}}']){
  f.set(raw);
  assert.equal(f.read(),null);
 }
 assert.equal(f.messages.length,1);
});
test('missing config retains safe defaults; a later invalid episode is reported again',()=>{
 const f=fixture();
 assert.equal(f.read().batch.globalQuotas,false);
 f.set('');assert.equal(f.read(),null);
 f.set(undefined);assert.equal(f.read().batch.globalQuotas,false);
 f.set('broken');assert.equal(f.read(),null);
 assert.equal(f.messages.length,3);
});
