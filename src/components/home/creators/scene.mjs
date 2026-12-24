import {changes,cloth,flatChanges,frames,size} from './walkers.mjs'

/**
 * GT Nventionz living bulb. The stair paintings load independently.
 * Call once per decoded 1254x1254 image and retain the returned renderer.
 * All coordinates below refer to the unscaled illustration. Rendering a frame
 * has no clock side effects, so the caller may pause or seek at any time.
 */
export function createScene(image) {
  const width = image.naturalWidth ?? image.width;
  const height = image.naturalHeight ?? image.height;
  if (width !== 1254 || height !== 1254) {
    throw new Error('The living bulb requires its original 1254 by 1254 artwork.');
  }

  const rig = createRig(image);
  const stairs = createStairs(rig);
  const actors = [
    createLead(rig), createDesk(rig),
    createWest(rig), createEast(rig)
  ];
  rig.backdrop(terraces);
  const background = rig.finish();

  const illuminate = createIgnition();
  const plate = document.createElement('canvas');
  plate.width = plate.height = 1254;
  const p = plate.getContext('2d', {alpha: false});

  return function draw(ctx, size, seconds, walk = { time: seconds, world: 0 }) {
    // Loop only the people. Replaying the introduction creates a new clock.
    const t = seconds % 10;
    p.drawImage(background, 0, 0);
    stairs(p, walk.time, walk.world);
    for (const pose of actors) {
      p.save();
      pose(p, t);
      p.restore();
    }

    p.save();
    illuminate(p, Math.max(0, seconds - .48));
    p.globalCompositeOperation = 'lighter';
    const tap = pulse(t, 3.42, .16) + pulse(t, 5.84, .17);
    halo(p, 951, 381, 39, 44, tap * .25);
    glint(p, 951, 381, 8, tap * .46);
    p.restore();
    ctx.drawImage(plate, 0, 0, size, size);
  };
}

const tau = Math.PI * 2;
const clamp = x => Math.max(0, Math.min(1, x));
function ramp(t, a, b) {
  const x = clamp((t - a) / (b - a));
  return x * x * (3 - 2 * x);
}
const pulse = (t, center, width) => Math.exp(-(((t - center) / width) ** 2));

const gold='255,164,43',white='255,244,183'
// Precomputed pools of light keep the bloom cost independent of the effect radius.
const sprites=new Map()
function halo(c,x,y,rx,ry,p,color=gold){
  if(p<.002)return
  if(!sprites.has(color)){
    const s=document.createElement('canvas');s.width=s.height=192
    const a=s.getContext('2d'),g=a.createRadialGradient(96,96,0,96,96,96)
    for(const [r,v] of [[0,1],[.08,.82],[.24,.44],[.49,.16],[.73,.049],[1,0]])g.addColorStop(r,'rgba('+color+','+v+')')
    a.fillStyle=g;a.fillRect(0,0,192,192);sprites.set(color,s)
  }
  c.globalAlpha=clamp(p);c.drawImage(sprites.get(color),x-rx,y-ry,rx*2,ry*2);c.globalAlpha=1
}
function glint(c,x,y,size,weight=1){
  if(weight<.003)return
  halo(c,x,y,size*2.7,size*2.7,weight*.6)
  halo(c,x,y,size*2.5,size*.105,weight*.96,white)
  halo(c,x,y,size*.115,size*1.35,weight*.85,white)
  halo(c,x,y,size*.355,size*.35,weight,white)
  c.fillStyle='#fffee7';c.globalAlpha=clamp(weight);c.beginPath()
  c.arc(x,y,Math.max(.7,size*.056),0,tau);c.fill();c.globalAlpha=1
}
function sweep(c,route,u,width,tail,weight,star=0){
  if(weight<.004||u<=0)return
  const end=route.length*clamp(u),start=Math.max(0,end-tail)
  c.save();c.lineCap='round';c.lineJoin='round'
  for(const [w,a,col,fall] of [[10,.06,'#ff9128',1],[4,.20,'#ffab25',1],[1,.85,'#ffe997',.86],[.48,1,'#fffde4',.43]]){
    const len=(end-start)*fall
    c.lineDashOffset=-(end-len);c.setLineDash([len,route.length+1])
    c.strokeStyle=col;c.lineWidth=width*w;c.globalAlpha=clamp(weight*a);c.stroke(route.path)
  }
  c.restore()
  if(star)glint(c,...route.point(u),star,weight)
}

// The original five-second lighting pass runs over the animated cast once.
// Keep the shade on a half-resolution surface, then add highlights at full size.
function createIgnition() {
  const N=1254, lerp=(a,b,u)=>a+(b-a)*u
  const unit=(a,b,t)=>ramp(t,a,b)
  const field=document.createElement('canvas')
  field.width=field.height=627
  const shade=field.getContext('2d')
  const strokes={
    glassL:'M620 932 C537 933 453 933 407 931 Q389 929 386 909 C372 811 287 696 223 593 C153 483 134 385 135 306 C135 208 150 134 195 104 C270 54 478 34 622 32',
    glassR:'M620 932 L835 932 Q856 933 861 912 C878 809 981 665 1033 577 C1101 467 1114 385 1114 303 C1114 202 1090 138 1069 118 C1013 63 823 32 622 32',
    rim:'M553 708 C512 698 493 647 496 608 Q498 568 539 563 C624 553 678 546 760 526 C802 515 816 523 796 581 L780 639 C770 681 748 696 712 702 C656 711 591 715 553 708Z',
    route:'M444 607 C409 589 438 568 526 553 C621 536 728 526 724 489 C721 459 629 461 634 430 C638 394 799 387 801 358 C803 329 636 327 635 304 C634 282 873 262 875 236 C875 224 815 221 810 206 L810 191',
    base:'M403 989 L403 975 Q403 963 417 963 L832 963 Q844 963 844 977 L844 994 Q844 1004 832 1004 L418 1004 Q403 1004 403 989',
    base2:'M404 1044 Q404 1028 419 1028 L830 1028 Q843 1028 841 1044 Q837 1086 802 1087 L441 1087 Q407 1087 404 1044',
    base3:'M467 1113 Q612 1109 781 1113 C704 1227 537 1227 467 1113',
    arch:'M459 271 C453 178 528 126 616 93 C752 52 949 64 1023 131',
    left:'M254 406 L254 340 Q254 327 268 328 L432 346 Q442 348 442 358 L442 436',
    phone:'M948 403 L951 373 Q951 369 955 369 H969 Q974 369 973 375 L970 405 Q970 408 966 408 H951 Q947 408 948 403',
    tablet:'M470 728 Q469 721 479 720 L537 714 Q545 714 549 721 L575 778 Q577 786 566 787 L507 794 Q501 795 498 789Z'
  }
  const paths={}
  for(const [name,d] of Object.entries(strokes)){
    const p=document.createElementNS('http://www.w3.org/2000/svg','path')
    p.setAttribute('d',d)
    // Sample only the current glint. Measuring every two pixels of every path
    // up front blocks the loader even when most of that geometry is never used.
    const length=p.getTotalLength()
    paths[name]={path:new Path2D(d),length,point(f){
      const {x,y}=p.getPointAtLength(clamp(f)*length)
      return [x,y]
    }}
  }
  let seed=2178
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const flecks=Array.from({length:104},()=>[random(),random(),random(),random()])
  const origins=flecks.map(([a],i)=>i<38?[620,781]:paths.route.point(unit(1.72,3.52,1.75+a*1.63)))
  function lightMap(t,hx,hy){
    shade.setTransform(.5,0,0,.5,0,0)
    shade.globalCompositeOperation='source-over';shade.globalAlpha=1;shade.fillStyle='black';shade.fillRect(0,0,N,N)
    shade.globalCompositeOperation='destination-out'
    function pool(x,y,w,h,amount,core=.34){
      if(amount<.001)return
      shade.save();shade.translate(x,y);shade.scale(w,h)
      const g=shade.createRadialGradient(0,0,core,0,0,1)
      g.addColorStop(0,'black');g.addColorStop(.33,'rgba(0,0,0,.78)');g.addColorStop(.8,'rgba(0,0,0,.09)');g.addColorStop(1,'transparent')
      shade.fillStyle=g;shade.globalAlpha=clamp(amount);shade.fillRect(-1,-1,2,2);shade.restore()
    }
    const a=unit(0,.68,t),b=unit(.34,1.52,t),rise=unit(.87,2.1,t)
    pool(620,782,30+a*400,11+a*145,a)
    pool(622,895,220+b*510,70+b*500,b,.52)
    pool(620,1078,380,220,unit(.4,1.05,t),.60)
    pool(385,681,410,333,unit(.51,1.39,t),.49)
    pool(860,694,360,337,unit(.65,1.53,t),.46)
    pool(626,641,140+rise*243,50+rise*162,rise,.6)
    pool(627,451,837,620,unit(.8,2.4,t)*.22)
    pool(326,436,365,286,unit(1.70,2.48,t),.56)
    pool(930,407,353,245,unit(2.03,2.86,t),.54)
    pool(601,397,310,244,unit(2.07,2.92,t))
    pool(hx,hy,260,184,unit(1.91,2.3,t)*.68)
    pool(362,165,470,250,unit(2.34,3.39,t),.38)
    pool(805,200,569,319,unit(2.83,3.58,t),.55)
    shade.save()
    shade.lineCap='round'
    for(const route of [paths.glassL,paths.glassR]){
      const u=unit(.16,1.53,t)
      if(u<=0)continue
      shade.setLineDash([route.length*u,route.length+1])
      for(const [w,a] of [[52,.11],[37,.21],[26,.34],[16,.57]]){
        shade.lineWidth=w;shade.globalAlpha=a;shade.stroke(route.path)
      }
    }
    shade.restore()
    // Keep the map dark until the light fan reaches it.
    if(t<1.63){
      shade.globalCompositeOperation='source-over'
      shade.save();shade.clip(paths.rim.path)
      const y=lerp(737,475,unit(.83,1.63,t))
      const g=shade.createLinearGradient(0,y-18,0,y+25)
      g.addColorStop(0,'rgba(0,0,0,.86)');g.addColorStop(1,'transparent')
      shade.fillStyle=g;shade.fillRect(476,483,359,260);shade.restore()
    }
  }
  function rays(c,x,y,t){
    const p=unit(3.08,3.57,t)*(1-unit(3.57,4.62,t))
    if(p<.002)return
    c.save();c.translate(x,y);c.rotate(t*.14)
    const g=c.createRadialGradient(0,0,0,0,0,193)
    g.addColorStop(0,'#ffef9f');g.addColorStop(1,'rgba(255,154,29,0)');c.fillStyle=g
    for(let i=0;i<34;i++){
      const len=77+flecks[i][0]*131
      c.rotate(tau/34);c.globalAlpha=p*(.052+flecks[i][2]*.23)
      c.beginPath();c.moveTo(0,0);c.lineTo(len,-2);c.lineTo(len,2+flecks[i][1]*11);c.fill()
    }
    c.restore();halo(c,x,y,315,226,p*.74)
    glint(c,x,y,93,p*.92);halo(c,x,y,363,9,p*.57,white)
  }
  return function illuminate(c,t){
    if(t>=4.68)return
    const step=unit(1.72,3.52,t),[hx,hy]=paths.route.point(step)
    if(t<3.72){
      lightMap(t,hx,hy)
      c.globalAlpha=(.96-.055*unit(0,1.4,t))*(1-unit(2.69,3.72,t))
      c.drawImage(field,0,0,N,N);c.globalAlpha=1
    }
    c.globalCompositeOperation='lighter'
    const ignite=pulse(t,.32,.227),rim=unit(.16,1.53,t)
    const power=(.23+unit(.0,.32,t)*.77)*(1-unit(.52,1.65,t))
    // The brass projector lights from within. Circular waves run out along its lip.
    for(let j=0;j<3;j++){
      const u=clamp((t+.042-j*.108)/.68)
      if(!u||u===1)continue
      c.beginPath();c.ellipse(620,782,5+u*87,1+u*15,0,-Math.PI*.67,tau*(.15+u*.85)-Math.PI*.67)
      c.lineWidth=1+(1-u)*2;c.strokeStyle='#ffcc54';c.globalAlpha=(1-u)*.94;c.stroke()
    }
    c.globalAlpha=1
    glint(c,620,782,28+ignite*85,power)
    halo(c,620,782,347,90,.63*ignite)
    for(const [path,start] of [[paths.base3,.18],[paths.base2,.24],[paths.base,.33]]){
      sweep(c,path,unit(start,start+.59,t),2.6,380,1-unit(start+.42,start+.81,t),16)
    }
    for(const route of [paths.glassL,paths.glassR]){
      sweep(c,route,rim,2.8,route.length,.34*unit(.15,.55,t)*(1-unit(1.5,2.29,t)))
      sweep(c,route,rim,4.2,264,1-unit(1.35,1.72,t),33)
    }
    glint(c,622,32,49,pulse(t,1.50,.144))
    // Hand-traced rays and individual map markers appear in sequence.
    const project=unit(.47,.98,t)*(1-unit(1.4,2.28,t))
    if(project>.001){
      c.save()
      const y=lerp(781,709,unit(.47,.99,t))
      for(let j=-5;j<=5;j++){
        c.beginPath();c.moveTo(619,782);c.lineTo(620+j*(782-y)*.157,y)
        c.lineWidth=j%3===0?2.45:.86;c.strokeStyle='#ffe792';c.globalAlpha=.42*project;c.stroke()
      }
      c.restore();halo(c,619,743,139,92,project*.36)
    }
    sweep(c,paths.rim,unit(.85,1.63,t),2.5,497,1-unit(1.55,2.04,t),15)
    sweep(c,paths.tablet,unit(.68,1.25,t),2.2,105,1-unit(1.1,1.48,t),15)
    if(t>.85&&t<1.8){
      c.save();c.clip(paths.rim.path)
      halo(c,642,lerp(737,475,unit(.83,1.63,t)),442,42,.61,white)
      c.restore()
    }
    for(const [x,y,at,color] of [[570,678,1.13,gold],[614,678,1.22,gold],[658,677,1.31,gold],[553,611,1.42,'194,93,255'],[627,626,1.55,'190,87,255'],[654,590,1.69,'184,255,41']]){
      const u=clamp((t-at)/.48)
      if(u>0&&u<1){
        c.beginPath();c.arc(x,y,6+u*27,0,tau);c.globalAlpha=1-u;c.strokeStyle='rgb('+color+')';c.lineWidth=(1-u)*3;c.stroke();c.globalAlpha=1
        halo(c,x,y,50,48,(1-u)*.83,color);glint(c,x,y,14,(1-u)*.83)
      }
    }
    // The same spark leaves the table, passes both studios, then meets the sun.
    const travel=unit(1.60,1.87,t)*(1-unit(3.4,3.78,t))
    if(travel>.001){
      sweep(c,paths.route,step,6,260,.64*travel)
      sweep(c,paths.route,step,2.5,135,travel)
      halo(c,hx,hy,169,121,.58*travel)
      glint(c,hx,hy,34,travel)
    }
    for(const [p,at,len] of [[paths.left,1.94,.52],[paths.phone,2.35,.4],[paths.arch,2.80,.84]]){
      sweep(c,p,unit(at,at+len,t),2.3,124,1-unit(at+len-.04,at+len+.28,t),21)
    }
    for(const [x,y,at] of [[287,371,2.08],[345,383,2.19],[420,381,2.30],[961,383,2.55],[939,285,2.86],[779,214,3.15],[926,170,3.31]]){
      halo(c,x,y,75,94,pulse(t,at,.17)*.51)
      glint(c,x,y,19,pulse(t,at,.12)*.76)
    }
    // Small emissive particles, launched either from the dial or from a point on the moving trail.
    for(const [i,[a,b,d,f]] of flecks.entries()){
      const start=i<38?.03+a*.87:1.75+a*1.63
      const u=(t-start)/(.47+.57*b)
      if(u<=0||u>=1)continue
      const [x,y]=origins[i]
      const ox=(d-.5)*u*(i<38?329:161),oy=u*(45+f*148)-u*u*35
      const k=Math.sin(Math.PI*u)*(b*.72+.16)
      halo(c,x+ox,y-oy,2+f*6,2+f*6,k,white)
      if(i%8===0)glint(c,x+ox,y-oy,7,k*.84)
    }
    rays(c,810,190,t)
    glint(c,1063,125,24,pulse(t,3.67,.24))
    glint(c,531,1058,30,pulse(t,4.08,.31)*.54)
    c.globalCompositeOperation='source-over'
  }
}

// One set of pivots and masks in the coordinates of the original 1254 px illustration.
function createRig(art) {
  const N=1254, entries=[], backgrounds=[]
  const ramp=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
  const beat=(t,at,d)=>ramp(1-Math.abs(t-at)/d)
  // The downstroke is faster than the relaxed opening. A closed eyelid
  // holds for two frames, even if a slower display skips the exact cue.
  function blink(t,at){
    for(const a of at){
      const d=t-a
      if(d>-.08&&d<.136)return d<0?ramp((d+.08)/.068):1-ramp((d-.025)/.111)
    }
    return 0
  }
  // Keep the strongest jaw accent while blending overlapping lip shapes.
  // A pause between words always returns to the character's resting mouth.
  function phrase(t,accents){
    let open=0,total=0,weighted=0
    for(const [at,width,strength,shape=0] of accents){
      const size=beat(t,at,width)*strength
      open=Math.max(open,size)
      total+=size
      weighted+=size*shape
    }
    return {open,round:total?weighted/total:0}
  }
  function key(t,frames){
    for(let i=1;i<frames.length;i++){
      const [to,b]=frames[i]
      if(t<=to){
        const [from,a]=frames[i-1]
        return a+(b-a)*ramp((t-from)/(to-from))
      }
    }
    return frames[frames.length-1][1]
  }
  function layer(){
    const el=document.createElement('canvas')
    el.width=el.height=N
    return el.getContext('2d',{willReadFrequently:true})
  }
  const mask=layer()
  // Blend static details back into the painted joint repairs just once, before
  // playback. Restrict the soft mask to the small piece of scenery in question.
  function restore(c,x,y,width,height,edge,feather){
    const tile=document.createElement('canvas')
    tile.width=width;tile.height=height
    const cut=tile.getContext('2d')
    cut.translate(-x,-y)
    cut.filter='blur('+feather+'px)'
    cut.fill(new Path2D(edge))
    cut.filter='none'
    cut.globalCompositeOperation='source-in'
    cut.drawImage(art,0,0)
    c.drawImage(tile,x,y)
  }
  function part(d,x,y,fill='auto'){
    const path=new Path2D(d)
    mask.fill(path)
    mask.lineJoin='round';mask.lineWidth=2.2;mask.stroke(path)
    entries.push({path,fill})
    return function pose(c,degrees=0,dx=0,dy=0,detail=null){
      c.save()
      c.translate(x+dx,y+dy)
      c.rotate(degrees*Math.PI/180)
      c.translate(-x,-y)
      c.save();c.clip(path)
      c.drawImage(art,0,0,N,N)
      c.restore()
      if(detail)detail(c)
      c.restore()
    }
  }
  function finish(){
    // Reconstruct the narrow strips revealed by the joints once at startup.
    // Skip every other joint when sampling edges, so a moving hand leaves no double.
    const plate=layer()
    plate.drawImage(art,0,0,N,N)
    const data=plate.getImageData(0,0,N,N),rgba=data.data
    const m=mask.getImageData(0,0,N,N).data
    const inside=i=>m[4*i+3]>35
    const dirs=[-1,1,-N,N],pos=[],weights=[]
    for(let i=0;i<N*N;i++){
      if(!inside(i))continue
      let total=0
      for(let j=0;j<4;j++){
        let k=i,dist=0
        do{k+=dirs[j];dist++}while(inside(k))
        pos[j]=k*4
        total+=weights[j]=1/(dist*dist)
      }
      for(let ch=0;ch<3;ch++){
        let val=0
        for(let j=0;j<4;j++)val+=rgba[pos[j]+ch]*weights[j]
        rgba[i*4+ch]=val/total
      }
    }
    plate.putImageData(data,0,0)
    for(const {path,fill} of entries){
      if(fill==='auto')continue
      plate.save();plate.clip(path)
      if(typeof fill==='function')fill(plate)
      else {plate.fillStyle=fill;plate.fillRect(0,0,N,N)}
      plate.restore()
    }
    for(const paint of backgrounds){plate.save();paint(plate);plate.restore()}
    mask.canvas.width=1
    return plate.canvas
  }
  return {art,part,beat,blink,key,phrase,restore,finish,backdrop:paint=>backgrounds.push(paint)}
}

// The lower treads are behind the group in the opening. Keep the
// same footfall numbers there so the two paintings can share a pose.
const nearEdges=[399,405.5,412.5,421,429.5,439,448.5,458.5,469,479.5,490.5,501.5,513.5,525.5,537.5]
const highEdges=[313,316,319,322,324.5,327.5,331,334,337.5,341,345,350,356.5,363.8,370.8,378.5,385.5]
const worldEdges=[311,315.5,319.3,322.3,325.5,328.8,332,335.8,339.8,344,349.5,356.5,363.8,370.8,378.5,385.5]
const lerp=(a,b,u)=>a+(b-a)*u
const farScale=s=>1+.25*clamp(s/3)
const stairHeight=(far,y,s)=>far?(16+(y-313)*.268)*farScale(s):42+(y-399)*.201

// The far flight curves to the right as it comes out from under the tree.
const farMiddle=[821,822,823.5,825.5,828,831,834.5,838.5,842.5,846.5,850,853,856,859,862,864]
const depth=.17, rise=.095
function through(values,s){
  const i=Math.min(values.length-2,Math.max(0,Math.floor(s))), u=s-i
  const a=values[i], b=values[i+1]
  const left=i?(b-values[i-1])/2:b-a
  const right=i+2<values.length?(values[i+2]-a)/2:b-a
  return lerp(a,b,u)+u*(1-u)*((1-u)*(left-b+a)+u*(b-a-right))
}

// X is measured in body heights, s in treads. Only the landings run across the picture.
function flight(far,up,first,last,origin,drift,entry,exit=0,shorten=.39){
  // Keep the previous footprint even on the first frame of the approach.
  const path=[], bottom=up?13:9
  for(let j=first-(up?0:1);j<=last+(up?1:0);j++){
    const s=far?j:Math.max(0,Math.min(bottom,j))
    const across=entry*Math.min(0,j)+exit*Math.max(0,j-bottom)
    // Give the turn its own space between the pillar and the first riser.
    const landing=far?0:up?-.28*ramp(s,7,1):j===2?.04:0
    let X=origin+drift*s+across+landing
    const dx=drift+(j<0?entry:j>bottom?exit:0)
    const ds=far||j===s?depth:0
    // Plant the outside foot first so the legs don't cross in the turn.
    if(!far){
      if(!up&&j<=0)X=j<0?.50+across:.165
      if(!up&&j===1)X=-.09
      // Shorten the step into the turn without moving the stair lane.
      if(up&&j<0)X+=entry*.5*ramp(j,-4,-1)
      // Bring the last flat footprint under its own hip before the climb.
      if(j>bottom)X-=exit*shorten
      // Bring the trailing heel inside the pot as the shoulders pass it.
      if(!up&&j>bottom+1)X=lerp(X,-1.266+exit*(j-bottom-4),clamp((j-bottom-1)/3))
    }
    let turn=Math.atan2(up?-dx:dx,ds)
    if(!far&&!up&&j===-1)turn=.52
    if(!far&&!up&&j===2)turn=-.25
    const shoe=!far&&up&&j===bottom+1?-.82:turn
    path.push({s,X,turn,shoe})
  }
  if(up)path.reverse()
  return {far,up,path,bottom,axis:far?origin:0}
}
const descent=flight(false,false,-4,14,-.17,-.021,.29,-.285)
const climb=flight(false,true,-5,20,.73,-.023,.29,.315,.95)
const left=flight(false,false,-4,14,-.25,-.016,.29,-.285)
const inside=flight(false,true,-4,21,.65,-.022,.29,.315,.5)
const plaza=flight(true,false,-5,20,1.06,-.027,-.105)
const highRight=flight(true,true,-5,20,.26,-.022,.15)
const highLeft=flight(true,true,-5,20,.10,-.017,.14)

// Stagger the crossings so a whole figure stays above the foreground group.
const walkers=[
  {route:descent,pace:2,start:0,lean:-1.6,swing:23,stride:.051},
  {route:climb,pace:1.61,start:12.6,lean:10.4,swing:14,stride:.056},
  {route:plaza,pace:1.47,start:0,lean:-.7,swing:20,stride:.047},
  {route:highRight,pace:1.29,start:8.12,lean:9.2,swing:16,stride:.053},
  {route:left,pace:1.94,start:10.8,lean:-1,swing:20,stride:.048},
  {route:inside,pace:1.64,start:3.1,lean:9.6,swing:16,stride:.052},
  {route:highLeft,pace:1.28,start:.42,lean:10.1,swing:15,stride:.051}
]

export const STAIR_LOOP=20

export function stairPose(id,seconds,world=0){
  const {route,pace,start,lean,swing,stride}=walkers[id]
  const {path,up,far,axis,bottom}=route, direction=up?-1:1
  const phase=((seconds%STAIR_LOOP-start+2*STAIR_LOOP)%STAIR_LOOP)*pace
  if(phase>=path.length-2)return null
  // Measure both gaits from mid-swing, with contact at .42 of each step.
  const beat=phase+.42
  const i=Math.floor(phase), u=phase-i, pi=Math.PI
  const step=k=>path[Math.max(0,Math.min(path.length-1,k+1))]
  const a=step(i-1), b=step(i), next=step(i+1)
  const heading=k=>{
    const j=Math.floor(k)
    return lerp(step(j).turn,step(j+1).turn,ramp(k,j,j+1))
  }
  const edge=s=>{
    if(!far)return through(nearEdges,Math.max(0,Math.min(13,s)))
    if(s<0)return lerp(313,311,world)-4.25*s
    if(s>15)return lerp(highEdges[15],worldEdges[15],world)+(s-15)*12
    return lerp(through(highEdges,s),through(worldEdges,s),world)
  }
  const level=s=>-rise*(far?Math.abs(s):Math.max(0,Math.min(13,s)))
  // The outside lane bends back behind the balcony at the foot of the flight.
  function middle(s){
    if(!far)return 593
    const lane=up?21*ramp(s,15,20):10*(1-ramp(s,5,12))+3*ramp(s,7,9)+7*(1-ramp(s,0,6))
    // Both lanes pass to the right of the couple in the opening.
    const center=through(farMiddle,Math.max(0,Math.min(15,s)))+axis*stairHeight(far,edge(s),up?s:0)+lane
    const tree=up?Math.max(Math.min(858,846+5.2*s),center+14*ramp(s,11.8,7.9)):
      Math.max(865.5+9*ramp(s,0,-3.6),center+10*ramp(s,6.55,8.5)*ramp(s,15,11))
    return lerp(tree,center,world)
  }
  // z is absolute elevation. Solve y = edge(s) - h * stairHeight(y) once.
  function project(X,s,z,center=middle(s)){
    const floor=edge(s), h=z-level(s)
    const slope=far?.268*farScale(s):.201
    const y=floor-h*stairHeight(far,floor,s)/(1+h*slope)
    // On the landings a vertical leg projects straight above its shoe.
    const flat=far?0:ramp(s,1,0)+ramp(s,bottom-1,bottom)
    return {x:center+(X-axis)*stairHeight(far,lerp(y,floor,flat),s),y,X,s,z}
  }
  function move(p,angle,forward,across,vertical){
    const sin=Math.sin(angle), cos=Math.cos(angle)
    const dx=sin*forward+cos*across, ds=direction*(cos*forward-sin*across)
    // Keep the vertical through the hips upright, even at the sides of the painting.
    return {X:p.X+dx,s:p.s+ds/depth,z:p.z+vertical,x:p.x+dx*height,y:p.y-vertical*height}
  }
  const cycle=Math.cos(pi*phase), shift=Math.sin(pi*phase)
  const climbing=up&&a.s>b.s&&b.s>0
  const turning=!far&&up&&b.s===bottom&&step(i+2).s<bottom
  const firstRise=turning&&next.s<bottom
  // Look into the turn seven frames before toe-off. The shoulders follow.
  const toeOff=.055, delay=climbing?.035:toeOff
  const turnTime=phase-toeOff
  const bearing=heading(far?phase-.35:turnTime+pace*.055)
  const effort=up?Math.cos(heading(!far&&b.s===bottom?phase:phase-.35))**2:0
  const hips=bearing+cycle*(.065+.045*effort)
  const chest=heading(far?phase-.62:turnTime+pace*3.5/30)-cycle*(.09+.08*effort)
  const facing=heading(far?phase-.86:turnTime+pace*7/30)
  const pushOff=up&&b.s>next.s&&next.s>0?.36*ramp(u,.91,1):0
  const shoes=[]
  for(const side of [-1,1]){
    const stance=side===(i%2?1:-1), k=stance?i:i-1
    const v=stance?0:clamp((u-delay)/(1-delay)), lift=Math.sin(pi*v)**2
    const from=step(k), end=step(k+2), run=ramp(v,0,1)
    const lane=p=>p.X+side*stride*Math.cos(p.shoe)
    // Finish moving across before the shoe comes up over the riser.
    const X=lerp(lane(from),lane(end),turning?ramp(v,0,firstRise?.4:.78):run)
    const s=lerp(from.s,end.s,firstRise?ramp(v,.3,1):run)
    const pivot=turning?ramp(v,0,firstRise?.5:.66):ramp(v,!up?0:far?.09:.12,up?1:.9)
    const turn=lerp(from.shoe,end.shoe,pivot)
    // Carry the toe over the lip before setting the sole flat.
    const clearance=climbing?.043*Math.sin(pi*clamp((v-.5)*2))**2:0
    const floor=edge(s), z=level(s)+.043*lift+clearance
    const foot=project(X,s,z)
    // On the flat the heel lands first and the sole rolls down over it.
    const heel=!far&&(stance?a.s===b.s:b.s===next.s)
    const strike=heel?.15*(stance?1-ramp(u,0,.13):ramp(v,.72,1)):0
    const pitch=(stance?pushOff:climbing?.36*(1-ramp(v,.58,.87)):.27*ramp(v,0,.075)*(1-ramp(v,.08,.42)))-strike
    const ankle=project(X,s,z+.04+.045*Math.sin(Math.max(0,pitch)))
    shoes.push({...foot,side,turn,pitch,scale:stairHeight(far,foot.y,s)/100,ankle,planted:stance||u<=delay,lift,floor})
  }

  // The pelvis passes over the standing ankle between heel strikes.
  const travel=u-.035*Math.sin(tau*u)+(turning&&!firstRise?.06:-.015)*shift*shift
  const X=lerp(a.X+b.X,b.X+next.X,travel)*.5-shift*.011*Math.cos(hips)
  const low=(a,b)=>Math.abs(a.s)>Math.abs(b.s)?a.s:b.s
  const from=low(a,b), to=low(b,next)
  const steep=far&&(from<0||to<0||Math.max(from,to)>15)
  // Rise early on the new foot. Going down, bend before taking the drop.
  const rising=Math.abs(from)>Math.abs(to)
  const descending=!far&&!up&&from<to
  let transfer=rising?lerp(u,ramp(u,.012,.48),.61):lerp(u,ramp(u,.57,1),.66)
  if(descending)transfer=lerp(u,ramp(u,.54,1),.70)
  if(steep)transfer=rising?lerp(u,ramp(u,.04,.52),.71):lerp(u,ramp(u,.54,1),.75)
  if(b.s===0&&far)transfer=ramp(u,.055,1)
  if(b.s===0&&!far&&up)transfer=ramp(u,.02,.575)
  const support=n=>n-.07*Math.max(-1,Math.min(1,descending?n/5:n,far?1:bottom-n))
  const s=support(lerp(from,to,transfer))
  const ground=edge(s)
  const hike=climbing?.012*shift:0
  const flat=far?0:lerp(+(a.s===b.s),+(b.s===next.s),ramp(u,0,1))
  const bob=from===to?.031:!far?.003:b.s===0?.016:0
  let z=level(s)+(far?.498:lerp(.494,.498,flat))+bob*shift*shift+flat*.006*cycle**6
  if(descending)z-=.004*Math.sin(pi*clamp(u/.28))**2
  // Straighten over the short step out of the climb.
  if(!far&&up&&a.s===0&&b.s===0&&a.turn>0)z+=.016*Math.sin(pi*clamp(u/.6))**2
  const thigh=.245, shin=.246
  for(const f of shoes){
    const dx=f.ankle.X-X-f.side*.052*Math.cos(hips), ds=(f.ankle.s-s)*depth
    z=Math.min(z,f.ankle.z-f.side*hike+Math.sqrt(Math.max(0,(thigh+shin-.002)**2-dx*dx-ds*ds)))
  }
  // Centre the torso between contacts as the distant flight curves.
  const center=middle(lerp(a.s+b.s,b.s+next.s,travel)*.5)
  const hip={...project(X,s,z,center),turn:hips}
  const height=stairHeight(far,hip.y,s)
  const feet=shoes.map(f=>{
    const root=project(X+f.side*.052*Math.cos(hips),s,z+f.side*hike,center)
    const dx=f.ankle.X-root.X, ds=(f.ankle.s-s)*depth, dz=f.ankle.z-root.z
    const length=Math.hypot(dx,ds,dz)
    const along=(thigh*thigh-shin*shin+length*length)/(2*length)
    const bend=Math.sqrt(Math.max(0,thigh*thigh-along*along))
    // Lead the last flat swing with the knee, then bend with the hips.
    let angle=f.turn
    if(turning){
      if(!firstRise&&!f.planted)angle=lerp(angle,next.shoe,ramp(u,toeOff,.42))
      angle=lerp(angle,hips,firstRise?1-ramp(u,.65,1):ramp(u,.45,1))
    }
    // Remove the component along the leg so the bend is always forward.
    const fx=Math.sin(angle), fs=direction*Math.cos(angle)
    const dot=(fx*dx+fs*ds)/length
    const forward=bend/Math.sqrt(1-dot*dot)
    const ratio=(along-forward*dot)/length
    const knee=project(root.X+dx*ratio+fx*forward,s+(ds*ratio+fs*forward)/depth,root.z+dz*ratio,center)
    // Carry the curved lane across the leg without turning the knee out.
    if(far)knee.x+=(middle(f.s)-center)*(knee.y-root.y)/(f.ankle.y-root.y)
    return {...f,hip:root,knee}
  })
  const tilt=(lean+(up?1.1:.7)*Math.sin(tau*u))*pi/180*(up?effort:1)
  const roll=up?-.020*shift*effort+.012*Math.sin(bearing)*(1-effort):.008*shift*Math.cos(bearing)
  const reach=.326*Math.sin(tilt)
  // On the short distant steps the shoulders follow the rise more evenly than the hips.
  let dip=far&&b.s!==0?.055*(rising?transfer-u:u-transfer):
    from===to&&up&&next.s<b.s?-.012*shift*shift:0
  if(descending){
    // Let the shoulders settle while the support knee bends under the reaching foot.
    const atContact=n=>{
      const tread=support(n)
      const y=project(0,tread,level(tread)+(n?.494:.504)).y
      return y-.461*stairHeight(false,y,tread)
    }
    const start=atContact(from), end=atContact(to)
    const steady=Math.min(end-start,.0094*stairHeight(false,edge(to),to)/1.1*30/pace)
    const fall=steady*u+(end-start-steady)*ramp(u,.37,1)
    dip=(start+fall-hip.y)/height+.461
  }
  const shoulder={...move(hip,up?0:chest,reach,roll,.326*Math.cos(tilt)-.015*effort-dip),turn:chest,lean:tilt}
  const arms=[]
  for(const side of [-1,1]){
    const push=side*Math.cos(pi*(phase-.08))
    const angle=(swing*push-(up?11:7))*pi/180
    const joint=move(shoulder,chest,0,side*.097,side*.009*shift)
    const elbow=move(joint,chest,.152*Math.sin(angle),side*.027,-.152*Math.cos(angle))
    const curl=angle+(up?.54:.43)+.36*effort+.13*push
    const wrist=move(elbow,chest,.14*Math.sin(curl),-side*(.01+.034*push),-.14*Math.cos(curl))
    arms.push({side,shoulder:joint,elbow,wrist})
  }
  const head={...move(shoulder,up?0:facing,up?.028*effort:.014,.4*roll,.135-.014*effort),turn:facing,pitch:up?.1:.26}
  // Let the shadow clear the hedge before releasing its clip.
  const crest=far&&s<0?edge(0)+4*ramp(s,-.6,0):null
  const door=!far&&a.s===0&&b.s===0
  return {id,beat,up,far,pace,ground,height,hip,feet,chest:shoulder,arms,head,crest,door}
}

// A seek and a replay must show the same pair, even across the loop seam.
export function stairKeys(id,t,out,flat=false){
  const list=(flat?flatChanges:changes)[id]
  const phase=(t%STAIR_LOOP-walkers[id].start+2*STAIR_LOOP)%STAIR_LOOP
  // Snap round-off at the first and last tick of a fade.
  const time=Math.round(phase*240*1e6)/1e6
  let lo=0, hi=list.length
  while(lo+1<hi){
    const mid=(lo+hi)>>1, entry=list[mid]
    if(time<entry[0]-entry[2])hi=mid
    else lo=mid
  }
  const entry=list[lo]
  out.mix=lo?ramp(time,entry[0]-entry[2],entry[0]+entry[2]):1
  out.a=out.mix<1?list[lo-1][1]:entry[1]
  out.b=entry[1]
  return out
}

function joints(p,q){
  q[0]=p.hip;q[1]=p.chest;q[2]=p.head
  for(let i=0;i<2;i++){
    const a=p.arms[i], k=3+3*i
    q[k]=a.shoulder;q[k+1]=a.elbow;q[k+2]=a.wrist
  }
  return q
}

const bones=[[0,1],[1,2],[1,3],[3,4],[4,5],[1,6],[6,7],[7,8]]

// Only the coat, hair and arms share weights. Stop at the hem.
const hem=[3.4,2.4,2,5.6,2.5,3.2,3]
const pull=new Float32Array(9)
function skin(x,y,q,up,weights,i){
  pull.fill(0)
  for(let j=0;j<bones.length;j++){
    const a=bones[j][0], b=bones[j][1], start=q[a], end=q[b]
    const dx=end.x-start.x, dy=end.y-start.y
    const px=x-start.x, py=y-start.y
    let u=clamp((px*dx+py*dy)/(dx*dx+dy*dy||1))
    let d=4+(px-u*dx)**2+(py-u*dy)**2
    if(b===2){
      u=ramp(u,0,.62)
      d*=lerp(1,.08,u)
    }else if(b===5||b===8){
      u=ramp(u,0,.82)
      d*=lerp(1,.52,u)
    }else if(a===0&&up){
      const bag=ramp(Math.abs(px-u*dx),6,2)*ramp(u,.08,.28)*ramp(u,1,.82)
      u=lerp(u,.57,bag)
      d*=1-.8*bag
    }
    const w=1/(d*d)
    pull[a]+=w*(1-u)
    pull[b]+=w*u
  }
  // Let the hem follow the hips when a hand crosses the coat.
  const tuck=up?ramp(y,-2,3)*ramp(Math.abs(x),10,6):0
  if(tuck)for(let j=3;j<9;j++){
    pull[0]+=tuck*pull[j]
    pull[j]*=1-tuck
  }
  const head=ramp(y-q[2].y,7,4)
  if(head){
    let total=0
    for(let j=0;j<9;j++){
      total+=pull[j]
      pull[j]*=1-head
    }
    pull[2]+=total*head
  }
  let sum=0
  for(let k=i;k<i+4;k++){
    let best=0
    for(let j=1;j<9;j++)if(pull[j]>pull[best])best=j
    weights[k]=best;weights[k+4]=pull[best]
    sum+=pull[best];pull[best]=0
  }
  for(let k=i+4;k<i+8;k++)weights[k]/=sum
}

// Split the containing triangle at each joint.
function pin(points,indices,x,y){
  const p=points.length/2
  for(let i=0;i<indices.length;i+=3){
    const a=indices[i], b=indices[i+1], c=indices[i+2]
    const ax=points[2*a]-x, ay=points[2*a+1]-y
    const bx=points[2*b]-x, by=points[2*b+1]-y
    const cx=points[2*c]-x, cy=points[2*c+1]-y
    if(ax*by+1e-8<ay*bx||bx*cy+1e-8<by*cx||cx*ay+1e-8<cy*ax)continue
    indices[i+2]=p
    indices.push(b,c,p,c,a,p)
    break
  }
  points.push(x,y)
}

// Corresponding rows pass through the crown, collar and hem. Trace the
// painted edges once, so a change can share an outline as well as a pose.
const rows=56, cols=10
export function traceWalkers(rgba){
  for(const set of paintings)for(const key of set){
    const {at:[left,top,w],o,k}=key.frame, p=source(key)
    const bottom=p.hip.y*k+o[1]+hem[p.id]*p.height*k/60
    const edges=key.edges=new Float32Array(2*(rows+1))
    for(let r=0;r<=rows;r++){
      const y=Math.max(2,Math.floor(bottom*r/rows))
      const start=((top+y)*size[0]+left)*4+3
      let l=0,h=w
      while(l<w&&rgba[start+4*l]<128)l++
      while(h>l&&rgba[start+4*(h-1)]<128)h--
      if(l===h){l=w/2-3;h=w/2+3}
      edges[2*r]=l;edges[2*r+1]=h
    }
    key.mesh=null
  }
}

function mesh(p,frame,edges){
  const {at:[left,top,w],k,o}=frame, s=p.height*k/60
  const ox=p.hip.x*k+o[0], oy=p.hip.y*k+o[1]
  const q=joints(p,[]).map(j=>({x:(j.x-p.hip.x)*60/p.height,y:(j.y-p.hip.y)*60/p.height}))
  // A few hidden wrists sit just beyond the cropped paint.
  const x0=Math.min(-ox/s,...q.map(j=>j.x)), x1=Math.max((w-ox)/s,...q.map(j=>j.x))
  const y0=Math.min(-oy/s,...q.map(j=>j.y)), y1=Math.max(hem[p.id],...q.map(j=>j.y))
  const points=[], indices=[]
  for(let r=0;r<=rows;r++){
    const l=edges?(edges[2*r]-ox)/s:x0, h=edges?(edges[2*r+1]-ox)/s:x1
    for(let c=0;c<=cols;c++){
      const i=points.length/2, j=i+cols+1
      const x=c===0?x0-1:c===cols?x1+1:lerp(l,h,(c-1)/(cols-2))
      points.push(x,lerp(y0,hem[p.id],r/rows))
      if(c<cols&&r<rows)indices.push(i,i+1,j,j,i+1,j+1)
    }
  }
  if(y1>hem[p.id]){
    const i=points.length/2
    points.push(x0-1,y1+1,x1+1,y1+1)
    for(let c=0;c<cols;c++)indices.push(i-cols-1+c,i-cols+c,i)
    indices.push(i-1,i+1,i)
  }
  const first=points.length/2
  for(const j of q)pin(points,indices,j.x,j.y)
  const count=points.length/2, weights=new Float32Array(first*8), vertices=new Float32Array(count*4)
  for(let i=0;i<count;i++){
    const x=points[i*2], y=points[i*2+1]
    vertices[4*i+2]=left+ox+s*x
    vertices[4*i+3]=top+oy+s*y
    if(i<first)skin(x,y,q,p.up,weights,8*i)
  }
  return {bottom:top+oy+s*hem[p.id],points:Float32Array.from(points),indices:Uint16Array.from(indices),vertices,first,weights}
}

const paintings=frames.map((set,id)=>set.map(frame=>({frame,id,pose:null,mesh:null})))
const target=[], dx=new Float32Array(9), dy=new Float32Array(9)
function source(key){
  return key.pose??=stairPose(key.id,key.frame.t,1)
}

function bind(key){
  return key.mesh??=mesh(source(key),key.frame,key.edges)
}

// Use spare time after loading. A seek can still bind its own key immediately.
function warmWalkers(){
  if(typeof requestIdleCallback!=='function')return
  const keys=[]
  for(let id=0;id<changes.length;id++){
    const used=new Set(changes[id].map(entry=>entry[1]))
    for(const n of used)keys.push(paintings[id][n])
  }
  function prepare(deadline){
    while(keys.length&&deadline.timeRemaining()>1)bind(keys.pop())
    if(keys.length)requestIdleCallback(prepare)
  }
  requestIdleCallback(prepare)
}

export function bendWalker(p,n){
  const m=bind(paintings[p.id][n])
  const {vertices,points,weights,first}=m, scale=p.height/60
  joints(p,target)
  for(let i=0;i<target.length;i++){
    const j=first+i
    vertices[4*j]=target[i].x;vertices[4*j+1]=target[i].y
    dx[i]=target[i].x-p.hip.x-scale*points[2*j]
    dy[i]=target[i].y-p.hip.y-scale*points[2*j+1]
  }
  for(let i=0;i<first;i++){
    let x=p.hip.x+scale*points[2*i], y=p.hip.y+scale*points[2*i+1]
    for(let j=8*i;j<8*i+4;j++){
      const bone=weights[j], w=weights[j+4]
      x+=w*dx[bone];y+=w*dy[bone]
    }
    vertices[4*i]=x;vertices[4*i+1]=y
  }
  return m
}

// Keep the transparent guard columns in their own cells. Limit large
// adjustments at an outstretched cuff to the same six-pixel bend budget.
function align(m,i,x,y,p){
  const u=p.hip.x+m.points[i/2]*p.height/60, v=p.hip.y+m.points[i/2+1]*p.height/60
  const dx=x-u, dy=y-v, d=dx*dx+dy*dy
  const limit=5.99, scale=d>limit*limit?limit/Math.sqrt(d):1
  m.vertices[i]=u+dx*scale
  m.vertices[i+1]=v+dy*scale
}

export function matchCoats(a,b,mix,p){
  for(let r=0;r<=rows;r++)for(let c=1;c<cols;c++){
    const i=4*(r*(cols+1)+c)
    const x=lerp(a.vertices[i],b.vertices[i],mix)
    const y=lerp(a.vertices[i+1],b.vertices[i+1],mix)
    align(a,i,x,y,p)
    align(b,i,x,y,p)
  }
}

// Each strip has a centre pin and two edges. Stretch along the bone only.
// A small round knee fills the outside corner, even in a folded projection.
// Bands of three vertices, ordered hip, thigh, knee (both normals),
// calf, ankle, shoe collar, instep, sole. The knee fan comes last.
const legSize=3*9+13
const legs=(()=>{
  const triangles=[]
  for(let base=0;base<2*legSize;base+=legSize){
    for(const row of [0,3,9,12,15,18,21]){
      for(let i=base+row;i<base+row+2;i++)triangles.push(i,i+1,i+3,i+3,i+1,i+4)
    }
    const k=base+27
    for(let i=0;i<12;i++)triangles.push(k,k+1+i,k+1+(i+1)%12)
  }
  return {front:0,vertices:new Float32Array(2*legSize*6),indices:Uint16Array.from(triangles)}
})()

function clothVertex(i,x,y,u,v,side,shade){
  const a=legs.vertices, j=i*6
  a[j]=x;a[j+1]=y;a[j+2]=u;a[j+3]=v;a[j+4]=side;a[j+5]=shade
}

function band(i,x,y,nx,ny,row,shade){
  const [u,v,w]=row
  // Pad for the feather so half coverage falls on the painted edge.
  for(let side=-1;side<=1;side++){
    const d=w*side*12/11
    clothVertex(i+side+1,x+d*nx,y+d*ny,u+side*w*.88,v,side,shade)
  }
}

function trouser(p,f,base,shade){
  const {hip,knee,ankle}=f, rows=cloth[p.id], scale=p.height/150
  let dx=knee.x-hip.x, dy=knee.y-hip.y, k=scale/(Math.hypot(dx,dy)||1)
  // Tuck the root under the hem. Reach full width within three pixels
  // without shortening the outer edge of a foreshortened thigh.
  const tuck=Math.min(.25,7*k)
  band(base,hip.x,hip.y,dy*k*.54,-dx*k*.54,rows[0],shade)
  band(base+3,hip.x+tuck*dx,hip.y+tuck*dy,dy*k,-dx*k,rows[0],shade)
  band(base+6,knee.x,knee.y,dy*k,-dx*k,rows[1],shade)
  dx=ankle.x-knee.x;dy=ankle.y-knee.y;k=scale/(Math.hypot(dx,dy)||1)
  band(base+9,knee.x,knee.y,dy*k,-dx*k,rows[1],shade)
  band(base+12,knee.x+.3*dx,knee.y+.3*dy,dy*k,-dx*k,rows[2],shade)
  band(base+15,ankle.x,ankle.y,dy*k,-dx*k,rows[3],shade)
  const [u,v,w]=rows[1]
  clothVertex(base+27,knee.x,knee.y,u,v,0,shade)
  for(let i=0;i<12;i++){
    const x=w*Math.cos(i*tau/12), y=w*Math.sin(i*tau/12)
    clothVertex(base+28+i,knee.x+scale*x*12/11,knee.y+scale*y*12/11,u+.75*x,v+.65*y,1,shade)
  }
  // Roll the shoe about its contact. Extend only the toe in profile.
  const turn=Math.sin(f.turn), pitch=Math.sin(f.pitch)
  for(let side=-1;side<=1;side++){
    const toe=Math.max(0,side*turn)
    const roll=scale*toe*8*pitch
    const x=f.x+scale*side*(rows[4][2]+8*toe)
    const y=lerp(ankle.y,f.y,.56)+roll
    clothVertex(base+19+side,ankle.x+side*scale*rows[3][2],ankle.y-.4*scale,
      rows[3][0]+side*rows[3][2]*.8,rows[3][1],side,shade)
    clothVertex(base+22+side,x,y,rows[4][0]+side*rows[4][2]*.8,rows[4][1],side,shade)
    clothVertex(base+25+side,f.x+scale*side*(rows[5][2]+7*toe),f.y+roll,
      rows[5][0]+side*rows[5][2]*.8,rows[5][1],side,shade)
  }
}

export function walkerLegs(p){
  // On a landing both soles have the same tread. Use the turn to
  // distinguish the nearer leg and ease out its contrast at crossings.
  const depth=p.feet[0].s-p.feet[1].s+(p.up?-1:1)*.55*Math.sin(p.hip.turn)
  const front=depth>0?0:1, shade=.06*ramp(Math.abs(depth),0,.5)
  legs.front=front
  trouser(p,p.feet[front],0,.94+shade)
  trouser(p,p.feet[1-front],legSize,.94-shade)
  return legs
}

function walkerProgram(gl,image){
  const program=gl.createProgram()
  function shader(type,code){
    const part=gl.createShader(type)
    gl.shaderSource(part,'#version 300 es\n'+code)
    gl.compileShader(part)
    gl.attachShader(program,part)
    gl.deleteShader(part)
  }
  shader(gl.VERTEX_SHADER,`
    layout(location=0) in vec4 vertex;
    layout(location=1) in vec2 cloth;
    out vec2 edge;
    uniform vec4 box;
    out vec2 uv;
    out float sun;
    void main(){
      vec2 p=(vertex.xy-box.xy)/box.zw;
      gl_Position=vec4(p.x*2.-1.,1.-p.y*2.,0.,1.);
      uv=vertex.zw;
      edge=cloth;
      sun=clamp(1.25-p.x-.8*p.y,0.,1.);
    }`)
  shader(gl.FRAGMENT_SHADER,`
    precision highp float;
    uniform sampler2D sheet;
    uniform vec4 cell;
    uniform vec3 light;
    in vec2 uv;
    in vec2 edge;
    in float sun;
    out vec4 paint;
    void main(){
      bool leg=edge.y>0.;
      vec2 texel=leg?uv:clamp(uv,cell.xy+1.,cell.zw-1.);
      vec4 c=texture(sheet,texel/vec2(textureSize(sheet,0)));
      if(leg){
        float coverage=clamp((1.-abs(edge.x))*6.,0.,1.);
        c=vec4(c.rgb*edge.y/max(c.a,.001),1.)*coverage;
      }else if(c.a<.002||any(lessThan(uv,cell.xy))||any(greaterThan(uv,cell.zw)))discard;
      // Keep the shadows warm, including the translucent hair and coat edges.
      c.b=min(c.b,c.g*1.18+.035*c.a);
      c.rgb*=vec3(1.,.98,.91)*light.z+vec3(.11,.075,.035)*sun;
      float value=dot(c.rgb,vec3(.299,.587,.114));
      c.rgb=mix(c.rgb,vec3(value),1.65*light.y);
      c.rgb=mix(c.rgb,vec3(.91,.686,.408)*c.a,light.y);
      paint=vec4(min(c.rgb,vec3(c.a)),c.a)*light.x;
    }`)
  gl.linkProgram(program)
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))return null
  gl.useProgram(program)
  const box=gl.getUniformLocation(program,'box'), cell=gl.getUniformLocation(program,'cell')
  const light=gl.getUniformLocation(program,'light')
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true)
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAX_LEVEL,1)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
  gl.generateMipmap(gl.TEXTURE_2D)
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer())
  gl.enableVertexAttribArray(0)
  // Front to back. Keep one opaque coat through the handover and put
  // both legs behind it once, even when two paintings are in use.
  gl.enable(gl.BLEND)
  gl.blendFunc(gl.ONE_MINUS_DST_ALPHA,gl.ONE)
  function draw(mesh,weight,p,world){
    gl.uniform3f(light,weight,p.far?.20+.18*ramp(p.height,40,15):0,.91+.045*world)
    gl.bufferData(gl.ARRAY_BUFFER,mesh.vertices,gl.STREAM_DRAW)
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,mesh.indices,gl.STREAM_DRAW)
    gl.drawElements(gl.TRIANGLES,mesh.indices.length,gl.UNSIGNED_SHORT,0)
  }
  function coat(m,p,n,weight,world){
    const at=frames[p.id][n].at
    gl.uniform4f(cell,at[0],at[1],at[0]+at[2],m.bottom)
    draw(m,weight,p,world)
  }
  return function batch(people,world){
    gl.clear(gl.COLOR_BUFFER_BIT)
    for(let i=0;i<people.length;i++){
      const {pose,x,y,w,h,sx,canvas,a,b,mix}=people[i]
      if(!pose)continue
      gl.viewport(sx,gl.canvas.height-canvas.height,canvas.width,canvas.height)
      gl.uniform4f(box,x,y,w,h)
      gl.disableVertexAttribArray(1)
      gl.vertexAttribPointer(0,4,gl.FLOAT,false,16,0)
      const next=bendWalker(pose,b)
      if(mix<1){
        const prev=bendWalker(pose,a)
        matchCoats(prev,next,mix,pose)
        coat(next,pose,b,Math.min(1,mix/.75),world)
        coat(prev,pose,a,Math.min(1,(1-mix)*4),world)
      }else coat(next,pose,b,1,world)
      gl.enableVertexAttribArray(1)
      gl.vertexAttribPointer(0,4,gl.FLOAT,false,24,0)
      gl.vertexAttribPointer(1,2,gl.FLOAT,false,24,16)
      draw(walkerLegs(pose),1,pose,world)
    }
  }
}

let sheet
function walkerSheet(){
  if(sheet)return sheet
  const image=new Image(), canvas=document.createElement('canvas')
  const state={image,canvas,batch:null,arrival:Infinity}
  sheet=state
  image.onload=()=>{
    if(image.naturalWidth!==size[0]||image.naturalHeight!==size[1])return
    const gl=canvas.getContext('webgl2',{alpha:true,antialias:false,depth:false,stencil:false})
    if(gl){
      const copy=document.createElement('canvas')
      copy.width=size[0];copy.height=size[1]
      const c=copy.getContext('2d',{willReadFrequently:true})
      c.drawImage(image,0,0)
      traceWalkers(c.getImageData(0,0,...size).data)
      copy.width=0
      canvas.addEventListener('webglcontextlost',event=>{
        event.preventDefault()
        state.batch=null
      })
      const restore=()=>{state.batch=walkerProgram(gl,image)}
      canvas.addEventListener('webglcontextrestored',restore)
      restore()
      if(state.batch)warmWalkers()
    }
    state.arrival=performance.now()
  }
  image.decoding='async'
  image.fetchPriority='low'
  image.src='/world/walkers.webp'
  return state
}

function flatWalker(c,p,n,image){
  const key=paintings[p.id][n], {at,k,o}=key.frame, from=source(key)
  const i=p.feet[0].planted?0:1, foot=p.feet[i], anchor=from.feet[i]
  const scale=p.height/(k*from.height)
  if(p.far)c.filter=p.height<28?'saturate(42%)':'saturate(64%)'
  c.drawImage(image,at[0],at[1],at[2],at[3],
    foot.x-(anchor.x*k+o[0])*scale,foot.y-(anchor.y*k+o[1])*scale,at[2]*scale,at[3]*scale)
  if(p.far)c.filter='none'
}

// The world draws at twice the detail of the opening.
export function createStairs({art,backdrop},detail=1){
  // A passer-by in the original doorway now leaves the landing. Reconstruct the
  // narrow strip of shopfront and the two step edges she reveals as she moves.
  backdrop(c=>{
    c.save()
    c.clip(new Path2D('M603 363 Q610 359 614 367 L614 373 L617 391 L613 393 L613 407 H602 L602 392 L598 391 L601 372Z'))
    c.drawImage(art,587,359,15,51,598,359,19,51)
    const glow=c.createLinearGradient(0,360,0,404)
    glow.addColorStop(0,'#ffb03d44');glow.addColorStop(.51,'#ffdf75a8');glow.addColorStop(.67,'#b16920aa')
    glow.addColorStop(.72,'#905016');glow.addColorStop(.86,'#743809');glow.addColorStop(.87,'#faca93')
    glow.addColorStop(1,'#c98e52')
    c.fillStyle=glow;c.fillRect(597,359,21,47)
    c.drawImage(art,596,399,4,10,598,399,18,10)
    c.restore()
  })

  // The left turn is above the handrail, behind the leaves and pot.
  let door,steps,painting
  function edges(world){
    if(painting===world)return
    painting=world
    const at=(a,b)=>lerp(a,b,world), pillar=at(584.5,582.5)
    door=new Path2D(`M${pillar} 415 V380 Q${pillar} 355 ${pillar-14} 340 H665 V415Z`)
    // The opening shows the gap between the curved balcony and the glass.
    // At the other end only the dense leaves and the pot cover the walker.
    steps=new Path2D(`M523 483 L524 458 L525.25 449 L525.25 320
      H739 V455 Q${at(735,737)} 460 ${at(735,738)} 483
      Q${at(735,738)} 497 738 501 Q${at(747,749)} ${at(504,507)} ${at(762,749)} ${at(511,544)}
      Q681 ${at(524,544)} 652 ${at(534,544)} L550 545Z`)
  }
  // In the world the balcony group is drawn over the stairs by the engine.
  const skyline=detail>1?null:new Path2D(
    'M790 270 H934 V388 L916 379 Q898 371 901 347 Q898 319 870 337 L869 350 L866 360 Q857 346 841 351 Q833 342 790 339Z')
  const atlas=walkerSheet()
  let width=0, height=0
  function plane(id){
    const far=walkers[id].route.far, w=far?48:64, h=far?76:92, scale=far?detail:1.5*detail
    const canvas=document.createElement('canvas'), sx=width
    canvas.width=w*scale;canvas.height=h*scale
    width+=canvas.width
    height=Math.max(height,canvas.height)
    return {id,sx,w,h,scale,canvas,p:canvas.getContext('2d'),pose:null,x:0,y:0,a:0,b:0,mix:0}
  }
  const people=[3,6,2,1,5,0,4].map(plane)
  const shade=people[0].p.createRadialGradient(0,0,0,0,0,1)
  shade.addColorStop(0,'#512409ae');shade.addColorStop(.55,'#61290952');shade.addColorStop(1,'#82360900')

  function patch({pose,p,x,y,w,h,scale,canvas,sx,a,b,mix}){
    p.setTransform(scale,0,0,scale,-x*scale,-y*scale)
    p.clearRect(x,y,w,h)
    p.save()
    const mask=pose.far?skyline:pose.door?door:steps
    if(mask)p.clip(mask)
    if(pose.crest!==null){
      // Follow the top tread as it runs into the hedge on the right.
      const top=pose.crest
      p.beginPath();p.moveTo(790,270);p.lineTo(934,270);p.lineTo(934,top-2)
      p.lineTo(872,top-2);p.quadraticCurveTo(861,top,845,top)
      p.lineTo(790,top);p.clip()
    }
    for(let i=0;i<2;i++){
      const f=pose.feet[i]
      p.save();p.translate(f.x,f.floor);p.scale(f.scale*(13+5*f.lift),Math.max(.9/scale,f.scale*(2.5+2*f.lift)))
      p.globalAlpha=f.planted?1:1-.92*f.lift;p.fillStyle=shade
      p.beginPath();p.ellipse(0,0,1,1,0,0,tau);p.fill();p.restore()
    }
    if(atlas.batch)p.drawImage(atlas.canvas,sx,0,canvas.width,canvas.height,x,y,w,h)
    else flatWalker(p,pose,mix<.5?a:b,atlas.image)
    p.globalCompositeOperation='source-atop'
    if(!pose.far){
      p.fillStyle='#ff9f3c12'
      p.fillRect(x,y,w,h)
      // The path lights the shins from below without covering the shoes.
      const edge=Math.max(pose.feet[0].y,pose.feet[1].y)
      if(pose.up&&edge>505){
        const amber=p.createLinearGradient(0,edge,0,edge-pose.height*.27)
        amber.addColorStop(0,'#ffb13799');amber.addColorStop(1,'#ff8e1500')
        p.globalAlpha=ramp(edge,505,525)*pulse(pose.hip.x,670,45)
        p.fillStyle=amber;p.fillRect(x,y,w,h)
      }
    }else if(!atlas.batch){
      p.globalAlpha=.22+.2*ramp(pose.height,40,15)
      p.fillStyle='#ddae74';p.fillRect(x,y,w,h)
    }
    p.restore()
  }

  let last,blend,renderer
  function prepare(t,world){
    edges(world)
    for(let i=0;i<people.length;i++){
      const person=people[i], pose=person.pose=stairPose(person.id,t,world)
      if(!pose)continue
      person.x=2*Math.floor((pose.hip.x-person.w/2)/2)
      person.y=2*Math.floor((pose.hip.y-person.h/2)/2)
      stairKeys(person.id,t,person,!atlas.batch)
    }
    if(atlas.batch){
      if(atlas.canvas.width<width)atlas.canvas.width=width
      if(atlas.canvas.height<height)atlas.canvas.height=height
      atlas.batch(people,world)
    }
    for(let i=0;i<people.length;i++)if(people[i].pose)patch(people[i])
    last=t;blend=world;renderer=atlas.batch
  }

  return function streets(c,t,world=detail>1?1:0){
    const fade=ramp(performance.now()-atlas.arrival,0,320)
    if(!fade)return
    if(t!==last||world!==blend||renderer!==atlas.batch)prepare(t,world)
    c.save()
    c.globalAlpha*=fade
    for(let i=0;i<people.length;i++){
      const person=people[i]
      if(person.pose)c.drawImage(person.canvas,person.x,person.y,person.w,person.h)
    }
    c.restore()
  }
}

function createLead({art,part,beat,blink,key,phrase,restore,backdrop}){
  // The host speaks first and then invites a reply. Her forearm turns at the elbow,
  // the wrist follows its arc and the palm holds the pose a few frames longer.
  const head=part(`M383 680 L373 687 Q344 690 329 713 L317 733 Q312 736 310 727
    Q301 720 296 696 Q287 693 295 677 Q287 671 293 664 Q299 662 298 658
    Q296 651 303 645 Q299 637 311 628 L313 623 Q306 615 319 610
    Q320 603 335 604 Q336 598 354 599 Q357 594 366 595 Q372 588 384 590
    Q394 586 402 593 Q409 588 415 597 Q426 594 426 609
    Q435 615 436.2 627 Q437 632 436.8 637 L437.6 639
    C439 643 447 646 446.4 650 Q446 653 441.3 655 Q440.7 657 443 657
    Q442.8 659 441.1 661 L440.7 664.7 L430 663 L424 675 L416 678
    Q413 681 412 686 Q410 690 406 694 L389 691 Z`,395,674)
  // Keep the entire jaw, including the reflected light under her chin, attached
  // to the hinge. This also lets the teeth disappear when she stops talking.
  const jaw=part(`M428.7 661.6 Q434.9 665.7 441.25 665.25 Q444 668 439.3 673
    C442 681 438 683 435.1 683 L420 682.3 Q414 682 411 685.3
    Q409 686 407 678 L407 662 Q417 666 428.7 661.6Z`,406,661)
  const arm=part(`M376 789 Q394 777 398 770 L433 740 Q444 727 457 704
    L464 697 Q471 696 475 709 L469 721 L450 760 L456 775
    Q433 788 407 814 Q380 825 374 798Z`,392,794,c=>{
    const g=c.createLinearGradient(397,764,437,800)
    g.addColorStop(0,'#34445c');g.addColorStop(1,'#141a21')
    c.fillStyle=g;c.fillRect(370,766,71,36)
    c.fillStyle='#202a3b';c.fillRect(416,746,20,35)
  })
  const palm=part(`M455 710 Q458 696 472 685 L493 673 Q498 673 494 679
    L482 690 Q499 692 522 685 Q528 684 529 687 Q536 688 531 691
    L522 695 Q521 698 516 698 Q509 705 500 708 Q494 714 477 716
    Q469 719 466 725 Q456 724 455 710Z`,462,714)
  // Hold each invitation through the marker lighting up. Rest during replies.
  const palmBeats=[[0,-2],[.73,-2],[1.53,-14],[2.2,-15],[3.3,4],[5.87,4],
    [6.56,-17],[7.03,-15],[7.68,3],[8.62,3],[9.24,-8],[9.86,-2],[10,-2]]
  const elbowBeats=[[0,0],[.7,0],[1.4,-5.4],[2.13,-6.5],[3.18,2.4],[5.81,2.4],
    [6.42,-5],[7,-4.7],[7.54,2],[8.58,2],[9.14,-3],[9.77,0],[10,0]]
  // Her focus goes to the tablet, follows the projection, then returns to
  // whoever takes the floor. The head follows the eyes rather than leading them.
  const focus=[[0,0],[.41,0],[.54,1],[1.03,1],[1.19,-.32],[2.22,-.32],[2.34,0],
    [4.94,0],[5.11,1],[5.9,1],[6.04,-.48],[6.72,-.48],[6.89,.2],
    [8.48,.2],[8.64,0],[10,0]]
  const nods=[[0,0],[.52,0],[.95,6.1],[1.11,6.1],[1.58,-2.8],[2.23,-2.4],[2.64,-.6],
    [3.15,-1.9],[3.79,-1.9],[4.12,3.4],[4.51,-.9],[5,-.4],[5.51,7.3],[5.95,7.1],
    [6.43,-3.3],[6.81,-2.9],[7.24,1.4],[7.84,1.4],[8.15,4.5],[8.57,.6],
    [8.88,.5],[9.17,-1.7],[9.66,0],[10,0]]
  const dialogue=[
    // Introduce the first location. Pause to let the pin land, then ask for feedback.
    [.84,.113,.39,.18],[1.06,.16,.76,.76],[1.36,.174,.51,0],[1.78,.23,.91,.12],
    [2.06,.117,.37,.62],[2.38,.175,.42,0],[2.69,.176,.75,.19],[2.94,.186,.52,.78],
    // Select the second location and turn the discussion over to the sketcher.
    [5.45,.17,.63,.24],[5.7,.115,.39,.76],[5.94,.155,.48,0],
    [6.32,.19,.86,.06],[6.66,.15,.65,.79],[6.88,.127,.35,0],
    // Acknowledge the proposed change.
    [8.9,.16,.49,.59],[9.16,.19,.79,.05],[9.43,.144,.49,0]
  ]
  const browMask=new Path2D('M419.6 634.5 Q424.4 624.6 434.4 627.5 L434.3 633.6 Q425.7 630.9 420 636.1Z')
  // Composite near the resolution of the original brushwork. Drawing the iris
  // and mouth edges directly on the enlarged view made them look like ink.
  const features=document.createElement('canvas')
  features.width=64;features.height=102
  const detail=features.getContext('2d')
  detail.scale(1.25,1.25);detail.translate(-403,-613)
  function expression(c,t){
    const gaze=key(t,focus),shut=blink(t,[.49,2.29,5.065,6.81,8.55])
    const question=beat(t,3.06,.69),answer=beat(t,8.99,.53)
    const smile=key(t,[[0,.44],[.5,.03],[2.24,.15],[2.87,.42],[3.31,.04],[4.24,.67],[4.93,.11],
      [5.33,0],[6.7,.26],[7.05,.05],[7.85,.1],[8.31,.75],[8.8,.26],[9.57,.82],[10,.44]])
    const {open,round}=phrase(t,dialogue)
    const lift=question*1.64+answer*.77+.5*beat(t,6.39,.38)
    const chin=7.1*open+5.25*smile-6.49
    // Soft gradient in the oral cavity. The top lip holds while the jaw travels.
    const inside=c.createLinearGradient(429,660.5,441,666)
    inside.addColorStop(0,'#642504');inside.addColorStop(.59,'#4e1709');inside.addColorStop(1,'#a64424')
    c.fillStyle=inside
    c.beginPath();c.moveTo(428.7,661.2)
    c.quadraticCurveTo(432.3,664.3-round*open,440.95,663.1-round*open)
    c.lineTo(440.65,668.2);c.lineTo(432.6,669.2);c.quadraticCurveTo(429,665,428.7,661.2);c.fill()
    // The corner of the smile closes toward the lips on round vowels.
    const purse=open*round
    if(purse>0){
      c.save();c.globalAlpha=purse
      c.fillStyle='#853707';c.beginPath()
      c.moveTo(427.7,660.2);c.quadraticCurveTo(431,661.2,437,660.5)
      c.quadraticCurveTo(432,663.5,437,666.8);c.lineTo(427.4,665.2);c.fill()
      c.restore()
    }
    jaw(c,chin,.39*purse,0)
    const rest=Math.min(1,Math.max(0,(-chin-2.85)/2.58))
    if(rest>0){
      c.save();c.globalAlpha=rest
      const shade=c.createLinearGradient(429,661,442,663)
      shade.addColorStop(0,'#521505');shade.addColorStop(.7,'#762205');shade.addColorStop(1,'#ba5329')
      c.fillStyle=shade
      c.beginPath();c.moveTo(428.5,661.2);c.quadraticCurveTo(435,661.8,441.6,660.5)
      c.lineTo(441.6,661.9);c.quadraticCurveTo(436,664.3,428.5,661.2);c.fill()
      c.restore()
    }
    // Lift the actual painted brow for the question, keeping its fine tapered ends.
    if(lift>.01){
      c.save();c.translate(0,-lift)
      c.clip(browMask);c.drawImage(art,0,0);c.restore()
      c.save();c.clip(browMask);c.drawImage(art,0,-lift);c.restore()
    }
    // Rebuild the eye in profile. The lit crescent, iris and catchlight are
    // occluded together as the upper lid meets the lower one.
    const bottom=639.25+.76*gaze
    const aperture=(1-shut)*(4.44-.74*smile+.35*lift-1.6*Math.max(gaze,0))
    const socket=c.createRadialGradient(428.6,638.2,2.86,428.6,638.2,6.25)
    socket.addColorStop(0,'#a95012');socket.addColorStop(.7,'#aa5416cb');socket.addColorStop(1,'#ac591800')
    c.fillStyle=socket;c.fillRect(421,631,15,14)
    if(shut<.9){
    c.beginPath();c.moveTo(423.3,bottom+.14)
    c.bezierCurveTo(426,bottom+.35-aperture*.25,430.5,bottom+1.6-aperture*1.65,432.8,bottom-.68-aperture*.83)
    c.quadraticCurveTo(433.4,bottom-1.2,432.1,bottom-.38)
    c.quadraticCurveTo(427.2,bottom+1.11,423.3,bottom+.14)
    c.save();c.clip()
    const ivory=c.createLinearGradient(426,635,430,639)
    ivory.addColorStop(0,'#74310d');ivory.addColorStop(1,'#f9d494')
    c.fillStyle=ivory;c.fillRect(422,632,13,10)
    const ix=430.09-1.10*gaze,iy=637.25+1.68*gaze
    c.fillStyle='#401907';c.beginPath();c.ellipse(ix,iy,2.17,2.68,-.13,0,Math.PI*2);c.fill()
    c.fillStyle='#1c0c05';c.beginPath();c.ellipse(ix+.26,iy,1.15,1.9,0,0,Math.PI*2);c.fill()
    c.fillStyle='#fff9d6';c.beginPath();c.arc(ix+.72,iy-.52,.81,0,Math.PI*2);c.fill()
    c.restore()
    }
    c.beginPath();c.moveTo(422.25,bottom-.34)
    c.bezierCurveTo(425,bottom+1-aperture*.16,430.5,bottom+1.6-aperture*1.65,432.96,bottom-.65-aperture*.83)
    c.quadraticCurveTo(431,bottom+2.77-aperture*1.18,424,bottom+.94)
    c.fillStyle='#371505';c.fill()
    c.beginPath();c.moveTo(436.5,bottom-1.5)
    c.quadraticCurveTo(438.2,bottom-1.45,439.1,bottom-1.69-aperture*.42)
    c.quadraticCurveTo(438.45,bottom,436.7,bottom-.5);c.fill()
  }
  const tablet=new Path2D('M477 726 L542 718 Q544 718 546 722 L571 777 Q573 781 568 781 L506 790 Q503 790 502 786Z')
  // The host can uncover the architecture behind her. Continue the vault, jacket
  // and illuminated edge of the projection behind those silhouettes.
  function underpaint(c){
    function wash(d,x,y,w,h,stops){
      const g=c.createLinearGradient(x,y,x+w,y+h)
      stops.forEach(([at,col])=>g.addColorStop(at,col))
      c.fillStyle=g;c.fill(new Path2D(d))
    }
    wash('M290 677 L311 640 L317 606 L384 584 L426 593 L442 641 L450 649 L440 684 L416 691 L390 674 L318 730Z',
      297,635,142,0,[[0,'#f7b864'],[.24,'#f9b960'],[.6,'#ab5e25'],[1,'#bf7940']])
    // Keep architectural highlights intact above the hair.
    c.save()
    c.clip(new Path2D('M284 674 L304 617 L355 582 L419 562 L450 583 L450 625 L428 606 L421 594 Q392 582 353 596 L333 599 L321 606 L309 611 L302 624 L296 636Z'))
    c.drawImage(art,0,0);c.restore()
    wash('M297 675 L313 652 L368 607 L390 625 L389 682 Q338 695 319 730Z',
      320,660,51,27,[[0,'#31180c'],[1,'#130d0a']])
    wash('M433 687 Q457 663 493 669 L507 666 L533 682 L535 695 L531 703 L472 718 L450 753 L438 738Z',
      445,708,83,-24,[[0,'#cb8648'],[.62,'#ce8952'],[.7,'#c7844b'],[1,'#de935b']])
    wash('M429 743 L439 733 Q445 744 454 765 L462 776 L457 791 L413 796 L412 773Z',
      447,743,-18,41,[[0,'#56586a'],[.48,'#292f39'],[1,'#0e1114']])
    c.save()
    c.clip(new Path2D('M455 771 Q475 771 487 771 L485 801 L426 807 L443 782 L456 777Z'))
    c.drawImage(art,0,0);c.restore()
    c.save();c.clip(new Path2D('M365 776 Q381 777 391 787 L420 801 L423 807 L390 825 L358 812Z'))
    c.drawImage(art,0,0);c.restore()
    // Soften the falloff of the bounce light on the wall behind the open hand.
    const vault=document.createElement('canvas')
    vault.width=277;vault.height=201
    const v=vault.getContext('2d')
    v.drawImage(c.canvas,277,569,277,201,0,0,277,201)
    c.save()
    c.clip(new Path2D('M301 665 L303 612 Q357 570 414 580 L440 626 L453 669 Q515 635 539 692 L531 704 L481 714 L448 746 L441 727 L424 697 L406 684 L330 664Z'))
    c.filter='blur(3.2px)';c.drawImage(vault,277,569);c.restore()
    // Continue the map's luminous rim beneath the original fingertip. Feather
    // the join into the source pixels both above and below the occlusion.
    restore(c,445,619,121,84,'M455 650 L510 628 L550 670 L535 681 Q517 676 506 680 L493 666 L470 664Z',3.3)
    restore(c,515,667,59,61,'M536 683 L551 677 L561 711 L524 711 L531 698 Q538 693 536 683Z',2.4)
    const rim=new Path2D('M516.8 674 Q528 693.7 541.2 700.4')
    for(const [w,col] of [[14,'#ffb0524d'],[6,'#ffcf7e8f'],[2,'#fff2bd']]){
      const fall=c.createLinearGradient(0,674,0,700)
      fall.addColorStop(0,'#ffdb9700');fall.addColorStop(.42,col)
      fall.addColorStop(.69,col);fall.addColorStop(1,'#ffdb9700')
      c.lineWidth=w;c.strokeStyle=fall;c.stroke(rim)
    }
    // The tight curls and collar overlap behind the ear when she inclines her head.
    c.save()
    c.clip(new Path2D('M309 699 L352 634 L382 634 L370 691 Q339 701 319 729Z'))
    c.drawImage(art,1,6);c.restore()
    c.save()
    c.clip(new Path2D('M441 735 Q449 758 461 769 L463 783 L439 792 L411 781 L426 755Z'))
    c.filter='blur(1.7px)';c.drawImage(vault,277,569);c.restore()
    c.save()
    c.clip(new Path2D('M408 694 Q432 698 437 724 L442 732 L429 748 L403 718Z'))
    c.drawImage(art,0,0);c.restore()
    // Keep the neck attached to the chest. Only the jaw and the shadow
    // immediately under it should turn with the head.
    c.save()
    c.clip(new Path2D('M362 665 L402 665 L414 678 Q411 688 410 691 L415 718 L366 710Z'))
    c.drawImage(art,0,0);c.restore()
    // The small dark curl in the source ends behind her jaw. Continue the
    // illuminated wall in the space uncovered as she looks up.
    c.save()
    c.clip(new Path2D('M414 679 L423 679 L425 692.6 Q414 691 410.5 691Z'))
    c.drawImage(c.canvas,425,679,3,14,410,679,16,14);c.restore()
  }
  // Hold the lower curls, collar and throat in the shoulder's space. Blend
  // into the moving neck above the collar and below the hoop earring.
  const collar=document.createElement('canvas')
  collar.width=165;collar.height=117
  {
    const c=collar.getContext('2d')
    c.translate(-280,-640)
    const fade=c.createLinearGradient(398,675,394,691)
    fade.addColorStop(0,'#0000');fade.addColorStop(1,'#000')
    c.fillStyle=fade
    c.fill(new Path2D('M280 640 H400 Q416 660 410.2 690.8 Q430 694 432 740 H280Z'))
    c.globalCompositeOperation='source-in';c.drawImage(art,0,0)
  }
  function accent(c,x,y,r,u,color){
    if(u<=0||u>=1)return
    c.save();c.globalAlpha=Math.sin(Math.PI*u)**.6;c.strokeStyle=color
    c.lineWidth=2.2*(1-u)+.7;c.beginPath()
    c.arc(x,y,r*(.25+.75*u),0,2*Math.PI);c.stroke()
    c.restore()
  }
  function demo(c,t){
    // Two changes of selection on the tablet propagate to the matching projected cards.
    for(const [at,y,color,px,py] of [[1.05,632,'#dda2ff',553,612],[5.92,654,'#ebff69',654,591]]){
      const dt=t-at
      if(dt<0||dt>1.85)continue
      const f=beat(dt,.47,.45)
      c.save();c.clip(tablet)
      c.globalCompositeOperation='lighter';c.globalAlpha=.44*f
      c.strokeStyle=color;c.lineWidth=4
      c.beginPath();c.moveTo(472+dt*128,716);c.lineTo(516+dt*128,805);c.stroke()
      c.restore()
      const u=Math.max(0,Math.min(1,(dt-.13)*2.1))
      const v=Math.max(0,Math.min(1,(dt-.56)*1.8))
      c.save()
      c.strokeStyle=color;c.lineWidth=2.4;c.lineCap='round'
      c.globalAlpha=beat(dt,.87,.82)*.95
      c.beginPath();c.moveTo(708,y+1);c.lineTo(708+u*44,y+1-u*5);c.stroke()
      c.globalAlpha*=.82
      c.beginPath();c.arc(570,678,19,-Math.PI/2,Math.PI*(2*u-.5));c.stroke()
      c.lineWidth=1.7;c.beginPath();c.moveTo(570,657)
      c.quadraticCurveTo(572+v*(px-572)*.25,657+v*(py-657)*.72,570+v*(px-570),657+v*(py-657));c.stroke()
      c.restore()
      accent(c,px,py,24,(dt-1.09)/.73,color)
    }
  }
  // Paint hidden surfaces into the static plate only.
  backdrop(underpaint)
  return function(c,t){
    demo(c,t)
    const lean=key(t,[[0,0],[.5,0],[1.26,1.4],[2.2,1.4],[3.04,2.2],[3.64,0],
      [5,0],[5.66,2.6],[6.28,1.9],[7.34,.4],[8.5,.4],[9.74,0],[10,0]])
    detail.clearRect(403,613,52,82)
    expression(detail,t)
    head(c,key(t,nods),lean,.72*beat(t,4.12,.33)+.55*beat(t,8.15,.33),
      p=>p.drawImage(features,403,613,51.2,81.6))
    // Hold the near shoulder, glass and the top edge of the tablet in front of the joints.
    c.drawImage(collar,280,640)
    c.save();c.clip(new Path2D('M468 726 Q469 720 476 719 L538 713 L549 716 L555 743 L482 758Z'))
    c.drawImage(art,0,0);c.restore()
    const a=key(t,elbowBeats),b=key(t,palmBeats),r=a*Math.PI/180
    const dx=70*(Math.cos(r)-1)+80*Math.sin(r),dy=70*Math.sin(r)-80*(Math.cos(r)-1)
    arm(c,a)
    palm(c,b,dx,dy)
  }
}

// Foreground design review. Coordinates are in the 1254 px illustration.
function createDesk({part,key,beat,phrase,blink,art,backdrop}){
  const rad=Math.PI/180
  const paint=(c,color,d)=>{
    c.fillStyle=color
    c.fill(new Path2D(d))
  }
  const wash=(c,x1,y1,x2,y2,colors)=>{
    const g=c.createLinearGradient(x1,y1,x2,y2)
    colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v))
    return g
  }
  // The head rests on the first knuckle. Leave the collar and ribbed cuff on
  // the body so the neck can pivot inside them.
  const listener=part(`M787.8 664.3 Q787 659.4 792 654 Q791 652 793.4 645
    L792 643 Q791.3 642 794.8 629.4 Q789.8 629 789.3 614 L799.4 612.3
    Q805 605 806.2 599.4 Q804.4 596.2 807 592 C806 583 815 575 825 578
    Q830 574.5 836 579 C853 579 865 582 869 592 C878 595 880 606 880 616.5
    Q860 622 859.4 635 C860 641 854 651.6 844.8 652.5 Q841.8 653 839.8 651
    Q833 667.5 811 670 L806 672 Q801 661.7 798 663.3 Z`,799,663)
  const fist=part(`M787.8 663.3 L795 663.3 Q798.8 659.5 805.4 666.4 Q812.8 674 810 684
    Q808.2 691 814.7 704 L795.7 712 Q794.4 701 788 699 Q784 697 780 686
    C773 680 774.9 671.9 781.1 670.9 L782 668.8 Q783 667 785.1 667.3 Z`,806,709,'#56280b')
  const designer=part(`M858 658 Q858.7 641 863.5 636 Q866 625.6 880 617
    C893 609 918 609 932.5 624.6 C943 612 962 615 961 629
    C977.8 638 970 666 950.9 661.6 C954.9 672.4 949.9 683 934.1 685.3
    Q925 684 914 676 Q915 698 891.4 706.6 C880 710.5 866.9 714.3 869.4 702.8
    Q869.6 700.4 866 698.5 L865 697 Q867.2 695.9 863 691.5 L862.7 685.8
    Q853 686.9 856.4 680 Q863 668 858 658Z`,913,704)
  const collar=new Path2D('M894 718 C906 714 918 706 925 706 Q940 708 947 707 L954 702 L946 722 H894Z')
  // Feather the painterly skin and cast shadows across the joint. These tiles
  // stay attached to their own landmarks rather than to the background.
  function skin(x,y,w,h,edge,radius){
    const tile=document.createElement('canvas')
    tile.width=w;tile.height=h
    const b=tile.getContext('2d')
    b.translate(-x,-y)
    b.filter='blur('+radius+'px)'
    b.fill(new Path2D(edge))
    b.filter='none'
    b.globalCompositeOperation='source-in'
    b.drawImage(art,0,0)
    return c=>c.drawImage(tile,x,y)
  }
  const nape=skin(884,654,58,58,'M887 670 H932 L933 691 Q919 690 898 703 L891 704Z',2.2)
  const neckline=skin(800,642,64,52,'M813 675 Q836 669 845 653 L848 654 L860 659 L835 689 L810 692Z',2.5)
  // The neckline stays with the sweater. Continue the stone courses and
  // reflected light behind the bun where her raised chin reveals the wall.
  backdrop(c=>{
    paint(c,wash(c,953,655,949,697,['#eaa561','#d38b4e','#db935c','#ce8b59']),
      'M920 646 L962 654 L960 665 L954 674 L949 682 L944 698 L950 705 L918 711Z')
    paint(c,wash(c,948,677,948,681,['#e4ac73','#ffe3aa','#dc965c']),'M929 677 H951 V681 H929Z')
    paint(c,wash(c,949,701,947,707,['#ffdbab','#ce864c','#ecab71']),'M941 700 Q947 699 952 703 L950 709 H941Z')
    // Replace the entire old chin impression with the far shoulder. A narrow
    // patch at the outline would leave a second jaw when her chin lifts.
    paint(c,wash(c,868,648,864,712,['#311402','#653515','#4b2406','#52280b']),
      'M847 634 Q875 648 890 655 L921 672 L917 710 L898 716 Q888 717 866 711 Q876 690 855 683 L855 670 Q856 657 847 654Z')
    paint(c,wash(c,868,692,862,704,['#45200600','#2c0f0485','#3c1b0490','#9b572400']),
      'M856 682 Q877 669 892 681 Q875 693 865 711 Q865 693 856 682Z')
    paint(c,wash(c,877,699,878,716,['#36140400','#33130395','#5d3013a2','#47230800']),
      'M852 712 Q866 691 906 698 L913 715 Q875 711 852 712Z')
    // Remove the original shadow from the shirt before drawing the moving neck.
    paint(c,wash(c,849,635,853,659,['#261303','#391a07','#48250c']),
      'M817 626 L867 633 L863 655 Q857 662 851 654 L837 661 L813 646Z')
  })

  // Shoulder anchors stay fixed. Only the ends beneath the ear and jaw turn,
  // keeping the throat continuous even when the head lifts away from the table.
  function designerNeck(c,look){
    const co=Math.cos(look*rad),si=Math.sin(look*rad)
    const x=913-21.6*co-2.6*si,y=704-21.6*si+2.6*co
    const nx=913+20.5*co+19.5*si,ny=704+20.5*si-19.5*co
    c.save()
    c.beginPath()
    // Continue the tangent of the jaw's final curve as she raises her chin.
    c.moveTo(x,y)
    c.bezierCurveTo(x+5.7*co+1.95*si,y+5.7*si-1.95*co,898,706,904,716)
    c.lineTo(936,713);c.lineTo(948,707)
    c.bezierCurveTo(941,703,nx+1.1,ny+9,nx,ny)
    c.lineTo(922,661);c.lineTo(881,679);c.closePath()
    c.clip()
    c.fillStyle=wash(c,905,682,909,712,['#a3480a','#a75012','#b75d1b','#cf712e'])
    c.fillRect(874,653,80,68)
    c.fillStyle=wash(c,907,695,944,702,['#fb914300','#ee884474','#f89752'])
    c.fillRect(884,667,70,53)
    // The soft shadow travels with the nape, the collar doesn't.
    const shade=c.createRadialGradient(nx-1,ny-4,2,nx-2,ny-4,23)
    shade.addColorStop(0,'#2c1002ed');shade.addColorStop(.4,'#653008aa');shade.addColorStop(1,'#993e0400')
    c.fillStyle=shade;c.fillRect(nx-26,ny-28,50,48)
    c.translate(913,704);c.rotate(look*rad);c.translate(-913,-704)
    nape(c)
    c.restore()
  }
  // Reconstruct the notebook under the pen. Continue the page's shear and
  // wireframe ruling right through the old hand silhouette.
  const writingHand=part(`M800 816.8 L799.8 793 Q803.3 789 814.9 784.9
    L825.5 766.7 Q826.9 764.9 827.5 766.9 L822 783.5
    C836.1 793.1 842 799 860.5 799 L864 824 Q849.5 818 839 816.6
    Q828 817.4 823 815.3 L811 815.9 L805.8 811 Z`,800,816.8,c=>{
    paint(c,wash(c,805,764,817,794,['#622e09','#461f03','#210d01']),'M797 755 H874 V804 H797 Z')
    paint(c,wash(c,824,785,824,802,['#a45a1e','#edac69','#ae6b36']),'M795 785 L815 784 L832 791 L846 792 L864 799 L868 824 H793 Z')
    paint(c,'#ffe8c8','M785 791 L858 795 L847 826 H785 Z')
  })

  const hairBack=new Path2D('M878 606 C882 621 877 631 867 641 Q857 652 844 650 L849 620 Z')
  const shirt=new Path2D('M806 678 Q816 680 817 689 Q822 681 830 680 C837 675 850 662 853 654 Q863 664 842 696 H805Z')
  function listenerNeck(c,turn,dx,dy){
    const co=Math.cos(turn*rad),si=Math.sin(turn*rad)
    const x=799+dx+54*co+18*si,y=663+dy+54*si-18*co
    c.save()
    c.beginPath()
    c.moveTo(800,645);c.lineTo(827,630);c.lineTo(x,y)
    c.quadraticCurveTo(851,654,852,659)
    c.quadraticCurveTo(845,679,817,690);c.lineTo(800,677)
    c.closePath()
    c.clip()
    c.fillStyle=wash(c,834,652,840,670,['#311105','#572205','#893b04','#934608'])
    c.fillRect(795,620,66,72)
    const shade=c.createRadialGradient(x+1,y,4,x,y,15)
    shade.addColorStop(0,'#2c1002bb');shade.addColorStop(1,'#46190200')
    c.fillStyle=shade;c.fillRect(833,621,35,48)
    neckline(c)
    c.translate(799+dx,663+dy);c.rotate(turn*rad)
    c.translate(21,1);c.rotate(-.43);c.scale(1,.38)
    const beard=c.createRadialGradient(0,0,9,0,0,29)
    beard.addColorStop(0,'#1f0a02a8');beard.addColorStop(1,'#38110400')
    c.fillStyle=beard;c.fillRect(-29,-29,58,58)
    c.restore()
    c.save();c.clip(shirt);c.drawImage(art,805,653,56,44,805,653,56,44);c.restore()
  }
  // Keep the eye and lip paint at the resolution of the original faces.
  // Otherwise the eyelids look unnaturally sharp when the scene is enlarged.
  const sheet=document.createElement('canvas')
  sheet.width=32;sheet.height=48
  const ink=sheet.getContext('2d')
  function expression(c,x,y,draw){
    ink.clearRect(0,0,sheet.width,sheet.height)
    ink.save()
    ink.translate(-x,-y)
    draw(ink)
    ink.restore()
    c.drawImage(sheet,x,y)
  }
  // The eye leads a head turn. The iris travels inside its eyelids, with a
  // flatter upper lid when the designer is looking down at the page.
  function eye(c,x,y,angle,down,shut,lift){
    const glass=angle>0
    const aperture=(1-shut)*(1-.53*down+.1*lift)
    const base=1+down*.55
    c.save()
    c.translate(x,y)
    c.rotate(angle)
    paint(c,wash(c,0,-2.8,0,2.1,glass?['#843912','#b46625','#984415']:['#ee883b','#fca456','#eb8a40']),
      'M-4.1 .8 Q-4.5-3.1-.6-2.85 Q4.7-2.3 4.2 .04 Q.4 3.4-4.1 .8Z')
    const arch=base+1.1-aperture*6.6
    const lid=new Path2D()
    lid.moveTo(-3.9,base-.5)
    lid.quadraticCurveTo(-1.1,arch,4.2,base-1.1)
    if(aperture>.05){
      c.save()
      c.beginPath()
      c.moveTo(-3.9,base-.5)
      c.quadraticCurveTo(-1.1,arch,4.2,base-1.1)
      c.quadraticCurveTo(-.7,base+1.4,-3.9,base-.5)
      c.clip()
      c.fillStyle=wash(c,0,-2.2,0,1.3,glass?['#894318','#efbb7f']:['#a9592e','#fff1c6'])
      c.fillRect(-5,-4,10,7)
      const gazeX=-1.69+down*1.18,gazeY=-.18+down*1.85
      c.beginPath();c.arc(gazeX,gazeY,1.94,0,2*Math.PI)
      c.fillStyle='#331205';c.fill()
      c.beginPath();c.arc(gazeX-.55,gazeY-.6,.51,0,2*Math.PI)
      c.fillStyle='#fff4c9';c.fill()
      c.restore()
    }
    c.lineCap='round'
    c.lineWidth=glass?1.15:1.34
    c.strokeStyle=glass?'#351101':'#5b2206'
    c.stroke(lid)
    c.restore()
  }
  function reply(c,{open,round}){
    if(open<.01)return
    const drop=open*3.3,corner=807.7-round*open*3.8
    c.save()
    c.globalAlpha=Math.min(1,open*3.5)
    // The upper teeth stay under the moustache. Only the lower lip moves.
    paint(c,wash(c,795,651,807,654,['#ffa055','#ca5425','#923716']),
      `M795 647 Q802 650 ${corner} 649 Q800 ${655+drop*1.6} 794.7 ${650.8+drop*.71}Z`)
    paint(c,wash(c,799,647,799,652,['#451508','#601c0c','#af3d20']),
      `M795.2 646.3 Q801 649.4 ${corner} 648.9 Q800 ${650+drop*1.75} 795.2 ${647+drop*.89}Z`)
    paint(c,wash(c,795,646,804,649,['#fff3d4','#f8be78','#d77929']),
      `M795 645.8 Q801 648 ${corner-.25} 648.7 Q800 649.5 795.3 ${647.5-.75*round}Z`)
    c.restore()
  }
  function explain(c,{open,round}){
    if(open<.01)return
    const drop=open*3,corner=872.1-round*open*2.7
    c.save()
    c.globalAlpha=Math.min(1,open*3.1)
    paint(c,wash(c,865,696,872,695,['#ffc282','#ed5931','#e85c26','#ff884b']),
      `M865.3 694.5 L872.5 690.8 Q874.2 694 868.6 ${698.3+drop*.83} Q865 ${697+drop*.6} 865.3 694.5Z`)
    paint(c,wash(c,868,692,868,698,['#8d2a0b','#631608','#ad3214']),
      `M864.6 691 Q868 690.4 ${corner} 690 Q872.9 ${692.3+drop*.45} 866.2 ${694.35+drop}Z`)
    paint(c,wash(c,866,692,871,692,['#fff1c8','#f4ac6f','#d57434']),
      `M865.3 692.1 L${corner-.2} 691.2 Q870 693.4 865.7 ${693.8-.9*round}Z`)
    c.restore()
  }

  const answer=[[3.6,.15,.68,.85],[3.82,.17,.98,.12],[4.14,.135,.47,.68],[4.36,.16,.9,.18],[4.62,.23,.72,.44]]
  const proposal=[[7.26,.16,.74,.15],[7.49,.18,.91,.89],[7.82,.15,.56,.47],[8.04,.18,1,.04],[8.21,.09,.38,.7]]
  function man(c,t){
    const speech=phrase(t,answer)
    const down=key(t,[[0,0],[1.82,0],[1.98,1],[3,1],[3.15,0],[5.47,0],[5.65,1],[6.83,1],[7.04,0],[10,0]])
    const tilt=key(t,[[0,0],[.8,.4],[1.39,3.1],[1.96,2.6],[2.38,-5.7],[3.12,-4.8],
      [3.58,6.4],[3.87,4.9],[4.2,5.2],[4.45,1.6],[4.85,3.5],[5.67,1.8],
      [6.19,-5.4],[6.75,-5.1],[7.21,2.7],[7.87,2.6],[8.17,-2.8],[8.61,1.8],[9.6,.4],[10,0]])
    const flex=-.59*tilt
    // Keep his chin on the moving knuckle through the entire turn.
    const dx=7*(1-Math.cos(rad*flex))+46*Math.sin(rad*flex)
    const dy=46*(1-Math.cos(rad*flex))-7*Math.sin(rad*flex)
    listenerNeck(c,tilt,dx,dy)
    // Complete the hidden edge of his hair where her forehead overlaps it
    // at rest. The edge becomes visible only as she looks up.
    c.save()
    c.translate(799+dx,663+dy)
    c.rotate(tilt*rad)
    c.translate(-799,-663)
    c.clip(hairBack)
    c.drawImage(art,827,585,38,47,844,604,38,47)
    c.fillStyle=wash(c,860,620,860,651,['#1d0a0290','#1a0c036e','#361402af'])
    c.fillRect(844,604,38,47)
    c.restore()
    listener(c,tilt,dx,dy,c=>expression(c,790,612,face=>{
      eye(face,813.55,627.5,.35,down,blink(t,[1.88,3.075,6.92]),beat(t,3.55,.37))
      reply(face,speech)
    }))
    fist(c,flex)
  }

  const brow=new Path2D('M859 657 Q864 654 870.8 660 L871.5 662 Q866 660.6 859.7 662Z')
  function woman(c,t){
    const speech=phrase(t,proposal)
    const down=key(t,[[0,1],[2.85,1],[3.03,0],[4.53,0],[4.73,1],[6.46,1],[6.65,0],[8.33,0],[8.51,1],[10,1]])
    const look=key(t,[[0,0],[1.2,-2.1],[1.8,-1.6],[2.63,-3.1],[3,-2.5],[3.54,8.2],
      [3.96,7.7],[4.22,4.8],[4.52,6.6],[4.68,6.1],[5.15,-3],[5.67,-2.1],
      [6.33,-3.4],[6.64,-2.1],[7.09,9.9],[7.56,7.7],[7.84,8.9],[8.09,5.2],[8.39,7.3],
      [8.52,7.1],[9.04,-2.1],[9.53,-1.5],[10,0]])
    designerNeck(c,look)
    designer(c,look,0,0,c=>expression(c,855,654,face=>{
      const lift=beat(t,7.13,.44)+.55*beat(t,3.45,.52)
      if(lift>.005){
        face.save();face.clip(brow)
        face.fillStyle=wash(face,859,660,871,661,['#efa062','#ffbe7b','#e6894e'])
        face.fillRect(859,656,13,7)
        face.drawImage(art,858,655,14,7,858,655-1.25*lift,14,7)
        face.restore()
      }
      eye(face,865.4,667.5,-.05,down,blink(t,[2.94,4.63,6.55,8.41]),lift)
      explain(face,speech)
    }))
    c.save();c.clip(collar);c.drawImage(art,893,697,65,26,893,697,65,26);c.restore()
  }

  // Plot the nib's contact path first. The hand pivots around it, and
  // lifts off the page between strokes. The knitted cuff stays in front.
  const writing=[
    [0,800,816.8,0],[.31,797,817,-2],[.58,802,818,2],[.79,799,814,4],
    [1.01,805,816,1],[1.21,808,819,-2],[1.58,819,810,1],
    [1.88,814,809,3],[2.18,810,821,-3],[2.55,827,822,-1],[2.87,822,816,1],
    [3.27,812,811,7],[3.68,810,808,10],[4.56,811,810,9],[4.94,802,813,5],
    [5.18,796,818,-1],[5.43,800,820,-2],[5.65,799,816,1],
    [5.97,809,825,-5],[6.29,822,826,-6],[6.59,814,819,1],
    [7.03,809,810,7],[7.34,808,807,10],[7.79,815,804,13],[8.02,810,809,9],
    [8.36,807,807,10],[8.79,803,815,3],[8.97,801,818,-1],[9.26,805,821,-3],
    [9.58,816,813,2],[9.8,807,812,4],[10,800,816.8,0]
  ]
  const columns=[1,2,3].map(i=>writing.map(p=>[p[0],p[i]]))
  const cuff=new Path2D('M772 745 H875 V787 Q870 793 868 792 L868 795 Q858 795 861 809 Q862 819 867 826 L866 839 H772 Z')
  const paper=new Path2D('M799 792 L864 795 L836 844 L790 842 L803 819 L814 807 L806 797 L799 795 Z')
  const ruling=new Path2D(`M799 799.5 L802 799.5 Q805.5 799.5 803 803.5 L797.5 812
    M799 803 L803 803.5
    M795 834 L815 803 Q816 800 821 800 L846 801 Q850 801 847 805 L827.5 837
    Q826.5 840 823 839 L798 838 Q793 838 795 834 Z
    M814 805 L846 806 M825 803.5 H829 M809 819 L816 807 L841 808 L834 820Z
    M816 807 L834 820 M809 819 L841 808 M804 825 L806 822 L833 823 L831 826 Z
    M803 829 L827 830 M802 832 L821 833 M808 836 L813 836`)
  const paperTop=new Path2D('M799 792 L864 795 L856 808 H799 Z')
  const paperEdge=new Path2D('M857 805 L834.6 844')
  function sketch(c,t){
    const [x,y,a]=columns.map(points=>key(t,points))
    c.save()
    c.clip(cuff)
    c.save()
    paint(c,wash(c,859,790,858,829,['#efa95f','#c3712b','#64310f','#291002']),'M837 794 L866 798 L869 827 L848 822 L841 832 Z')
    c.fillStyle=wash(c,816,792,819,839,['#fff0d3','#ffe8c8','#fcdfbb'])
    c.strokeStyle='#7d3807';c.lineWidth=7;c.stroke(paperEdge)
    c.strokeStyle='#d89452';c.lineWidth=5;c.stroke(paperEdge)
    c.strokeStyle='#ffe2b4';c.lineWidth=3.3;c.stroke(paperEdge)
    c.fill(paper)
    c.fill(paperTop)
    c.lineJoin='round'
    c.strokeStyle='#b1865555';c.lineWidth=2.2;c.stroke(ruling)
    c.strokeStyle='#7a54338a';c.lineWidth=1.05;c.stroke(ruling)
    c.restore()
    c.strokeStyle='#684229';c.lineCap='round';c.lineJoin='round';c.lineWidth=1.15
    for(const [i,n] of [[4,2],[8,1],[15,1],[18,1],[27,2]]){
      const fade=Math.min(10,writing[i+n][0]+.83)
      if(t<writing[i][0]||t>=fade)continue
      c.globalAlpha=.85*Math.min(1,(fade-t)/.83)
      c.beginPath();c.moveTo(writing[i][1],writing[i][2])
      for(let j=i+1;j<=i+n;j++){
        if(t<writing[j][0]){c.lineTo(x,y);break}
        c.lineTo(writing[j][1],writing[j][2])
      }
      c.stroke()
    }
    c.globalAlpha=1
    // Soft contact shadow falls on the paper, and stays behind the pen
    // when the designer lifts her wrist to reply.
    c.save()
    c.translate(x+28,Math.max(816,y)+.7)
    c.scale(1,.24)
    const shadow=c.createRadialGradient(0,0,2,0,0,36)
    shadow.addColorStop(0,'#541d0490')
    shadow.addColorStop(.66,'#6323023b')
    shadow.addColorStop(1,'#48190000')
    c.globalAlpha=Math.min(1,1+(y-816)*.049)
    c.fillStyle=shadow
    c.fillRect(-36,-36,72,72)
    c.restore()
    c.save()
    c.translate(x,y)
    c.rotate(a*rad)
    c.translate(-800,-816.8)
    // The wrist slides in and out of the sleeve when she reaches.
    paint(c,wash(c,854,798,854,824,['#ffd499','#ed8d40','#b95617','#86410c']),'M854 799 L890 798 V833 L858 821Z')
    c.restore()
    writingHand(c,a,x-800,y-816.8)
    c.restore()
  }
  return function(c,t){
    man(c,t)
    woman(c,t)
    sketch(c,t)
  }
}

// The designer selects a layout, opens the preview and takes feedback from the table.
function createWest({part,key,beat,phrase,blink,restore,backdrop}){
  // Continue the window jamb and whiteboard behind the moving silhouettes.
  function board(c){
    const g=c.createLinearGradient(323,445,377,430)
    g.addColorStop(0,'#ffd3a6');g.addColorStop(1,'#ffd2a8')
    c.fillStyle=g;c.fillRect(270,390,117,78)
    c.fillStyle='#ffdfbf';c.strokeStyle='#81583d';c.lineWidth=1.25
    c.beginPath();c.moveTo(331,390);c.lineTo(331,418);c.quadraticCurveTo(331,425,338,425)
    c.lineTo(368,427);c.quadraticCurveTo(374.5,427,374.5,420);c.lineTo(374.5,390)
    c.shadowColor='#a96837';c.shadowBlur=2;c.shadowOffsetY=1;c.fill();c.stroke()
    c.shadowColor='transparent';c.strokeStyle='#dca87f';c.lineWidth=.85
    c.stroke(new Path2D('M338 414.5 L344 414.8 Q345 414.9 345 416 L345 420 Q345 421.5 344 421.4 L338 421 Q337 421 337 419.5 L337 416 Q337 414.5 338 414.5Z'))
    c.beginPath();c.moveTo(348,416);c.lineTo(367,417);c.moveTo(348,420);c.lineTo(360,420.5);c.stroke()
  }
  // Soft masks under each jaw blend the moving head into the fixed nape.
  function head(left,top,seam,d,x,y,fill,detail){
    const pose=part(d,x,y,fill),piece=document.createElement('canvas')
    piece.width=piece.height=132
    const a=piece.getContext('2d')
    a.scale(2,2);a.translate(-left,-top);pose(a,0,0,0,detail)
    a.globalCompositeOperation='destination-out'
    a.filter='blur(3.2px)';a.fill(new Path2D(seam))
    return (c,angle,dx,dy,face)=>{
      c.save();c.translate(x+dx,y+dy);c.rotate(angle*Math.PI/180);c.translate(-x,-y)
      c.drawImage(piece,left,top,66,66);face(c);c.restore()
    }
  }
  // The chin rests in the crook of the thumb. Keep that contact still.
  const elder=head(207,386,'M216 426 L223 421.8 Q231 421 244 433.2 L247 442 L217 440Z',
    `M220 424.3 Q216 424 215.2 421 L216 416 Q213 411 216.8 407 L220.5 400.5
    Q224 390.5 235.5 391.3 L252 391.8 Q257.2 393.3 255.8 397.4 L252.1 397.8
    Q255.4 400 256.3 403.7 Q257.4 407.6 258.6 409.1 Q261.7 411.6 260.5 413
    Q259.3 416.5 262.6 419.5 Q264 421.8 259.2 422.3 L258.8 424.1
    Q259.6 425.5 258.5 426.6 Q258.9 428 258.4 430.4 Q261.1 433.3 257.1 435.2
    Q256 441.9 251.9 438.4 Q250 434.8 248.2 435.4 Q244.6 438.4 242.6 435.6
    Q231.4 426.2 220 424.3Z`,253.6,438,c=>{
    c.fillStyle='#ffdb76';c.fillRect(210,385,40,47)
    c.fillStyle='#713707';c.fillRect(249,385,7,48)
    c.fillStyle='#ffcfad';c.fillRect(256,385,13,48)
  })
  const designer=head(268,404,'M297 444 L300 438 Q307 445 312 446 L308 453 L296 454Z',
    `M278.8 462.3 Q272.6 456 280.6 449 Q273.8 441.2 280 433 Q283 429 288.3 429.4
    Q288 417 299 412.8 Q306.8 409.1 317.6 414.1 Q321.7 417.1 317 416.7
    Q319.6 419 320.9 423.9 Q323.4 424.6 322.2 426.6 Q322.1 428.6 323 430.8
    Q327.9 435.2 323.4 436 Q322.9 437 323.9 438.7 Q322.6 439.6 323 441
    Q325.3 446.8 318.8 446.1 Q312.4 445.3 309.9 448 Q303.7 446.9 300 441.5
    Q289 441 289.7 433 Q285.7 433.4 290.7 441 Q296 447 288.8 449.5
    Q281.1 452.2 278.8 462.3Z`,303,442,c=>{
    c.fillStyle='#ffd2aa';c.fillRect(272,412,60,54)
    c.fillStyle='#ffe2c3';c.strokeStyle='#8f5a32';c.lineWidth=1.3
    c.beginPath();c.moveTo(275,437);c.lineTo(311,439);c.quadraticCurveTo(317,439,317,432)
    c.lineTo(317.5,401);c.lineTo(275,401);c.fill();c.stroke()
    c.fillStyle='#ffd5ab';c.fillRect(280,451,16,12)
  },c=>{
    // The tie turns with her head and hides the light at the hair part.
    c.fillStyle='#1f1006';c.fill(new Path2D('M286.2 431.5 Q290 428.6 292 435 Q293 439 297 440.4 L293 444 Q286.4 438 286.2 431.5Z'))
    c.strokeStyle='#754420';c.lineWidth=.85
    c.stroke(new Path2D('M288.3 430.9 Q287 436 292.8 441.7'))
  })
  const colleague=head(426,387,'M454 442 Q461 427 469 428 L472 435 466 445Z',
    `M443.5 409 Q439 405 443.6 401 Q445 398 451 398 L458 397.3 463.8 398.2
    Q469.7 397.6 474.6 404 L478.4 408 Q482.6 425 469.9 432 Q464.1 432 459.1 435.3
    Q455.7 440.7 450.3 441.2 Q439.3 446.9 441 437.3 Q442.3 434.5 440.7 433.7
    L440.4 431 Q439.2 430 439.2 428 Q436.5 427 439.1 424.7 Q442 422.9 441.6 420.7
    L441 417.2 Q438.9 416.8 441 415Z`,462,433,c=>{
    const g=c.createLinearGradient(436,404,480,404)
    g.addColorStop(0,'#ffd6a4');g.addColorStop(.17,'#ffda9d');g.addColorStop(.19,'#ffb03b')
    g.addColorStop(.62,'#ffc554');g.addColorStop(.68,'#b1520c');g.addColorStop(.73,'#ffd97e');g.addColorStop(1,'#bc6b16')
    c.fillStyle=g;c.fillRect(434,391,54,56)
  })

  // The sleeve rolls around the elbow. The wrist follows its own arc into contact.
  const sleeve=part('M318.6 450.8 Q331 453.2 339.3 448.9 L344.4 446.6 Q351.4 448 350 458 Q347.3 462.6 323 466.9 Q319.6 458.5 318.6 450.8Z',322,458)
  const forearm=part('M338.8 449.8 L346.1 443.4 359.9 429.2 362.4 427.9 365 431.3 355.4 446.2 Q355.4 449.4 351.6 452.4 L348.6 459.2 Q341.4 464.7 338.8 449.8Z',345,455)
  const hand=part('M358.2 431.1 L362.3 426.7 Q363 421.2 369.1 419.4 L377.6 412.6 Q379.8 411.2 378.4 413.9 L371.4 420.2 375.7 421 Q378 422.4 376.2 424.2 Q376 427.9 371.8 429.4 L366.7 430.4 362.5 433.7Z M371.4 427.9 Q372.4 427.9 374.1 425.6 Q373.1 424.1 371.4 427.9Z',361.7,430.5)
  // Restore the cast shadow as well as the arm, so it leaves no trace on the screen.
  part('M321 449 Q332 449 338 445 L345 433 325 432 325 410 382 410 382 418 377 434 366 437 353 456 Q349 466 328 467 L322 467Z',0,0,board)
  part('M317.5 451 Q327 450 328.5 458.5 Q329 465 323 467 L319 461Z',0,0,c=>{
    const g=c.createLinearGradient(318,451,324,466)
    g.addColorStop(0,'#fff0c8');g.addColorStop(.56,'#ecae71');g.addColorStop(1,'#b55827')
    c.fillStyle=g;c.fillRect(316,449,14,20)
  })
  // The jacket and shoulder occlude the bottom of the hair throughout each turn.
  const collars=document.createElement('canvas')
  collars.width=121;collars.height=58
  const fabric=collars.getContext('2d')
  fabric.translate(-207,-417)
  restore(fabric,208,418,47,33,'M211 431 Q217 422.5 222 424 Q236 426.5 243 439 L244 447 H212Z',.58)
  restore(fabric,272,439,43,35,'M277.7 467 Q279 452.2 296.5 446 L304 453 308 469 H278Z',.65)
  restore(fabric,304,445,24,29,'M311 451.2 L318.5 450.9 324.6 466.2 316 467Z',1.14)

  // Extend the necks beneath the moving jawlines.
  backdrop(c=>{
    restore(c,317,385,75,38,'M322 390 H386 V406 L370 410 L349 412 L327 413 Z',1.4)
    function skin(d,x,y,w,colors){
      const g=c.createLinearGradient(x,y,x+w,y)
      colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v))
      c.fillStyle=g;c.fill(new Path2D(d))
    }
    skin('M248.5 389.5 H257 V403 H248.5Z',248.5,395,8.5,['#482502','#753a03','#622e04','#ffd4a7'])
    restore(c,210,407,58,43,'M222 417 L240 415 250 428 258 434 263 445 217 445Z',1.25)
    restore(c,211,415,22,17,'M219 419 H228 V427 L217.5 426Z',.8)
    restore(c,283,425,42,38,'M294 431 L309 433 313 443 311 454 304 457 288 448Z',1.2)
    restore(c,445,413,37,43,'M452 440 L458 423 468 421 471 435 473 445 460 452 454 447Z',1.1)
    restore(c,301,441,30,31,'M308 448 L319 449.4 325 453 324 466 314 465Z',.85)
  })

  // Complete the hidden hair under the shoulder. The lowest strands bend
  // towards the shoulder as the crown lifts, staying behind the jacket.
  const hair=document.createElement('canvas')
  hair.width=32;hair.height=44
  const tail=hair.getContext('2d')
  tail.translate(-272,-425)
  const shade=tail.createLinearGradient(277,440,301,441)
  shade.addColorStop(0,'#321905');shade.addColorStop(.48,'#0d0602');shade.addColorStop(.82,'#291103')
  shade.addColorStop(1,'#8e4308')
  function ponytail(c,turn){
    const [x,y]=offset(-14,-9,turn),[tip,lift]=offset(-24,20,turn)
    tail.clearRect(272,425,32,44)
    tail.fillStyle=shade;tail.beginPath();tail.moveTo(284+x,432+y)
    tail.quadraticCurveTo(297+x,425+y,299+x,436+y)
    tail.quadraticCurveTo(300+x,443+y,296.5,448)
    tail.quadraticCurveTo(282,468,279,463)
    tail.quadraticCurveTo(278+tip,462+lift,278+tip,457+lift)
    tail.quadraticCurveTo(281+x,448+y,284+x,432+y)
    tail.fill();c.drawImage(hair,272,425)
  }

  // Eyes move before the heads do. Keep the glasses in shadow.
  const mentor={eye:[255.7,413.8,.78],mouth:[256.6,425.2,1.02],lid:'#bb673a',lip:'#ab6034',rim:'#511e09',dim:.44}
  const presenter={eye:[320.1,428.9,.95],mouth:[321.8,438.8,.9],lid:'#ef9957',lip:'#bd5227',rim:'#662610',dim:.83}
  const partner={eye:[445.9,421.2,-1.18],mouth:[443.6,431.8,-1.43],lid:'#753914',lip:'#8b400e',rim:'#321505',dim:.64}
  function expression(c,who,focus,shut,{open,round}){
    const [ex,ey,size]=who.eye
    c.save();c.translate(ex,ey);c.scale(size,Math.abs(size));c.globalAlpha=who.dim
    const lid=1.84*shut-.3+.22*focus
    if(shut>.01){
      c.fillStyle=who.lid;c.globalAlpha=shut*who.dim
      c.beginPath();c.ellipse(0,0,2.28,1.32,0,0,Math.PI*2);c.fill()
    }
    // Clip the iris at the upper and lower lid as the eye closes.
    c.beginPath();c.moveTo(-2.08,.14);c.quadraticCurveTo(-.55,lid-1.42*(1-shut),1.85,.12)
    c.quadraticCurveTo(.29,1.74,-2.08,.14)
    if(shut<.96){
      c.save();c.clip()
      const shade=c.createLinearGradient(-2,0,2,0)
      shade.addColorStop(0,'#ffb46400');shade.addColorStop(.33,'#ffcf98')
      shade.addColorStop(.7,'#ffcb91');shade.addColorStop(1,'#ffae6700')
      c.fillStyle=shade;c.globalAlpha=who.dim*.54;c.fillRect(-2,-1,4,2)
      const x=.55-Math.abs(focus)*.33,y=focus*.49
      c.globalAlpha=who.dim*.85;c.fillStyle='#301407';c.beginPath();c.arc(x,y,1.04,0,Math.PI*2);c.fill()
      c.fillStyle='#ffe0b0';c.beginPath();c.arc(x+.31,y-.16,.24,0,Math.PI*2);c.fill()
      c.restore()
    }
    c.globalAlpha=who.dim*.69;c.strokeStyle=who.rim;c.lineWidth=.63
    c.beginPath();c.moveTo(-2.27,-.1);c.quadraticCurveTo(-.41,lid-1.24*(1-shut),1.85,.1);c.stroke()
    c.restore()
    const [x,y,width]=who.mouth
    // The upper lip is anchored under the nose. On rounded vowels, move the
    // corners in and hide the teeth. The partner starts from a broad smile.
    const smile=who===partner, depth=open*(smile?1.2:1.56),oo=round*open
    const near=-2.35+oo*2.22,far=1.48+.31*oo,bottom=depth+(smile?.65:.24)
    c.save();c.translate(x,y);c.scale(width,1)
    c.globalAlpha=(who===mentor?.26:.48)+.36*open
    c.fillStyle=who.lip;c.beginPath();c.moveTo(near,-.2)
    c.quadraticCurveTo(-.5,bottom+.82,far,bottom+.08)
    c.quadraticCurveTo(far+.5,bottom-.24,far,-.24);c.fill()
    c.globalAlpha=Math.min(.86,.64+open*.28)
    c.fillStyle=smile?'#391400':'#6d260f';c.beginPath();c.moveTo(near,-.28)
    c.quadraticCurveTo(.3,-.18,far,-.31)
    c.bezierCurveTo(far+.24,bottom+.32,near+.66,bottom+.25,near,-.28);c.fill()
    c.globalAlpha=(1-oo)*(smile?.84:who===mentor?.27*open:.69*open)
    c.fillStyle=smile?'#ffd180':'#ffdba2';c.beginPath();c.moveTo(near+.43,-.14)
    c.quadraticCurveTo(.34,.08,far-.13,-.17)
    c.quadraticCurveTo(far-.1,smile?1.1:.7,near+.43,-.14);c.fill()
    c.restore()
  }
  const preview=new Path2D('M394 374 Q394 369 399 369.7 L424 372 Q428 372 428 376 L428 398 Q428 402 424 402 L398 400 Q394 400 394 396Z')
  const row=new Path2D('M335 399 Q335 394 339 394 L366 396 Q371 396 371 401 L371 407 Q371 411 367 411 L339 409 Q335 409 335 405Z')
  function screens(c,t){
    const selection=key(t,[[2.27,0],[2.46,1],[3.57,1],[3.84,0],[6.68,0],[6.85,1],[7.54,1],[7.99,0]])
    c.save()
    if(selection){
      c.globalAlpha=selection;c.fillStyle='rgba(255,176,49,.35)';c.fill(row)
      c.strokeStyle='#ee8718';c.lineWidth=1.5;c.stroke(row)
    }
    const play=key(t,[[3.81,0],[4.02,1],[6.56,1],[6.9,0]])
    if(play){
      c.save();c.globalAlpha=play;c.clip(preview)
      const sky=c.createLinearGradient(0,369,0,403)
      sky.addColorStop(0,'#8c79e9');sky.addColorStop(.62,'#ffb288');sky.addColorStop(1,'#ffeaa6')
      c.fillStyle=sky;c.fillRect(393,369,36,35)
      const u=(t-3.81)/3.1
      c.beginPath();c.arc(403+12*u,392-12*Math.sin(u*Math.PI),4.4,0,Math.PI*2);c.fillStyle='#ffe878';c.fill()
      c.fillStyle='#8074d7';c.beginPath();c.moveTo(393,397);c.lineTo(405-4*u,384);c.lineTo(422,402);c.lineTo(393,402);c.fill()
      c.fillStyle='#94b840';c.beginPath();c.moveTo(395,401);c.lineTo(418+6*u,383);c.lineTo(430,393);c.lineTo(430,403);c.fill()
      c.strokeStyle='white';c.lineWidth=1.25;c.beginPath();c.moveTo(397,397);c.lineTo(397+29*u,397+2*u);c.stroke()
      c.restore()
    }
    for(const [at,px,py] of [[2.28,365,398],[3.82,394,431],[6.69,364,398]]){
      const u=(t-at)/.52
      if(u<0||u>1)continue
      c.globalAlpha=1-u;c.beginPath();c.arc(px,py,2+14*u,0,Math.PI*2)
      c.strokeStyle='#fffbea';c.lineWidth=2.2;c.stroke()
    }
    c.restore()
  }
  function offset(x,y,angle){
    const r=angle*Math.PI/180
    return [x*(Math.cos(r)-1)-y*Math.sin(r),x*Math.sin(r)+y*(Math.cos(r)-1)]
  }
  return function(c,t){
    const raise=key(t,[[0,0],[1.61,0],[2.08,.77],[2.28,1],[2.5,.92],[2.8,.94],[3.61,0],[5.98,0],[6.37,.81],[6.55,.76],[6.69,1],[7.07,.91],[7.38,.95],[7.98,0]])
    const reach=key(t,[[0,0],[2.89,0],[3.53,.81],[3.66,.77],[3.82,1],[4.12,.85],[4.49,.89],[5.06,0],[7.99,0],[8.46,.36],[9.2,0]])
    const a=5*reach-21*raise+3*beat(t,1.31,.43)+4*beat(t,5.51,.59)
    const b=31*reach-11*raise+5*beat(t,1.39,.42)+8*beat(t,5.6,.47)
    const d=17*reach-16*raise-5*beat(t,3.38,.42)+8*beat(t,5.68,.64)
    const [ex,ey]=offset(23,-3,a),[wx,wy]=offset(16.7,-24.5,b)
    screens(c,t)
    sleeve(c,a);forearm(c,b,ex,ey);hand(c,d,ex+wx,ey+wy)
    // The question. He looks past her to the selected row, follows the
    // preview upward, then brings his attention back to the conversation.
    const first=phrase(t,[
      [.35,.16,.63,.1],[.58,.14,.4,.35],[.96,.25,.87,.82],
      [8.52,.17,.5,.75],[8.83,.21,.89,.1],[9.35,.17,.64,.26],[9.61,.14,.41,.69]])
    const watch=key(t,[[0,0],[.54,2.7],[1.11,-2.8],[1.59,1.4],[2.23,-4.75],[2.61,-4.5],
      [3.64,1.6],[4.32,-5.7],[4.79,-4.5],[5.36,2.1],[5.93,.7],[6.88,-3.5],[7.35,-3.1],
      [7.85,1.7],[8.39,-1.7],[8.9,3.7],[9.23,1.1],[9.54,2.9],[10,0]])+4*beat(t,2.91,.29)
    const look=key(t,[[0,0],[1.55,0],[1.77,-.7],[2.84,-.7],[3.14,.36],[3.81,.36],
      [4.03,-.94],[4.56,-.92],[4.79,.12],[6.16,.11],[6.44,-.64],[7.32,-.64],[7.56,0],[10,0]])
    elder(c,watch,0,0,c=>expression(c,mentor,look,blink(t,[1.52,4.76,7.61]),first))

    // The pitch. Her gaze leads the arm into each point. She checks his
    // reaction, nods once at the suggestion and returns to the layout.
    const pitch=phrase(t,[
      [1.71,.19,.59,.63],[1.96,.13,.43,.28],[2.3,.24,.89,.16],[2.56,.11,.29,.48],
      [3.08,.17,.66,.5],[3.34,.14,.39,.69],[3.76,.23,.9,.09],[4.12,.14,.54,.48],
      [6.36,.19,.76,.14],[6.68,.17,.61,.8],[7.16,.22,.85,.25],[7.56,.16,.47,.12]])
    const turn=key(t,[[0,0],[.46,-1.8],[.98,3.7],[1.32,1.3],[1.87,-7.2],[2.23,-10.5],
      [2.67,-7.4],[2.94,-8.2],[3.56,3.9],[3.83,4.3],[4.29,-6.8],[4.61,-5.6],
      [4.97,.3],[5.18,6.1],[5.42,-.8],[5.87,1.2],[6.42,-9],[6.73,-7.6],[7.14,-9.6],
      [7.65,-1.3],[8.21,.8],[8.93,3.7],[9.31,-.8],[10,0]])
    const aim=key(t,[[0,0],[1.36,0],[1.53,-.91],[2.96,-.91],[3.19,.34],[3.73,.34],[3.91,-.83],
      [4.43,-.83],[4.62,.02],[5.88,.02],[6.06,-.95],[7.26,-.95],[7.44,0],[10,0]])
    ponytail(c,turn)
    designer(c,turn,0,0,c=>expression(c,presenter,aim,blink(t,[1.37,4.55,5.96,8.31]),pitch))
    c.drawImage(collars,207,417)

    // He tracks the fingertip down, looks up at the playing demo, then leans
    // forward to answer. His second nod follows the change she makes.
    const reply=phrase(t,[
      [4.62,.16,.6,.36],[4.89,.18,.77,.13],[5.26,.15,.55,.88],[5.61,.23,.94,.13],
      [8.09,.17,.6,.18]])
    const orient=key(t,[[0,0],[.69,-1.1],[1.26,.75],[1.69,.2],[2.34,5.6],[2.71,4.1],
      [3.14,-.3],[3.72,-5.4],[3.88,-4.9],[4.23,8.1],[4.43,7.6],[4.81,-2.2],[5.06,.5],
      [5.65,-3.7],[6.13,-1],[6.64,5.4],[6.95,4.4],[7.43,-1.1],[8.43,.5],[9.24,-1.7],[10,0]])
      -4.7*beat(t,1.06,.32)-5*beat(t,2.8,.26)-6.2*beat(t,7.84,.33)-2.9*beat(t,8.19,.22)
    const follow=key(t,[[0,0],[1.63,0],[1.88,-.75],[2.66,-.75],[3.44,.55],[3.83,.6],[4.03,-.96],
      [4.36,-.96],[4.54,.1],[6.02,.1],[6.34,-.78],[7.02,-.78],[7.27,.28],[8.14,.28],[8.43,0],[10,0]])
    const lean=key(t,[[0,0],[4.37,0],[4.96,-1.46],[5.63,-1.18],[6.22,0],[10,0]])
    colleague(c,orient,lean,0,c=>expression(c,partner,follow,blink(t,[1.09,3.94,6.12,7.85]),reply))
  }
}

// The phone demo. Angles and contacts are in the original 1254 px artwork.
function createEast(rig){
  const {part,key,beat,phrase,blink,art,restore}=rig
  // Feather the painted silhouettes once. The joints keep the source's soft
  // lighting where the lower lip overlaps the face and the beard meets the neck.
  function portrait(d,x,y,left,top,w,h,feather,fill){
    part(d,x,y,fill)
    const tile=document.createElement('canvas')
    tile.width=w;tile.height=h
    const ink=tile.getContext('2d')
    ink.translate(-left,-top);restore(ink,left,top,w,h,d,feather)
    return (c,degrees=0,dx=0,dy=0,details)=>{
      c.save();c.translate(x+dx,y+dy);c.rotate(degrees*Math.PI/180);c.translate(-x,-y)
      c.drawImage(tile,left,top)
      if(details)details(c)
      c.restore()
    }
  }
  const designer=portrait('M838 389 Q831 386 831 381 Q829 373 830 367 C830 353 846 346 860 353 Q869 357 869 362 L865 358 Q869 362 870 368 Q871 369 869 372 Q870 378 873 380 Q873 382 870 382 Q870 385 867 387 L866.5 389.5 Q860 394 838 389Z',844,381,826,346,51,50,.69)
  const tail=portrait('M831.5 370 Q820 372 817 383 Q816 388 818.5 393 C818 398 810 400 817 412 C820 402 838 399 834 388 Q827 378 831.5 376Z',830,373,811,366,29,50,.59)
  const founder=portrait('M884 370 Q878 367 875 363 C863 351 873 335 883 334 Q890 330 894 332 Q902 331 901.5 340 Q905 342 907 348 Q911 348 910 355 Q913 358 913 361 L912 367 Q912 371 911 374 Q894 379 884 370Z',887,367,865,327,52,54,.68,
    c=>c.drawImage(art,916,329,10,49,864,329,54,49))
  const investor=portrait('M1053 374 C1061 364 1057 348 1049 344 Q1043 336 1037 337 Q1032 335 1027 337 Q1019 336 1014 342 Q1012 344 1016 347 L1013 357 Q1010 357 1013 361 Q1013 365 1010 369 Q1013 371 1015 375 L1016 380 Q1024 384 1038 381 Q1043 373 1046 373 Q1049 375.5 1053 374Z',1037,373,1006,332,56,56,.84)
  // The sleeve stays below the balcony rail. Its free end travels with the wrist.
  const hand=part('M900.9 420 Q904 417 908 411 Q909 409 912 408 L921 403.5 Q925 403 924 405 L916 411 Q922 413 938 409 Q941 408 939 412 Q930 421 912 425 L905 430Z',904,424)
  const phone=part('M932 432 L943 417 L949 408 Q947 406 948 401 Q944 398 947 394 Q944 390 949 386 L950.5 372 Q951 367 955 368 L970 368 Q974 369 973 375 L972.5 381 Q978 385 974 390 Q980 391 974 396 Q978 399 973 400.5 Q977 403 971 406 Q970 411 962 410 L964 420 L956 432Z',942,431)
  // Reconstruct the surfaces behind both forearms, including the hidden shirt.
  rig.backdrop(c=>{
    c.clip(new Path2D('M940 365 H980 V413 L965 421 L960 432 H887 L898 411 L900 395 L926 391 L940 401Z'))
    c.drawImage(art,980,363,16,50,925,363,56,50)
    c.drawImage(art,969,411,10,11,931,412,42,21)
    const jacket=c.createLinearGradient(922,390,920,432)
    jacket.addColorStop(0,'#493d37');jacket.addColorStop(.51,'#231e1a');jacket.addColorStop(1,'#0e0a09')
    c.fillStyle=jacket;c.fill(new Path2D('M883 391 L929 390 Q936 404 939 414 Q942 421 949 433 H882Z'))
    c.drawImage(art,888,390,50,11,888,390,50,11)
    c.drawImage(art,926,398,16,6,926,398,16,6)
    const shirt=c.createLinearGradient(916,399,916,432)
    shirt.addColorStop(0,'#e1c0ac');shirt.addColorStop(.23,'#edcfb8');shirt.addColorStop(1,'#a8836c')
    c.fillStyle=shirt;c.fill(new Path2D('M902.4 400 L915 400 Q921 412 922 432 L915 432 Q913 416 902.4 400Z'))
    c.fillStyle='#1f1815';c.fill(new Path2D('M928 400 L932 418 L934 411 L936 419 L933 430 L929 430Z'))
  })
  rig.backdrop(c=>{
    // Continue the necks up behind each ear. Keep the original lapels and the
    // listener's supporting hand in front, with a solid shadow behind his thumb.
    const neck=c.createLinearGradient(882,381,905,373)
    neck.addColorStop(0,'#964e19');neck.addColorStop(.47,'#5d2808');neck.addColorStop(1,'#270e01')
    c.fillStyle=neck;c.fill(new Path2D('M881 361 L900 356 Q902 374 906 385 Q904 392 891 385 L883 375 Q885 368 881 361Z'))
    restore(c,875,368,42,28,'M881 375 Q895 386 903 378 L909 381 L910 396 H876Z',1.55)
    const warm=c.createLinearGradient(839,390,856,399)
    warm.addColorStop(0,'#af4d1c');warm.addColorStop(.5,'#d6682a');warm.addColorStop(1,'#ed984a')
    c.fillStyle=warm;c.fill(new Path2D('M837 377 Q841 384 836 393 L851 403 Q852 396 859 392 L854 380Z'))
    restore(c,830,381,32,28,'M833 389 Q846 393 856 393 L857 404 H830Z',1.25)
    const shoulder=c.createLinearGradient(857,393,865,396)
    shoulder.addColorStop(0,'#ffd392');shoulder.addColorStop(.42,'#edb470')
    shoulder.addColorStop(.57,'#422a1b');shoulder.addColorStop(.85,'#1b140f')
    c.fillStyle=shoulder;c.fill(new Path2D('M857 390 Q862 388 869 391 L868 396 Q863 396 856 399Z'))
    const nape=c.createLinearGradient(1045,367,1032,390)
    nape.addColorStop(0,'#5b2708');nape.addColorStop(.32,'#bc611e')
    nape.addColorStop(.68,'#b05918');nape.addColorStop(1,'#6b2b0a')
    c.fillStyle=nape
    c.fill(new Path2D('M1021 375 Q1024 384 1022 393 L1034 393 Q1045 381 1051 373 Q1047 369 1048 361 L1029 363Z'))
    restore(c,1021,363,40,37,'M1028 386 Q1039 384 1036 369 L1043 365 L1049 369 L1056 380 L1056 399 L1029 399Z',1.55)
    const lapel=c.createLinearGradient(1022,388,1029,392)
    lapel.addColorStop(0,'#713009');lapel.addColorStop(.51,'#7a3d0f');lapel.addColorStop(1,'#160d08')
    c.fillStyle=lapel;c.fill(new Path2D('M1022 385 Q1026 386 1031 389 L1025 396 L1020 399Z'))
    restore(c,1009,376,25,27,'M1010 381 L1017 384 Q1026 381 1024 388 Q1024 391 1020 397 L1009 402Z',.65)
    const thumb=c.createRadialGradient(1019.7,386.8,.7,1019.7,386.8,4.2)
    thumb.addColorStop(0,'#b6551c');thumb.addColorStop(.5,'#c1652adc');thumb.addColorStop(1,'#db6e2d00')
    c.fillStyle=thumb;c.fillRect(1015,382,10,10)
  })
  // Soft contact follows the moving jaw instead of remaining on the collar.
  function shade(c,x,y,w,h,angle,alpha){
    c.save();c.translate(x,y);c.rotate(angle);c.scale(w,h)
    const g=c.createRadialGradient(0,0,.1,0,0,1)
    g.addColorStop(0,'#2e0c00');g.addColorStop(1,'#2e0c0000')
    c.globalAlpha=alpha;c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
  }
  const screen=new Path2D('M952 374 Q952 370 954 370 H956 L957 371.5 H966 L967 370 H970 Q972 370 971.5 374 L969 405 Q969 407 967 407 H952 Q949.5 407 950 404Z')
  // Mouth corners, jaw hinges and eyes use the same local coordinates as each head.
  const presenterFace={
    jaw:portrait('M888 369 Q897 370 903 367.4 Q908 369.5 912 366.8 Q916 375 914 377 Q911 382 896 378 Q889 377 888 369Z',886,366,883,362,36,22,.8,
      c=>c.drawImage(art,916,366,10,14,887,366,30,14)),
    swing:4.9,lips:[907.1,367.8,-.25,4.2,'#381206'],
    eyes:[[900.7,356.3,-.24,2.9],[908.6,353.8,-.25,1.35]],skin:'#8e481b'
  }
  const designerFace={
    jaw:portrait('M850 386 Q860 386 864.5 386 Q866 387 868.5 385.6 Q866.8 387 867.5 390 Q869.8 395 860 394 Q851 393 850 386Z',848,382,845,382,28,17,.75),
    swing:4.65,lips:[866.9,384.8,.17,2.85,'#813117'],
    eyes:[[865.5,372.9,.05,2.66]],skin:'#eda66b'
  }
  const listenerFace={
    jaw:portrait('M1015.5 376.5 Q1019 378 1022 374 Q1028 374 1037 370 Q1037 381 1031 383.5 Q1024 386 1019 385 Q1015 382 1015.5 376.5Z',1037,368,1011,366,31,24,.82),
    swing:-4.3,
    eyes:[[1018.6,362.1,.08,2.52]],skin:'#b46c3d'
  }
  function speak(c,{jaw,swing,lips},{open,round}){
    // Swing the painted chin and lower lip together. Keep the top teeth in place.
    jaw(c,open*swing,.05*open*swing)
    // The listener's open smile and moustache already define his lips.
    if(open<.01||!lips)return
    const [mx,my,angle,width,shade]=lips
    c.save();c.translate(mx,my);c.rotate(angle)
    const w=width*(1-.39*open*round),depth=.35+open*(2.02+round*.43)
    c.translate(0,depth*.44);c.scale(w,depth*.7)
    const inner=c.createRadialGradient(0,0,.25,0,0,1.2)
    inner.addColorStop(0,shade);inner.addColorStop(1,shade+'00')
    c.globalAlpha=.85*Math.min(1,open*2.3);c.fillStyle=inner
    c.fillRect(-1.2,-1.2,2.4,2.4);c.restore()
  }
  function eyes(c,face,lid,focus){
    // Glance toward the device before leaning in. The upper lid tracks the iris.
    for(const [x,y,angle,w] of face.eyes){
      c.save();c.translate(x,y);c.rotate(angle)
      const gaze=face===listenerFace?-1:1,depth=Math.min(1,w*.52)
      c.globalAlpha=.54*lid;c.fillStyle=face.skin
      c.beginPath();c.ellipse(0,0,w+.3,1.69*depth,0,0,Math.PI*2);c.fill()
      const top=depth*(-1.92+focus*.68+(3.2-focus*.68)*lid)
      c.beginPath();c.moveTo(-w,0);c.quadraticCurveTo(0,top,w,0)
      c.save();c.quadraticCurveTo(0,depth*1.28,-w,0);c.clip()
      c.globalAlpha=face===listenerFace?.22:.39;c.fillStyle='#ffe0b9'
      c.fillRect(-w,-2,2*w,4)
      c.globalAlpha=.72;c.fillStyle='#3b1a0b'
      c.beginPath();c.arc(gaze*w*(.41-.19*focus),-.27+.89*focus,1.36*depth,0,2*Math.PI);c.fill()
      c.restore()
      c.globalAlpha=.49;c.strokeStyle='#481c09';c.lineWidth=.59
      c.beginPath();c.moveTo(-w,0);c.quadraticCurveTo(0,top,w,0);c.stroke()
      c.restore()
    }
  }
  function display(c,t){
    if(t<3.42||t>9.6)return
    c.save();c.clip(screen)
    const show=key(t,[[3.48,0],[3.79,1],[9.24,1],[9.6,0]])
    const confirm=key(t,[[5.91,0],[6.15,1]])
    c.translate(26*(1-show),0)
    c.fillStyle='#f9f7fe';c.fillRect(948,373,26,35)
    c.fillStyle='#7752d7';c.fillRect(950,373,23,3)
    if(confirm<1){
      c.fillStyle='#dac6fc';c.fillRect(949,376,25,15)
      c.fillStyle='#ffda44';c.beginPath();c.arc(964.5,380,2.55,0,Math.PI*2);c.fill()
      c.fillStyle='#9872ed';c.fill(new Path2D('M949 387 Q953 380 960 385 L971 391 H949Z'))
      c.fillStyle='#7fa638';c.fill(new Path2D('M950 391 Q963 379 971 384 L970 391Z'))
      c.fillStyle='#7752d7';c.fillRect(951,394,17,5)
      c.fillStyle='#fff';c.fillRect(956,396,7,1)
      c.fillStyle='#cabef4';c.fillRect(954,401,12,1)
    }
    if(confirm>0){
      c.globalAlpha=confirm
      c.fillStyle='#fffbed';c.fillRect(948,376,26,32)
      c.fillStyle='#89b826';c.beginPath();c.arc(960.6,389,7.8*confirm,0,Math.PI*2);c.fill()
      c.strokeStyle='white';c.lineWidth=1.8;c.lineCap='round';c.lineJoin='round'
      c.setLineDash([14*key(t,[[6.09,0],[6.32,1]]),20])
      c.beginPath();c.moveTo(956.4,389.3);c.lineTo(959.5,392.1);c.lineTo(965,386.2);c.stroke()
      c.fillStyle='#8156d6';c.fillRect(953,399,13,2)
    }
    c.restore()
    for(const at of [3.42,5.84]){
      const u=(t-at)/.42
      if(u<=0||u>=1)continue
      c.save();c.strokeStyle='#fffce7';c.globalAlpha=1-u;c.lineWidth=1.8*(1-u)
      c.beginPath();c.arc(961,396.6,2+14*u,0,Math.PI*2);c.stroke();c.restore()
    }
  }
  return function(c,t){
    // Question, demonstration, then a quiet beat to read the checkmark before replying.
    const question=phrase(t,[
      [.35,.2,.6,.75],[.56,.14,.67],[.91,.24,.92,.3],[1.23,.19,.68,.78],
      [7.89,.18,.89,.73],[8.21,.2,.67,.15]
    ])
    const pitch=phrase(t,[
      [1.73,.17,.6,.46],[1.99,.24,1],[2.33,.16,.64,.72],[2.72,.21,.9,.16],
      [4.06,.22,.93,.6],[4.36,.16,.54],[4.68,.22,.82,.16],[5.04,.21,.93,.72],
      [8.71,.19,.6,.62],[9.02,.25,.98,.15],[9.43,.22,.7]
    ])
    const reply=phrase(t,[[6.71,.27,.95,.8],[7.13,.19,.74,.08],[7.43,.2,.89,.37]])

    // Lead both taps with the presenter's eyes. Hold still during contact, then
    // look up to see the response. A single delayed nod acknowledges the reply.
    const focus=key(t,[[0,.04],[2.68,.04],[2.85,1],[3.69,1],[3.89,0],[5.12,0],[5.3,1],[6.09,1],[6.3,0],[9.23,0],[9.47,.04]])
    const glance=key(t,[[0,0],[1.28,1],[1.76,-1],[2.16,3],[2.83,1],[3.31,18],[3.7,17],
      [4.18,-1],[4.69,2],[5.28,0],[5.69,18.5],[6.16,17],[6.57,-1],[7.2,0],[7.52,7.2],
      [7.88,1],[8.54,2],[9.02,-1],[9.47,2],[10,0]])
    shade(c,896+focus,374+glance*.13,14,9,.45,.63)
    founder(c,glance,1.44*focus,.34*focus,ctx=>{
      eyes(ctx,presenterFace,blink(t,[1.5,3.85,5.24,7.53]),focus)
      speak(ctx,presenterFace,pitch)
    })

    // Tilt under the ear and compensate at the base of the neck to keep the
    // chin on the knuckles. The jaw can still move as he speaks.
    const reading=key(t,[[0,0],[2.9,0],[3.15,1],[4.06,1],[4.32,.08],[5.46,.08],[5.68,1],[6.36,1],[6.6,0]])
    const nod=key(t,[[0,0],[1.32,-1],[1.68,-5.5],[2.01,.5],[3.05,0],[3.59,-8],[4.12,-6.8],
      [4.53,1],[5.64,0],[6.05,-9],[6.35,-8],[6.76,3.2],[7.16,-3],[7.62,1],[8.92,.1],[9.31,-4],[9.68,0]])
    shade(c,1029-reading,382-.08*nod,12,8,-.4,.74)
    shade(c,1043-reading,372+.17*nod,10,7,.13,.51)
    investor(c,nod,.185*nod-.46*reading,.243*nod-.45*reply.open,ctx=>{
      eyes(ctx,listenerFace,blink(t,[1.61,4.21,6.48,9.29]),reading)
      speak(ctx,listenerFace,reply)
    })

    const watch=key(t,[[0,.3],[.58,0],[2.37,0],[2.58,1],[3.92,1],[4.18,.03],[5.1,.03],[5.38,1],[6.43,1],[6.62,0],[8.82,0],[9.3,.3]])
    const listen=key(t,[[0,0],[.78,-3],[1.19,-5],[1.67,-1],[2.52,0],[3.15,5.5],[3.98,6.5],
      [4.41,-2],[5.24,-1],[5.83,6],[6.48,5],[6.81,-2],[7.32,3],[7.64,-1],[7.92,-4],[8.28,-2],[8.7,0],[9.36,2],[10,0]])
    const turn=listen*Math.PI/180,lean=1.1*watch+.77*beat(t,.87,.61)
    shade(c,850+lean,390+.13*listen,10,6,.22,.29)
    tail(c,listen*.63,lean+14*(1-Math.cos(turn))+8*Math.sin(turn),8*(1-Math.cos(turn))-14*Math.sin(turn))
    designer(c,listen,lean,0,ctx=>{
      eyes(ctx,designerFace,blink(t,[1.45,2.49,5.33,7.67]),watch)
      speak(ctx,designerFace,question)
    })

    // Bring both hands together for each tap. Settle the phone before the fingertip arrives.
    const tilt=key(t,[[0,0],[.66,.22],[1.44,.07],[2,-.25],[2.39,0],[2.85,0],[3.35,1],[3.62,1],[4.21,-.27],[5.09,-.09],[5.72,1],[6.06,1],[6.59,-.3],[7.66,-.08],[8.43,.2],[9.24,-.28],[10,0]])
    const touch=key(t,[[0,0],[2.97,0],[3.42,1],[3.54,1],[4,0],[5.39,0],[5.84,1],[5.98,1],[6.39,0],[10,0]])
    const flourish=key(t,[[0,0],[.86,16],[1.48,12],[1.95,-13],[2.36,3],[2.68,-7],[2.97,-3],[3.4,0],[3.63,0],[4.14,15],[4.66,-12],[5.14,3],[5.46,-7],[5.8,0],[6,0],[6.4,12],[7.19,16],[7.86,10],[8.41,14],[8.91,-14],[9.38,6],[10,0]])
    const lift=3*beat(t,1.92,.47)+3*beat(t,4.41,.66)+3*beat(t,6.61,.48)+2*beat(t,8.97,.45)
    const reach=8*touch-.29*Math.abs(flourish),height=-2*touch+.13*flourish
    c.save();c.beginPath();c.rect(877,354,111,78.2);c.clip()
    const bend=-12*tilt*Math.PI/180
    const elbowX=942-10*tilt+21*Math.cos(bend)+11*Math.sin(bend)
    const elbowY=431+6*tilt-lift+21*Math.sin(bend)-11*Math.cos(bend)
    c.fillStyle='#0f0b09';c.beginPath()
    c.moveTo(930,435);c.lineTo(elbowX-16,elbowY-7);c.lineTo(elbowX,elbowY)
    c.quadraticCurveTo(elbowX,elbowY+4,954,435);c.fill()
    phone(c,-12*tilt,-10*tilt,6*tilt-lift,ctx=>display(ctx,t))
    const cuff=c.createLinearGradient(894,420,901,432)
    cuff.addColorStop(0,'#534841');cuff.addColorStop(1,'#151313')
    c.fillStyle=cuff;c.beginPath();c.moveTo(880,435)
    c.lineTo(902+reach,418.8+height);c.lineTo(907+reach,429+height);c.lineTo(899,438);c.fill()
    hand(c,flourish-13*touch,reach,height)
    c.restore()
  }
}

// Both studio groups sit behind solid balcony fronts. The top rail and foliage
// stay at the original height. Each floor drops a seated shin below the chairs.
function terraces(c){
  const fill=(d,col)=>{c.fillStyle=col;c.fill(new Path2D(d))}
  const stroke=(d,col,w)=>{c.lineWidth=w;c.strokeStyle=col;c.stroke(new Path2D(d))}
  function gradient(x,y,u,v,stops){
    const g=c.createLinearGradient(x,y,u,v)
    for(const [at,col] of stops)g.addColorStop(at,col)
    return g
  }
  function balcony(top,base,g,edge,occlusion){
    c.save()
    c.shadowColor='#923907ac';c.shadowBlur=15;c.shadowOffsetY=6
    fill(top+base+'Z',g);c.restore()
    c.save();c.clip(new Path2D(top+base+'Z'))
    fill(top+base+'Z',occlusion)
    stroke(edge,'#91410d27',14)
    stroke(edge,'#ffd897aa',8)
    stroke(edge,'#ffefc2bb',2.4)
    stroke(top,'#7f340741',10)
    stroke(top,'#ffcc9366',2)
    c.restore()
  }
  // The plants hang on the near side of the railings. Keep individual leaves,
  // including the gaps between them, above the new front of each balcony.
  function vines(x,y,w,h,before){
    const now=c.getImageData(x,y,w,h),a=now.data,b=before.data
    for(let i=0;i<a.length;i+=4){
      const shade=Math.max(0,Math.min(1,(157-b[i])/65))
      const leaf=Math.min(1,Math.max(0,(b[i+1]-b[i]*.84+8)/29))*Math.max(0,Math.min(1,(b[i+1]-b[i+2]-38)/38))
      const alpha=Math.max(leaf,shade)*Math.min(1,(h-Math.floor(i/4/w))/6)
      for(let j=0;j<3;j++)a[i+j]+=(b[i+j]-a[i+j])*alpha
    }
    c.putImageData(now,x,y)
  }
  const left=c.getImageData(236,514,121,82),right=c.getImageData(894,461,128,84)
  c.save()
  // Left: seat at 520, floor at 581. End the slab at the glass and return it to the stair.
  c.clip(new Path2D('M190 502 L550 522 V540 C478 550 431 562 414 592 H244 Q218 554 190 502Z'))
  balcony('M194 536 C316 535 481 545 550 546',
    'C485 548 443 560 391 563 C314 567 283 568 224 569Z',
    gradient(208,540,545,546,[[0,'#bb6f39'],[.16,'#da8d4c'],[.32,'#e39b5b'],[.78,'#ffd296'],[1,'#ffc179']]),
    'M224 569 C283 568 314 567 391 563 C443 560 485 548 550 546',
    gradient(294,537,297,569,[[0,'#aa4b17a0'],[.52,'#aa4b171c'],[1,'#ffe0ae52']]))
  c.restore()
  // Right: leave the lower arch and the near designer's sightline unobstructed.
  c.save()
  c.clip(new Path2D('M738 459 H1078 Q1063 513 1016 590 H822 L803 537 Q802 505 738 510Z'))
  balcony('M738 504 C751 482 917 476 1072 497',
    'L1051 529 C978 508 903 498 812 520 Q779 526 738 510Z',
    gradient(738,502,1070,502,[[0,'#de8540'],[.12,'#ffc67e'],[.31,'#ffcf98'],[.79,'#eeaa6e'],[1,'#d68648']]),
    'M738 510 Q779 526 812 520 C903 498 978 508 1051 529',
    gradient(866,485,866,518,[[0,'#9b480a91'],[.5,'#c8641a32'],[1,'#ffd08f4e']]))
  c.restore()
  vines(236,514,121,82,left)
  vines(894,461,128,84,right)
}
