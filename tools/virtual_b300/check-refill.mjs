import {validate,witness} from '../../docs/virtual-b300/scheduling/release.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const base='docs/virtual-b300/scheduling/';
const d=JSON.parse(fs.readFileSync(base+'release-results.json')),v=JSON.parse(fs.readFileSync(base+'release-plan.json'));
const q=validate(v,d);
for(const b of Object.keys(d.boards)){
 const board=d.boards[b];let ordered=0,n=0,small=Infinity;
 for(const label of ['directed','separate']){
  for(let i=0;i<148;i++)for(let j=0;j<148;j++){
   const s=q(label,i,j);
   if(label==='directed'&&i!==j){ordered++;assert(s.held.length)}
   for(let r=0;r<5;r++){
     const test=witness(board,label,s,r);
     for(const w of test){
       n++;assert(w.start<w.done&&w.done<w.reused&&w.reused<w.other);
       assert.equal(w.gap,w.other-w.reused)
       if(label==='directed')small=Math.min(small,w.gap);
     }
   }
  }
 }
 assert.equal(n,18*74*74*5);
 assert.equal(small,board.directed);
 assert.equal(ordered,148*147);
 for(const perturb of [
  s=>s.marks.directed[0][0][0][0]=-1,
  s=>s.marks.directed[2][3][44][2]=1,
  s=>s.marks.separate[4][7].pop(),
  s=>s.cases[1200][2]=0,
  s=>s.delay[0][1]++,
  s=>s.directed++
 ]){
   const altered=structuredClone(d);perturb(altered.boards[b]);assert.throws(()=>validate(v,altered));
 }
 console.log(b,ordered,'directions,',n,'timestamp comparisons, tight margin',small,'and six altered records checked.')
}
