import {runProgramPhase} from './program-phase.js';
export async function main(ns){return runProgramPhase(ns,'program',s=>ns.singularity.getDarkwebProgramCost(s.id),s=>ns.singularity.purchaseProgram(s.id));}
