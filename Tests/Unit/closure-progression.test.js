import test from 'node:test';
import assert from 'node:assert/strict';
import {backdoorWorkReady,canRestoreTerminal} from '../../Manager/Backdoor/backdoor-manager.js';
import {finalResetProfile} from '../../Manager/Augmentation/reset-manager.js';
import {main as go} from '../../Manager/IPvGO/ipvgo-manager.js';
test('backdoor preserves manual or unknown work',()=>{
 for(const work of [undefined,{type:'FACTION'},{type:'CLASS'}])assert.equal(backdoorWorkReady({work,bladeAccess:false}),false);
 assert.equal(backdoorWorkReady({work:null,bladeAccess:false}),true);
 assert.equal(backdoorWorkReady({work:null,bladeAccess:null}),false);
});
test('backdoor respects Bladeburner exclusive actions',()=>{
 const p={work:null,bladeAccess:true,bladeMember:true,bladeAction:{type:'Operations'}};
 assert.equal(backdoorWorkReady(p),false);assert.equal(backdoorWorkReady({...p,simulacrum:true}),true);
 assert.equal(backdoorWorkReady({...p,bladeAction:{type:'Idle'}}),true);
});
test('external terminal connection changes prevent restoration',()=>{
 assert.equal(canRestoreTerminal('home','CSEC'),false);assert.equal(canRestoreTerminal('CSEC','CSEC'),true);
});
const profile={enabled:{'aug-reset':true,hacking:true},stockArgs:[]},epoch={currentNode:1,lastAugReset:10,lastNodeReset:0};
const opts={original:profile,current:{status:'active',data:profile},epoch,now:epoch,mode:'--auto',policy:{autoInstallAugmentations:true}};
test('final reset profile and exact epoch must still match',()=>{
 assert.equal(finalResetProfile(opts),true);
 assert.equal(finalResetProfile({...opts,now:{...epoch,lastNodeReset:1}}),false);
 assert.equal(finalResetProfile({...opts,current:{status:'active',data:{...profile,stockArgs:['--check']}}}),false);
});
test('revoked automatic reset authorization cannot install',()=>{
 assert.equal(finalResetProfile({...opts,policy:{autoInstallAugmentations:false}}),false);
 assert.equal(finalResetProfile({...opts,mode:'--install',policy:{autoInstallAugmentations:false}}),true);
});
test('IPvGO fails closed when reset epoch is unknown',async()=>{
 let moves=0;await go({args:['--play',2],getHostname:()=> 'home',getResetInfo:()=>({}),tprint(){},go:{makeMove:async()=>{moves++;}}});assert.equal(moves,0);
});
