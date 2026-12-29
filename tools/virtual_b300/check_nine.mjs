import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {parseMachine,simulate} from '../../docs/virtual-b300/chip.mjs'
const text=f=>readFileSync(new URL('../../docs/virtual-b300/'+f,import.meta.url),'utf8')
const paths=parseMachine(text('chip-nine.txt'))
assert.equal(paths.length,9)
const fields=['index','mode','waves','issues','request_bytes','barriers','issue_floor','link_floor','events','ticks','after_issue','ns']
const check=readFileSync(process.argv[2]+'/fabric.csv','utf8').trim().split('\n')
assert.deepEqual(check[0].split(','),fields)
for (let i=0;i<paths.length;i++)for (const [j,mode] of ['local','stream'].entries()){
 const r=simulate(paths[i],mode)
 const x=Object.fromEntries(fields.map((k,n)=>[k,check[i*2+j+1].split(',')[n]]))
 for (const key of Object.keys(r))if(key in x)assert.equal(String(r[key]),x[key],i+' '+mode+' '+key)
 for(const key of ['ticks','ns','issues','request_bytes'])assert.equal(r[key],+x[key])
}
console.log('18 schedules match Lean for nine additional shapes')
