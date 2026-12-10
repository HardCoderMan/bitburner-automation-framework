import {validResumeProfile} from './reset-resume.js';
import {singularityAccess} from '../../Core/Capabilities/access.js';
import {loadConfig} from '../../Core/Config/config.js';
import {readState,writeState,isLocked} from '../../Core/State/state.js';
import {fullSession} from '../../Core/Resources/engine.js';
import {queuedAugmentations,managedSupervisorPid,autoAugmentationDecision} from './augmentation-policy.js';
import {prepareForReset,stockSnapshot} from './augmentation-manager.js';
const CALLBACK='Manager/Augmentation/reset-resume.js';
const norm=p=>p.replace(/^\//,'');
export function resetAuthorized(mode,yes,policy,queued){return Number.isSafeInteger(queued)&&queued>0&&(mode==='--install'&&yes||mode==='--auto'&&policy.autoInstallAugmentations===true&&Number.isSafeInteger(policy.augmentationResetMinimum)&&policy.augmentationResetMinimum>=1&&queued>=policy.augmentationResetMinimum);}
export function finalResetProfile({original,current,epoch,now,mode,policy}){
 if(current?.status!=='active'||!validResumeProfile(current.data)||JSON.stringify(original)!==JSON.stringify(current.data))return false;
 if(!epoch||!now||![epoch.lastAugReset,epoch.lastNodeReset,epoch.currentNode].every(Number.isFinite)||
    epoch.lastAugReset!==now.lastAugReset||epoch.lastNodeReset!==now.lastNodeReset||epoch.currentNode!==now.currentNode)return false;
 return mode!=='--auto'||(policy.autoInstallAugmentations===true&&current.data.enabled['aug-reset']===true);
}
export async function main(ns){
 const say=s=>ns.tprint('AUG-RESET | '+s),[mode='--check',confirm]=ns.args;
 if(singularityAccess(ns)!==true||ns.getHostname()!=='home')return say('BLOCKED: Singularity required');
 if(!['--check','--install','--auto'].includes(mode)||ns.args.length>(mode==='--install'?2:1)||(confirm!==undefined&&confirm!=='--yes'))return say('Usage: baf augmentation --install --yes');
 if(ns.ps('home').some(p=>p.pid!==ns.pid&&[norm(ns.getScriptName()),'Manager/Augmentation/augmentation-manager.js','Manager/Augmentation/purchase-manager.js'].includes(norm(p.filename))))return say('Another augmentation operation is active');
 try{
 const s=ns.singularity,policy=loadConfig(ns).automation,queued=queuedAugmentations(s.getOwnedAugmentations(true),s.getOwnedAugmentations(false));
 if(mode==='--check')return say(`${queued.length} queued: ${queued.join(', ')||'none'}; no reset performed`);
 if(!resetAuthorized(mode,confirm==='--yes',policy,queued.length))return say('Reset not authorized or insufficient queued augmentations');
 if(fullSession(ns)||['rep-booster-lock','xp-booster-lock'].some(k=>isLocked(ns,k)))return say('BLOCKED: booster active');
 const profile=readState(ns,'system-profile'),epoch=ns.getResetInfo(),controllerPid=managedSupervisorPid(ns.ps('home'));
 if(profile.status!=='active'||!validResumeProfile(profile.data)||controllerPid===null)return say('BLOCKED: active managed profile required');
 if(mode==='--auto'&&autoAugmentationDecision(profile,policy,'aug-reset',ns.ps('home'))!=='AUTHORIZED')return say('Automatic reset not authorized by current config/profile/controller');
 if(!ns.fileExists(CALLBACK,'home')||!(ns.getScriptRam(CALLBACK,'home')>0)||ns.getScriptRam(CALLBACK,'home')>ns.getServerMaxRam('home'))return say('BLOCKED: recovery callback missing or insufficient RAM');
 if(ns.ps('home').some(p=>/^(Tools\/|Booster\/|Core\/Supervisor\/system\.js|Manager\/Backdoor\/)/.test(norm(p.filename))))return say('BLOCKED: maintenance or exclusive operation active');
 if(!await prepareForReset(ns))return say('BLOCKED: preparation failed; inspect augmentation status');
 // Persist across augmentation resets, but never across BitNodes. Verify the
 // stock state again immediately before invoking the irreversible API.
 await writeState(ns,'augmentation-resume',{profile:profile.data,from:epoch.lastAugReset,pending:true},'bitnode');
 const stock=stockSnapshot(ns);
 if(!stock.verified||stock.positions.length||stock.orders||!isLocked(ns,'augmentation-lock')||ns.getResetInfo().lastAugReset!==epoch.lastAugReset)return say('BLOCKED: final reset verification failed');
 const latestPolicy=loadConfig(ns).automation;
 if(!finalResetProfile({original:profile.data,current:readState(ns,'system-profile'),epoch,now:ns.getResetInfo(),mode,policy:latestPolicy})||
    managedSupervisorPid(ns.ps('home'))!==controllerPid||fullSession(ns)||['rep-booster-lock','xp-booster-lock'].some(k=>isLocked(ns,k))||
    ns.ps('home').some(p=>{const path=norm(p.filename);return ['Tools/','Booster/','Manager/Backdoor/'].some(prefix=>path.startsWith(prefix))||['Core/Supervisor/system.js','Manager/Augmentation/purchase-manager.js'].includes(path);}))
    return say('BLOCKED: profile, epoch, policy or exclusive operation changed');
 const finalQueued=queuedAugmentations(s.getOwnedAugmentations(true),s.getOwnedAugmentations(false));
 if(!resetAuthorized(mode,confirm==='--yes',latestPolicy,finalQueued.length))return say('BLOCKED: final queued count does not satisfy reset policy');
 say(`Installing ${finalQueued.length} queued augmentations; resume callback registered`);
 s.installAugmentations(CALLBACK);
 // On success the game terminates this script. If execution continues, retain the lock.
 say('Reset call returned; verify reset occurred, otherwise use baf augmentation --cancel to unlock');
 }catch(e){say('BLOCKED: '+String(e));}
}
