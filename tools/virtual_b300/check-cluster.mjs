// Run against an extracted cluster-replay.zip. --all also checks both layouts
// and the full grid. The interpreter never sees elapsed GPU observations.
import assert from 'node:assert/strict'
import {readFileSync as rd} from 'node:fs'
import {createHash} from 'node:crypto'
import {cluster} from '../../docs/virtual-b300/cluster.mjs'
const root=process.argv[2],all=process.argv.includes('--all')
const load=file=>JSON.parse(rd(new URL('../../docs/virtual-b300/'+file,import.meta.url)))
const archive=file=>rd(root+'/'+file,'utf8')
const pack=load('cluster-code.json')
const constant=j=>(1024-j)*2**32+0x60000100+0x100*(j*37%127)
let count=0,n=0,first=0
for(const [i,j] of [[24,0],[0,1]]){
  const paths=JSON.parse(archive(i+'/traces.json'))
  const [copies]=pack[j].params
  for(let salt=0;salt<=(all?1:0);salt++){
    const p=JSON.parse(archive(i+'/launch.txt'))
    const prices=archive(i+'/'+i+'.cost').trim().split('\n')
    p.program=archive(i+'/'+i+'-'+salt+'.txt').trim().split('\n').slice(1).map((r,pc)=>{
      const [k,op,...args]=r.split(' ')
      assert.equal(+k,pc)
      return [op,...prices[pc].split(' ').map(Number),...args.map(Number)]
    })
    if(!salt)assert.deepEqual(p,pack[j])
    if(salt&&!i)p.params.splice(1,2,constant(1),constant(6))
    for(const [m,q,targets]of paths){
      const ref=archive(i+'/ref/'+m+'-'+q+'.log').trim().split('\n')
      for(let idx=0;idx<(all?copies:1);idx++){
        const hash=createHash('sha256').update(ref[0]+'\n'),coord=i?[0,0,idx]:[2*idx,0,0]
        let row=0
        const out=cluster(p,m,q==='test',a=>{
          const l=a.join(' ')+'\n'
          hash.update(l)
          row++
          if(!salt&&!idx)assert.equal(l,ref[row]+'\n')
        },coord)
        const h='H '+out.summary.join(' ')
        assert.equal(h,ref[0])
        assert.equal(hash.digest('hex'),targets[salt*copies+idx])
        assert.equal(row,ref.length-1)
        assert.equal(out.transfers.length,i?272:840)
        assert.equal(out.atoms.length,i?128:52)
        assert.equal(out.work,i?2*256*256*4096:2*128*128*(576+512))
        if(!i)assert.equal(out.writes.length,1032)
        for(let u=0;u<(i?32:17);u++){
          const a=out.transfers.filter(v=>v[11]===u),b=out.atoms.filter(v=>v[11]===u)
          assert.equal(a.length,i?8:u<9?64:32)
          assert.equal(b.length,i||u<9?4:2)
          assert.ok(Math.max(...a.map(e=>e[3]))<=b[0][0])
        }
        if(!salt&&!idx)first+=row
        count+=row;n++
      }
    }
  }
}
assert.equal(first,197862)
assert.equal(count,all?5096928:197862)
console.log('Verified',n,'pairs and',count,'events')
for(const [idx,op]of [[0,'Cload'],[0,'Ccommit'],[1,'Acomplete'],[1,'Ccommit']]){
  const p=structuredClone(pack[idx])
  for(const r of p.program)if(r[0]===op)r[5]=2048
  assert.throws(()=>cluster(p,'stream',false),/no runnable|phase debit|incomplete protocol|overpayment|credit/)
}
assert.deepEqual(load('cluster-observations.json'),JSON.parse(archive('observations.json')))
console.log('Rejected four mutations and verified measurements separately')
