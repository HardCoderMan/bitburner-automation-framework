import {readState,writeState} from '../State/state.js';
import {portNotice} from './program-priority.js';
export async function advisePort(ns,step,available,{automatic=false,key='program-notice'}={}){
 const notice=portNotice(step,available,ns.getHackingLevel());
 if(!notice||(notice.mode==='buy'&&automatic))return false;
 const old=readState(ns,key);
 if(!['active','missing','stale'].includes(old.status))return false;
 // A create reminder does not suppress a later purchase reminder, or vice versa.
 const previous=old.status==='active'?old.data?.seen??[]:[];
 if(!Array.isArray(previous)||previous.some(v=>typeof v!=='string'))return false;
 const tag=notice.id+':'+notice.mode;
 if(previous.includes(tag))return false;
 await writeState(ns,key,{seen:[...previous,tag]});
 const message='BAF | '+notice.message+' BAF will detect completed programs and root newly accessible hosts.';
 ns.alert(message);ns.tprint(message);return true;
}
