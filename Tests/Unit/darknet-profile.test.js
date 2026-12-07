import test from 'node:test';
import assert from 'node:assert/strict';
import {profileFor} from '../../Core/Supervisor/system.js';
import {MODULES} from '../../Core/Registry/modules.js';
import {createRegistry} from '../../Core/Registry/registry.js';
test('managed Darknet remains explicit opt-in and bounded',()=>{const m=MODULES.find(x=>x.id==='darknet');assert.equal(m.kind,'periodic');assert.ok(m.intervalMs>=180000);assert.deepEqual(m.args,['--explore',2]);assert.equal(profileFor([]).enabled.darknet,false);assert.equal(profileFor(['--darknet']).enabled.darknet,true);assert.equal(profileFor(['--progression']).enabled.darknet,false);const r=createRegistry([m]);for(const flag of [false,null,true])assert.equal(r.plan({flags:{darknet:flag}},{enabled:{darknet:true},availableScripts:[m.script]})[0].autoStart,flag===true);});
