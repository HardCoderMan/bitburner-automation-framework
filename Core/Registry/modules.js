// Pilot modules are opt-in until the legacy supervisor has been retired.
export const MODULES = Object.freeze([
  Object.freeze({id:'root',script:'Manager/Root/root-manager.js',kind:'periodic',intervalMs:300000,enabled:false}),
  Object.freeze({id:'notes',script:'Manager/Notes/note-scanner.js',kind:'service',enabled:false}),
  Object.freeze({id:'contracts',script:'Manager/Contract/contract-solver.js',kind:'service',enabled:false}),
  Object.freeze({id:'hacknet',script:'Manager/Hacknet/hacknet-manager.js',kind:'service',enabled:false,requires:['hacknet']}),
  Object.freeze({id:'cloud',script:'Manager/Cloud/cloud-manager.js',kind:'service',enabled:false,requires:['cloud']}),
  Object.freeze({id:'hacking',script:'Manager/Hacking/scheduler.js',kind:'service',enabled:false}),
  Object.freeze({id:'batch',script:'Manager/Hacking/cloud-batch-manager.js',kind:'service',enabled:false,requires:['cloud']}),
  Object.freeze({id:'stock',script:'Manager/Stock/stock-manager.js',kind:'service',enabled:false,requires:['tix','fourS']}),
  Object.freeze({id:'share',script:'Manager/Share/home-share-manager.js',kind:'service',enabled:false}),
  Object.freeze({id:'home-upgrade',script:'Manager/Home/home-manager.js',kind:'manual',enabled:false,requires:['singularity']}),
  Object.freeze({id:'programs',script:'Manager/Programs/program-manager.js',kind:'periodic',intervalMs:300000,args:['--apply','--scheduled'],enabled:false,requires:['singularity']}),
  Object.freeze({id:'backdoor',script:'Manager/Backdoor/backdoor-manager.js',kind:'periodic',intervalMs:300000,args:['--apply','--scheduled'],enabled:false,requires:['singularity']}),
  Object.freeze({id:'darknet',script:'Manager/Darknet/darknet-manager.js',kind:'manual',enabled:false,requires:['darknet']}),
  Object.freeze({id:'ipvgo',script:'Manager/IPvGO/ipvgo-manager.js',kind:'manual',enabled:false,requires:['ipvgo']}),
  Object.freeze({id:'faction',script:'Manager/Faction/faction-manager.js',kind:'manual',enabled:false,requires:['singularity']}),
  Object.freeze({id:'aug-purchase',script:'Manager/Augmentation/purchase-manager.js',kind:'manual',enabled:false,requires:['singularity']}),
  Object.freeze({id:'augmentation',script:'Manager/Augmentation/augmentation-manager.js',kind:'manual',enabled:false}),
  Object.freeze({id:'rep-booster',script:'Booster/Rep/rep-booster.js',kind:'manual',enabled:false}),
  Object.freeze({id:'xp-booster',script:'Booster/Hacker/hacker-booster.js',kind:'manual',enabled:false}),
  Object.freeze({id:'income',script:'Analyzer/Income/income-analyzer.js',kind:'manual',enabled:false}),
  Object.freeze({id:'network',script:'Analyzer/Network/network-analyzer.js',kind:'manual',enabled:false})
]);
