import test from 'node:test';
import assert from 'node:assert/strict';
import { ALIASES, installAliases, removeAliases, main } from '../../Core/Commands/commands.js';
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
test('find-server fallback route', async () => { const ns=mock(); ns.args=['find-server','n00dles']; const result=await main(ns); assert.equal(result.command,'home; connect n00dles'); });
test('invalid target rejected', async () => { const ns=mock(); ns.args=['find-server','a; killall']; assert.equal(await main(ns),undefined); assert.match(ns.lines.join(' '),/Usage/); });
