import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {checkStartupModules} from '../../Core/Supervisor/system.js';
import {joinCandidates,CITY_GROUPS,CITY_FACTIONS} from '../../Manager/Faction/faction-manager.js';
const source=p=>readFileSync(new URL('../../'+p,import.meta.url),'utf8');
test('faction compatibility exports use local bindings, not relative export-from declarations',()=>{
 assert.doesNotMatch(source('Manager/Faction/faction-manager.js'),/export\s*\{[^}]+\}\s*from\s/);
 assert.deepEqual(joinCandidates(['CyberSec','Aevum'],[],'none'),['CyberSec']);
 assert.ok(CITY_GROUPS.west.includes('Aevum'));assert.ok(CITY_FACTIONS.has('Aevum'));
});
test('backdoor avoids local travel identifier',()=>assert.doesNotMatch(source('Manager/Backdoor/backdoor-manager.js'),/\btravel\s*[=(]/));
test('invalid optional modules do not block ordinary core startup; strict takeover and core remain fail-closed',()=>{
 const modules=[{id:'hacking',script:'hack'},{id:'root',script:'root'},{id:'faction',script:'faction'}];
 const enabled={hacking:true,root:true,faction:true};
 const ns={fileExists:()=>true,getScriptRam:p=>p==='faction'?0:2};
 assert.deepEqual(checkStartupModules(ns,modules,enabled),['faction']);
 assert.throws(()=>checkStartupModules(ns,modules,enabled,{strict:true}),/Missing\/invalid faction/);
 assert.throws(()=>checkStartupModules({...ns,getScriptRam:()=>0},modules,enabled),/Missing\/invalid hack/);
});
