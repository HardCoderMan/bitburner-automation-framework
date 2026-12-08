import test from 'node:test';
import assert from 'node:assert/strict';
import {factionRows,suggestedWork,readAdviceRows} from '../../Core/Resources/faction-advice.js';
import {profileFor} from '../../Core/Supervisor/system.js';
const base={members:[],level:100,cash:1e6,city:'Sector-12',servers:{CSEC:{requiredHackingSkill:51,hasAdminRights:true,backdoorInstalled:false}},hacknet:{level:100,ram:8,cores:4}};
test('faction advice does not infer invitations from prerequisites',()=>{
 const rows=factionRows(base),get=f=>rows.find(r=>r.faction===f);
 assert.equal(get('CyberSec').status,'READY');assert.equal(get('NiteSec').status,'UNKNOWN');assert.equal(get('Tian Di Hui').status,'OPTIONAL');assert.equal(get('Netburners').status,'CHECK INVITE');
 assert.equal(factionRows({...base,servers:{CSEC:{...base.servers.CSEC,backdoorInstalled:true}}})[0].status,'CHECK INVITE');
 assert.equal(factionRows({...base,level:1})[0].status,'LOCKED');
 assert.equal(factionRows({...base,members:['CyberSec']})[0].status,'MEMBER');
 assert.ok(suggestedWork(factionRows({...base,members:['CyberSec']})));
});
test('unknown hacknet totals are not interpreted as zero; stale dashboard rows rejected',()=>{
 const rows=factionRows({...base,hacknet:null});assert.equal(rows.at(-1).status,'UNKNOWN');
 assert.equal(readAdviceRows({status:'active',data:{at:100,rows}},101).length,6);
 assert.deepEqual(readAdviceRows({status:'active',data:{at:100,rows}},700000),[]);
});
test('default advisory is nonmutating, advanced mode enables faction without augmentation reset',()=>{
 const off=profileFor([]).enabled,on=profileFor(['--advanced']).enabled;
 assert.equal(off['faction-advice'],true);assert.equal(off.faction,false);assert.equal(on.faction,true);assert.equal(on['aug-purchase'],false);assert.equal(on['aug-reset'],false);
});
