import {advancedAccess,ADVANCED} from '../Capabilities/advanced-access.js';
import {singularityAccess} from '../Capabilities/access.js';
export const BASE_TOOLS=['Manager/Progression/progression.js','Manager/Infiltration/infiltration-manager.js','Core/Diagnostics/health.js','Core/Diagnostics/release-audit.js','Core/Diagnostics/acceptance.js','Core/Commands/commands.js','Core/Supervisor/system.js','Core/UI/dashboard.js','Core/UI/shell.js','Core/UI/progress-test.js','Tools/Updater/updater.js','Tools/Rollback/rollback.js','Analyzer/Income/income-analyzer.js','Analyzer/Network/network-analyzer.js','Analyzer/Performance/performance-analyzer.js','Booster/Rep/rep-booster.js','Booster/Hacker/hacker-booster.js','Manager/Backdoor/backdoor-check.js','Manager/Augmentation/augmentation-manager.js','Manager/IPvGO/ipvgo-manager.js','Manager/Darknet/darknet-manager.js'];
export const SINGULARITY_TOOLS=['Manager/Faction/faction-manager.js','Manager/Augmentation/purchase-manager.js','Manager/Augmentation/reset-manager.js','Manager/Home/ram-upgrade.js','Manager/Home/core-upgrade.js','Manager/Programs/program-manager.js','Manager/Backdoor/backdoor-manager.js'];
// Spawn releases the dispatcher before the target runs: reserve their maximum,
 // not their sum. Keep the configured large-machine reserve, but do not let
 // the old percentage cap erase the measured control-plane minimum.
export const CONTROL_TOOLS=['Core/Commands/commands.js','Core/Supervisor/system.js','Core/Diagnostics/health.js'];
export function controlPlaneReserve(ns,base){
 const max=ns.getServerMaxRam('home');
 if(!Number.isFinite(max)||max<0||!Number.isFinite(base)||base<0)return max;
 let need=0;
 for(const path of CONTROL_TOOLS){
  if(!ns.fileExists(path,'home'))continue;
  const ram=ns.getScriptRam(path,'home');
  if(Number.isFinite(ram)&&ram>0)need=Math.max(need,ram);
 }
 return Math.min(max,Math.max(Math.min(base,max*.1),need));
}

// Preserve capability-aware headroom for optional tools on share hosts.
export function commandReserve(ns,base){
 const max=ns.getServerMaxRam('home');
 const paths=singularityAccess(ns)===true?[...BASE_TOOLS,...SINGULARITY_TOOLS]:[...BASE_TOOLS];
 paths.push(...ADVANCED.filter(k=>advancedAccess(ns,k)===true).map(k=>`Manager/${k[0].toUpperCase()+k.slice(1)}/${k}-manager.js`));
 let need=0;
 for(const path of paths)if(ns.fileExists(path,'home')){
  const r=ns.getScriptRam(path,'home');if(Number.isFinite(r))need=Math.max(need,r);
 }
 const optional=Math.min(max*.1,Math.max(base,need+Math.max(0,ns.getScriptRam('Core/Commands/commands.js','home')||0)+16));
 return Math.max(controlPlaneReserve(ns,base),optional);
}
