import test from 'node:test';
import assert from 'node:assert/strict';
import {createProgress} from '../../Core/UI/progress.js';
import {main as ipvgo} from '../../Manager/IPvGO/ipvgo-manager.js';
test('progress exposes raw rendering failure',()=>{const old=globalThis.React;try{globalThis.React={createElement:()=>({}),useState(){},useEffect(){}};const lines=[];const p=createProgress({tprint:s=>lines.push(s),tprintRaw(){throw Error('raw rejected');}},'test');p.report('phase',1,1);p.done('done');assert.match(lines.join(' '),/Progress fallback: Error: raw rejected/);assert.match(lines.join(' '),/100%/);}finally{globalThis.React=old;}});
test('IPvGO play bounded by turn limit; does not reset board',async()=>{let moves=0;const ns={args:['--play',2],getHostname:()=> 'home',getScriptName:()=> 'Manager/IPvGO/ipvgo-manager.js',getResetInfo:()=>({currentNode:1,lastNodeReset:0,lastAugReset:0}),fileExists:()=>false,ps:()=>[],tprint(){},sleep:async()=>{},go:{getBoardState:()=>['..','..'],getCurrentPlayer:()=> 'Black',analysis:{getValidMoves:()=>[[true,true],[true,true]]},makeMove:async()=>{moves++;}}};await ipvgo(ns);assert.equal(moves,2);});
test('IPvGO check does not submit moves',async()=>{let moves=0;await ipvgo({args:['--check'],tprint(){},go:{getBoardState:()=>['.'],getCurrentPlayer:()=> 'Black',makeMove:async()=>{moves++;}}});assert.equal(moves,0);});
