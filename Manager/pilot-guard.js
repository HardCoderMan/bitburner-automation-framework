export function pilotAllowed(ns, legacy) {
  if(ns.getHostname() !== 'home') return false;
  return !ns.ps('home').some(p=>p.pid!==ns.pid && ['startup.js',...legacy,ns.getScriptName()].map(x=>x.replace(/^\//,'')).includes(p.filename.replace(/^\//,'')));
}
