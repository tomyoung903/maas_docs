// Reconstruct the launch and sector stream from one checked block shape.
// A row count can be a new hypothetical launch. No historical time is read.
import {ok,decode} from './decode.mjs'
import {modes} from './bridge.mjs'

function launch(t,p){
  const order=' 0 1 2 2'
  const waves=[]
  for(let n=t;n>0;n-=2368){
    const count=Math.min(n,2368),q=Math.floor(count/148),r=count%148
    const rows=[]
    if(r)rows.push('G '+r+order.repeat(q+1))
    if(q)rows.push('G '+(148-r)+order.repeat(q))
    waves.push(['W '+rows.length,...rows].join('\n'))
  }
  const k='K 4 '+t+' 3 '+waves.length
  return [p.device,k,p.code,...waves,''].join('\n')
}

function stream(t,ops){
  const n=4*t,side=Math.ceil(t/32)
  const lines=[64*t,0,64,64,64*t,side,side]
  const base=[],row=[],stride=[]
  let cursor=0
  ok(ops.length===4)
  for(const [warp,v] of ops.entries()){
    row.push(v.length);stride.push(0)
    let pcPos=-1
    for(const [pos,pc,r,j,b,w] of v){
      ok(pos>pcPos&&pc>=0&&r<7&&r>=0&&j>=0&&j<8)
      pcPos=pos
      ok(([0,1,4].includes(r)&&!b&&w===8)||
        ([2,3].includes(r)&&w===2&&[0,2,4,6].includes(b))||
        (r>=5&&!warp&&!j&&!b&&w===4))
      const k=r===1?0:r
      if(base[k]===undefined){base[k]=cursor;cursor+=4*lines[k]}
      const a=base[k]+(r<5?32*j+8*warp:0)
      ok(a<2**25)
      row.push((r>=4?2**31:0)+(r<5?7*2**25:0)+a)
      stride.push(r>=5?2:(k===0||k===4?1:0))
    }
  }
  ok(row.length===358&&cursor===lines.reduce((a,b)=>a+4*b,0))
  const raw=new Uint32Array(14+358*t)
  const ur=256*t+512,uw=256*t+2*Math.ceil(t/8)
  raw.set([0x31525453,16,n,4,cursor,354*t,0,8,2560*t,258*t,ur,uw,ur+uw,358*t])
  let p=14
  const add=[0,0,0]
  for(let z=0;z<t;z++){
    add[1]=z*256;add[2]=z>>>3
    for(let i=0;i<row.length;i++)raw[p++]=row[i]+add[stride[i]]
  }
  ok(p===raw.length)
  return raw
}

export function encode(t,description){
  ok(Number.isInteger(t)&&t>0&&t<=6048,'Choose 1 to 6,048 rows.')
  const route=['M 16 '+(4*t)+' '+(4*t)+' 3',description.packets,'O'+' 0 1 2 2'.repeat(t),''].join('\n')
  return [launch(t,description),route,stream(t,description.ops)]
}
export function interpret(t,description){
  const z=decode(...encode(t,description))
  ok(z.issues===5150*t&&z.barriers===20*t&&z.requests===354*t)
  ok(z.spanRead===64*t+128&&z.spanAll===z.spanRead+64*t+2*Math.ceil(t/32))
  return z
}
export function pressure(mode,union){
  ok(modes.includes(mode)&&Number.isInteger(union)&&union>=0&&union<=2**28)
  return Math.min('DM'.includes(mode[2])?690858:1036288,union*('AD'.includes(mode[2])?2:1))
}
