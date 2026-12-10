import {singularityAccess,orderAccess} from '../../Core/Capabilities/access.js';
import {loadConfig} from '../../Core/Config/config.js';
import {setLock,isLocked,readState,writeState} from '../../Core/State/state.js';
import {autoAugmentationDecision,queuedAugmentations} from './augmentation-policy.js';
import {fullSession} from '../../Core/Resources/engine.js';
const LOCK='augmentation-stock-lock.txt',STOCK='Manager/Stock/stock-manager.js',traders=[STOCK,'stock-manager.js'];
const norm=p=>p.replace(/^\//,'');
function readLock(ns){try{return JSON.parse(ns.read(LOCK)||'null');}catch{return null;}}
function activeLock(ns){if(isLocked(ns,'augmentation-lock'))return true;if(!ns.fileExists(LOCK,'home'))return false;const l=readLock(ns);return !l||!Number.isFinite(l.lastAugReset)||l.lastAugReset>=ns.getResetInfo().lastAugReset;}
// Limit/stop order access is separate from ordinary TIX trading. Never infer an empty book.
export {orderAccess};
export function stockSnapshot(ns){
 try{
 if(!ns.stock.hasTixApiAccess())return {verified:ns.stock.hasWseAccount()===false,positions:[],orders:0,reason:'TIX unavailable; market account must be verified'};
 const positions=ns.stock.getSymbols().map(s=>{const [long,,short]=ns.stock.getPosition(s);if(![long,short].every(n=>Number.isFinite(n)&&n>=0))throw Error('Invalid position');return {s,long,short};}).filter(p=>p.long>0||p.short>0);
 if(orderAccess(ns)===false)return {verified:false,positions,orders:null,reason:'orders API unavailable (LOCKED: BitNode 8 or Source-File 8 level 3)'};
 // Unknown access may be probed read-only, but never treated as an empty book.
 const raw=ns.stock.getOrders();if(!raw||typeof raw!=='object'||Array.isArray(raw)||raw instanceof Map||!Object.values(raw).every(Array.isArray))throw Error('Unknown orders');
 return {verified:true,positions,orders:Object.values(raw).reduce((n,a)=>n+a.length,0)};
 }catch(e){return {verified:false,positions:[],orders:0,reason:String(e)};}
}
export async function prepareForReset(ns){
 const fail=message=>{ns.tprint('BLOCKED: '+message);return false;};
 if(fullSession(ns)||['rep-booster-lock','xp-booster-lock'].some(k=>isLocked(ns,k)))return fail('Booster safety lock active');
 const epoch=ns.getResetInfo().lastAugReset;
 if(traders.some(path=>ns.fileExists(path,'home')&&!ns.read(path).includes(LOCK))||!ns.fileExists(STOCK,'home'))return fail('Install compatible Stock Manager first');
 const first=stockSnapshot(ns);if(!first.verified||first.orders)return fail('Stock state unknown or open orders exist; cancel orders manually first');
 await setLock(ns,'augmentation-lock',true,'liquidation');
 await ns.write(LOCK,JSON.stringify({lastAugReset:epoch,phase:'preparing',started:Date.now()}),'w');
 if(!activeLock(ns)||readLock(ns)?.lastAugReset!==epoch)return fail('Could not verify lock');
 for(const p of ns.ps('home'))if(traders.includes(norm(p.filename))&&!ns.kill(p.pid))return fail('Cannot stop stock manager');
 await ns.sleep(100);
 try{
 for(let i=0;i<3;i++){
 const open=stockSnapshot(ns);if(!open.verified||open.orders)return fail('Stock state changed or unverified');if(!open.positions.length)break;
 for(const p of open.positions){if(p.long>0)ns.stock.sellStock(p.s,p.long);if(p.short>0)ns.stock.sellShort(p.s,p.short);}
 await ns.sleep(500);
 }
 const final=stockSnapshot(ns);if(!final.verified||final.positions.length||final.orders)return fail('Liquidation incomplete; lock remains active');
 await ns.write(LOCK,JSON.stringify({lastAugReset:epoch,phase:'ready',verified:Date.now()}),'w');
 const verify=stockSnapshot(ns);if(!activeLock(ns)||readLock(ns)?.phase!=='ready'||!verify.verified||verify.positions.length||verify.orders)return fail('Final verification failed');
 ns.tprint('READY FOR AUGMENTATION | Positions and orders clear | Manager purchases locked');return true;
 }catch(e){return fail('Liquidation error: '+String(e)+'; lock remains active');}
}
export async function main(ns){
 const mode=String(ns.args[0]??'--status').replace('--check','--status');
 if(ns.getHostname()!=='home')return ns.tprint('ERROR: Run on home');
 if(ns.ps('home').some(p=>p.pid!==ns.pid&&[norm(ns.getScriptName()),'Manager/Augmentation/reset-manager.js'].includes(norm(p.filename))))return ns.tprint('BLOCKED: Another augmentation operation running');
 if(ns.args.length>1||!['--status','--prepare','--cancel'].includes(mode))return ns.tprint('Usage: --status | --prepare | --cancel | baf augmentation --install --yes');
 try{
 if(mode==='--status'){const stock=stockSnapshot(ns);ns.tprint(`AUGMENTATION | Lock: ${activeLock(ns)?'ACTIVE':'OFF'} | Cash: $${ns.format.number(ns.getServerMoneyAvailable('home'))}`);const access=singularityAccess(ns),profile=readState(ns,'system-profile');const config=loadConfig(ns).automation;ns.tprint(`Singularity API: ${access===true?'AVAILABLE':access===false?'LOCKED':'UNKNOWN'}`);if(access!==true)ns.tprint('WARNING: Pending augmentations cannot be verified; automatic installation requires BitNode 4 or Source-File 4. Manual installation is available.');for(const id of ['aug-purchase','aug-reset']){const decision=autoAugmentationDecision(profile,config,id,ns.ps('home'));ns.tprint(`${id}: ${access!==true?'API UNAVAILABLE':decision}`);}ns.tprint('Automatic reset minimum: '+config.augmentationResetMinimum+' | purchase cap/pass: '+config.augmentationMaxPurchases+' | NeuroFlux auto: '+(config.autoNeuroFlux?'ON':'OFF'));if(access===true)try{const s=ns.singularity,all=s.getOwnedAugmentations(true),installed=s.getOwnedAugmentations(false),queued=queuedAugmentations(all,installed);ns.tprint('Queued augmentations: '+queued.length+' | '+(queued.join(', ')||'none'));ns.tprint('Automatic reset threshold: '+(queued.length>=config.augmentationResetMinimum?'MET':'WAITING ('+Math.max(0,config.augmentationResetMinimum-queued.length)+' more)')+'; threshold alone is not authorization');}catch(e){ns.tprint('WARNING: queued augmentations unavailable: '+String(e));}ns.tprint(stock.verified?`Open positions: ${stock.positions.length}; orders: ${stock.orders}`:`WARNING: Stock state cannot be verified: ${stock.reason??'unknown'}; automatic reset blocked`);return;}
 if(mode==='--cancel'){const r=readState(ns,'augmentation-resume','bitnode');if(r.status==='active'&&r.data?.pending)await writeState(ns,'augmentation-resume',{...r.data,pending:false},'bitnode');if(ns.fileExists(LOCK,'home')&&!ns.rm(LOCK,'home'))return ns.tprint('ERROR: Lock could not be removed');await setLock(ns,'augmentation-lock',false,'cancelled');return ns.tprint('CANCELLED: Supervisor may resume trading');}
 if(await prepareForReset(ns))ns.tprint('Install manually when ready, or use baf augmentation --install --yes with Singularity.');
 }catch(e){ns.tprint('BLOCKED: '+String(e));}
}
