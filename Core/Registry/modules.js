// Pilot modules are opt-in until the legacy supervisor has been retired.
export const MODULES = Object.freeze([
  Object.freeze({id:'root',script:'Manager/Root/root-manager.js',kind:'periodic',intervalMs:300000,enabled:false}),
  Object.freeze({id:'notes',script:'Manager/Notes/note-scanner.js',kind:'service',enabled:false}),
  Object.freeze({id:'contracts',script:'Manager/Contract/contract-solver.js',kind:'service',enabled:false}),
  Object.freeze({id:'hacknet',script:'Manager/Hacknet/hacknet-manager.js',kind:'service',enabled:false,requires:['hacknet']}),
  Object.freeze({id:'cloud',script:'Manager/Cloud/cloud-manager.js',kind:'service',enabled:false,requires:['cloud']}),
  Object.freeze({id:'share',script:'Manager/Share/home-share-manager.js',kind:'service',enabled:false}),
  Object.freeze({id:'hacking',script:'Manager/Hacking/scheduler.js',kind:'service',enabled:false}),
  Object.freeze({id:'batch',script:'Manager/Hacking/cloud-batch-manager.js',kind:'service',enabled:false,requires:['cloud']}),
  Object.freeze({id:'stock',script:'Manager/Stock/stock-manager.js',kind:'service',enabled:false,requires:['tix','fourS']})
]);
