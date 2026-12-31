// A symbolic stress program for the paired-warp model. It is neither a
// captured trace nor an executable device binary. k blocks of 4 MMA and
// 36 direct copies give the two streams equal service when uncoupled.
export function contention(k){
  if(!Number.isSafeInteger(k)||k<1||k>64)throw Error('k must be in 1..64')
  const n=4*k,pcMatrix=2147,pcCopy=559
  const rows=[
    [pcMatrix,6,1,497,'matrix',524288,0,0,0],
    [2159,6,1,497,'commit',72,0,0,0],
    [7002,6,1,2033,'poll',72,1,0,0],
    [7003,6,1,2033,'waitIfLate',72,1,0,0],
    [pcCopy,32,1,2033,'copy',0,0,512,512],
    [361,6,1,1809,'group',0,0,0,0],
    [7006,6,1,2033,'depend',1,0,0,0],
    [7007,6,1,2033,'depend',0,0,0,0],
    [7280,6,1,2033,'post',64,16,0,0],
    [7284,6,1,2033,'fence',64,16,0,0]
  ]
  const chunks=[[0,0,0,0],[1,2,3],[4,4,4,4,5,6],[4,4,4,4,5,7],[8,9,8,9]]
  const warps=Array.from({length:16},()=>[4])
  warps[0]=[...Array(k).fill(0),1,4]
  warps[1]=[...Array(9*k-1).fill(2),3,4]
  const source='D [148,2032000,7680,3996000,2250000000000000,1]\n'+JSON.stringify({rows,chunks,warps})+'\n'
  const demands=[[pcCopy,'Acopy',512,128,4,0,n*9],[pcMatrix,'Amma',0,1024,32,136316048,n]]
  const layout=[[pcCopy,512,3,4],[pcMatrix,0,4,32]]
  return {source,layout,demands}
}
