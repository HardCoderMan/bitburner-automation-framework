import test from 'node:test';
import assert from 'node:assert/strict';
import {createSupervisor,reclaimHomeShare} from '../../Core/Supervisor/supervisor.js';
import {createRegistry} from '../../Core/Registry/registry.js';
import {resolveConfig} from '../../Core/Config/config.js';
const service={id:'root',script:'root.js',kind:'service',enabled:true};
const periodic={id:'scan',script:'scan.js',kind:'periodic',intervalMs:300000,enabled:true};
function fixture(entries=[service],max=8){let now=1000; const ps=[],calls=[];const ns={ps:()=>[...ps],fileExists:()=>true,getScriptRam:()=>2,getServerMaxRam:()=>max,getServerUsedRam:()=>ps.length*2,exec:(filename,h,t,...args)=>{calls.push(filename);ps.push({filename,args,pid:calls.length});return calls.length;}};const s=createSupervisor(ns,createRegistry(entries),{clock:()=>now});return {s,ns,ps,calls,advance:n=>now+=n,tick:(options)=>s.tick(resolveConfig(),{flags:{}},options)};}
test('starts service only once',()=>{const f=fixture();f.tick();f.tick();assert.deepEqual(f.calls,['root.js']);});
test('restarts exited service after recovery cooldown',()=>{
    const f=fixture();

    f.tick();
    assert.equal(f.calls.length,1);

    f.ps.length=0;
    f.tick();
    assert.equal(f.calls.length,1);

    f.advance(14999);
    f.tick();
    assert.equal(f.calls.length,1);

    f.advance(1);
    f.tick();
    assert.equal(f.calls.length,2);
});
test('periodic interval respected',()=>{const f=fixture([periodic]);f.tick();f.ps.length=0;f.advance(299999);f.tick();assert.equal(f.calls.length,1);f.advance(1);f.tick();assert.equal(f.calls.length,2);});
test('paused and manual do not start',()=>{const f=fixture([service,{...periodic,kind:'manual'}]);f.tick({paused:true});assert.equal(f.calls.length,0);f.tick();assert.deepEqual(f.calls,['root.js']);});
test('small RAM starts when affordable',()=>{const f=fixture();assert.equal(f.tick()[0].status,'started');});
test('insufficient RAM waits',()=>{const f=fixture([service],2);assert.equal(f.tick()[0].status,'wait-ram');});
test('capability unknown blocks launch',()=>{const f=fixture([{...service,requires:['singularity']}]);f.tick();assert.equal(f.calls.length,0);});
test('different arguments do not duplicate service',()=>{const f=fixture();f.ps.push({filename:'/root.js',args:['other']});f.tick();assert.equal(f.calls.length,0);});
test('dependency starts only after service active',()=>{const f=fixture([service,{...periodic,dependencies:['root']}]);f.tick();assert.deepEqual(f.calls,['root.js']);f.tick();assert.deepEqual(f.calls,['root.js','scan.js']);});
test('failed exec does not consume interval',()=>{const f=fixture([periodic]);const exec=f.ns.exec;f.ns.exec=()=>0;assert.equal(f.tick()[0].status,'failed');f.ns.exec=exec;assert.deepEqual(f.tick(),[]);f.advance(15000);assert.equal(f.tick()[0].status,'started');});

test('coordinated RAM reclaims only tagged opportunistic share when it can satisfy request',()=>{
 const share='Worker/Share/share-ram.js';
 let ps=[{filename:share,args:['baf-home-share'],threads:5,pid:1},{filename:share,args:['manual'],threads:2,pid:2}];
 const killed=[];const ns={ps:()=>ps,getServerMaxRam:()=>16,getServerUsedRam:()=>2+ps.reduce((n,p)=>n+p.threads*2,0),getScriptRam:()=>2,kill:pid=>{killed.push(pid);ps=ps.filter(p=>p.pid!==pid);return true;}};
 assert.equal(reclaimHomeShare(ns,12,2),false);
 assert.deepEqual(killed,[]);
 assert.equal(reclaimHomeShare(ns,8,2),true);
 assert.deepEqual(killed,[1]);
 assert.equal(ps[0].pid,2);
});
test('coordinated supervisor admits ready service after reclaiming idle share RAM',()=>{
 const f=fixture([service],8);
 f.ps.push({filename:'Worker/Share/share-ram.js',args:['baf-home-share'],threads:3,pid:99});
 f.ns.getServerUsedRam=()=>f.ps.reduce((n,p)=>n+(p.threads??1)*2,0);
 f.ns.kill=pid=>{const i=f.ps.findIndex(p=>p.pid===pid);if(i<0)return false;f.ps.splice(i,1);return true;};
 assert.equal(f.s.tick(resolveConfig({resources:{coordinatedRam:true}}),{flags:{}})[0].status,'started');
 assert.deepEqual(f.calls,['root.js']);
 assert.equal(f.ps.some(p=>p.pid===99),false);
});

test('32 GB preserves measured CLI reserve and defers idle share manager',()=>{
 const entries=[
  {id:'root',script:'root.js',kind:'periodic',intervalMs:300000,enabled:true},
  {id:'hacking',script:'hack.js',kind:'service',enabled:true},
  {id:'notes',script:'notes.js',kind:'service',enabled:true},
  {id:'share',script:'share.js',kind:'service',enabled:true}];
 const ram={'root.js':2.6,'hack.js':7.2,'notes.js':3.55,'share.js':4.95,'Core/Commands/commands.js':10.45,'Core/Supervisor/system.js':7,'Core/Diagnostics/health.js':5,'Worker/Share/share-ram.js':2};
 const f=fixture(entries,32);
 f.ns.getScriptRam=p=>ram[p]??0;
 f.ns.getServerUsedRam=()=>8+f.ps.reduce((n,p)=>n+ram[p.filename],0);
 const events=f.tick();
 assert.deepEqual(f.calls,['root.js','hack.js','notes.js']);
 assert.equal(events.find(x=>x.id==='share').status,'wait-ram');
 assert.ok(32-f.ns.getServerUsedRam()>=10.45);
});
