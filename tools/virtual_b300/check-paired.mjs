import {readFileSync} from 'node:fs'
import {test,check,B,K} from '../../docs/virtual-b300/decode/pair-test.mjs'
const read=name=>JSON.parse(readFileSync(new URL('../../docs/virtual-b300/decode/'+name+'.json',import.meta.url)))
const data=read('paired'),observed=read('results')
const ok=test(data,observed)
for(const b of B)for(const k of K)for(const d of [-1,0,1])check(ok.row(b,k+d).boundary===k)
for(const fn of [
 (d,o)=>d.draws[3].ns[0]++, (d,o)=>d.draws[2].boundary++,
 (d,o)=>o.boards.A.rows[0].samples[0].pop(), (d,o)=>o.boards.A.rows[1].samples[0].fill(1),
 (d,o)=>o.boards.A.floors.time.groups++, (d,o)=>o.boards.A.floors.batch.low[0]++,
 (d,o)=>o.boards.A.times.repeat.early--,(d,o)=>o.boards.A.changes.reuse.ratioMAPE++,
 (d,o)=>o.boards.A.changes.first_cross.strictCorrect++,(d,o)=>o.seal+='1'
]){
 const args=structuredClone([data,observed]);fn(...args)
 let refused=false
 try{test(...args)}catch{refused=true}
 check(refused,'corrupt record accepted')
}
console.log('Scored all trials, directions, ratios and error bounds on',ok.cards.join(', '),'. Ten corruptions rejected.')
