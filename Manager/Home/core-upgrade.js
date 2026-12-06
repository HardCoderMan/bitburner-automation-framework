import {executeUpgrade} from './upgrade-policy.js';
export async function main(ns){executeUpgrade(ns,'Cores',()=>ns.singularity.getUpgradeHomeCoresCost(),()=>ns.singularity.upgradeHomeCores());}
