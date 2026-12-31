import {color,label,ns} from './numbers.mjs'
const box=[68,19,528,407],W=620,H=478
export function graph(canvas,tip,choose){
  const context=canvas.getContext('2d')
  let points=[],mode,selected,background
  const [l,t,w,h]=box
  const stroke=(a,b,c,d,col,width=1)=>{
    context.strokeStyle=col
    context.lineWidth=width
    context.beginPath();context.moveTo(a,b);context.lineTo(c,d);context.stroke()
  }
  const text=(str,x,y,align='center',size=13,fill='#adb8c7')=>{
    context.fillStyle=fill;context.font=size+'px system-ui,sans-serif'
    context.textAlign=align;context.textBaseline='middle';context.fillText(str,x,y)
  }
  function update(xs,m){
    tip.hidden=true
    mode=m
    const pixel=Math.max(1,Math.min(2,window.devicePixelRatio||1))
    canvas.width=W*pixel;canvas.height=H*pixel
    context.setTransform(pixel,0,0,pixel,0,0)
    context.fillStyle='#161b22';context.fillRect(0,0,W,H)
    const span=xs.flatMap(x=>[Math.log10(x.y/1000),Math.log10(x[m]/1000)])
    let lo=Math.floor(Math.min(...span)-0.04),hi=Math.ceil(Math.max(...span)+0.04)
    if(!xs.length){lo=-1;hi=3}
    if(hi-lo<2){lo-=.5;hi+=.5}
    const u=a=>l+w*((a-lo)/(hi-lo)),v=a=>t+h-h*((a-lo)/(hi-lo))
    const marks=[]
    for(let i=Math.floor(lo);i<=hi;i++)for(const k of hi-lo<=3?[1,2,5]:[1]){
      const n=k*10**i,r=i+Math.log10(k)
      if(r>=lo&&r<=hi)marks.push([n,r])
    }
    for(const [n,z]of marks){
      const name=n.toLocaleString('en-US',{maximumFractionDigits:4})
      stroke(u(z),t,u(z),t+h,'#303842');stroke(l,v(z),l+w,v(z),'#303842')
      text(name,u(z),t+h+17);text(name,l-7,v(z),'right')
    }
    context.save()
    context.beginPath();context.rect(l,t,w,h);context.clip()
    context.fillStyle='#56cf7130';context.beginPath()
    for(const [x,y]of [[lo,.9],[lo,1.1],[hi,1.1],[hi,.9]])context.lineTo(u(x),v(x+Math.log10(y)))
    context.closePath();context.fill()
    stroke(l,t+h,l+w,t,'#87bd98',1.2)
    points=xs.map(x=>[u(Math.log10(x.y/1000)),v(Math.log10(x[m]/1000)),x])
    let size=xs.length>1300?2.1:xs.length>260?3:4.2
    context.globalAlpha=xs.length>1300?.42:.76
    for(const [x,y,r]of points){
      context.beginPath();context.fillStyle=color[r.lib]
      context.arc(x,y,size,0,2*Math.PI);context.fill()
    }
    context.restore()
    text('GPU median (µs)',l+w*.5,H-11,'center',14,'#d2d9e2')
    context.save()
    context.translate(12,t+h/2);context.rotate(-Math.PI/2)
    text('Prediction (µs)',0,0,'center',14,'#d2d9e2')
    context.restore()
    if(!xs.length)text('No matching inputs',l+w*.5,t+h*.5,'center',18,'#e6edf3')
    background=context.getImageData(0,0,canvas.width,canvas.height)
  }
  function pick(id){
    selected=id
    if(background)context.putImageData(background,0,0)
    const p=points.find(k=>k[2].id===id)
    if(!p)return
    for(const [radius,width,c]of [[8,5,'#0d1117'],[8,2.3,'#fff']]){
      context.strokeStyle=c;context.lineWidth=width;context.beginPath()
      context.arc(p[0],p[1],radius,0,Math.PI*2);context.stroke()
    }
    canvas.setAttribute('aria-label',points.length+' plotted inputs. Selected '+label(p[2])+', predicted '+ns(p[2][mode])+', measured '+ns(p[2].y)+'.')
  }
  function closest(e){
    const rect=canvas.getBoundingClientRect()
    const x=(e.clientX-rect.left)/rect.width*W,y=(e.clientY-rect.top)/rect.height*H
    let best=18*18,found
    for(const [u,v,r]of points){
      const d=(x-u)**2+(y-v)**2
      if(d<best||(d===best&&r.id===selected)){found=r;best=d}
    }
    return found
  }
  canvas.addEventListener('click',e=>{const r=closest(e);if(r)choose(r.id)})
  canvas.addEventListener('pointermove',e=>{
    const r=closest(e)
    tip.hidden=!r
    if(r)tip.textContent=label(r)+' · GPU '+ns(r.y)+' · model '+ns(r[mode])
  })
  canvas.addEventListener('pointerleave',()=>{tip.hidden=true})
  return {update,pick}
}
