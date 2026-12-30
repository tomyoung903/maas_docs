import fs from 'node:fs'
import assert from 'node:assert/strict'
import {checkBoard,details,survive,masks,widths,warps,bytes,layouts,target,hits} from '../../docs/virtual-b300/tensor/bounds.mjs'
const base='docs/virtual-b300/tensor/';
const state=JSON.parse(fs.readFileSync(base+'tmem-results.json','utf8'));
const html=fs.readFileSync(base+'index.html','utf8'),code=fs.readFileSync(base+'tensor.mjs','utf8');
const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(q=>q[1]);
assert.equal(ids.length,new Set(ids).size);
for(const hit of code.matchAll(/(?:\$|attr|put)\('([-\w]+)'\s*[,)]/g))assert(ids.includes(hit[1]),hit[1]);
const matched=new Set();
for(const val of layouts()){
  assert.equal(val.reduce((a,b)=>a+b,0),255);
  assert.equal(val.reduce((a,b)=>a|b,0),255);
  matched.add([...val].sort((a,b)=>a-b).join(','))
}
assert.equal(matched.size,4140);
const labs=Object.keys(state.boards);
for(const id of labs){
  const b=state.boards[id],s=checkBoard(b,state.tree.tree);
  let nr=0,violations=0,peak=0;
  for(const m of masks)for(const w of widths){
    const a=details(b,w,m),n=m.toString(2).replaceAll('0','').length;
    const share=(m&m>>4)>0;
    assert.equal(a.total,8128*n);assert.equal(a.local,16256*(1+Number(share)));
    assert.equal(a.pooled,4064*n);
    assert.equal(a.first,Math.min(...a.series));assert.equal(a.last,Math.max(...a.series));
    assert(a.series.filter(x=>x<=a.mid).length>=4&&a.series.filter(x=>x>=a.mid).length>=4);
    for(const t of a.series){
      nr++;violations+=Number(t*512<254*16384*n);
      peak=Math.max(peak,n*bytes/t)
    }
  }
  assert.equal(nr,8925);assert.equal(violations,b.summary.shared512);assert.equal(peak,b.peak[5]/b.peak[4]);
  const sums=[];
  for(let k=120;k<=1100;k++){
    const y=survive(s,k),expected=Array(8).fill(0);
    for(const [size,rate,n]of b.groups.hist)if(rate<=k)expected[size-1]+=n;
    assert.deepEqual(y,expected);
    if(k<=508)assert.equal(y.slice(0,4).reduce((a,b)=>a+b),Number(k>=255));
    const total=y.reduce((a,b)=>a+b,0);
    assert(total>=(sums.at(-1)??0));
    sums.push(total)
  }
  assert.equal(sums.at(-1),4140);
  for(const [m,t,cap,less]of s.lost){
    const v=masks.flatMap(u=>u===m?[]:widths.map(w=>Math.min(...b.widths[w][u-1])/warps.filter(i=>(u&m)>>i&1).length));
    assert.equal(Math.ceil(bytes/Math.min(...v)),less);assert(less<cap)
  }
  for(const [i,q]of s.histories.entries()){
    const cand=s.pairs[i];
    const compatible=s.pairs.filter(p=>q.every(({m,v})=>hits(p,m)===v));
    assert.deepEqual(compatible,[cand])
  }
  for(const mutate of [
    b=>b.widths[32][254].fill(99999),
    b=>b.groups.minimum[254]--,
    b=>b.groups.cuts[0][3]++,
    b=>b.groups.hist[3][2]++,
    b=>b.path[0][0]++,
    b=>b.summary.shared512--
  ]){
    const x=structuredClone(b);mutate(x);assert.throws(()=>checkBoard(x,state.tree.tree))
  }
  console.log('Tensor Memory '+id,nr,'durations, 4140 assignments, 981 rates, 17 omissions, 105 query paths and 6 mutations verified.')
}
