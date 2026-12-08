import {runProgramPhase} from './program-phase.js';
import {TOR_COST} from '../Resources/program-priority.js';
export async function main(ns){return runProgramPhase(ns,'tor',()=>TOR_COST,()=>ns.singularity.purchaseTor());}
