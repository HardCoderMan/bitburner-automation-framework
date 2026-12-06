import {executeUpgrade} from './upgrade-policy.js';
export async function main(ns){executeUpgrade(ns,'RAM',()=>ns.singularity.getUpgradeHomeRamCost(),()=>ns.singularity.upgradeHomeRam());}
