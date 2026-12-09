// Lightweight access check: no expensive feature API imports.
export function singularityAccess(ns) {
    try { const r=ns.getResetInfo(); return r.currentNode===4 || (r.ownedSF.get(4)??0)>0; }
    catch { return null; }
}

// Limit/stop orders require separate game capability from TIX market orders.
export function orderAccess(ns){try{const r=ns.getResetInfo();if(r.currentNode===8)return true;const level=r.ownedSF.get(8)??0;return level>=3;}catch{return null;}}
