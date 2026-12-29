import fs from 'node:fs'
import assert from 'node:assert/strict'
import {prepare,predict,maxTiles,modes} from '../../docs/virtual-b300/grid.mjs'
const read = p=>fs.readFileSync(p,'utf-8')
const load = key=>JSON.parse(read('docs/virtual-b300/grid-'+key+'.json'))
const dir=process.argv[2]
const model=prepare(load('ticks'))
let verified=0
for(let i=0;i<4;i++) {
  const spec=model.spec[i]
  for(const n of [0,-1,1.5,NaN,Infinity,null,'9',maxTiles+1])assert.throws(()=>predict(model,i,n,'local'))
  const rows=read(dir+'/tables/'+i+'.csv').trim().split(/\r?\n/).slice(1).map(row=>row.split(','))
  for(const mode of modes) {
    const tab=[0,...rows.filter(a=>a[1]===mode).map(a=>Number(a[9]))]
    assert.deepEqual(tab,model.ticks[i][mode])
    for(let n=1;n<=maxTiles;n++){
      const r=predict(model,i,n,mode)
      const tick=BigInt(Math.trunc(n/spec.cap))*BigInt(tab.at(-1))+BigInt(tab[n%spec.cap])
      const expected=Number((tick*1000000n+2031999n)/2032000n)
      if(r.ns!==expected || r.ticks!==Number(tick) || r.bytes!==n*spec.sectors*32 ||
        r.waves!==Math.ceil(n/spec.cap)) throw Error('wave mismatch '+[n,mode,i])
      verified++
    }
  }
}
const fresh=load('fresh')
const initial=JSON.parse(read(dir+'/predictions.json'))
for(const [j,row]of fresh.entries()) for(const mode of modes) {
  const r=predict(model,row.i,row.n,mode)
  assert.equal(r.ns,initial[j][mode].ns)
  assert.equal(r.ticks,initial[j][mode].ticks)
}
for(const [key,expected]of [['fresh',[36.5890,54.7009]],['activity',[30.3369,52.7916]]]){
  const rows=load(key)
  for(const [j,mode]of modes.entries()){
    const errors=rows.map(r=>{
      const ref=r.samples.slice().sort((a,b)=>a-b)[Math.floor(r.samples.length/2)]
      return Math.abs(predict(model,r.i,r.n,mode).ns/ref-1)*100
    })
    const mean=errors.reduce((x,y)=>x+y,0)/errors.length
    assert(Math.abs(mean-expected[j])<.00005)
    console.log(key,mode,mean.toFixed(4),errors.filter(x=>x<=10).length)
  }
}
console.log('matched',verified,'full-grid predictions')
