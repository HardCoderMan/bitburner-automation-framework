const NODES={gang:[2],corporation:[3],bladeburner:[7],sleeve:[10],stanek:[13]};
export function advancedAccess(ns,key){try{const r=ns.getResetInfo(),ids=NODES[key];if(!ids)return null;return (key==='bladeburner'&&r.currentNode===6)||ids.includes(r.currentNode)||ids.some(i=>(r.ownedSF.get(i)??0)>0);}catch{return null;}}
export const ADVANCED=Object.freeze(Object.keys(NODES));
