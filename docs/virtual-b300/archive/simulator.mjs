// Anonymous program in, virtual work and clocks out. No benchmark imports.
import {parseMachine} from './chip.mjs'
import {predict} from './execute.mjs'
import {createPipeline,machine} from './pipeline2.mjs'
import {runCompressed} from './compressed.mjs'
import {runPair} from './paired.mjs'
import {selectTime} from './selection.mjs'
export function simulator(binary=null,inflate=undefined){
  const start=binary?createPipeline(binary):null
  const packed=start?machine(start):runCompressed
  const waves=new Map(),selections=new Map()
  return async (source,progress=null)=>{
    if(source.startsWith('A '))return packed(source,progress)
    if(source.startsWith('D '))return runPair(source)
    if(source.startsWith('R '))return selectTime(source,start,progress,selections,inflate)
    if(start&&source.startsWith('B ')){
      const [p,...more]=parseMachine(source)
      if(!p||more.length)throw Error('Expected one program')
      if(!p.cluster)return packed(p,progress)
    }
    if(source.startsWith('B ')||source.startsWith('T '))return predict(source,waves)
    throw Error('Expected a program beginning with B, T, R, D or A')
  }
}
