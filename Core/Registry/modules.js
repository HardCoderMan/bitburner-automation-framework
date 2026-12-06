// Pilot modules are opt-in until the legacy supervisor has been retired.
export const MODULES = Object.freeze([
  Object.freeze({id:'root',script:'Manager/Root/root-manager.js',kind:'periodic',intervalMs:300000,enabled:false}),
  Object.freeze({id:'notes',script:'Manager/Notes/note-scanner.js',kind:'service',enabled:false})
]);
