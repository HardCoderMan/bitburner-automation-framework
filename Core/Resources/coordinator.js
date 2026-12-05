/** Single-owner in-memory reservation ledger. No cross-process locking. */
export function createResourceCoordinator({clock = Date.now} = {}) {
    const leases = new Map();
    let sequence = 0;
    const clean = () => { const now=clock(); for (const [id,l] of leases) if (l.expiresAt <= now) leases.delete(id); };
    function available(key, capacity) {
        clean();
        if (!Number.isFinite(capacity) || capacity < 0) throw new Error('Invalid capacity');
        return Math.max(0, capacity - [...leases.values()].filter(l=>l.key===key).reduce((sum,l)=>sum+l.amount,0));
    }
    function reserve({owner,key,amount=1,capacity=1,ttlMs=30000}) {
        if (typeof owner !== 'string' || !owner.trim() || typeof key !== 'string' || !/^(cash|ram:[^\s:]+|exclusive:[^\s:]+)$/.test(key)) throw new Error('Invalid owner or resource key');
        if (!Number.isFinite(amount) || amount <= 0 || !Number.isSafeInteger(ttlMs) || ttlMs <= 0) throw new Error('Invalid reservation');
        if (key.startsWith('exclusive:') && (amount!==1 || capacity!==1)) throw new Error('Exclusive capacity must be one');
        if (available(key,capacity)<amount) return null;
        const lease=Object.freeze({id:`lease-${++sequence}`,owner,key,amount,expiresAt:clock()+ttlMs});
        leases.set(lease.id,lease); return lease;
    }
    return Object.freeze({available,reserve,
        release(id,owner) { clean(); const l=leases.get(id); return !!l && l.owner===owner && leases.delete(id); },
        releaseOwner(owner) { clean(); let count=0; for(const [id,l] of leases) if(l.owner===owner){leases.delete(id);count++;} return count; },
        list() {clean();return [...leases.values()];}
    });
}
