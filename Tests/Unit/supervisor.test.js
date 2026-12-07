import test from 'node:test';
import assert from 'node:assert/strict';
import {createSupervisor} from '../../Core/Supervisor/supervisor.js';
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
