import test from 'node:test';
import assert from 'node:assert/strict';
import {validBoard,confirmedGoTurn,goMutationAllowed,main} from '../../Manager/IPvGO/ipvgo-manager.js';
test('reject incomplete, sparse, inconsistent or oversized legality mask',()=>{
 assert.equal(validBoard(['..','..'],[[true,true],[false,false]]),true);
 assert.equal(validBoard(['..','..'],[[true,true],[false,false],[false,false]]),false);
 assert.equal(validBoard(['X.','..'],[[true,true],[false,false]]),false);
 assert.equal(validBoard(['..','..'],[[true,,],[false,false]]),false);
 assert.equal(validBoard(Array(2),[[true,true],[false,false]]),false);
});
test('turn response must match documented outcome and player',()=>{
 assert.equal(confirmedGoTurn({type:'move',x:0,y:1},'Black',5),true);
 assert.equal(confirmedGoTurn({type:'pass'},'Black',5),true);
 assert.equal(confirmedGoTurn({type:'gameOver'},'None',5),true);
 for(const r of [null,{}, {type:'move',x:5,y:0},{type:'move',x:0.5,y:0},{type:'gameOver'}])assert.equal(confirmedGoTurn(r,'Black',5),false);
 assert.equal(confirmedGoTurn({type:'pass'},'White',5),false);
});
function fixture(){
 const lines=[],ps=[];let moves=0,reads=0;
 const ns={args:['--play',3],pid:1,getHostname:()=> 'home',getScriptName:()=> 'Manager/IPvGO/ipvgo-manager.js',getResetInfo:()=>({currentNode:4,lastNodeReset:1,lastAugReset:2}),fileExists:()=>false,ps:()=>ps,tprint:s=>lines.push(s),print:()=>{},sleep:async()=>{},go:{getCurrentPlayer:()=> 'Black',getBoardState:()=>{reads++;return ['.....','.....','.....','.....','.....'];},analysis:{getValidMoves:()=>Array.from({length:5},()=>Array(5).fill(true)),getStats:()=>({})},makeMove:async()=>{moves++;return {type:'pass'};},passTurn:async()=>{moves++;return {type:'pass'};}}};
 return {ns,ps,lines,moves:()=>moves,reads:()=>reads};
}
test('maintenance and duplicate invocation block mutation',()=>{
 const r=fixture();assert.equal(goMutationAllowed(r.ns),true);
 r.ps.push({filename:'Tools/Updater/updater.js',pid:2,args:['--apply']});assert.equal(goMutationAllowed(r.ns),false);
 r.ps.splice(0,1,{filename:'Manager/IPvGO/ipvgo-manager.js',pid:3,args:['--play']});assert.equal(goMutationAllowed(r.ns),false);
});
test('unverified response stops further automatic actions',async()=>{
 const r=fixture();let calls=0;r.ns.go.makeMove=async()=>{calls++;return null;};r.ns.go.passTurn=r.ns.go.makeMove;
 await main(r.ns);assert.equal(calls,1);
});
