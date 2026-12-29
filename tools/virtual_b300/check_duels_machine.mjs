import {readFileSync} from "node:fs"
import {strict as assert} from "node:assert"
import {clocks,schedules} from "../../docs/virtual-b300/duels-machine.mjs"
const read=s=>readFileSync(new URL("../../docs/virtual-b300/"+s,import.meta.url))
const {compute,count}=await clocks(read("duels.wasm"),read("duels-paths.txt").toString())
assert.equal(count,190)
const d=process.argv[2]
const ref=k=>readFileSync(d+"/"+k,"utf8")
const q=JSON.parse(ref("order.json"))
function data(name){
  const [h,...r]=ref(name+".csv").trim().split(/\r?\n/).map(x=>x.split(","))
  return r.map(row=>Object.fromEntries(h.map((k,i)=>[k,k==="mode"?row[i]:k==="loads"?row[i].split(" ").map(Number):Number(row[i])])))
}
const waves=data("waves"),parts=data("split"),flow=data("flow")
const start=Date.now()
let tests=0,grants=0
function check(i){
  for(const m of [0,1]){
    const f=flow[2*i+m]
    assert.equal(i,f.index)
    for(const kind of schedules){
      const r=compute(i,kind,!!m)
      const src=kind==="wave"?waves:parts
      const ticks=kind==="flow"?f.ticks:q[i].reduce((n,v)=>n+src[2*v+m].ticks,0)
      const expected={...f,ticks,ns:Math.ceil(ticks*1000/2032)}
      for(const k of Object.keys(r))assert.deepEqual(r[k],expected[k],[i,m,kind,k,r[k],expected[k]].join(" "))
      tests++;grants+=r.issues
    }
  }
  if(i%5===0||process.argv.length>3)console.log(i,tests,grants,(Date.now()-start)/1000)
}
if(process.argv.length>3)for(const t of process.argv.slice(3))check(Number(t))
else for(let i=0;i<count;i++)check(i)
console.log("Passed",tests,"schedules representing",grants,"grants in",(Date.now()-start)/1000,"s")
