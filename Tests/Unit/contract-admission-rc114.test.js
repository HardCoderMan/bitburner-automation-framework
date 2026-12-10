import test from 'node:test';
import assert from 'node:assert/strict';
import {createSupervisor} from '../../Core/Supervisor/supervisor.js';
import {createRegistry} from '../../Core/Registry/registry.js';
import {resolveConfig} from '../../Core/Config/config.js';
const primary='Manager/Contract/contract-solver.js',broker='Manager/Contract/contract-broker.js';
const entries=[{id:'contracts-remote',script:broker,kind:'periodic',intervalMs:600000,args:['--once']},{id:'contracts',script:primary,kind:'periodic',intervalMs:600000,args:['--once']}];
function fixture(max=64,initial={},config={}){
 let now=1000;const calls=[],ps=[];const ram=p=>p===primary?24:p===broker?8:2;
 const ns={ps:()=>[...ps],fileExists:()=>true,getScriptRam:ram,getServerMaxRam:()=>max,getServerUsedRam:()=>12+ps.reduce((n,p)=>n+ram(p.filename),0),exec:(filename,host,threads,...args)=>{calls.push(filename);ps.push({filename,args,pid:calls.length,threads});return calls.length;}};
 const sup=createSupervisor(ns,createRegistry(entries),{clock:()=>now,initial});
 return {calls,ps,ns,advance:n=>now+=n,setMax:n=>max=n,tick:(enabled={contracts:true,'contracts-remote':true})=>sup.tick(resolveConfig(config),{flags:{}},{enabled,managedAdmission:true})};
}
test('Home solver wins even with the broker first in registry order; shared cadence prevents redundant passes',()=>{
 const f=fixture();f.tick();assert.deepEqual(f.calls,[primary]);f.ps.length=0;f.advance(599999);f.tick();assert.deepEqual(f.calls,[primary]);f.advance(1);f.tick();assert.deepEqual(f.calls,[primary,primary]);
});
test('lower RAM broker is admitted instead of an unaffordable primary and prevents immediate duplicate pass after RAM growth',()=>{
 const f=fixture(32);f.tick();assert.deepEqual(f.calls,[broker]);f.ps.length=0;f.setMax(64);f.advance(15000);f.tick();assert.deepEqual(f.calls,[broker]);f.advance(585000);f.tick();assert.deepEqual(f.calls,[broker,primary]);
});
test('running solver or broker with unexpected arguments blocks its peer',()=>{
 for(const path of [primary,broker]){const f=fixture(64);f.ps.push({filename:path,args:['manual'],pid:99,threads:1});f.tick();assert.deepEqual(f.calls,[]);}
});
test('remote-only profile and coordinated ROI mode never start the broker',()=>{
 const f=fixture(32);f.tick({contracts:false,'contracts-remote':true});assert.deepEqual(f.calls,[]);
 const g=fixture(32,{}, {resources:{coordinatedRoi:true}});g.tick();assert.deepEqual(g.calls,[]);
});
test('broker is not admitted if its measured RAM is equal to or higher than the primary',()=>{
 const f=fixture(32);f.ns.getScriptRam=p=>p===broker?24:p===primary?24:2;f.tick();assert.deepEqual(f.calls,[]);
});
