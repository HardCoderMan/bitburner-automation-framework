// Lightweight access check: no expensive feature API imports.
export function singularityAccess(ns) {
    try { const r=ns.getResetInfo(); return r.currentNode===4 || (r.ownedSF.get(4)??0)>0; }
    catch { return null; }
}
