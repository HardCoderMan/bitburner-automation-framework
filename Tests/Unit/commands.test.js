import test from 'node:test';
import assert from 'node:assert/strict';
import { ALIASES, main } from '../../Core/Commands/commands.js';
import {installAliases,removeAliases,main as aliasMain} from '../../Core/Commands/alias-tools.js';
import {printServerLink} from '../../Core/Terminal/terminal.js';
function mock(initial = []) {
    const aliases = new Map(initial), lines = [];
    return { aliases, lines, args: [], getHostname: () => 'home', tprint: x => lines.push(x), print: x => lines.push(x),
        ui: {getAllAliases: () => new Map(aliases), alias: (n,s,g) => aliases.set(n,{substitution:s,isGlobal:g}), unalias: n => aliases.delete(n)},
        scan: h => h === 'home' ? ['n00dles'] : ['home'], fileExists: () => false };
}
test('install and verify aliases', () => { const ns=mock(); assert.equal(installAliases(ns).baf,'installed'); assert.equal(ns.aliases.get('baf').substitution,ALIASES.baf); });
test('install is idempotent', () => { const ns=mock(); installAliases(ns); assert.equal(installAliases(ns).baf,'unchanged'); });
test('preserve existing aliases', () => { const ns=mock([['baf',{substitution:'custom',isGlobal:false}]]); assert.equal(installAliases(ns).baf,'conflict'); assert.equal(ns.aliases.get('baf').substitution,'custom'); });
test('remove only matching aliases', () => { const ns=mock(); installAliases(ns); ns.aliases.set('baf',{substitution:'custom',isGlobal:false}); assert.equal(removeAliases(ns).baf,'conflict'); assert.equal(ns.aliases.has('find-server'),false); });
test('failed API write is detected', () => { const ns=mock(); ns.ui.alias=()=>{}; assert.equal(installAliases(ns).baf,'failed'); });
test('help and unknown commands', async () => { const ns=mock(); await main(ns); assert.match(ns.lines.join(' '),/BAF Commands/); ns.args=['bad']; await main(ns); assert.match(ns.lines.join(' '),/Unknown command/); });
test('find-server fallback route', () => { const ns=mock(); const result=printServerLink(ns,'n00dles'); assert.equal(result.command,'home; connect n00dles'); });
test('invalid target rejected', async () => { const ns=mock(); ns.args=['find-server','a; killall']; assert.equal(await main(ns),undefined); assert.match(ns.lines.join(' '),/Usage/); });

function toolMock() {
 const ns=mock(); ns.fileExists=()=>true; ns.getScriptRam=()=>4; ns.getRunningScript=()=>({ramUsage:6,threads:1}); ns.getServerMaxRam=()=>8; ns.getServerUsedRam=()=>6; ns.calls=[]; ns.spawn=(...a)=>ns.calls.push(a); return ns;
}
test('update default apply and dispatcher exits via spawn',async()=>{const ns=toolMock();ns.args=['update'];await main(ns);assert.deepEqual(ns.calls,[['/Tools/Updater/updater.js',{threads:1,spawnDelay:0},'--apply']]);assert.match(ns.lines.join(' '),/Starting/);});
test('explicit update apply and ref',async()=>{const ns=toolMock();ns.args=['updater','--apply','--ref','main'];await main(ns);assert.deepEqual(ns.calls[0].slice(2),['--apply','--ref','main']);});
test('reject conflicting and unknown options',async()=>{const ns=toolMock();for(const args of [['update','--apply','--check'],['rollback','--bad'],['capabilities','--apply']]){ns.args=args;await main(ns);}assert.equal(ns.calls.length,0);});
test('rollback list and capability routes',async()=>{const ns=toolMock();ns.args=['rollback','--list'];await main(ns);ns.args=['capabilities'];await main(ns);assert.deepEqual(ns.calls.map(x=>x[0]),['/Tools/Rollback/rollback.js','/Core/Capabilities/capabilities.js']);});
test('missing tool and RAM guard',async()=>{const ns=toolMock();ns.args=['update'];ns.fileExists=()=>false;await main(ns);ns.fileExists=()=>true;ns.getScriptRam=()=>100;await main(ns);assert.equal(ns.calls.length,0);});

test('UI commands dispatch to isolated tools without invoking UI APIs',async()=>{
 const ns=toolMock();delete ns.ui;delete ns.scan;
 ns.args=['find-server','n00dles','--plain'];await main(ns);
 ns.args=['aliases','install'];await main(ns);
 assert.deepEqual(ns.calls,[['/Core/Terminal/terminal.js',{threads:1,spawnDelay:0},'n00dles','--plain'],['/Core/Commands/alias-tools.js',{threads:1,spawnDelay:0},'install']]);
 ns.args=['aliases','bad'];await main(ns);assert.equal(ns.calls.length,2);
});
test('isolated alias tool retains install/remove behavior',async()=>{
 const ns=mock();ns.args=['install'];await aliasMain(ns);assert.equal(ns.aliases.get('baf').substitution,ALIASES.baf);
 ns.args=['remove'];await aliasMain(ns);assert.equal(ns.aliases.size,0);
});
