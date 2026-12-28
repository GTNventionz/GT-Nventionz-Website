import {createHeads,voice} from './heads.mjs'
import {changes,cloth,flatChanges,frames,size} from './walkers.mjs'

/**
 * GT Nventionz living bulb. The stair paintings load independently.
 * Call once per decoded 1254x1254 image and retain the returned renderer.
 * All coordinates below refer to the unscaled illustration. Rendering a frame
 * has no clock side effects, so the caller may pause or seek at any time.
 */
export function createScene(image,sheet) {
  const width = image.naturalWidth ?? image.width;
  const height = image.naturalHeight ?? image.height;
  if (width !== 1254 || height !== 1254) {
    throw new Error('The living bulb requires its original 1254 by 1254 artwork.');
  }

  const rig = createRig(image,sheet);
  const stairs = createStairs(rig);
  const actors = createActors(rig);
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
function createRig(art,sheet) {
  const N=1254, entries=[], backgrounds=[]
  function layer(){
    const el=document.createElement('canvas')
    el.width=el.height=N
    return el.getContext('2d',{willReadFrequently:true})
  }
  const mask=layer(),plate=layer()
  plate.drawImage(art,0,0,N,N)
  const data=plate.getImageData(0,0,N,N),rgba=data.data
  const heads=createHeads(sheet,rgba)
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
    return function pose(c,degrees=0,dx=0,dy=0,detail=null,t=0){
      c.save()
      c.translate(x+dx,y+dy)
      c.rotate(degrees*Math.PI/180)
      c.translate(-x,-y)
      c.save();c.clip(path)
      c.drawImage(art,0,0,N,N)
      c.restore()
      if(detail)detail(c,t)
      c.restore()
    }
  }
  function finish(){
    // Reconstruct the narrow strips revealed by the joints once at startup.
    // Skip every other joint when sampling edges, so a moving hand leaves no double.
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
  return {art,part,heads,restore,finish,backdrop:paint=>backgrounds.push(paint)}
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
// Every step of a route is one footprint: where it lands and which way it points.
// A walker faces along the line between the footprints before and after, so a
// turn takes as many steps as its curve and nobody has to cross their legs.
function route(steps,{far=false,up=false,bottom=15,axis=0}){
  const path=steps.map(({s,X},i)=>{
    const a=steps[Math.max(0,i-1)], b=steps[Math.min(steps.length-1,i+1)]
    const turn=Math.atan2((b.X-a.X)/(b===a?1:2),depth*Math.abs(b.s-a.s)/2)
    return {s,X,turn,shoe:turn}
  })
  return {far,up,path,bottom,axis}
}
const STRIDE=.285
// Out of the doorway, round onto the first step, down and to the left, and off
// along the twelfth tread. There a head is lower than every leaf of the plant,
// so the pot hides the whole walker at once.
function descend(shift){
  const lane=[.13,.20,.22,.20,.15,.09,.03,-.03,-.08,-.13,-.18,-.24,-.33], steps=[]
  for(let i=5;i;i--)steps.push({s:0,X:-.12-STRIDE*(i-1)+shift})
  lane.forEach((X,s)=>steps.push({s,X:X+shift}))
  for(let i=0;i<8;i++)steps.push({s:12,X:-.54-STRIDE*i+shift})
  return route(steps,{bottom:12})
}
// In along the lowest tread, round onto the climb, and off through the doorway.
function climb(shift,first){
  const lane=[.15,.32,.43,.50,.54,.57,.595,.615,.635,.655,.69,.745,.83,.95], steps=[]
  for(let i=first;i;i--)steps.push({s:13,X:.95+.315*i+shift})
  for(let s=13;s>=0;s--)steps.push({s,X:lane[s]+shift})
  for(let i=0;i<6;i++)steps.push({s:0,X:-.13-STRIDE*i+shift})
  return route(steps,{up:true,bottom:13})
}
function distant(up,origin,drift,entry){
  const steps=[]
  for(let j=up?-5:-6;j<=(up?21:20);j++)steps.push({s:j,X:origin+drift*j+entry*Math.min(0,j)})
  const path=steps.map(({s,X})=>{
    const dx=drift+(s<0?entry:0), turn=Math.atan2(up?-dx:dx,depth)
    return {s,X,turn,shoe:turn}
  })
  if(up)path.reverse()
  return {far:true,up,path,bottom:9,axis:origin}
}
const plaza=distant(false,1.06,-.027,-.105)
const highRight=distant(true,.26,-.022,.15)
const highLeft=distant(true,.10,-.017,.14)

// Stagger the crossings so a whole figure stays above the foreground group.
const walkers=[
  {route:descend(0),pace:1.86,start:0,lean:-1.6,swing:23,stride:.058},
  {route:climb(0,7),pace:1.61,start:8,lean:10.4,swing:14,stride:.062},
  {route:plaza,pace:1.47,start:0,lean:-.7,swing:20,stride:.047},
  {route:highRight,pace:1.29,start:8.12,lean:9.2,swing:16,stride:.053},
  {route:descend(-.05),pace:1.8,start:11,lean:-1,swing:20,stride:.057},
  {route:climb(-.04,8),pace:1.64,start:18.7,lean:9.6,swing:16,stride:.060},
  {route:highLeft,pace:1.28,start:.42,lean:10.1,swing:15,stride:.051}
]

export const STAIR_LOOP=20

// In the plaza painting the floor inside the arch lies a little lower.
export function stairPose(id,seconds,world=0,arch=3.6*world){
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
    if(!far)return through(nearEdges,Math.max(0,Math.min(13,s)))+arch*ramp(s,1,0)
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
    // On the plaza the way down leads behind the man with the phone, not between two faces.
    return lerp(tree,center+(up?0:10+16*ramp(s,0,9)),world)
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
  const turning=false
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
  // Climbers lean the way they walk, without the swing of the shoulders.
  const ahead=up?far?0:bearing:chest
  const shoulder={...move(hip,ahead,reach,roll,.326*Math.cos(tilt)-.015*effort-dip),turn:chest,lean:tilt}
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
  const head={...move(shoulder,up?ahead:facing,up?.028*effort:.014,.4*roll,.135-.014*effort),turn:facing,pitch:up?.1:.26}
  // Let the shadow clear the hedge before releasing its clip.
  const crest=far&&s<0?edge(0)+4*ramp(s,-.6,0):null
  // The pillar covers a walker until the last foot leaves the landing, and from the first that lands on it.
  const door=!far&&(up?b.s:a.s)===0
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
    const {at:[left,top,w],o,s}=key.frame
    const bottom=o[1]+hem[key.id]*s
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

function mesh({id,frame,edges}){
  const {at:[left,top,w],s,o:[ox,oy]}=frame, low=hem[id]
  const q=[{x:0,y:0}]
  for(let i=0;i<frame.j.length;i+=2)q.push({x:frame.j[i],y:frame.j[i+1]})
  // A few hidden wrists sit just beyond the cropped paint.
  const x0=Math.min(-ox/s,...q.map(j=>j.x)), x1=Math.max((w-ox)/s,...q.map(j=>j.x))
  const y0=Math.min(-oy/s,...q.map(j=>j.y)), y1=Math.max(low,...q.map(j=>j.y))
  const points=[], indices=[]
  for(let r=0;r<=rows;r++){
    const l=edges?(edges[2*r]-ox)/s:x0, h=edges?(edges[2*r+1]-ox)/s:x1
    for(let c=0;c<=cols;c++){
      const i=points.length/2, j=i+cols+1
      const x=c===0?x0-1:c===cols?x1+1:lerp(l,h,(c-1)/(cols-2))
      points.push(x,lerp(y0,low,r/rows))
      if(c<cols&&r<rows)indices.push(i,i+1,j,j,i+1,j+1)
    }
  }
  if(y1>low){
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
    if(i<first)skin(x,y,q,walkers[id].route.up,weights,8*i)
  }
  return {bottom:top+oy+s*low,points:Float32Array.from(points),indices:Uint16Array.from(indices),vertices,first,weights}
}

const paintings=frames.map((set,id)=>set.map(frame=>({frame,id,mesh:null})))
const target=[], dx=new Float32Array(9), dy=new Float32Array(9)
function bind(key){
  return key.mesh??=mesh(key)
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
      // Evening air: a little less colour, and what is left turns gold, not grey.
      c.rgb=mix(c.rgb,vec3(value)*vec3(1.16,.96,.62),1.2*light.y);
      c.rgb=mix(c.rgb,vec3(.92,.64,.33)*c.a,.62*light.y);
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
  const {at,s,o,f}=frames[p.id][n]
  const i=p.feet[0].planted?0:1, foot=p.feet[i]
  const scale=p.height/(60*s)
  if(p.far)c.filter=p.height<28?'saturate(42%)':'saturate(64%)'
  c.drawImage(image,at[0],at[1],at[2],at[3],
    foot.x-(o[0]+f[2*i]*s)*scale,foot.y-(o[1]+f[2*i+1]*s)*scale,at[2]*scale,at[3]*scale)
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
  // The big pot and its plant, traced from the plaza. People coming down go on
  // behind them, along the same tread, until the founders' group hides them.
  const plant='M497 488L493 470L492 457L499 455L500 450L497 445.5L491 445L485 449.5L488 446L493 444L498 444.5L498 441L492 437.5L485 438L481.5 441L484 437L489 435L496 436L497 433L492.5 433.5L489 430L484 431L486 428L489 426L485 422.2L478 421.6L470 423L474 419L481 416.5V405H510L514 402.5L521 401L528 401.2L533 404L529.5 406.5L534.7 407.8L539.5 411.8L534 411.2L528 413.2L523 416.8L521 420L524 421.2L529.3 420.6L534.7 421.2L538.8 423.3L540 427V433.5L537.5 430L533 426L527 426.5L521.5 429L528 428.5L533 430.5L535.5 432.7L529 432.6L523 433.4L518 435L514.5 439L517 437L521.5 436.6L526 439L528 442.7L523 439.5L518 439.2L514 443L511.5 446L514.5 445L518 446L520.2 448.8L515 447.8L511.5 450.5L509.5 454.5L519.5 455.5L520 458L518 470L514 488Z'
  // In the opening picture everything left of the plant stays hidden, behind the
  // pot and the man at the table. This is the plant's right edge, and what shows
  // of the stairs between the posts of the railing.
  const posts='M524.6 488.6H534.4V526.5L524.6 525ZM538 490.4L542.2 491.6V527.6L538 527Z'
  const leaves='M524 485.4L524 459.5L523.5 458L519.5 457.8L516.7 455.8L517 452L520.5 448.8L524.5 450.8L522.5 447.6L527.8 447.8L524 445L520.5 445.3L517 448.5L517.2 444L520.4 440.3L524 439.2L528.5 441L533.3 444.5L529.5 438.4L524 436.5L519.5 437.3L517 439.5L520 434.5L526.7 433.3L535 433L542.5 433.6L543.8 429L543.5 424L538.5 421.2L533 421.4L526.7 422L521.5 423.2L519.5 420L523 417.6L529.5 413.6L533 411.5L538.5 411L544 412.3L538.5 407.8L533 407L530 408L535 404.3L529.5 402L523 403.3L517.6 408L516 402V320'
  function edges(world){
    if(painting===world)return
    painting=world
    const at=(a,b)=>lerp(a,b,world), pillar=at(584.5,582.5)
    door=new Path2D(`M${pillar} 424 V380 Q${pillar} 355 ${pillar-14} 340 H665 V424Z`)
    const edge=world>.5?`${plant} M430 545 V320`:posts+leaves
    steps=new Path2D(`${edge}
      H739 V455 Q${at(735,737)} 460 ${at(735,738)} 483
      Q${at(735,738)} 497 738 501 Q${at(747,749)} ${at(504,507)} ${at(762,749)} ${at(511,544)}
      Q681 ${at(524,544)} 652 ${at(534,544)} L550 545${world>.5?'':' V492.8 L545 490.4 L540 488 L532 486'}Z`)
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
    if(mask)p.clip(mask,'evenodd')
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

export function createActors(rig){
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
  const tools={...rig,beat,blink,key}
  return [createWest(tools),createEast(tools),createLead(tools),createDesk(tools)]
}

function createLead({art,part,beat,blink,key,heads,restore,backdrop}){
  const leanCues=[[0,0],[.5,0],[1.26,1.4],[2.2,1.4],[3.04,2.2],[3.64,0],
    [5,0],[5.66,2.6],[6.28,1.9],[7.34,.4],[8.5,.4],[9.74,0],[10,0]]
  const smileCues=[[0,.44],[.5,.03],[2.24,.15],[2.87,.42],[3.31,.04],[4.24,.67],[4.93,.11],
    [5.33,0],[6.7,.26],[7.05,.05],[7.85,.1],[8.31,.12],[8.8,.26],[9.57,.82],[10,.44]]
  const leadBlinks=[.49,2.29,5.065,6.81,8.55]
  // The host speaks first and then invites a reply. Her forearm turns at the elbow,
  // the wrist follows its arc and the palm holds the pose a few frames longer.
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
  const dialogue=voice([
    // Introduce the first location, and ask for feedback on it.
    ['and hIr iz wer da fErst wan wil gOu, si',.62,3.18,1.06,1.78,2.69],
    // Select the second location and turn the discussion over to the sketcher.
    ['dEn wot abaut dIs wAn hir',5.23,7.12,5.45,6.32,6.66],
    // Acknowledge the proposed change.
    ['o yes lAik dat',8.68,9.67,9.16],
  ])
  const tablet=new Path2D('M477 726 L542 718 Q544 718 546 722 L571 777 Q573 781 568 781 L506 790 Q503 790 502 786Z')
  // The hand uncovers the wall and the luminous rim of the projection.
  function underpaint(c){
    function wash(d,x,y,w,h,stops){
      const g=c.createLinearGradient(x,y,x+w,y+h)
      stops.forEach(([at,col])=>g.addColorStop(at,col))
      c.fillStyle=g;c.fill(new Path2D(d))
    }
    wash('M449 687 Q457 663 493 669 L507 666 L533 682 L535 695 L531 703 L472 718 L450 753 L438 738Z',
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
    c.clip(new Path2D('M453 669 Q515 635 539 692 L531 704 L481 714 L448 746 L441 727Z'))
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
    c.save()
    c.clip(new Path2D('M441 735 Q449 758 461 769 L463 783 L439 792 L411 781 L426 755Z'))
    c.filter='blur(1.7px)';c.drawImage(vault,277,569);c.restore()
    c.save()
    c.clip(new Path2D('M408 694 Q432 698 437 724 L442 732 L429 748 L403 718Z'))
    c.drawImage(art,0,0);c.restore()
  }
  const glass=new Path2D('M255 568 H470 V765 H329.5 L255 624Z')
  const tabletEdge=new Path2D('M468 726 Q469 720 476 719 L538 713 L549 716 L555 743 L482 758Z')
  function accent(c,x,y,r,u,color){
    if(u<=0||u>=1)return
    c.save();c.globalAlpha=Math.sin(Math.PI*u)**.6;c.strokeStyle=color
    c.lineWidth=2.2*(1-u)+.7;c.beginPath()
    c.arc(x,y,r*(.25+.75*u),0,2*Math.PI);c.stroke()
    c.restore()
  }
  const pins=[[1.05,632,'#dda2ff',553,612],[5.92,654,'#ebff69',654,591]]
  function demo(c,t){
    // Two changes of selection on the tablet propagate to the matching projected cards.
    for(const [at,y,color,px,py] of pins){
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
    const lean=key(t,leanCues)
    const smile=key(t,smileCues)
    c.save();c.clip(glass)
    heads.lead(c,key(t,nods),lean,.72*beat(t,4.12,.33)+.55*beat(t,8.15,.33),
      blink(t,leadBlinks),key(t,focus),dialogue(t,ramp(smile,.15,.65)))
    c.restore()
    c.save();c.clip(tabletEdge)
    c.drawImage(art,0,0);c.restore()
    const a=key(t,elbowBeats),b=key(t,palmBeats),r=a*Math.PI/180
    const dx=70*(Math.cos(r)-1)+80*Math.sin(r),dy=70*Math.sin(r)-80*(Math.cos(r)-1)
    arm(c,a)
    palm(c,b,dx,dy)
  }
}

// Foreground design review. Coordinates are in the 1254 px illustration.
function createDesk({part,key,heads,blink,backdrop}){
  const downCues=[[0,0],[1.82,0],[1.98,1],[3,1],[3.15,0],[5.47,0],[5.65,1],[6.83,1],[7.04,0],[10,0]]
  const tiltCues=[[0,0],[.8,.4],[1.39,3.1],[1.96,2.6],[2.38,-5.7],[3.12,-4.8],
    [3.58,6.4],[3.87,4.9],[4.2,5.2],[4.45,1.6],[4.85,3.5],[5.67,1.8],
    [6.19,-5.4],[6.75,-5.1],[7.21,2.7],[7.87,2.6],[8.17,-2.8],[8.61,1.8],[9.6,.4],[10,0]]
  const makerBlinks=[1.88,3.075,6.92]
  const pageCues=[[0,1],[2.85,1],[3.03,0],[4.53,0],[4.73,1],[6.46,1],[6.65,0],[8.33,0],[8.51,1],[10,1]]
  const lookCues=[[0,0],[1.2,-2.1],[1.8,-1.6],[2.63,-3.1],[3,-2.5],[3.54,8.2],
    [3.96,7.7],[4.22,4.8],[4.52,6.6],[4.68,6.1],[5.15,-3],[5.67,-2.1],
    [6.33,-3.4],[6.64,-2.1],[7.09,9.9],[7.56,7.7],[7.84,8.9],[8.09,5.2],[8.39,7.3],
    [8.52,7.1],[9.04,-2.1],[9.53,-1.5],[10,0]]
  const writerBlinks=[2.94,4.63,6.55,8.41]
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

  const answer=voice([
    ['wi kud stArt wiq dAt, rait',3.38,4.86,3.82,4.36],
  ])
  const proposal=voice([
    ['ou, wOt if da bAtan went',7.04,8.45,7.49,8.04],
  ])
  function man(c,t){
    const speech=answer(t,1)
    const down=key(t,downCues)
    const tilt=key(t,tiltCues)
    // Hand and chin share the turn. Keep the end of the cuff on the sleeve.
    heads.maker(c,.72*tilt,0,0,blink(t,makerBlinks),down,speech)
  }

  function woman(c,t){
    const speech=proposal(t,1)
    const down=key(t,pageCues)
    const look=key(t,lookCues)
    heads.writer(c,look,0,0,blink(t,writerBlinks),down,speech)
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
  const strokes=[[4,2],[8,1],[15,1],[18,1],[27,2]]
  const sleeve=new Path2D('M837 794 L866 798 L869 827 L848 822 L841 832 Z')
  const wrist=new Path2D('M854 799 L890 798 V833 L858 821Z')
  let wool,page,skin,shadow
  backdrop(c=>{
    wool=wash(c,859,790,858,829,['#efa95f','#c3712b','#64310f','#291002'])
    page=wash(c,816,792,819,839,['#fff0d3','#ffe8c8','#fcdfbb'])
    skin=wash(c,854,798,854,824,['#ffd499','#ed8d40','#b95617','#86410c'])
    shadow=c.createRadialGradient(0,0,2,0,0,36)
    shadow.addColorStop(0,'#541d0490')
    shadow.addColorStop(.66,'#6323023b')
    shadow.addColorStop(1,'#48190000')
  })
  function sketch(c,t){
    const x=key(t,columns[0]),y=key(t,columns[1]),a=key(t,columns[2])
    c.save()
    c.clip(cuff)
    c.save()
    c.fillStyle=wool;c.fill(sleeve)
    c.fillStyle=page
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
    for(const [i,n] of strokes){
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
    c.globalAlpha=Math.min(1,1+(y-816)*.049)
    c.fillStyle=shadow
    c.fillRect(-36,-36,72,72)
    c.restore()
    c.save()
    c.translate(x,y)
    c.rotate(a*rad)
    c.translate(-800,-816.8)
    // The wrist slides in and out of the sleeve when she reaches.
    c.fillStyle=skin;c.fill(wrist)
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
function createWest({part,key,beat,heads,blink,restore,backdrop}){
  const selectionCues=[[2.27,0],[2.46,1],[3.57,1],[3.84,0],[6.68,0],[6.85,1],[7.54,1],[7.99,0]]
  const playCues=[[3.81,0],[4.02,1],[6.56,1],[6.9,0]]
  const raiseCues=[[0,0],[1.61,0],[2.08,.77],[2.28,1],[2.5,.92],[2.8,.94],[3.61,0],[5.98,0],[6.37,.81],[6.55,.76],[6.69,1],[7.07,.91],[7.38,.95],[7.98,0]]
  const reachCues=[[0,0],[2.89,0],[3.53,.81],[3.66,.77],[3.82,1],[4.12,.85],[4.49,.89],[5.06,0],[7.99,0],[8.46,.36],[9.2,0]]
  const question=voice([
    ['wOt daz dis dU den',0.13,1.26,0.35,0.96],
    ['a, dats mAtx mor klIr tu mi',8.3,9.85,8.83,9.35],
  ])
  const watchCues=[[0,0],[.54,2.7],[1.11,-2.8],[1.59,1.4],[2.23,-4.75],[2.61,-4.5],
    [3.64,1.6],[4.32,-5.7],[4.79,-4.5],[5.36,2.1],[5.93,.7],[6.88,-3.5],[7.35,-3.1],
    [7.85,1.7],[8.39,-1.7],[8.9,3.7],[9.23,1.1],[9.54,2.9],[10,0]]
  const lookCues=[[0,0],[1.55,0],[1.77,-.7],[2.84,-.7],[3.14,.36],[3.81,.36],
    [4.03,-.94],[4.56,-.92],[4.79,.12],[6.16,.11],[6.44,-.64],[7.32,-.64],[7.56,0],[10,0]]
  const elderBlinks=[1.52,4.76,7.61]
  const pitch=voice([
    ['sou pipal kam hIr, and dei pIk wot dei nId from dis',1.49,4.36,2.3,3.08,3.76],
    ['dEn da map fOlouz dem',6.14,7.8,6.36,7.16],
  ])
  const turnCues=[[0,0],[.46,-1.8],[.98,3.7],[1.32,1.3],[1.87,-7.2],[2.23,-10.5],
    [2.67,-7.4],[2.94,-8.2],[3.56,3.9],[3.83,4.3],[4.29,-6.8],[4.61,-5.6],
    [4.97,.3],[5.18,6.1],[5.42,-.8],[5.87,1.2],[6.42,-9],[6.73,-7.6],[7.14,-9.6],
    [7.65,-1.3],[8.21,.8],[8.93,3.7],[9.31,-.8],[10,0]]
  const aimCues=[[0,0],[1.36,0],[1.53,-.91],[2.96,-.91],[3.19,.34],[3.73,.34],[3.91,-.83],
    [4.43,-.83],[4.62,.02],[5.88,.02],[6.06,-.95],[7.26,-.95],[7.44,0],[10,0]]
  const guideBlinks=[1.37,4.55,5.96,8.31]
  const reply=voice([
    ['kan dei pEi from dat sEim wan',4.4,5.95,4.89,5.61],
    ['o nAis wan',7.88,8.5,8.09],
  ])
  const orientCues=[[0,0],[.69,-1.1],[1.26,.75],[1.69,.2],[2.34,5.6],[2.71,4.1],
    [3.14,-.3],[3.72,-5.4],[3.88,-4.9],[4.23,8.1],[4.43,7.6],[4.81,-2.2],[5.06,.5],
    [5.65,-3.7],[6.13,-1],[6.64,5.4],[6.95,4.4],[7.43,-1.1],[8.43,.5],[9.24,-1.7],[10,0]]
  const followCues=[[0,0],[1.63,0],[1.88,-.75],[2.66,-.75],[3.44,.55],[3.83,.6],[4.03,-.96],
    [4.36,-.96],[4.54,.1],[6.02,.1],[6.34,-.78],[7.02,-.78],[7.27,.28],[8.14,.28],[8.43,0],[10,0]]
  const leanCues=[[0,0],[4.37,0],[4.96,-1.46],[5.63,-1.18],[6.22,0],[10,0]]
  const listenerBlinks=[1.09,3.94,6.12,7.85]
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
  backdrop(c=>{
    restore(c,317,385,75,38,'M322 390 H386 V406 L370 410 L349 412 L327 413 Z',1.4)
    restore(c,301,441,30,31,'M308 448 L319 449.4 325 453 324 466 314 465Z',.85)
  })
  const preview=new Path2D('M394 374 Q394 369 399 369.7 L424 372 Q428 372 428 376 L428 398 Q428 402 424 402 L398 400 Q394 400 394 396Z')
  const row=new Path2D('M335 399 Q335 394 339 394 L366 396 Q371 396 371 401 L371 407 Q371 411 367 411 L339 409 Q335 409 335 405Z')
  const taps=[[2.28,365,398],[3.82,394,431],[6.69,364,398]]
  let sky
  backdrop(c=>{
    sky=c.createLinearGradient(0,369,0,403)
    sky.addColorStop(0,'#8c79e9');sky.addColorStop(.62,'#ffb288');sky.addColorStop(1,'#ffeaa6')
  })
  function screens(c,t){
    const selection=key(t,selectionCues)
    c.save()
    if(selection){
      c.globalAlpha=selection;c.fillStyle='rgba(255,176,49,.35)';c.fill(row)
      c.strokeStyle='#ee8718';c.lineWidth=1.5;c.stroke(row)
    }
    const play=key(t,playCues)
    if(play){
      c.save();c.globalAlpha=play;c.clip(preview)
      c.fillStyle=sky;c.fillRect(393,369,36,35)
      const u=(t-3.81)/3.1
      c.beginPath();c.arc(403+12*u,392-12*Math.sin(u*Math.PI),4.4,0,Math.PI*2);c.fillStyle='#ffe878';c.fill()
      c.fillStyle='#8074d7';c.beginPath();c.moveTo(393,397);c.lineTo(405-4*u,384);c.lineTo(422,402);c.lineTo(393,402);c.fill()
      c.fillStyle='#94b840';c.beginPath();c.moveTo(395,401);c.lineTo(418+6*u,383);c.lineTo(430,393);c.lineTo(430,403);c.fill()
      c.strokeStyle='white';c.lineWidth=1.25;c.beginPath();c.moveTo(397,397);c.lineTo(397+29*u,397+2*u);c.stroke()
      c.restore()
    }
    for(const [at,px,py] of taps){
      const u=(t-at)/.52
      if(u<0||u>1)continue
      c.globalAlpha=1-u;c.beginPath();c.arc(px,py,2+14*u,0,Math.PI*2)
      c.strokeStyle='#fffbea';c.lineWidth=2.2;c.stroke()
    }
    c.restore()
  }
  return function(c,t){
    const raise=key(t,raiseCues)
    const reach=key(t,reachCues)
    const a=5*reach-21*raise+3*beat(t,1.31,.43)+4*beat(t,5.51,.59)
    const b=31*reach-11*raise+5*beat(t,1.39,.42)+8*beat(t,5.6,.47)
    const d=17*reach-16*raise-5*beat(t,3.38,.42)+8*beat(t,5.68,.64)
    const elbow=a*Math.PI/180,wrist=b*Math.PI/180
    const ex=23*(Math.cos(elbow)-1)+3*Math.sin(elbow),ey=23*Math.sin(elbow)-3*(Math.cos(elbow)-1)
    const wx=16.7*(Math.cos(wrist)-1)+24.5*Math.sin(wrist),wy=16.7*Math.sin(wrist)-24.5*(Math.cos(wrist)-1)
    screens(c,t)
    sleeve(c,a);forearm(c,b,ex,ey);hand(c,d,ex+wx,ey+wy)
    // The question. He looks past her to the selected row, follows the
    // preview upward, then brings his attention back to the conversation.
    const watch=key(t,watchCues)+4*beat(t,2.91,.29)
    const look=key(t,lookCues)
    heads.elder(c,watch,0,0,blink(t,elderBlinks),look,question(t))

    // The pitch. Her gaze leads the arm into each point. She checks his
    // reaction, nods once at the suggestion and returns to the layout.
    const turn=key(t,turnCues)
    const aim=key(t,aimCues)
    heads.guide(c,turn,0,0,blink(t,guideBlinks),aim,pitch(t))

    // He tracks the fingertip down, looks up at the playing demo, then leans
    // forward to answer. His second nod follows the change she makes.
    const orient=key(t,orientCues)
      -4.7*beat(t,1.06,.32)-5*beat(t,2.8,.26)-6.2*beat(t,7.84,.33)-2.9*beat(t,8.19,.22)
    const follow=key(t,followCues)
    const lean=key(t,leanCues)
    heads.listener(c,orient,lean,0,blink(t,listenerBlinks),follow,reply(t,1))
  }
}

// The phone demo. Angles and contacts are in the original 1254 px artwork.
function createEast(rig){
  const showCues=[[3.48,0],[3.79,1],[9.24,1],[9.6,0]]
  const confirmCues=[[5.91,0],[6.15,1]]
  const tickCues=[[6.09,0],[6.32,1]]
  const question=voice([
    ['wEl kan ai bUk from hir',0.13,1.5,0.35,0.91],
    ['a gUd wAn den',7.6,8.5,7.89,8.21],
  ])
  const pitch=voice([
    ['yu just tAp da big mAp hir',1.5,3.04,1.99,2.72],
    ['wi pIk wot wil wErk bEst hir',3.82,5.36,4.06,4.68,5.04],
    ['its ol bUkt nAu, si',8.55,9.8,9.02,9.43],
  ])
  const reply=voice([
    ['it wErks wEl dEn rait',6.45,7.78,6.71,7.13,7.43],
  ])
  // He laughs when the booking is done, and otherwise listens with a closed smile.
  const laughCues=[[0,1],[.9,1],[1.7,0],[8.5,0],[9.2,1],[10,1]]
  const focusCues=[[0,.04],[2.68,.04],[2.85,1],[3.69,1],[3.89,0],[5.12,0],[5.3,1],[6.09,1],[6.3,0],[9.23,0],[9.47,.04]]
  const glanceCues=[[0,0],[1.28,1],[1.76,-1],[2.16,3],[2.83,1],[3.31,18],[3.7,17],
    [4.18,-1],[4.69,2],[5.28,0],[5.69,18.5],[6.16,17],[6.57,-1],[7.2,0],[7.52,7.2],
    [7.88,1],[8.54,2],[9.02,-1],[9.47,2],[10,0]]
  const hostBlinks=[1.5,3.85,5.24,7.53]
  const readingCues=[[0,0],[2.9,0],[3.15,1],[4.06,1],[4.32,.08],[5.46,.08],[5.68,1],[6.36,1],[6.6,0]]
  const nodCues=[[0,0],[1.32,-1],[1.68,-5.5],[2.01,.5],[3.05,0],[3.59,-8],[4.12,-6.8],
    [4.53,1],[5.64,0],[6.05,-9],[6.35,-8],[6.76,3.2],[7.16,-3],[7.62,1],[8.92,.1],[9.31,-4],[9.68,0]]
  const watchCues=[[0,.3],[.58,0],[2.37,0],[2.58,1],[3.92,1],[4.18,.03],[5.1,.03],[5.38,1],[6.43,1],[6.62,0],[8.82,0],[9.3,.3]]
  const listenCues=[[0,0],[.78,-3],[1.19,-5],[1.67,-1],[2.52,0],[3.15,5.5],[3.98,6.5],
    [4.41,-2],[5.24,-1],[5.83,6],[6.48,5],[6.81,-2],[7.32,3],[7.64,-1],[7.92,-4],[8.28,-2],[8.7,0],[9.36,2],[10,0]]
  const ownerBlinks=[1.45,2.49,5.33,7.67]
  const investorBlinks=[1.61,4.21,6.48,9.29]
  const tiltCues=[[0,0],[.66,.22],[1.44,.07],[2,-.25],[2.39,0],[2.85,0],[3.35,1],[3.62,1],[4.21,-.27],[5.09,-.09],[5.72,1],[6.06,1],[6.59,-.3],[7.66,-.08],[8.43,.2],[9.24,-.28],[10,0]]
  const touchCues=[[0,0],[2.97,0],[3.42,1],[3.54,1],[4,0],[5.39,0],[5.84,1],[5.98,1],[6.39,0],[10,0]]
  const flourishCues=[[0,0],[.86,16],[1.48,12],[1.95,-13],[2.36,3],[2.68,-7],[2.97,-3],[3.4,0],[3.63,0],[4.14,15],[4.66,-12],[5.14,3],[5.46,-7],[5.8,0],[6,0],[6.4,12],[7.19,16],[7.86,10],[8.41,14],[8.91,-14],[9.38,6],[10,0]]
  const {part,key,beat,heads,blink,art}=rig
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
  const screen=new Path2D('M952 374 Q952 370 954 370 H956 L957 371.5 H966 L967 370 H970 Q972 370 971.5 374 L969 405 Q969 407 967 407 H952 Q949.5 407 950 404Z')
  const taps=[3.42,5.84]
  let cuff
  rig.backdrop(c=>{
    cuff=c.createLinearGradient(894,420,901,432)
    cuff.addColorStop(0,'#534841');cuff.addColorStop(1,'#151313')
  })
  const hills=new Path2D('M949 387 Q953 380 960 385 L971 391 H949Z')
  const field=new Path2D('M950 391 Q963 379 971 384 L970 391Z')
  const dash=[0,20]
  function display(c,t){
    if(t<3.42||t>9.6)return
    c.save();c.clip(screen)
    const show=key(t,showCues)
    const confirm=key(t,confirmCues)
    c.translate(26*(1-show),0)
    c.fillStyle='#f9f7fe';c.fillRect(948,373,26,35)
    c.fillStyle='#7752d7';c.fillRect(950,373,23,3)
    if(confirm<1){
      c.fillStyle='#dac6fc';c.fillRect(949,376,25,15)
      c.fillStyle='#ffda44';c.beginPath();c.arc(964.5,380,2.55,0,Math.PI*2);c.fill()
      c.fillStyle='#9872ed';c.fill(hills)
      c.fillStyle='#7fa638';c.fill(field)
      c.fillStyle='#7752d7';c.fillRect(951,394,17,5)
      c.fillStyle='#fff';c.fillRect(956,396,7,1)
      c.fillStyle='#cabef4';c.fillRect(954,401,12,1)
    }
    if(confirm>0){
      c.globalAlpha=confirm
      c.fillStyle='#fffbed';c.fillRect(948,376,26,32)
      c.fillStyle='#89b826';c.beginPath();c.arc(960.6,389,7.8*confirm,0,Math.PI*2);c.fill()
      c.strokeStyle='white';c.lineWidth=1.8;c.lineCap='round';c.lineJoin='round'
      dash[0]=14*key(t,tickCues);c.setLineDash(dash)
      c.beginPath();c.moveTo(956.4,389.3);c.lineTo(959.5,392.1);c.lineTo(965,386.2);c.stroke()
      c.fillStyle='#8156d6';c.fillRect(953,399,13,2)
    }
    c.restore()
    for(const at of taps){
      const u=(t-at)/.42
      if(u<=0||u>=1)continue
      c.save();c.strokeStyle='#fffce7';c.globalAlpha=1-u;c.lineWidth=1.8*(1-u)
      c.beginPath();c.arc(961,396.6,2+14*u,0,Math.PI*2);c.stroke();c.restore()
    }
  }
  return function(c,t){
    // Question, demonstration, then a quiet beat to read the checkmark before replying.
    const answer=reply(t,key(t,laughCues))

    // Lead both taps with the presenter's eyes. Hold still during contact, then
    // look up to see the response. A single delayed nod acknowledges the reply.
    const focus=key(t,focusCues)
    const glance=key(t,glanceCues)
    heads.host(c,glance,1.44*focus,.34*focus,blink(t,hostBlinks),focus,pitch(t,1))

    const reading=key(t,readingCues)
    const nod=key(t,nodCues)
    const watch=key(t,watchCues)
    const listen=key(t,listenCues)
    const lean=1.1*watch+.77*beat(t,.87,.61)
    heads.owner(c,listen,lean,0,blink(t,ownerBlinks),watch,question(t,1))
    heads.investor(c,nod,-.46*reading,-.45*Math.max(0,answer),blink(t,investorBlinks),reading,answer)

    // Bring both hands together for each tap. Settle the phone before the fingertip arrives.
    const tilt=key(t,tiltCues)
    const touch=key(t,touchCues)
    const flourish=key(t,flourishCues)
    const lift=3*beat(t,1.92,.47)+3*beat(t,4.41,.66)+3*beat(t,6.61,.48)+2*beat(t,8.97,.45)
    const reach=8*touch-.29*Math.abs(flourish),height=-2*touch+.13*flourish
    c.save();c.beginPath();c.rect(877,354,111,78.2);c.clip()
    const bend=-12*tilt*Math.PI/180
    const elbowX=942-10*tilt+21*Math.cos(bend)+11*Math.sin(bend)
    const elbowY=431+6*tilt-lift+21*Math.sin(bend)-11*Math.cos(bend)
    c.fillStyle='#0f0b09';c.beginPath()
    c.moveTo(930,435);c.lineTo(elbowX-16,elbowY-7);c.lineTo(elbowX,elbowY)
    c.quadraticCurveTo(elbowX,elbowY+4,954,435);c.fill()
    phone(c,-12*tilt,-10*tilt,6*tilt-lift,display,t)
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
