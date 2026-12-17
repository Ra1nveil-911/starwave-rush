import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {palettes,paint,roadTexture,signTexture,facadeTexture,shadowTexture,blockTexture} from './paint.js'
import {LANE,DISTRICT,clamp,topOf,front,RISE,SLOPE,PITCH,districtAt,movingX} from './run.js'
import {landmarks, drawSpecial} from './districts.js'
import {light} from './doll.js'
const {cos,sin,abs,PI}=Math, TAU=2*PI
const pale=0xfff9ed,mint=0x7efcfb,rose=0xff6eae,lemon=0xffdf52,blue=0x5348a8
const temp=new T.Object3D(), color=new T.Color()
function star(n=5,long=1,short=.51){
  const shape=new T.Shape()
  for(let i=0;i<n*2;i++){
    const a=i*PI/n
    const r=i%2?short:long
    if(i)shape.lineTo(sin(a)*r,cos(a)*r)
    else shape.moveTo(0,r)
  }
  shape.closePath()
  const g=new T.ExtrudeGeometry(shape,{depth:.11,bevelSize:.045,bevelThickness:.05,bevelSegments:2})
  return g.translate(0,0,-.055)
}
// Reuse fixed-size instance buffers. The same bend is applied to every vertex
// after instancing, so rails, tracks and obstacles meet throughout a curve.
class DrawList{
  constructor(scene,turn){
    this.scene=scene
    this.turn=turn
    this.pools={}
  }
  type(id,geo,opts={},count=1200){
    const {lit=false,...rest}=opts
    const m=lit?new T.MeshLambertMaterial(rest):new T.MeshBasicMaterial(rest)
    m.onBeforeCompile=prog=>{
      prog.uniforms.uBend=this.turn
      prog.vertexShader='uniform float uBend;\n'+prog.vertexShader.replace('#include <project_vertex>',`
        vec4 mvPosition=instanceMatrix*vec4(transformed,1.0);
        float faraway = min(120.0,max(0.0,-mvPosition.z));
        mvPosition.x += uBend*faraway*faraway;
        mvPosition.y -= 0.00145*faraway*faraway;
        mvPosition=modelViewMatrix*mvPosition;
        gl_Position=projectionMatrix*mvPosition;
      `)
    }
    const mesh=new T.InstancedMesh(geo,m,count)
    mesh.name=id
    mesh.frustumCulled=false
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.setColorAt(0,color.setHex(0xffffff))
    mesh.instanceColor.setUsage(T.DynamicDrawUsage)
    mesh.count=0
    this.pools[id]=mesh
    this.scene.add(mesh)
    return mesh
  }
  put(id,c,x,y,z,w,h=w,d=w,ry=0,rx=0,rz=0){
    const m=this.pools[id],idx=m.count++
    temp.position.set(x,y,z)
    temp.scale.set(w,h,d)
    temp.rotation.set(rx,ry,rz,'YXZ')
    temp.updateMatrix()
    m.setMatrixAt(idx,temp.matrix)
    m.setColorAt(idx,color.set(c))
  }
  start(){for(const m of Object.values(this.pools))m.count=0}
  finish(){
    for(const m of Object.values(this.pools)){
      if(!(m.visible=m.count>0))continue
      if(m.count>m.instanceMatrix.count)throw new Error('scene capacity '+m.name+' '+m.count+'/'+m.instanceMatrix.count)
      m.instanceColor.clearUpdateRanges()
      m.instanceColor.addUpdateRange(0,m.count*3)
      m.instanceColor.needsUpdate=true
      m.instanceMatrix.clearUpdateRanges()
      m.instanceMatrix.addUpdateRange(0,m.count*16)
      m.instanceMatrix.needsUpdate=true
    }
  }
}
export class Highway{
  constructor(reduced){
    this.reduced=reduced
    const scene=this.scene=new T.Scene()
    this.camera=new T.PerspectiveCamera(58,1,.08,178)
    this.turn={value:0}
    light(scene)
    scene.fog=new T.Fog(0xffddfa,20,97)
    const g=this.g=new DrawList(scene,this.turn)
    g.type('block',new T.BoxGeometry(),{lit:true},1550)
    g.type('small',new T.BoxGeometry(),{},1400)
    g.type('round',new RoundedBoxGeometry(1,1,1,1,.134),{lit:true},340)
    g.type('globe',new T.SphereGeometry(.5,12,8),{lit:true},510)
    g.type('lamp',new T.SphereGeometry(.5,10,6),{},650)
    g.type('disc',new T.CylinderGeometry(.5,.5,1,24),{lit:true},236)
    g.type('ring',new T.TorusGeometry(.46,.05,5,32),{},260)
    g.type('star',star(),{},250)
    g.type('glint',star(4,1,.29),{},300)
    g.type('shade',new T.PlaneGeometry(),{map:shadowTexture(),transparent:true,depthWrite:false,opacity:.69},190)
    g.type('bubble',new T.SphereGeometry(1,24,18),{transparent:true,depthWrite:false,opacity:.25},4)
    g.type('ramp',new T.BoxGeometry(1,1,1,1,1,10),{lit:true},50)
    g.type('sea',new T.PlaneGeometry(1,1,1,25),{},2)
    for(const type of ['wall','low','gate'])g.type(type,new T.PlaneGeometry(),{map:blockTexture(type)},32)
    g.type('cone',new T.ConeGeometry(.5,1,7),{lit:true},340)
    for(let i=0;i<9;i++)g.type('sign'+i,new T.PlaneGeometry(),{map:signTexture(i)},35)
    for(let i=0;i<3;i++)g.type('shops'+i,new T.PlaneGeometry(),{map:facadeTexture(i)},56)
    g.type('trainLED',new T.PlaneGeometry(),{map:paint(384,96,c=>{
      c.fillStyle='#33205d';c.fillRect(0,0,384,96)
      c.fillStyle='#ffff99';c.font='bold 62px Fredoka,sans-serif';c.textAlign='center';c.fillText('★  EXPRESS',192,70)
    })},8)
    this.roadMaps=palettes.map((_,i)=>i===0?roadTexture(0):null)
    this.tiles=g.type('road',new T.PlaneGeometry(1,1,1,100),{map:this.roadMaps[0]},1)
    this.area=-1
    this.fx=[]
    this.spin=0
    this.reset()
  }
  reset(){
    this.cx=this.cy=this.ch=this.tilt=this.turn.value=0
    this.fx.length=0
    this.area=-1
    this.flash=0
    this.poseSlide=0
    this.roll=0
  }
  spark(kind,o,r){
    const count=kind==='over'?27:kind==='disc'?6:kind==='step'?3:15
    const big=kind!=='disc'&&kind!=='step'
    const x0=o&&o.x!==undefined?o.x:r.x
    const y0=(o&&o.y)||r.y+(kind==='step'?.05:.9)
    const z0=o&&o.d!==undefined?r.d-o.d:0
    if(kind==='over'||kind==='break')this.flash=1
    if(this.reduced)return
    for(let i=0;i<count&&this.fx.length<120;i++){
      const a=i*TAU/count+.53
      const size=Math.random()*.07+.053
      this.fx.push({x:x0,y:y0,z:z0,vx:cos(a)*(big?5:2.5),vy:(Math.random()-.26)*(big?7:4),vz:sin(a)*2,t:0,life:big?.59:.37,s:size*(big?1.67:1),c:[0xfffbcc,lemon,0xff88cc,mint][i%4]})
    }
  }
  effects(dt){
    for(let i=this.fx.length-1;i>=0;i--){
      let p=this.fx[i]
      p.t+=dt
      if(p.t>p.life){this.fx.splice(i,1);continue}
      const k=1-p.t/p.life
      const s=p.s*k
      this.g.put('glint',p.c,p.x+p.vx*p.t,p.y+p.vy*p.t-5*p.t*p.t,p.z+p.vz*p.t+4*p.t,s,s*1.2,s,0,0,p.t*4)
    }
  }
  streets(r,t){
    const {g}=this,p=palettes[r.area]
    const put=g.put.bind(g)
    if(this.area!==r.area){
      this.area=r.area
      this.roadMaps[r.area]??=roadTexture(r.area)
      this.tiles.material.map=this.roadMaps[r.area]
      this.scene.fog.color.setHex(p.fog)
    }
    const tex=this.tiles.material.map
    tex.repeat.set(1,16)
    tex.offset.y=(r.d-12)/8.7
    put('road',0xffffff,0,0,-57.6,8.704,139.2,1,0,-PI/2)
    put('sea',p.water,0,-3.8,-51,140,146,1,0,-PI/2)
    // Street furniture and repeating architecture in absolute world space.
    const k=Math.floor(r.d/6)
    const far=this.lite?12:17
    for(let j=k-1;j<k+far;j++){
      const z=r.d-j*6,area=districtAt(j*6,r.startArea)
      const pal=palettes[area]
      for(let s of [-1,1]){
        const x=s*4.455
        put('block',pal.side,x,-.19,z,.37,.62,6.04)
        put('small',pal.rim,x,.16,z,.33,.12,6.04)
        put('small',pal.rail,x,.62,z,.085,.112,6.07)
        put('small',pal.edge,x,.32,z,.093,.058,6.04)
        for(let q of [-1.51,1.51]){
          put('block',pal.side,x,.435,z+q,.15,.64,.15)
          put('small',pale,x,.771,z+q,.23,.111,.206)
        }
        if(area>=3){
          landmarks(put,area,j,s,z,t,this.reduced)
          continue
        }
        if(j%3===1){
          put('block',pal.side,s*4.9,1.96,z,.119,4.19,.133)
          put('small',pal.rim,s*4.9,2.04,z,.18,.76,.213)
          put('block',pal.side,s*4.6,4.01,z,.88,.15,.18,0,0,s*.25)
          put('round',pal.edge,s*4.11,3.89,z,.88,.29,.46)
          put('lamp',0xfffbc7,s*4.12,3.76,z,.71,.15,.39)
          put('star',lemon,s*4.9,2.84,z+.116,.267,.267,.19,0,0,s*.2)
        }
        if(j%2===0){
          const v=Math.floor(j/2)+(s===1?3:0)
          const u=Math.abs(v*13+28)
          const shop=area===0?u%4!==0:area===2?u%5!==2:u%6===0
          const big=area===1?4+u%4:14+u%8
          put('block',area===2?0x674892:pal.roof,s*(area===1?38:19),area===1?-1:2,z,8,big,9)
          put('shops'+area,0xffffff,s*(area===1?38:19),area===1?-1:2,z+4.51,7.7,big-.42,.1)
          if(shop){
            const h=6.03+(u%4)*1.5
            const x=s*(9+(u%3)*.7)
            put('block',pal.roof,x,h*.5-1.86,z,6.21,h+3.7,8.6)
            put('shops'+area,0xffffff,x,h*.5,z+4.313,6,h-.5,.05)
            put('shops'+area,0xffffff,x-s*3.121,h*.5,z,8.56,h-.5,.05,-s*PI/2)
            put('block',pal.side,x,h+.01,z,6.5,.265,8.92)
            put('small',pal.rail,x,h+.176,z,6.42,.091,8.85)
            put('block',pal.side,x-s*3.33,1.3,z,1.2,4.8,8.12)
            put('small',pal.glass,x-s*3.94,1.36,z,.041,2.63,7.9)
            for(let b=0;b<9;b++){
              put('block',b%2===0?pal.edge:pale,x-s*3.71,3.16,z-3.74+.933*b,1.72,.28,.94,0,0,s*.21)
            }
            put('round',pal.rim,x-s*2.28,4.97,z+3.94,3.87,2.16,.91)
            put('sign'+(u%6),0xffffff,x-s*2.28,4.98,z+4.406,3.65,1.912,.1)
            if(u%3===0){
              put('ring',pal.edge,x,h+1.54,z,3.35)
              put('star',lemon,x,h+1.5,z+.1,1.21,1.21,.54,0,0,.3)
            }
          }else{
            // Piers, buoy lights and sailboats
            if(area===1){
              const bx=s*(9+u%6),bz=z-.4
              put('globe',pale,bx,-3.03,bz,5.9,1.39,1.65)
              put('block',pal.side,bx,-.33,bz,.087,6.05,.096)
              for(let i=0;i<10;i++){
                const len=.26*(i+1)
                put('small',i%2?pale:pal.edge,bx+s*(len*.5+.09),2.44-i*.433,bz,len,.44,.09)
                put('small',pale,bx-s*(len*.34+.08),1.01-i*.29,bz,len*.68,.31,.1)
              }
              for(let i=0;i<6;i++)put('small',0xffdbe8,bx+sin(i+u)*4,-3.72,z+i*1.6,3,.14,.19)
            }
            put('block',pal.side,s*9.61,-1.3,z,6.4,.5,4.9)
            put('block',pal.roof,s*9.61,-.98,z,6.4,.15,4.9)
            put('block',pale,s*12,1.35,z,.12,5,.12)
            put('globe',u%2?pal.edge:pal.rail,s*12,3.99,z,2.17,2.68,2.17)
            put('star',pale,s*12,3.92,z+1.05,.55,.55,.33,0,0,s*.26)
            put('small',pal.rim,s*8.6,-3.75,z+1,3.9,.028,.4)
          }
        }
        if(area!==1&&(j+(s===1?1:0))%3===0){
          const x=s*5.94
          put('round',0xb57887,x,.025,z,.37,3.69,.4)
          for(let i=-1;i<=1;i++){
            put('globe',i===0?pal.roof:pal.tree,x+i*.76,2.17+.59*(i===0),z+sin(j+i)*.71,2.24,2.31,2.08)
          }
          put('globe',0xffe9ef,x+.88*s,2.36,z+.91,.55,.51,.51)
          put('globe',pal.tree,x,1.56,z+1.1,1.13,1.16,1.17)
        }
      }
      if(j%10===0&&j>0&&z<4.1){
        for(const s of [-1,1]){
          put('block',pal.side,s*4.92,3.34,z,.41,7.79,.61)
          put('small',p.rail,s*4.92,3.62,z+.335,.18,7.09,.1)
          put('round',pal.rim,s*4.77,6.28,z,1.13,1.17,1.17)
          put('star',rose,s*4.77,6.28,z+.634,.514,.514,.21)
        }
        put('block',pal.side,0,6.45,z,10.32,.51,.52)
        put('small',pal.rail,0,6.44,z+.29,10.23,.113,.09)
        put('round',0xffffff,0,6.48,z,3.96,2.07,.83)
        put('sign'+[0,3,4,6,7,8][area],0xffffff,0,6.48,z+.428,3.7,1.88,.03)
        for(let i=0;i<10;i++){
          const x=(i<5?-1:1)*(2.05+(i%5)*.564)
          put('lamp',i%2?lemon:pale,x,6.07,z,.22)
        }
      }
    }
  }
  furniture(r,t){
    const put=this.g.put.bind(this.g)
    for(let o of r.items){
      if(o.used)continue
      let x=movingX(o,r.d),z=r.d-front(o,r.d),y=o.y
      if(z>5.7+o.span||z< -90)continue
      if((o.type==='gate'||o.type==='wall'||o.type==='train')&&z>o.span+.48&&abs(o.x-r.x)<1.41)continue
      if(o.special){
        drawSpecial(put,o,x,z,t,this.reduced)
        continue
      }
      switch(o.type){
        case 'wall':{
          put('round',0x822854,x,1.53,z-1.49,2.32,3.08,3.03)
          put('block',0xd63579,x,1.57,z-1.39,2.37,2.52,1.89)
          put('wall',0xffffff,x,1.53,z+.031,2.27,2.98,.05)
          put('small',0xffacbd,x,3.044,z-1.44,1.97,.06,2.21)
          for(let a of [-1,1])put('lamp',0xffea75,x+a*.856,3.101,z-.36,.24)
          break
        }
        case 'low':{
          put('round',0xa14329,x,.413,z-.192,2.377,.697,.469)
          put('low',0xffffff,x,.425,z+.053,2.31,.687,.04)
          for(let s of [-1,1]){
            put('block',0xff511f,x+s*1.045,.11,z-.19,.21,.23,.74)
            put('lamp',0xffff9a,x+s*1.037,.8,z-.188,.16)
          }
          break
        }
        case 'gate':{
          for(let s of [-1,1]){
            put('round',0xc42269,x+s*1.099,1.162,z-.194,.216,2.326,.42)
            put('small',0xffb3d1,x+s*1.101,.683,z+.031,.113,1.22,.036)
            put('block',0xa7316d,x+s*1.1,.086,z-.194,.35,.17,.85)
          }
          put('round',0x9a2468,x,1.958,z-.28,2.499,1.075,.633)
          put('gate',0xffffff,x,1.946,z+.061,2.419,1.03,.012)
          put('small',0xffe9ed,x,1.44,z+.003,2.204,.045,.159)
          break
        }
        case 'train':{
          const limit=Math.max(-62,z-14.7)
          const mid=(limit+Math.min(z+29,4.8))*.5
          const len=Math.min(z+29,4.8)-limit
          const alert=Math.sin(t*18)>-.1
          if(len>0)for(const s of [-1,1]){
            put('ramp',0x594588,x+s*.816,.026,mid,.155,.046,len)
            put('ramp',alert?0xff506c:0xffbb52,x+s*.816,.057,mid,.103,.023,len)
          }
          if(z<0&&z>-45){
            for(let j=1;j<5;j++){
              let zz=z+j*4
              if(zz>=2)continue
              for(const s of [-1,1])put('small',alert?0xff4e64:0xffc664,x+s*.252,.034,zz,.16,.021,.658,-s*.96)
            }
          }
          for(let i=0;i<2;i++){
            const f=z-i*7.38
            put('round',0x5641a0,x,.424,f-3.54,2.235,.794,7.129)
            put('round',0xfef1ff,x,1.502,f-3.55,2.332,2.443,7.164)
            put('round',0xad86ef,x,2.688,f-3.59,2.123,.37,6.81)
            put('round',0x6f65c9,x,2.892,f-3.92,1.27,.235,3.26)
            for(const s of [-1,1]){
              put('small',0xf75199,x+s*1.165,.906,f-3.568,.06,.29,5.987)
              put('small',0xa788fd,x+s*1.168,1.117,f-3.568,.06,.084,5.99)
              for(let q=0;q<4;q++){
                const wz=f-1.284-q*1.48
                put('round',0x392d77,x+s*1.166,1.842,wz,.064,1.094,1.295)
                put('small',0x98eeff,x+s*1.203,1.883,wz,.029,.838,1.108)
                put('small',0xffffff,x+s*1.22,2.172,wz,.013,.084,1.108)
              }
            }
          }
          put('round',0xfc82b6,x,1.44,z-.318,2.349,2.458,.91)
          put('round',0x443572,x,1.836,z+.106,2.135,1.284,.262)
          put('round',0x539ee5,x,1.796,z+.203,1.985,.89,.133)
          put('small',0x8eeeff,x,2.065,z+.274,1.83,.152,.026)
          put('small',0x453175,x,1.775,z+.282,.058,.952,.057)
          put('round',0x372666,x,2.54,z+.129,1.513,.445,.136)
          put('trainLED',0xffffff,x,2.544,z+.205,1.428,.367,.013)
          put('round',0xffedf8,x,.84,z+.151,2.285,.7,.45)
          put('round',0x65409e,x,.343,z+.168,2.24,.308,.372)
          for(const s of [-1,1]){
            put('round',0x422669,x+s*.741,.82,z+.353,.602,.357,.126)
            put('lamp',alert?0xfffdac:0xffcf5f,x+s*.741,.82,z+.42,.476,.233,.061)
            put('lamp',0xff344a,x+s*.924,2.567,z+.18,.166)
            put('small',0xffffff,x+s*.46,1.607,z+.303,.727,.041,.056,0,0,.19*s)
          }
          put('ring',0xfd4686,x,.907,z+.41,.706)
          put('star',0xffb113,x,.912,z+.413,.268,.268,.198)
          break
        }
        case 'deck':{
          const a=Math.atan(RISE/SLOPE)
          const levels=o.levels||1
          for(let j=0;j<levels;j++){
            const bz=z-j*PITCH,base=j*RISE,len=(j===levels-1?12.8:PITCH-SLOPE),center=bz-SLOPE-len/2
            const trim=j?0xffdf6b:mint
            put('ramp',j?0x954de1:0x527ce5,x,base+.564,bz-2.9,2.45,.30,6,0,a)
            if(j)put('ramp',0x6763d6,x,.637,bz-2.9,2.406,1.52,5.86)
            put('ramp',j?0xbd88f8:0x73cafb,x,.61+base/2,center,2.45,1.65+base,len)
            put('ramp',j?0x813fc7:0x5374cd,x,base+1.431,center,1.95,.031,len)
            for(let s of [-1,1]){
              put('block',trim,x+s*1.11,base+.73,bz-2.91,.19,.05,5.97,0,a)
              put('ramp',trim,x+s*1.11,base+1.479,center,.19,.068,len)
              for(let i=1;i<5;i++){
                put('small',pale,x+s*.333,base+.306*i+.054,bz-1.218*i,.166,.042,.813,s*1.02,a*.52,s*a*.91)
              }
              if(j)for(let i=0;i<3;i++){
                put('small',lemon,x+s*1.134,base+1.54,bz-6.41-i*4.19,.128,.21,.128)
                put('star',lemon,x+s*1.134,base+1.784,bz-6.41-i*4.19,.188,.188,.143)
              }
            }
          }
          break
        }
        case 'disc':{
          if((r.magnet||r.boost)&&z> -9.4){
            const m=clamp((9.4+z)*.195,0,1)
            x+=(r.x-x)*m;y+=(r.y+.95-y)*m
            z+=m*4.1
          }
          const a=.55*sin(t*3.65+o.d*.27)
          y+=.044*sin(t*3.59+o.d*.54)
          put('disc',0xffa421,x,y,z,.646,.105,.646,a,PI/2)
          put('ring',0xfff1a1,x,y,z+.034,.655,.655,.63,a)
          put('star',0xffffc9,x+sin(a)*.075,y,z+cos(a)*.075,.222,.222,.22,a,0,t*.56)
          if(z>-25){
            if(y<1.08)put('shade',0x846cd3,x,.016,z,.64,.44,.05,0,-PI/2)
            if(sin(t*5+o.d)>.3)put('glint',0xffffff,x+.204,y+.243,z+.043,.09,.119,.12,0,0,-.27)
          }
          break
        }
        default:{
          const beam=o.type==='magnet'?0xf64b9a:o.type==='star'?lemon:0x00e8e8
          y+=.112*cos(t*4.45)
          put('globe',beam,x,y,z,1.06)
          put('ring',pale,x,y,z,1.084)
          put('ring',beam,x,y,z,1.45,1.45,1,.11,1.19,t*1.8)
          put('shade',0xffffff,x,.015,z,1.21,.82,.01,0,-PI/2)
          if(o.type==='magnet'){
            put('ring',pale,x,y+.041,z+.488,.589)
            put('small',beam,x,y+.266,z+.544,.586,.254,.073)
            for(let s of [-1,1]){
              put('block',pale,x+s*.254,y+.131,z+.505,.101,.235,.105)
              put('block',mint,x+s*.254,y+.245,z+.515,.112,.078,.11)
            }
          }else if(o.type==='shield'){
            put('ring',pale,x,y,z+.487,.635,.687,.57)
            put('glint',pale,x,y,z+.54,.17,.215,.122)
          }else put('star',pale,x,y,z+.54,.34,.34,.223,0,0,t)
        }
      }
      if(o.span>0&&o.type!=='deck')put('shade',0xffffff,x,.014,z-.25,3.83,1.53,.01,0,-PI/2)
    }
  }
  runner(doll,r,t,dt){
    const p=doll.userData.p
    const w=r.swing,up=!r.onGround,fast=r.boost>0,over=r.state==='over'
    this.poseSlide+=(Number(r.slide>0)-this.poseSlide)*Math.min(1,dt*27)
    const sliding=this.poseSlide
    const run=up?0:1-sliding
    const step=sin(w),jump=up?clamp(r.y*.49,0,1):0
    const lateral=clamp((r.lane*LANE-r.x)*.4,-1,1)
    this.tilt+=(lateral-this.tilt)*Math.min(1,dt*13)
    if(over)this.roll=Math.min(this.roll+dt*4,1)
    const fall=this.roll,impact=r.landing/.145
    const lean=this.tilt
    const h=run*(.071*abs(sin(w))-.024)-impact*.071
    doll.scale.setScalar(.626)
    doll.position.set(r.x,r.y+h-.144*sliding+.08*fast,0)
    doll.rotation.set(0,PI-lean*.26,0)
    p.body.position.y=.82-.13*sliding
    p.body.rotation.set(.166+.16*jump-.075*fast-1.18*sliding-1.14*fall,.076*step*run,-.048*step*run+.16*lean+.18*fall)
    p.head.rotation.set(-.109+.033*cos(2*w)*run+.37*sliding+.06*jump,-.067*step*run,.035*sin(w+.53)*run-.065*lean)
    p.eyes.scale.y=1
    for(const s of [-1,1]){
      const side=s<0?'L':'R'
      const f=step*s,back=cos(w)*s
      p['arm'+side].rotation.set(f*.85*run-.18+.3*sliding+(up?.24*s:0),-.11*s,s*(.181+.16*abs(step)*run+.37*sliding+jump*.69+fast*.34+fall*.65))
      p['wrist'+side].rotation.set(-.66-.29*run-.16*back*run+.54*fast,0,0)
      p['leg'+side].rotation.set(-f*.89*run-.16-.38*run*.26-.72*sliding+(up?.63*s-.47:0)-.32*fall,0,s*(.08+.1*jump))
      p['knee'+side].rotation.set((.12+Math.max(0,-back)*1.29)*run+.21*sliding+(up?.76+.43*s:0)+fall*.39,0,0)
      const tail=p['tail'+side]
      if(tail)tail.rotation.set(.23+sin(w*2+.35)*.104*run+jump*.14+1.15*sliding,0,(.067+.08*cos(w)*run+.063*jump)*s+lean*.17)
    }
    const g=this.g
    let floor=0
    for(const o of r.items)if(o.type==='deck'&&!o.used&&abs(r.x-o.x)<1.32&&o.d<=r.d&&o.d+o.span>=r.d)floor=topOf(o,r.d)
    g.put('shade',0xffffff,r.x,floor+.062,0,1.9-jump*.39,1.27+sliding*.84,.1,0,-PI/2)
    if(r.shield||r.safe>.11){
      g.put('bubble',r.shield?mint:lemon,r.x,r.y+.954,0,1.12)
      g.put('ring',r.shield?mint:pale,r.x,r.y+.996,0,2.19,2.19,.31,0,-.45,t*.9)
    }
    if(fast){
      g.put('ring',lemon,r.x,r.y,.21,2.04,1.9,1,0,-PI/2)
      g.put('star',mint,r.x,r.y+.025,.11,.86,.98,.51,0,-PI/2,t*2.7)
      for(let s of [-1,1])for(let i=0;i<4;i++)g.put('small',[mint,pale,rose,lemon][i],r.x+s*(.27+i*.16),r.y-.15,.99,.112,.069,1.88+.39*cos(t*17+i),0,.104)
    }
  }
  draw(render,r,doll,ratio,dt){
    const cam=this.camera, t=r.time
    const mobile=clamp((1.15-ratio)/.72,0,1)
    this.turn.value=(this.reduced?.33:1)*(.0035*sin(r.d*.0088)+.0019*sin(r.d*.018))
    this.lite=render.getPixelRatio()<Math.min(1,devicePixelRatio)*.92
    this.scene.fog.far=this.lite?71:97
    this.g.start()
    this.streets(r,t)
    this.furniture(r,t)
    this.runner(doll,r,t,dt)
    this.effects(dt)
    this.g.finish()
    this.flash=Math.max(0,this.flash-dt*3.6)
    const fast=r.boost>0?1:0
    this.ch+=(fast-this.ch)*Math.min(1,dt*5)
    this.cx+=(r.x-this.cx)*Math.min(1,dt*12)
    this.cy+=(r.y-this.cy)*Math.min(1,dt*6.5)
    cam.fov=54+mobile*15+(this.reduced?0:3.4*this.ch+(r.speed-12)*.17)
    cam.aspect=ratio
    cam.updateProjectionMatrix()
    const shake=this.reduced?0:this.flash
    cam.position.set(this.cx*(.36+.37*mobile)+.093*shake*sin(61*t),3.51+mobile*1.18+this.cy*.51,6.1+mobile*.9)
    cam.rotation.set(-.226-.012*mobile+.023*this.cy,0,(this.reduced?0:this.tilt*.032)+shake*.024)
    render.render(this.scene,cam)
  }
}
