/** Pure solvers. Unknown contract names remain unsupported. */
export function solveExtra(type,data){
 switch(type){
 case 'HammingCodes: Integer to Encoded Binary': return hammingEncode(data);
 case 'HammingCodes: Encoded Binary to Integer': return hammingDecode(data);
 case 'Square Root': return nearestSquareRoot(data);
 case 'Total Number of Primes': return countPrimesInRange(data);
 case 'Largest Rectangle in a Matrix': return largestZeroRectangle(data);
 case 'Sanitize Parentheses in Expression': {
  let level=new Set([data]);
  const valid=s=>{let n=0;for(const c of s){if(c==='(')n++;if(c===')'&&--n<0)return false;}return n===0;};
  while(level.size){const good=[...level].filter(valid);if(good.length)return good.sort();const next=new Set();for(const s of level)for(let i=0;i<s.length;i++)if(s[i]==='('||s[i]===')')next.add(s.slice(0,i)+s.slice(i+1));level=next;}return [];
 }
 case 'Find All Valid Math Expressions': {
  const [digits,target]=data,out=[];
  function visit(i,expr,total,last){if(i===digits.length){if(total===target)out.push(expr);return;}for(let j=i+1;j<=digits.length;j++){if(j>i+1&&digits[i]==='0')break;const token=digits.slice(i,j),n=Number(token);if(i===0)visit(j,token,n,n);else{visit(j,expr+'+'+token,total+n,n);visit(j,expr+'-'+token,total-n,-n);visit(j,expr+'*'+token,total-last+last*n,last*n);}}}
  visit(0,'',0,0);return out.sort();
 }
 case 'Shortest Path in a Grid': {
  const n=data.length,m=data[0].length;if(data[0][0]||data[n-1][m-1])return '';
  const q=[[0,0,'']],seen=new Set(['0,0']);for(let i=0;i<q.length;i++){const [r,c,path]=q[i];if(r===n-1&&c===m-1)return path;for(const [dr,dc,k] of [[1,0,'D'],[-1,0,'U'],[0,1,'R'],[0,-1,'L']]){const x=r+dr,y=c+dc,key=x+','+y;if(data[x]?.[y]===0&&!seen.has(key)){seen.add(key);q.push([x,y,path+k]);}}}return '';
 }
 case 'Compression III: LZ Compression': {
  // Dynamic programming on position and next chunk type. A zero chunk switches type.
  const s=data,n=s.length,best=Array.from({length:n+1},()=>[null,null]);best[0][0]='';
  const put=(i,t,v)=>{if(best[i][t]===null||v.length<best[i][t].length)best[i][t]=v;};
  for(let i=0;i<n;i++){
   const a=best[i][0],b=best[i][1];if(a!==null)put(i,1,a+'0');if(b!==null)put(i,0,b+'0');
   for(let len=1;len<=9&&i+len<=n;len++){
    if(best[i][0]!==null)put(i+len,1,best[i][0]+len+s.slice(i,i+len));
    if(best[i][1]!==null)for(let off=1;off<=9&&off<=i;off++){let ok=true;for(let k=0;k<len;k++)if(s[i+k]!==s[i+k-off]){ok=false;break;}if(ok)put(i+len,0,best[i][1]+len+off);}
   }
  }
  return best[n].filter(v=>v!==null).sort((a,b)=>a.length-b.length)[0]??'';
 }
 default:return null;
 }
}

// Extended Hamming code (SECDED), even parity, most significant data bit first.
const parityPosition=i=>i>0&&(i&(i-1))===0;
export function hammingEncode(n){
 // The v3.0.2 generator uses Number values up to 2**57, including rounded integers above MAX_SAFE_INTEGER.
 if(!Number.isInteger(n)||n<0||n>2**57)return null;
 const data=n.toString(2).split('').map(Number),bits=[0];let k=0;
 for(let i=1;k<data.length;i++)bits.push(parityPosition(i)?0:data[k++]);
 let syndrome=0;for(let i=1;i<bits.length;i++)if(bits[i])syndrome^=i;
 for(let i=1;i<bits.length;i++)if(parityPosition(i))bits[i]=Number((syndrome&i)!==0);
 bits[0]=bits.slice(1).reduce((p,b)=>p^b,0);return bits.join('');
}
export function hammingDecode(s){
 if(typeof s!=='string'||!/^[01]{4,128}$/.test(s))return null;
 const bits=s.split('').map(Number);let syndrome=0,parity=0;
 for(let i=0;i<bits.length;i++){if(bits[i])syndrome^=i;parity^=bits[i];}
 if(syndrome&&!parity||syndrome>=bits.length)return null; // double error / invalid syndrome
 if(parity)bits[syndrome]^=1;
 const data=bits.filter((_,i)=>i>0&&!parityPosition(i)).join('');
 // The decoder generator uses full 2^m blocks with leading zero data padding;
 // the encoder contract instead expects compact output. Do not require equal lengths.
 const n=parseInt(data,2);
 return Number.isInteger(n)&&n>=0&&n<=2**57?n:null;
}
export function nearestSquareRoot(n){
 if(typeof n==='string'&&/^\d+$/.test(n))n=BigInt(n);
 if(typeof n!=='bigint'||n<0n)return null;
 if(n<2n)return n;
 let x=1n<<BigInt(Math.ceil(n.toString(2).length/2));
 for(;;){const y=(x+n/x)/2n;if(y>=x)break;x=y;}
 const next=x+1n;return n-x*x<=next*next-n?x:next;
}

// Bitburner 3.x: inclusive range, count only. Bounded to documented input domain.
export function countPrimesInRange(data){
 if(!Array.isArray(data)||data.length!==2||!data.every(Number.isSafeInteger))return null;
 const [lo,hi]=data;
 if(lo<0||hi<lo||lo>5_000_000||hi>6_000_000||hi-lo>1_000_000)return null;
 const start=Math.max(2,lo);if(start>hi)return 0;
 const composite=new Uint8Array(hi-start+1),root=Math.floor(Math.sqrt(hi));
 const small=new Uint8Array(root+1);
 for(let p=2;p<=root;p++){
  if(small[p])continue;
  for(let q=p*p;q<=root;q+=p)small[q]=1;
  for(let q=Math.max(p*p,Math.ceil(start/p)*p);q<=hi;q+=p)composite[q-start]=1;
 }
 let count=0;for(const marked of composite)if(!marked)count++;
 return count;
}
// All-zero rectangle; return inclusive [row,column] corners, not area.
// Enumerate row bands and contiguous free column runs. O(rows^2 * columns).
export function largestZeroRectangle(grid){
 if(!Array.isArray(grid)||!grid.length||grid.length>100||!Array.isArray(grid[0]))return null;
 const width=grid[0].length;
 if(!width||width>100||grid.some(row=>!Array.isArray(row)||row.length!==width||row.some(v=>v!==0&&v!==1)))return null;
 let best=null,area=0;
 for(let top=0;top<grid.length;top++){
  const free=Array(width).fill(true);
  for(let bottom=top;bottom<grid.length;bottom++){
   let left=0;
   for(let c=0;c<=width;c++){
    if(c<width)free[c]=free[c]&&grid[bottom][c]===0;
    if(c===width||!free[c]){
     const size=(bottom-top+1)*(c-left);
     if(size>area){area=size;best=[[top,left],[bottom,c-1]];}
     left=c+1;
    }
   }
  }
 }
 return best; // all-one matrices are not generated by the game; fail closed.
}
