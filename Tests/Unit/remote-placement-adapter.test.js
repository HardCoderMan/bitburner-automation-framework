import test from 'node:test';
import assert from 'node:assert/strict';
import {remoteHostRows,prepareRemoteCapacity,managerPlacement} from '../../Core/Resources/manager-placement.js';
const worker={filename:'Worker/Hacking/worker.js',pid:7,threads:4,args:['n00dles',7]};
function fixture(){
 let ps=[worker,{filename:'manual.js',pid:8,threads:2,args:[]}],cloud=[],allowed=true;
 const killed=[],ns={hasRootAccess:()=>true,serverExists:()=>true,getServerMaxRam:()=>16,getServerUsedRam:()=>ps.reduce((n,p)=>n+p.threads*2,0),getScriptRam:()=>2,ps:()=>[...ps],kill:pid=>{killed.push(pid);ps=ps.filter(p=>p.pid!==pid);return true;}};
 return {ns,killed,options:{allowed:()=>allowed,cloudHosts:()=>cloud},setCloud:x=>cloud=x,block:()=>allowed=false};
}
test('shared inventory excludes home/cloud, deduplicates hosts and counts exact starter RAM',()=>{
 const f=fixture(),rows=remoteHostRows(f.ns,['home','a','a','cloud'],['cloud']);
 assert.equal(rows.length,1);assert.equal(rows[0].reclaim,8);assert.equal(managerPlacement(rows,12)[0].host,'a');
});
test('guarded reclaim leaves manual work untouched and refuses impossible requests',()=>{
 const f=fixture();assert.equal(prepareRemoteCapacity(f.ns,'a',13,f.options).ok,false);assert.deepEqual(f.killed,[]);
 assert.deepEqual(prepareRemoteCapacity(f.ns,'a',12,f.options),{ok:true,reclaimed:1});assert.deepEqual(f.killed,[7]);
});
test('fresh cloud membership and revoked policy prevent eviction',()=>{
 const f=fixture();f.setCloud(['a']);assert.equal(prepareRemoteCapacity(f.ns,'a',12,f.options).ok,false);
 f.setCloud([]);f.block();assert.equal(prepareRemoteCapacity(f.ns,'a',12,f.options).ok,false);assert.deepEqual(f.killed,[]);
});

test('duplicate or invalid starter RAM accounting cannot authorize eviction',()=>{
 for(const bad of ['duplicate','zero','nan','negative']){
  const f=fixture();
  if(bad==='duplicate')f.ns.ps=()=>[worker,worker];
  else f.ns.getScriptRam=()=>bad==='zero'?0:bad==='negative'?-2:NaN;
  assert.equal(prepareRemoteCapacity(f.ns,'a',12,f.options).ok,false);
  assert.deepEqual(f.killed,[]);
 }
});
test('invalid live RAM after reclaim cannot be mistaken for sufficient free capacity',()=>{
 const f=fixture(),kill=f.ns.kill;
 f.ns.kill=pid=>{const ok=kill(pid);f.ns.getServerUsedRam=()=>NaN;return ok;};
 assert.equal(prepareRemoteCapacity(f.ns,'a',12,f.options).ok,false);
 assert.deepEqual(f.killed,[7]);
});
test('fresh capacity is checked again before any reclaim',()=>{
 const f=fixture();let n=0;
 f.ns.getServerUsedRam=()=>++n===1?12:NaN;
 assert.equal(prepareRemoteCapacity(f.ns,'a',12,f.options).ok,false);
 assert.deepEqual(f.killed,[]);
});
