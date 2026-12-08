import test from 'node:test';
import assert from 'node:assert/strict';
import {hammingEncode,hammingDecode} from '../../Manager/Contract/extra-solvers.js';
// Independent parity-block fixture, with most-significant data first and zero padding.
// v3.0.2 decoder generator fills complete power-of-two blocks, unlike compact encoding.
function padded(n){
 const data=n.toString(2);let size=4;
 const parity=i=>(i&(i-1))===0;
 while(size-1-Math.log2(size)<data.length)size*=2;
 const bits=Array(size).fill(0),slots=[];
 for(let i=1;i<size;i++)if(!parity(i))slots.push(i);
 const padded=data.padStart(slots.length,'0');
 slots.forEach((i,j)=>bits[i]=Number(padded[j]));
 for(let p=1;p<size;p*=2){let sum=0;for(let i=1;i<size;i++)if(i&p)sum+=bits[i];bits[p]=sum%2;}
 bits[0]=bits.reduce((a,b)=>a+b,0)%2;
 return bits.join('');
}
test('padded decoder blocks accept intact messages and every single-bit corruption',()=>{
 for(const n of [0,2,5,8,16,21,127,2048,2**25+1,2**52+5,2**53,2**56+32,2**57]){
  const code=padded(n);assert.equal(hammingDecode(code),n);
  for(let i=0;i<code.length;i++){
   const flipped=code.slice(0,i)+(code[i]==='0'?'1':'0')+code.slice(i+1);
   assert.equal(hammingDecode(flipped),n,'value '+n+' at bit '+i);
  }
 }
});
test('compact encoding supports actual game Number domain including 65-bit codewords',()=>{
 for(const n of [2**53,2**56+32,2**57]){const code=hammingEncode(n);assert.equal(typeof code,'string');assert.equal(hammingDecode(code),n);}
 assert.equal(hammingEncode(2**57).length,65);
 assert.equal(hammingEncode(2**58),null);
});
test('reject double corruption, nonbinary input and out-of-domain values',()=>{
 const code=padded(21),bad=[...code];for(const i of [3,5])bad[i]=bad[i]==='0'?'1':'0';
 assert.equal(hammingDecode(bad.join('')),null);
 assert.equal(hammingDecode('abcd'),null);assert.equal(hammingDecode('0'.repeat(129)),null);
 assert.equal(hammingDecode(padded(2**58)),null);
});
