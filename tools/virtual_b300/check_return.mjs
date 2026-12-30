import fs from 'node:fs'
import zlib from 'node:zlib'
import {readPair,evaluatePair} from '../../docs/virtual-b300/return-pair.mjs'
const web=new URL('../../docs/virtual-b300/',import.meta.url)
const inputs=readPair(fs.readFileSync(new URL('multiply.txt',web),'utf8'))
const lines=zlib.gunzipSync(fs.readFileSync(new URL('multiply.csv.gz',import.meta.url))).toString().trim().split('\n').slice(1)
const rows=new Set(lines)
if(rows.size!==16384)throw Error('reference')
for(let lag=0;lag<4096;lag++){
  const grids=evaluatePair(inputs,lag)
  for(const r of grids)for(const v of r.waves){
    if(!rows.delete(v.row.join(',')))throw Error('unmatched '+v.row.join(','))
    if(v.bars.some((b,i)=>b.open>=b.close||i&&b.open<v.bars[i-1].close||b.close>v.ticks))throw Error('interval')
    const total=v.bars.reduce((a,b)=>a+b.close-b.open,0)
    if(Math.abs(total-v.bytes*2032000/7672320000)>1e-7)throw Error('traffic')
  }
}
if(rows.size)throw Error('missing')
console.log('Browser engine matched all 16,384 wave records and link intervals conserve traffic.')
