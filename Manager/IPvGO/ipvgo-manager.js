import {createProgress} from '../../Core/UI/progress.js';
import {isLocked} from '../../Core/State/state.js';
import {maintenanceActive} from '../../Core/Supervisor/recovery-policy.js';
import {createLogger} from '../../Core/Logger/logger.js';
const adjacent=(b,x,y)=>[[x-1,y],[x+1,y],[x,y-1],[x,y+1]].filter(([i,j])=>b[i]?.[j]!==undefined);
function group(b,x,y){const color=b[x][y],stones=[[x,y]],seen=new Set([`${x},${y}`]),lib=new Set();for(let i=0;i<stones.length;i++){for(const [a,c] of adjacent(b,...stones[i])){const k=`${a},${c}`;if(b[a][c]==='.')lib.add(k);else if(b[a][c]===color&&!seen.has(k)){seen.add(k);stones.push([a,c]);}}}return {stones,lib};}

export function immediateLoss(board,x,y){
 const own=group(board,x,y);
 if(own.lib.size===0)return own.stones.length;
 if(own.lib.size!==1)return 0;
 const [a,c]=[...own.lib][0].split(',').map(Number);
 const next=board.map(r=>Array.from(r));next[a][c]='O';
 let lost=0;const seen=new Set();
 for(const [i,j] of adjacent(next,a,c)){
  if(next[i][j]!=='X'||seen.has(i+','+j))continue;
  const g=group(next,i,j);for(const [u,v] of g.stones)seen.add(u+','+v);
  if(g.lib.size===0){lost+=g.stones.length;for(const [u,v] of g.stones)next[u][v]='.';}
 }
 // This is a local risk estimate, not a proof of opponent legality (ko).
 return lost;
}
// A single opponent reply can capture several separate chains sharing one
// liberty. This is a conservative tactical estimate; ko remains API-owned.
export function worstCaptureThreat(board){
 const seen=new Set(),atari=new Map();
 for(let x=0;x<board.length;x++)for(let y=0;y<board[x].length;y++){
  if(board[x][y]!=='X'||seen.has(x+','+y))continue;
  const g=group(board,x,y);
  for(const [a,b] of g.stones)seen.add(a+','+b);
  if(g.lib.size!==1)continue;
  const liberty=[...g.lib][0];
  atari.set(liberty,(atari.get(liberty)??0)+g.stones.length);
 }
 return Math.max(0,...atari.values());
}
// Conservative eye heuristic: all orthogonal neighbors belong to the same
// friendly chain, with at least two liberties; exclude offline-node borders.
// This is not a full life-and-death solver.
export function protectedEye(board,x,y){
 if(board[x]?.[y]!=='.')return false;
 const near=adjacent(board,x,y);
 if(near.length<2||near.some(([a,b])=>board[a][b]!=='X'))return false;
 const chain=group(board,...near[0]),members=new Set(chain.stones.map(([a,b])=>a+','+b));
 if(chain.lib.size<2||near.some(([a,b])=>!members.has(a+','+b)))return false;
 const diag=[[x-1,y-1],[x-1,y+1],[x+1,y-1],[x+1,y+1]].filter(([a,b])=>board[a]?.[b]!==undefined);
 // Unknown/empty diagonals count as unsafe as well as hostile ones.
 const bad=diag.filter(([a,b])=>board[a][b]!=='X').length;
 return diag.length===4?bad<=1:bad===0;
}
export function validBoard(board,valid){
 return Array.isArray(board)&&board.length>0&&board.length<=13&&Array.isArray(valid)&&valid.length===board.length&&Array.from(board).every((r,x)=>(typeof r==='string'||Array.isArray(r))&&r.length===board.length&&[...r].every(v=>['X','O','.','#'].includes(v))&&Array.isArray(valid[x])&&valid[x].length===board.length&&Array.from(valid[x]).every((v,y)=>typeof v==='boolean'&&(!v||r[y]==='.')));
}
// Small enclosed empty regions with a single healthy friendly boundary
// are candidates for preservation, not proof of life. Offline borders,
// enemy stones and weak chains invalidate the heuristic.
export function ownedPocket(board,x,y){
 if(board[x]?.[y]!=='.')return false;
 const cells=[[x,y]],seen=new Set([x+','+y]),boundary=[];
 for(let i=0;i<cells.length;i++){
  for(const [a,b] of adjacent(board,...cells[i])){
   const v=board[a][b],k=a+','+b;
   if(v==='O'||v==='#')return false;
   if(v==='X')boundary.push([a,b]);
   else if(v==='.'&&!seen.has(k)){seen.add(k);cells.push([a,b]);if(cells.length>4)return false;}
  }
 }
 if(!boundary.length)return false;
 const chain=group(board,...boundary[0]),members=new Set(chain.stones.map(([a,b])=>a+','+b));
 return chain.lib.size>=cells.length+2&&boundary.every(([a,b])=>members.has(a+','+b));
}
// Local Go simulation only. The game's legal-move mask remains authoritative
// for actual Black moves; hypothetical White replies do not know ko history.
export function simulateGoMove(board,x,y,color){
 if(!['X','O'].includes(color)||board[x]?.[y]!=='.')return null;
 const b=board.map(r=>Array.from(r));b[x][y]=color;
 const enemy=color==='X'?'O':'X';let captured=0;
 for(const [a,c] of adjacent(b,x,y))if(b[a][c]===enemy){
  const g=group(b,a,c);if(!g.lib.size){captured+=g.stones.length;for(const [i,j] of g.stones)b[i][j]='.';}
 }
 if(!group(b,x,y).lib.size)return null;
 return {board:b,captured};
}
export const REPLY_CANDIDATE_LIMIT=12;
// Evaluate only liberties of vulnerable (one/two-liberty) Black chains.
// Simulate legal-by-local-rules White replies, including multi-chain captures.
// Penalize newly exposed chains, but discount replies that Black could
// immediately recapture; ko may prohibit that counter, so never assume it.
export function tacticalReplyRisk(board){
 const seen=new Set(),points=new Set();
 for(let x=0;x<board.length;x++)for(let y=0;y<board[x].length;y++){
  if(board[x][y]!=='X'||seen.has(x+','+y))continue;
  const g=group(board,x,y);for(const [a,b] of g.stones)seen.add(a+','+b);
  if(g.lib.size<=2)for(const p of g.lib)points.add(p);
 }
 const baseline=worstCaptureThreat(board);let risk=0;
 for(const p of points){
  const [x,y]=p.split(',').map(Number),reply=simulateGoMove(board,x,y,'O');
  if(!reply)continue;
  const next=reply.board,white=group(next,x,y);
  let pressure=Math.max(0,worstCaptureThreat(next)-baseline);
  if(white.lib.size===1){
   const [a,b]=[...white.lib][0].split(',').map(Number),counter=simulateGoMove(next,a,b,'X');
   if(counter&&counter.captured>=white.stones.length)pressure*=0.5;
  }
  risk=Math.max(risk,reply.captured*4+pressure*5);
 }
 return risk;
}

export function chooseMove(board,valid,strategy='reply'){if(!['baseline','reply'].includes(strategy)||!validBoard(board,valid))return null;const baselineThreat=worstCaptureThreat(board);const candidates=[];for(let x=0;x<board.length;x++)for(let y=0;y<board[x].length;y++){if(board[x][y]!=='.'||valid[x]?.[y]!==true)continue;const b=board.map(r=>Array.from(r));b[x][y]='X';let captured=0;for(const [a,c] of adjacent(b,x,y))if(b[a][c]==='O'){const g=group(b,a,c);if(!g.lib.size){captured+=g.stones.length;for(const [i,j] of g.stones)b[i][j]='.';}}const own=group(b,x,y);let saved=0;const counted=new Set();for(const [a,c] of adjacent(board,x,y)){if(board[a][c]!=='X')continue;const prior=group(board,a,c);const key=prior.stones.map(([i,j])=>`${i},${j}`).sort().join(';');if(prior.lib.size===1&&!counted.has(key)&&own.lib.size>1){saved+=prior.stones.length;counted.add(key);}}
if(own.lib.size===0||(!captured&&!saved&&(protectedEye(board,x,y)||ownedPocket(board,x,y))))continue;
let score=captured*20+saved*14+Math.min(own.lib.size,6)*2-(own.lib.size<=1?12+own.stones.length*5:0)-Math.max(immediateLoss(b,x,y),Math.max(0,worstCaptureThreat(b)-baselineThreat))*12;const threatened=new Set(),friends=new Set();for(const [a,c] of adjacent(b,x,y)){if(b[a][c]==='O'){const g=group(b,a,c),key=g.stones.map(([i,j])=>`${i},${j}`).sort().join(';');if(!threatened.has(key)){threatened.add(key);if(g.lib.size===1)score+=4+Math.min(g.stones.length,5);}}if(board[a][c]==='X'){const g=group(board,a,c);friends.add(g.stones.map(([i,j])=>`${i},${j}`).sort().join(';'));}}score+=Math.max(0,friends.size-1)*3;score+=Math.min(x,y,board.length-1-x,board[x].length-1-y)*0.2;if(score>0)candidates.push({x,y,score,board:b});}candidates.sort((a,b)=>b.score-a.score||a.x-b.x||a.y-b.y);if(strategy==='baseline'){const c=candidates[0];return c?{x:c.x,y:c.y,score:c.score}:null;}let best=null;for(const c of candidates.slice(0,REPLY_CANDIDATE_LIMIT)){const score=c.score-tacticalReplyRisk(c.board);if(score>0&&(!best||score>best.score))best={x:c.x,y:c.y,score};}return best;}
// Counters are read from the game; a new board or turn limit is not a win.
export function goCounterSnapshot(stats){
 if(!stats||typeof stats!=='object'||Array.isArray(stats))return null;
 const out={};
 for(const [opponent,s] of Object.entries(stats)){
  if(!s||![s.wins,s.losses].every(n=>Number.isSafeInteger(n)&&n>=0))return null;
  out[opponent]={wins:s.wins,losses:s.losses};
 }
 return out;
}
export function goCounterDelta(before,after){
 if(!before||!after)return null;
 const rows=[];
 for(const opponent of new Set([...Object.keys(before),...Object.keys(after)])){
  const a=before[opponent]??{wins:0,losses:0},b=after[opponent];
  if(!b||b.wins<a.wins||b.losses<a.losses)return null;
  const wins=b.wins-a.wins,losses=b.losses-a.losses;
  if(wins+losses)rows.push({opponent,wins,losses});
 }
 const wins=rows.reduce((n,r)=>n+r.wins,0),losses=rows.reduce((n,r)=>n+r.losses,0);
 if(!Number.isSafeInteger(wins+losses))return null;
 return {wins,losses,completed:wins+losses,winRate:wins+losses?wins/(wins+losses):null,rows};
}
// A benchmark must begin between games and count only completed games
// attributed to the requested opponent. No mixed-board result is certified.
export function benchmarkResult(before,after,opponent,completed,target,player){
 const r=goCounterDelta(before,after);
 return !!r&&Number.isSafeInteger(completed)&&completed===target&&player==='None'&&r.completed===target&&r.rows.length===1&&r.rows[0].opponent===opponent;
}
function readCounters(ns){try{return goCounterSnapshot(ns.go.analysis.getStats());}catch{return null;}}
function reportCounters(log,before,after){
 const r=goCounterDelta(before,after);
 if(!r)return log.warn('IPvGO result counters unavailable or reset; no win-rate claim');
 log.info('Observed game results: '+r.completed+' completed | '+r.wins+' wins | '+r.losses+' losses | win rate '+(r.winRate===null?'N/A':(100*r.winRate).toFixed(1)+'%'));
 for(const row of r.rows)log.info(row.opponent+': '+row.wins+' wins / '+row.losses+' losses');
}

// Verify the documented opponent response and the resulting turn together.
// A pass can leave the board unchanged; a missing response is not success.
export function confirmedGoTurn(result,player,boardSize){
 if(!result||typeof result!=='object')return false;
 if(result.type==='gameOver')return player==='None';
 if(player!=='Black')return false;
 if(result.type==='pass')return true;
 return result.type==='move'&&Number.isSafeInteger(result.x)&&Number.isSafeInteger(result.y)&&result.x>=0&&result.y>=0&&result.x<boardSize&&result.y<boardSize;
}
export function goMutationAllowed(ns){
 if(ns.getHostname()!=='home'||['augmentation-lock','rep-booster-lock','xp-booster-lock'].some(k=>isLocked(ns,k)))return false;
 const ps=ns.ps('home'),name=String(ns.getScriptName()).replace(/^\//,'');
 return !maintenanceActive(ps)&&!ps.some(p=>p.pid!==ns.pid&&(String(p.filename).replace(/^\//,'')===name||/^(Tools\/(Updater|Rollback|Installer)\/|Booster\/|Manager\/Augmentation\/reset-manager\.js$)/.test(String(p.filename).replace(/^\//,''))));
}
export function goTimingSummary(samples){
 if(!Array.isArray(samples)||!samples.every(n=>Number.isFinite(n)&&n>=0))return null;
 if(!samples.length)return {count:0,mean:null,max:null};
 const total=samples.reduce((a,b)=>a+b,0);
 return Number.isFinite(total)?{count:samples.length,mean:total/samples.length,max:Math.max(...samples)}:null;
}
export async function main(ns){
 const log=createLogger(ns,'IPVGO',{output:'terminal'}),mode=ns.args[0]??'--check';
 const benchmark=mode==='--benchmark',cycling=mode==='--cycle'||benchmark;
 const target=benchmark?Number(ns.args[1]??10):null;
 const limit=benchmark?1000:['--cycle','--play'].includes(mode)?Number(ns.args[1]??100):1;
 const opponent=String(ns.args[2]??'Netburners'),size=Number(ns.args[3]??5),strategy=String(ns.args[4]??'reply');
 if(!['--check','--apply','--play','--cycle','--benchmark'].includes(mode)||ns.args.length>(cycling?5:mode==='--play'?2:1)||!Number.isSafeInteger(limit)||limit<1||limit>1000||(benchmark&&(!Number.isSafeInteger(target)||target<1||target>30))||(cycling&&(![5,7,9,13].includes(size)||!opponent.trim()||!['baseline','reply'].includes(strategy))))return log.warn('Usage: baf ipvgo [--check|--apply|--play [max turns]|--cycle [max turns] [opponent] [size] [baseline|reply]|--benchmark [1-30 games] [opponent] [size] [baseline|reply]]');
 let progress,baseline=null,tracking=false,completed=0;const timings=[];
 try{
  if(mode!=='--check'&&!goMutationAllowed(ns))return log.warn('IPvGO mutation requires home, exclusive manager and no maintenance or safety lock');
  const board=ns.go.getBoardState();log.info(`Board ${board.length}x${board.length}; current player ${ns.go.getCurrentPlayer()}`);
  if(mode==='--check')return log.success('Read-only check complete');
  if(benchmark&&ns.go.getCurrentPlayer()!=='None')return log.warn('Benchmark requires no active game; finish the existing board first');
  baseline=readCounters(ns);if(benchmark&&!baseline)return log.warn('Benchmark requires readable result counters');
  tracking=true;progress=createProgress(ns,'IPvGO automation');
  let games=0,moves=0,passes=0;
  for(let i=0;i<limit;i++){
   if(!goMutationAllowed(ns))return progress.done('Safety gate closed; stopped');
   if(cycling&&ns.go.getCurrentPlayer()==='None'){
    if(benchmark&&(games!==completed||(!completed?goCounterDelta(baseline,readCounters(ns))?.completed!==0:!benchmarkResult(baseline,readCounters(ns),opponent,completed,completed,'None'))))return progress.fail('Benchmark board/counters changed; stopped');
    if(!goMutationAllowed(ns)||ns.go.getCurrentPlayer()!=='None')return progress.done('Reset permission or turn changed');
    ns.go.resetBoardState(opponent,size);
    const fresh=ns.go.getBoardState(),mask=ns.go.analysis.getValidMoves();
    if(!validBoard(fresh,mask)||fresh.length!==size||ns.go.getCurrentPlayer()!=='Black')return progress.fail('New board could not be verified; stopped');
    games++;
   }
   if(ns.go.getCurrentPlayer()!=='Black')return progress.done('Not Black turn; stopped without changing board');
   const current=ns.go.getBoardState(),valid=ns.go.analysis.getValidMoves();
   if(!validBoard(current,valid))return progress.fail('Invalid board or legality data; no move/pass');
   const started=Date.now(),move=chooseMove(current,valid,strategy),elapsed=Date.now()-started;if(Number.isFinite(elapsed)&&elapsed>=0)timings.push(elapsed);
   if(!move&&mode==='--apply')return progress.done('No suitable move; no automatic pass');
   if(!goMutationAllowed(ns)||ns.go.getCurrentPlayer()!=='Black')return progress.done('Turn permission changed; stopped');
   const latest=ns.go.getBoardState(),legal=ns.go.analysis.getValidMoves();
   if(!validBoard(latest,legal)||JSON.stringify(current)!==JSON.stringify(latest)||JSON.stringify(valid)!==JSON.stringify(legal))return progress.done('Board or legality changed; stopped without submitting stale move');
   const result=move?await ns.go.makeMove(move.x,move.y):await ns.go.passTurn();
   if(!confirmedGoTurn(result,ns.go.getCurrentPlayer(),current.length))return progress.fail('IPvGO turn response unverified; stopped');
   if(move)moves++;else passes++;
   if(benchmark&&result.type==='gameOver'){
    completed++;
    if(!benchmarkResult(baseline,readCounters(ns),opponent,completed,completed,ns.go.getCurrentPlayer()))return progress.fail('Benchmark game outcome could not be attributed; stopped');
    if(completed===target)return progress.done('Benchmark completed: '+completed+' games');
   }
   progress.report('Playing IPvGO',i+1,limit);
   if(mode==='--play'||cycling)await ns.sleep(200);
  }
  progress.done(`Turn limit reached · ${moves} moves · ${passes} passes · ${games} new boards`);
 }catch(e){if(progress)progress.fail(e);else log.warn(String(e));}
 finally{if(tracking){
  reportCounters(log,baseline,readCounters(ns));
  const timing=goTimingSummary(timings);
  if(timing?.count)log.info('Strategy '+strategy+' | selection samples '+timing.count+' | mean '+timing.mean.toFixed(2)+' ms | max '+timing.max+' ms');
  if(mode==='--cycle')log.info('Requested new boards: '+opponent+' / '+size+'x'+size+'; result counters may include an existing board. Compare only matched, fresh-board sessions.');
  if(benchmark){const verified=benchmarkResult(baseline,readCounters(ns),opponent,completed,target,ns.go.getCurrentPlayer());log.info('Benchmark '+(verified?'VERIFIED':'INCOMPLETE')+' | '+completed+'/'+target+' games | '+opponent+' / '+size+'x'+size+' | '+strategy);}
 }}
}
