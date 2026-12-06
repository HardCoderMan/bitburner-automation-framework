import { test } from 'node:test';
import assert from 'node:assert/strict';
import { deriveCapabilities, collectCapabilities, checkRequirements, safeRead } from '../../Core/Capabilities/capabilities.js';
test('fresh BitNode', () => { const c = deriveCapabilities({currentNode:1,sourceFiles:{}}); assert.equal(c.singularity,false); assert.equal(c.formulas,null); });
test('active BitNode and Source-File', () => { assert.equal(deriveCapabilities({currentNode:4,sourceFiles:{}}).singularity,true); assert.equal(deriveCapabilities({currentNode:1,sourceFiles:{4:1}}).singularity,true); });
test('unknown is not permission', () => { assert.equal(deriveCapabilities().singularity,null); assert.equal(checkRequirements({flags:{singularity:null}},['singularity']).ready,false); });
test('safe failed read', () => { assert.equal(safeRead(()=>{throw Error('locked')}),null); });
test('read-only snapshot', () => { const ns={getResetInfo:()=>({currentNode:1,ownedSF:new Map([[4,2]]),lastAugReset:10,lastNodeReset:1}),fileExists:n=>n==='Formulas.exe',hasTorRouter:()=>false,stock:{hasTixApiAccess:()=>true,has4SDataTixApi:()=>false},cloud:{getServerNames:()=>[]},hacknet:{numNodes:()=>0}}; const s=collectCapabilities(ns); assert.equal(s.flags.singularity,true); assert.equal(s.flags.formulas,true); assert.equal(s.flags.cloud,true); assert.equal(s.flags.fourS,false); assert.equal(s.lastAugReset,10); });
test('requirements distinguish missing and unknown',()=>{assert.deepEqual(checkRequirements({flags:{a:true,b:false,c:null}},['a','b','c']),{ready:false,missing:['b'],unknown:['c']});});
test('report distinguishes available, locked and unknown without errors',async()=>{
    const {main}=await import('../../Core/Capabilities/capabilities.js'); const lines=[];
    await main({tprint:x=>lines.push(x),getResetInfo:()=>({currentNode:1,ownedSF:new Map()}),fileExists:()=>true});
    assert.ok(lines.some(x=>x.includes('✔ AVAILABLE')&&x.includes('formulas')));
    assert.ok(lines.some(x=>x.includes('⌛︎ LOCKED')&&x.includes('singularity')));
    assert.ok(lines.some(x=>x.includes('? UNKNOWN')&&x.includes('darknet')));
});
