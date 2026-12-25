import {phraseAt,speak} from '../portal/speech.ts'
import {behind,heads} from './heads-data.mjs'

const clamp=x=>Math.max(0,Math.min(1,x))
const mix=(a,b,t)=>a+(b-a)*t
const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
const pixel=(x,y)=>4*(1024*y+x)

// The right edge of the bun falls outside both supplied rectangles.
// Use the clear space between the table heads to keep it on the same tile.
const writer={...heads.writer,base:[200,4],at:[852,607,123,112]}
const cast={...heads,writer}
export const layers=[]
for(const head of Object.values(cast)){
  layers.push({at:head.at,cell:head.base})
  if(head.over)layers.push({at:head.over,cell:head.coat})
}

function bun(sheet,wall){
  const [u,v]=heads.writer.base
  for(let y=0;y<112;y++)sheet.copyWithin(pixel(200,4+y),pixel(u,v+y),pixel(u+110,v+y))
  for(let y=614;y<664;y++)for(let x=949;x<974;x++){
    const edge=Math.max(16-Math.hypot(x-946,y-632),15.5-Math.hypot(x-955,y-647),
      12.5-Math.hypot(x-958,y-638))
    const k=pixel(200+x-852,4+y-607)
    sheet[k+3]=Math.max(sheet[k+3],255*smooth((edge+2)/2))
    if(sheet[k+3]){
      const p=4*(1254*y+x),step=4*(1254*y+973),left=4*(1254*y+948)
      for(let c=0;c<3;c++)wall[p+c]=mix(wall[left+c],wall[step+c],smooth((x-949)/24))
    }
  }
}

// A few braid ends reach past the sheet mask, right up to the glass.
function curls(sheet,wall){
  const [u,v]=heads.lead.base
  for(let y=685;y<735;y++){
    const edge=Math.round(286+.53*(y-683))
    for(let x=edge-1;x<edge+5;x++){
      const p=4*(1254*y+x),k=pixel(u+x-282,v+y-583)
      if(sheet[k+3]||wall[p]>200)continue
      const light=4*(1254*y+edge+5)
      sheet[k+3]=255*smooth((200-wall[p])/85)
      for(let c=0;c<3;c++)wall[p+c]=mix(wall[p+c],wall[light+c],sheet[k+3]/255)
    }
  }
}

function deskEdges(sheet,wall){
  const [u,v]=heads.maker.base
  // The white light on her forehead crosses the back of his hair.
  for(let y=637;y<=647;y++)for(let x=859;x<=865;x++){
    const k=pixel(u+x-770,v+y-572)
    if(!sheet[k+3]||sheet[k+1]<120)continue
    sheet[pixel(writer.base[0]+x-852,writer.base[1]+y-607)+3]=255
    sheet.copyWithin(k,k+12,k+16)
  }
  // The last column of his far lens and moustache touches the wall mask.
  for(let y=629;y<=654;y++)for(let x=791;x<=792;x++){
    const k=pixel(u+x-770,v+y-572),p=4*(1254*y+x)
    if(sheet[k+3])continue
    sheet[k+3]=128
    for(let c=0;c<3;c++)wall[p+c]=wall[p+12+c]
  }
}

function each({at:[x,y,w,h],cell:[u,v]},sheet,visit){
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const k=pixel(u+i,v+j)
    if(sheet[k+3])visit(k,(y+j)*1254+x+i)
  }
}

// Undo WebP colour drift on the visible surface only. At a soft edge solve
// art = alpha * head + (1 - alpha) * wall, leaving hidden paint intact.
export function prepareHeads(sheet,art){
  const front=new Int32Array(1254*1254),wall=art.slice()
  function paint(k,i){
    const a=sheet[k+3]/255
    for(let c=0;c<3;c++)wall[4*i+c]=mix(wall[4*i+c],sheet[k+c],a)
  }
  for(const layer of behind)each(layer,sheet,paint)
  bun(sheet,wall)
  curls(sheet,wall)
  deskEdges(sheet,wall)
  for(const layer of layers)each(layer,sheet,(k,i)=>{front[i]=k})
  for(const layer of layers)each(layer,sheet,(k,i)=>{
    const p=4*i
    if(front[i]>0){
      const top=front[i]
      for(let c=0;c<3;c++){
        sheet[top+c]=art[p+c]
        art[p+c]=wall[p+c]
      }
      front[i]=-top
    }
    if(-front[i]!==k)return paint(k,i)
    if(sheet[k+3]===255)return
    let a=sheet[k+3]/255
    for(let c=0;c<3;c++){
      const b=wall[p+c],delta=sheet[k+c]-b
      if(delta)a=Math.max(a,delta/((delta>0?255:0)-b))
    }
    sheet[k+3]=Math.ceil(255*a)
    for(let c=0;c<3;c++)sheet[k+c]=wall[p+c]+(sheet[k+c]-wall[p+c])*255/sheet[k+3]
  })
}

// The same speech as inside the world: real sentences on the beats of the
// gestures. Each line is [words, start, end, ...stressed beats]. Below zero
// is the smile at rest, zero is closed lips, above zero is speech.
export function voice(lines){
  const said=lines.map(([words,start,end,...beats])=>({span:[start,end],sounds:speak(words,[start,end],beats)}))
  return (t,smile=0)=>{
    let open=0,talking=0
    // The people loop every ten seconds, so a smile may return across the seam.
    for(const {sounds,span} of said)for(const at of [t-10,t,t+10]){
      const now=phraseAt(sounds,span,at)
      open=Math.max(open,now.open);talking=Math.max(talking,now.talking)
    }
    // At this size a small opening would not be seen at all: give it more.
    return 1.9*open/(1+.9*open)-(1-talking)*smile
  }
}

// Open the eyes of the woman with braids, and leave the curl behind her jaw out
// of every painting of her, so that it doesn't travel with her head.
function awake(sheet,{at,base,eyes,open,jaw,closed,talk,curl}){
  const [w,h]=eyes.slice(2)
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const to=pixel(base[0]+eyes[0]-at[0]+x,base[1]+eyes[1]-at[1]+y),from=pixel(open[0]+x,open[1]+y)
    for(let c=0;c<3;c++)sheet[to+c]=mix(sheet[to+c],sheet[from+c],sheet[from+3]/255)
  }
  for(const [cell,left,top] of [[base,at[0],at[1]],[closed,jaw[0],jaw[1]],[talk,jaw[0],jaw[1]]]){
    for(let y=680;y<693;y++)for(let x=409;x<424;x++){
      const dx=x+.5-curl[0],dy=y+.5-curl[1]
      if(((dx-dy)/1.42/5.6)**2+((dx+dy)/1.42/3.9)**2<1)sheet[pixel(cell[0]+x-left,cell[1]+y-top)+3]=0
    }
  }
}

export function lash(lid,x,amount){
  const u=clamp((x-lid[0])/(lid[1]-lid[0]))
  return mix(lid[2],mix(lid[3],lid[4],u)+u*(1-u),amount)
}

function sample(data,i,dy){
  const row=Math.floor(dy),a=i+row*4096
  return mix(data[a],data[a+4096],dy-row)
}

function eyes(data,head,base,out,lid,gaze){
  const w=head.eyes[2],h=head.eyes[3],shut=pixel(head.shut[0],head.shut[1])
  for(let n=0;n<head.lids.length;n++){
    const eye=head.lids[n]
    for(let x=eye[0];x<eye[1];x++){
      const edge=lash(eye,x+.5,lid),end=lash(eye,x+.5,1)
      for(let y=0;y<h;y++){
        const i=4096*y+4*x,k=shut+i,p=4*(y*w+x)
        if(!data[k+3])continue
        const below=y+.5-edge,travel=(end-edge)*smooth(1+below/2)
        const cover=smooth(lid/.2)*mix(smooth(1.25-below),1,smooth((lid-.65)/.35))
        const alpha=Math.min(data[k+3],sample(data,k+3,travel))*cover/255
        const shade=1-.46*smooth(lid/.45)*smooth(1-Math.abs(below)/1.2)
        const shift=-gaze*(end-eye[2])*.35*smooth(y+.5-eye[2]+1)*smooth(end+1-y)*data[k+3]/255
        for(let c=0;c<3;c++){
          const iris=sample(data,base+i+c,shift)
          out[p+c]=mix(iris,sample(data,k+c,travel)*shade,alpha)
        }
      }
    }
  }
}

// Move the lip edges into register before switching paintings. Negative
// amounts open into the original smile. Positive amounts open into speech.
function mouth(data,head,base,out,amount){
  const w=head.jaw[2],h=head.jaw[3],l=head.lips
  const closed=pixel(head.closed[0],head.closed[1]),talk=pixel(head.talk[0],head.talk[1])
  const smile=amount<0,a=Math.abs(amount),blend=smooth(smile?a:a/.5)
  for(let x=0;x<w;x++){
    const u=clamp((x+.5-l[0])/(l[1]-l[0]))
    const seam=mix(l[2],l[3],u),top=smile?seam:mix(l[4],l[5],u)
    const gap=l[smile?7:6]*smooth(u*2.5)
    // Keep a full balcony syllable near one pixel at laptop size.
    const drop=gap*a*(smile||w>30?1:1.28)
    for(let y=0;y<h;y++){
      const i=4096*y+4*x,p=4*(w*y+x),mask=data[closed+i+3]/255
      if(!mask)continue
      const down=y+.5-mix(seam,top,a)
      const weight=smooth(1+(y+.5-seam)/4)*smooth(1-(down-drop)/(h*.36))*mask
      const lower=clamp(down/Math.max(.5,drop))
      const up=((seam-top)*a-drop*lower)*weight
      const below=((top-seam)*(1-a)+(gap-drop)*lower)*weight
      const dyClosed=up*smooth(sample(data,closed+i+3,up)/255)
      const dyOpen=below*smooth(sample(data,talk+i+3,below)/255)
      for(let c=0;c<3;c++){
        const rest=data[base+i+c]
        const shut=sample(data,closed+i+c,dyClosed)
        const open=sample(data,(smile?base:talk)+i+c,dyOpen)
        out[p+c]=mix(rest,mix(shut,open,blend),mask)
      }
    }
  }
}

function portrait(head,atlas,data){
  const [x,y,w,h]=head.at,[u,v]=head.base,[px,py]=head.pivot
  const tile=document.createElement('canvas')
  tile.width=w;tile.height=h
  const ink=tile.getContext('2d',{willReadFrequently:true})
  ink.drawImage(atlas,u,v,w,h,0,0,w,h)
  function patch([left,top,width,height],paint){
    const dx=left-x,dy=top-y,base=pixel(u+dx,v+dy)
    const image=ink.getImageData(dx,dy,width,height)
    let last=0,look=0
    return (amount,gaze=0)=>{
      if(amount===last&&look===gaze)return
      last=amount;look=gaze
      paint(data,head,base,image.data,amount,gaze)
      ink.putImageData(image,dx,dy)
    }
  }
  const blink=patch(head.eyes,eyes),speak=patch(head.jaw,mouth)
  return (c,turn,dx,dy,lid,gaze,jaw)=>{
    blink(lid,gaze)
    speak(jaw)
    c.save()
    c.translate(px+dx,py+dy)
    c.rotate(turn*Math.PI/180)
    c.drawImage(tile,x-px,y-py)
    c.restore()
    if(head.over){
      const box=head.over
      c.drawImage(atlas,head.coat[0],head.coat[1],box[2],box[3],box[0],box[1],box[2],box[3])
    }
  }
}

export function createHeads(image,art){
  if(image.naturalWidth!==1024||image.naturalHeight!==374)throw Error('Invalid bulb heads')
  const atlas=document.createElement('canvas')
  atlas.width=1024;atlas.height=374
  const ink=atlas.getContext('2d',{willReadFrequently:true})
  ink.drawImage(image,0,0)
  const sheet=ink.getImageData(0,0,1024,374)
  prepareHeads(sheet.data,art)
  awake(sheet.data,heads.lead)
  ink.putImageData(sheet,0,0)
  return Object.fromEntries(Object.entries(cast).map(([name,head])=>[name,portrait(head,atlas,sheet.data)]))
}
