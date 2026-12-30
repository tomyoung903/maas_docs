// All inputs are simulated effects. The two ledgers describe the same
// receipts in two different orders. Never use the issue ledger to wake.
export function windowOf(row){
  const issue=row.ops.map(o=>o[8]),end=row.ops.map(o=>o[9]),poll=row.tests.map(t=>t[3])
  const lo=Math.min(...issue,...poll)-1,hi=Math.max(...end,...poll)
  const submitted=Math.max(...issue),complete=Math.max(...end)
  const first=poll.find(t=>t>=submitted&&t<complete)??poll[0]
  return {lo,hi,submitted,complete,first}
}
export function ledger(row,tick,column){
  let pending=row.ops[0][4],bytes=0,done=0
  for(const o of row.ops)if(o[column]<=tick){
    pending-=o[5];bytes+=o[6]-o[7];done++
  }
  return {pending,bytes,done,open:!pending&&!bytes}
}
export function frame(row,tick){
  const issued=ledger(row,tick,8),settled=ledger(row,tick,9)
  const tests=row.tests.filter(t=>t[3]===tick)
  return {issued,settled,tests,flight:issued.done-settled.done}
}
