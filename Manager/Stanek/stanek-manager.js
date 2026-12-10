import {loadConfig} from '../../Core/Config/config.js';
import {createLogger} from '../../Core/Logger/logger.js';
import {advancedReady} from '../../Core/Resources/advanced-guard.js';
import {maintenanceActive} from '../../Core/Supervisor/recovery-policy.js';
export function fragmentOrder(defs){if(!Array.isArray(defs))return [];const seen=new Set();return defs.filter(f=>f&&Number.isSafeInteger(f.id)&&f.id>=0&&f.id<100&&Number.isFinite(f.power)&&f.power>=0&&Array.isArray(f.shape)&&f.shape.length>0&&f.shape.every(r=>Array.isArray(r)&&r.length===f.shape[0].length&&r.every(v=>typeof v==='boolean'))&&f.shape.some(r=>r.includes(true))&&!seen.has(f.id)&&seen.add(f.id)).sort((a,b)=>{const cells=f=>f.shape.flat().filter(Boolean).length;return (b.power??0)/Math.max(1,cells(b))-(a.power??0)/Math.max(1,cells(a))||a.id-b.id;});}
// Layout identity excludes charge counters, which may legitimately change.
export function layoutIdentity(rows){
 if(!Array.isArray(rows)||rows.length>400)return null;
 const keys=[],anchors=new Set();
 for(const f of rows){
  if(!f||!Number.isSafeInteger(f.id)||f.id<0||![f.x,f.y,f.rotation].every(n=>Number.isSafeInteger(n)&&n>=0)||f.rotation>3)return null;
  const anchor=f.x+','+f.y;if(anchors.has(anchor))return null;anchors.add(anchor);
  keys.push([f.id,f.x,f.y,f.rotation].join(':'));
 }
 return keys.sort();
}
export function verifiedPlacement(before,after,fragment,accepted){
 const a=layoutIdentity(before),b=layoutIdentity(after),added=layoutIdentity([fragment]);
 if(!a||!b||!added||typeof accepted!=='boolean')return 'unknown';
 const expected=[...a,...added].sort();
 if(accepted&&JSON.stringify(b)===JSON.stringify(expected))return 'confirmed';
 if(!accepted&&JSON.stringify(a)===JSON.stringify(b))return 'rejected';
 return 'unknown';
}
function placeFragments(api,emptyOnly,permitted){
 const initial=api.activeFragments(),identity=layoutIdentity(initial);
 if(!identity||(emptyOnly&&initial.length))return 0;
 const w=api.giftWidth(),h=api.giftHeight();
 if(!Number.isSafeInteger(w)||!Number.isSafeInteger(h)||w<=0||h<=0||w*h>400)return 0;
 let expected=identity,n=0;
 for(const f of fragmentOrder(api.fragmentDefinitions())){
  if(!permitted())return n;
  const active=api.activeFragments();
  if(JSON.stringify(layoutIdentity(active))!==JSON.stringify(expected))return n;
  if(active.some(x=>x.id===f.id))continue;
  let placed=false;
  for(let y=0;y<h&&!placed;y++)for(let x=0;x<w&&!placed;x++)for(let r=0;r<4&&!placed;r++){
   if(!permitted())return n;
   const before=api.activeFragments();
   if(JSON.stringify(layoutIdentity(before))!==JSON.stringify(expected)||api.giftWidth()!==w||api.giftHeight()!==h)return n;
   if(!api.canPlaceFragment(x,y,r,f.id))continue;
   const accepted=api.placeFragment(x,y,r,f.id),after=api.activeFragments();
   const outcome=verifiedPlacement(before,after,{x,y,rotation:r,id:f.id},accepted);
   if(outcome==='unknown')throw Error('Stanek placement unverified; stop pass');
   if(outcome==='confirmed'){expected=layoutIdentity(after);placed=true;n++;}
  }
 }
 return n;
}
export function placeEmptyGift(api,permitted=()=>true){return placeFragments(api,true,permitted);}
/** Explicitly fill unused space without removing or moving existing fragments. */
export function fillGift(api,permitted=()=>true){return placeFragments(api,false,permitted);}
// numCharge is normalized by highestCharge. Compare their product to
// measure cumulative effective threads, even when highestCharge changes.
export function effectiveCharge(f){
 if(!f||![f.numCharge,f.highestCharge].every(n=>Number.isFinite(n)&&n>=0))return null;
 const total=f.numCharge*f.highestCharge;
 return Number.isFinite(total)?total:null;
}
export function chargeCandidates(fragments){
 if(!Array.isArray(fragments)||fragments.some(f=>!f||typeof f!=='object')||new Set(fragments.map(f=>f.x+','+f.y)).size!==fragments.length)return [];
 return fragments.filter(f=>Number.isSafeInteger(f.id)&&f.id>=0&&f.id<100&&[f.x,f.y,f.rotation].every(n=>Number.isSafeInteger(n)&&n>=0)&&f.rotation<=3&&effectiveCharge(f)!==null).sort((a,b)=>effectiveCharge(a)-effectiveCharge(b)||a.id-b.id||a.x-b.x||a.y-b.y);
}
export async function chargeExisting(api,fragments,permitted=()=>true,report=()=>{}){
 let n=0;const expected=layoutIdentity(fragments);if(!expected)return n;
 for(const f of chargeCandidates(fragments)){
  if(!permitted())break;
  const match=x=>x.id===f.id&&x.x===f.x&&x.y===f.y&&x.rotation===f.rotation;
  try{
   const current=api.activeFragments();
   if(JSON.stringify(layoutIdentity(current))!==JSON.stringify(expected)){report('Stanek layout changed; remaining charges deferred');break;}
   if(!Array.isArray(current)||current.filter(x=>x.x===f.x&&x.y===f.y).length!==1)continue;
   const before=effectiveCharge(current.find(match));
   if(before===null||!permitted())continue;
   await api.chargeFragment(f.x,f.y);
   const live=api.activeFragments();if(JSON.stringify(layoutIdentity(live))!==JSON.stringify(expected)){report('Stanek layout changed; remaining charges deferred');break;}const after=Array.isArray(live)&&live.filter(x=>x.x===f.x&&x.y===f.y).length===1?effectiveCharge(live.find(match)):null;
   if(after!==null&&after>before)n++;
   else report('Fragment '+f.id+' charge not verified; layout may have changed');
  }catch(e){report('Fragment '+f.id+' charge deferred: '+String(e));}
 }
 return n;
}
export async function main(ns){const log=createLogger(ns,'STANEK',{output:'terminal'}),mode=ns.args[0]??'--check';if(ns.args.length>1||!['--check','--charge','--layout','--manage','--fill'].includes(mode))return log.warn('Usage: baf stanek [--check|--charge|--layout|--manage|--fill]');try{if(!advancedReady(ns,'stanek',log,mode!=='--check'))return;const permitted=()=>advancedReady(ns,'stanek',log,true)&&!maintenanceActive(ns.ps('home'));const api=ns.stanek;let fragments=api.activeFragments();log.info(`${fragments.length} active fragments`);for(const f of fragments)log.info(`Fragment ${f.id} at ${f.x},${f.y} · charge ${f.numCharge}`);if(mode==='--fill'){log.info(`${fillGift(api,permitted)} new fragments placed; existing layout preserved`);return;}if(mode==='--layout'||mode==='--manage'){if(fragments.length){if(mode==='--manage'&&loadConfig(ns).automation.advancedStrategy)log.info(`${fillGift(api,permitted)} new fragments placed; existing layout preserved`);else log.info('Existing layout preserved');}else log.info(`${placeEmptyGift(api,permitted)} fragments placed on empty gift`);fragments=api.activeFragments();}if(mode==='--charge'||mode==='--manage'){const n=await chargeExisting(api,fragments,permitted,s=>log.warn(s));log.success(`${n} fragment charge increases observed`);}}catch(e){log.warn(String(e));}}
