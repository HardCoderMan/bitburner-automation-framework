import test from 'node:test';
import assert from 'node:assert/strict';
import {main as notes} from '../../Manager/Notes/note-scanner.js';
import {main as contracts} from '../../Manager/Contract/contract-solver.js';
import {MODULES} from '../../Core/Registry/modules.js';
import {inspectHealth} from '../../Core/Diagnostics/health.js';
function mock(){const writes=[],calls=[];return {args:['--once'],pid:1,writes,calls,getHostname:()=> 'home',getScriptName:()=> 'Manager/Contract/contract-solver.js',disableLog(){},tprint(){},print(){},ps:()=>[],scan:()=>[],ls:()=>[],fileExists:()=>false,read:()=>'',write:async(...a)=>writes.push(a),sleep:async()=>{throw Error('unexpected sleep');},codingcontract:{attempt(){calls.push('attempt');}}};}
test('maintenance registry schedules one bounded pass at existing intervals',()=>{
 for(const [id,intervalMs] of [['notes',120000],['contracts',600000]]){const m=MODULES.find(m=>m.id===id);assert.equal(m.kind,'periodic');assert.equal(m.intervalMs,intervalMs);assert.deepEqual(m.args,['--once']);}
 assert.ok(MODULES.findIndex(m=>m.id==='contracts')<MODULES.findIndex(m=>m.id==='notes'));
});
test('notes pass persists its home state and exits without sleeping',async()=>{const ns=mock();await notes(ns);assert.equal(ns.writes.length,1);assert.equal(ns.writes[0][0],'note-scanner-state.json');});
test('contract one-pass completes without sleeping and manual mode remains continuous',async()=>{const ns=mock();await contracts(ns);assert.deepEqual(ns.calls,[]);ns.args=[];await assert.rejects(contracts(ns),/unexpected sleep/);});
test('notes duplicate blocked and manual mode remains continuous',async()=>{const ns=mock();ns.ps=()=>[{pid:2,filename:'Manager/Notes/note-scanner.js'}];await notes(ns);assert.deepEqual(ns.writes,[]);ns.ps=()=>[];ns.args=[];await assert.rejects(notes(ns),/unexpected sleep/);});
test('periodic RAM wait is capacity-limited, not full health; scheduled idle is normal',()=>{
 const sup={host:'home',filename:'Core/Supervisor/supervisor.js',args:['--managed']},hack={host:'home',filename:'Manager/Hacking/scheduler.js'};
 const profile={status:'active',data:{enabled:{hacking:true,notes:true,contracts:true}}},caps={flags:{}};
 assert.equal(inspectHealth([sup,hack],profile,caps).healthy,true);
 const r=inspectHealth([sup,hack],profile,caps,false,['contracts']);assert.equal(r.healthy,false);assert.equal(r.capacityLimited,true);assert.deepEqual(r.deferred,['contracts']);
 const note={host:'home',filename:'Manager/Notes/note-scanner.js'};assert.equal(inspectHealth([sup,hack,note,note],profile,caps).healthy,false);
});
