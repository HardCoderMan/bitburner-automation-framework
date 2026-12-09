import {solveExtra} from './extra-solvers.js';
import {createLogger} from '../../Core/Logger/logger.js';
import {pilotAllowed} from '../pilot-guard.js';
export const SUPPORTED_TYPES=Object.freeze(["Compression I: RLE Compression", "Compression II: LZ Decompression", "Algorithmic Stock Trader I", "Algorithmic Stock Trader II", "Algorithmic Stock Trader III", "Algorithmic Stock Trader IV", "Find Largest Prime Factor", "Total Ways to Sum", "Total Ways to Sum II", "Subarray with Maximum Sum", "Encryption I: Caesar Cipher", "Encryption II: Vigen\u00e8re Cipher", "Array Jumping Game", "Array Jumping Game II", "Merge Overlapping Intervals", "Generate IP Addresses", "Spiralize Matrix", "Minimum Path Sum in a Triangle", "Unique Paths in a Grid I", "Unique Paths in a Grid II", "Proper 2-Coloring of a Graph", "HammingCodes: Integer to Encoded Binary", "HammingCodes: Encoded Binary to Integer", "Square Root", "Sanitize Parentheses in Expression", "Find All Valid Math Expressions", "Shortest Path in a Grid", "Compression III: LZ Compression", "Total Number of Primes", "Largest Rectangle in a Matrix"]);
export function contractCoverage(types){return {supported:types.filter(t=>SUPPORTED_TYPES.includes(t)),unsupported:types.filter(t=>!SUPPORTED_TYPES.includes(t))};}
/** Bitburner 3.x - Contract Solver v2.3 */
export function solve(type, data) {
    switch (type) {
        case 'Compression I: RLE Compression': {
            let out = '';
            for (let i = 0; i < data.length;) {
                let n = 1;
                while (n < 9 && data[i+n] === data[i]) n++;
                out += n + data[i]; i += n;
            }
            return out;
        }
        case 'Compression II: LZ Decompression': {
            let out = '', literal = true, i = 0;
            while (i < data.length) {
                const n = Number(data[i++]);
                if (n && literal) { out += data.slice(i,i+n); i += n; }
                else if (n) { const offset = Number(data[i++]); for(let j=0;j<n;j++) out += out[out.length-offset]; }
                literal = !literal;
            }
            return out;
        }
        case 'Algorithmic Stock Trader I': return stock(data,1);
        case 'Algorithmic Stock Trader II': return stock(data,Math.floor(data.length/2));
        case 'Algorithmic Stock Trader III': return stock(data,2);
        case 'Algorithmic Stock Trader IV': return stock(data[1],data[0]);
        case 'Find Largest Prime Factor': {
            let n=data, f=2; while(f*f<=n) { if(n%f===0) n/=f; else f=f===2?3:f+2; } return n;
        }
        case 'Total Ways to Sum': return sums(data,Array.from({length:data-1},(_,i)=>i+1));
        case 'Total Ways to Sum II': return sums(data[0],data[1]);
        case 'Subarray with Maximum Sum': {
            let cur=data[0],best=cur; for(const x of data.slice(1)){cur=Math.max(x,cur+x);best=Math.max(best,cur);} return best;
        }
        case 'Encryption I: Caesar Cipher': return [...data[0]].map(c=>c===' '?c:String.fromCharCode((c.charCodeAt(0)-65-data[1]+26)%26+65)).join('');
        case 'Encryption II: Vigenère Cipher': {
            let i=0; return [...data[0]].map(c=>c===' '?c:String.fromCharCode((c.charCodeAt(0)-65+data[1].charCodeAt(i++%data[1].length)-65)%26+65)).join('');
        }
        case 'Array Jumping Game': case 'Array Jumping Game II': {
            let reach=0,end=0,jumps=0;
            for(let i=0;i<data.length-1;i++) { if(i>reach) break; reach=Math.max(reach,i+data[i]); if(i===end){if(reach===end)break;end=reach;jumps++;} if(end>=data.length-1)break; }
            const ok=reach>=data.length-1; return type.endsWith('II')?(ok?jumps:0):Number(ok);
        }
        case 'Merge Overlapping Intervals': {
            const out=[]; for(const [a,b] of [...data].sort((x,y)=>x[0]-y[0])) {const last=out.at(-1);if(last&&a<=last[1])last[1]=Math.max(last[1],b);else out.push([a,b]);}return out;
        }
        case 'Generate IP Addresses': {
            const out=[];function visit(i,parts){if(parts.length===4){if(i===data.length)out.push(parts.join('.'));return;}for(let n=1;n<=3&&i+n<=data.length;n++){const s=data.slice(i,i+n);if((s.length>1&&s[0]==='0')||Number(s)>255)continue;visit(i+n,[...parts,s]);}}visit(0,[]);return out;
        }
        case 'Spiralize Matrix': {
            const out=[];let t=0,b=data.length-1,l=0,r=data[0].length-1;while(t<=b&&l<=r){for(let i=l;i<=r;i++)out.push(data[t][i]);t++;for(let i=t;i<=b;i++)out.push(data[i][r]);r--;if(t<=b){for(let i=r;i>=l;i--)out.push(data[b][i]);b--;}if(l<=r){for(let i=b;i>=t;i--)out.push(data[i][l]);l++;}}return out;
        }
        case 'Minimum Path Sum in a Triangle': {
            const dp=[...data.at(-1)];for(let i=data.length-2;i>=0;i--)for(let j=0;j<=i;j++)dp[j]=data[i][j]+Math.min(dp[j],dp[j+1]);return dp[0];
        }
        case 'Unique Paths in a Grid I': return paths(Array.from({length:data[0]},()=>Array(data[1]).fill(0)));
        case 'Unique Paths in a Grid II': return paths(data);
        case 'Proper 2-Coloring of a Graph': {
            const [n,edges]=data, adj=Array.from({length:n},()=>[]),colors=Array(n).fill(-1);for(const [a,b] of edges){adj[a].push(b);adj[b].push(a);}for(let i=0;i<n;i++){if(colors[i]!==-1)continue;colors[i]=0;const q=[i];for(let j=0;j<q.length;j++){const u=q[j];for(const v of adj[u]){if(colors[v]===colors[u])return [];if(colors[v]===-1){colors[v]=1-colors[u];q.push(v);}}}}return colors;
        }
        default: return solveExtra(type,data);
    }
}
function stock(prices,k){if(k<=0||!prices.length)return 0;if(k>=Math.floor(prices.length/2))return prices.slice(1).reduce((s,p,i)=>s+Math.max(0,p-prices[i]),0);const buy=Array(k+1).fill(-Infinity),sell=Array(k+1).fill(0);for(const p of prices)for(let i=1;i<=k;i++){buy[i]=Math.max(buy[i],sell[i-1]-p);sell[i]=Math.max(sell[i],buy[i]+p);}return sell[k];}
function sums(n,coins){const dp=Array(n+1).fill(0);dp[0]=1;for(const c of coins)for(let j=c;j<=n;j++)dp[j]+=dp[j-c];return dp[n];}
function paths(grid){const dp=Array(grid[0].length).fill(0);dp[0]=1;for(const row of grid)for(let j=0;j<row.length;j++)dp[j]=row[j]?0:dp[j]+(dp[j-1]??0);return dp.at(-1);}
/** @param {NS} ns */
export async function main(ns){
    ns.disableLog('ALL');
    const log=createLogger(ns,'CONTRACT',{output:'terminal'});
    if(ns.args.length && !(ns.args.length===1 && ['--check','--once'].includes(ns.args[0]))){log.warn('Usage: contract-solver.js [--check|--once]');return;}
    const check=ns.args.includes('--check');
    if(!check && !pilotAllowed(ns,['contract-solver.js','Manager/Contract/contract-broker.js'])) {ns.tprint('BAF CONTRACT: legacy or duplicate process active');return;}
    if(check){ns.tprint('BAF CONTRACT: read-only inventory');}
    const file='contract-solver-v2-failed.txt';
    let failed={};
    try{failed=JSON.parse(ns.read(file)||'{}');if(!failed||typeof failed!=='object'||Array.isArray(failed)||Object.values(failed).some(v=>v!==true))throw Error('invalid ledger');}
    catch{log.warn('Failed-attempt ledger invalid; automatic attempts blocked until reviewed.');if(!check)return;failed={};}
    const watch=new Set();
    log.info(`CONTRACT SOLVER v2.3 | safe mode | ${SUPPORTED_TYPES.length} types`);
    if(check){try{const coverage=contractCoverage(ns.codingcontract.getContractTypes());log.info(`Runtime type coverage: ${coverage.supported.length}/${coverage.supported.length+coverage.unsupported.length}; missing: ${coverage.unsupported.join(', ')||'none'}`);}catch(e){log.warn('Runtime type list unavailable: '+String(e));}}
    while(true){
        const queue=['home'],visited=new Set(queue);let solved=0,unsupported=0,blocked=0,errors=0;
        for(let i=0;i<queue.length;i++){
            const host=queue[i];
            for(const next of ns.scan(host))if(!visited.has(next)){visited.add(next);queue.push(next);}
            for(const name of ns.ls(host,'.cct').filter(x=>x.endsWith('.cct'))){
                try{
                    const type=ns.codingcontract.getContractType(name,host),data=ns.codingcontract.getData(name,host);
                    const key=JSON.stringify([host,name,type,data],(_,v)=>typeof v==='bigint'?v.toString():v);
                    if(check){const known=SUPPORTED_TYPES.includes(type);ns.tprint(`${host}: ${type} — ${known?'supported':'unsupported'}${failed[key]?' (previous attempt blocked)':''}`);continue;}
                    if(failed[key]){blocked++;continue;}
                    const answer=solve(type,data);
                    if(answer===null){unsupported++;if(!watch.has(key)){watch.add(key);log.warn(`UNSUPPORTED: ${host} | ${type}`);}continue;}
                    if(ns.codingcontract.getNumTriesRemaining(name,host)<=1){blocked++;continue;}
                    // Save before submitting so an interrupted or failed attempt is not repeated.
                    failed[key]=true;await ns.write(file,JSON.stringify(failed),'w');
                    if(ns.read(file)!==JSON.stringify(failed))throw Error('Failed-attempt ledger write not verified; no submission');
                    const reward=ns.codingcontract.attempt(answer,name,host);
                    if(reward){delete failed[key];await ns.write(file,JSON.stringify(failed),'w');solved++;log.success(`${host} | ${type} | ${reward}`);}
                    else{errors++;log.error(`FAILED (blocked): ${host} | ${type}`);}
                }catch(e){errors++;ns.print(`ERROR: ${host} | ${name} | ${String(e)}`);}
            }
        }
        ns.print(`DONE | Solutions: ${solved} | Unsupported: ${unsupported} | Blocked: ${blocked} | Errors: ${errors}`);
        if(check||ns.args.includes('--once'))return;
        if(!pilotAllowed(ns,['contract-solver.js']))return;
        await ns.sleep(600000);
    }
}