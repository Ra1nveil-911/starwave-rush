// Fixed-step simulation. Distance is measured along the centerline in metres.
export const STEP=1/120, LANE=2.72, DISTRICT=360, CHARGE=56, FLIGHT=4.5
export const areas=['云朵商街','星糖海湾','霓虹夜市','樱花邮局','极光冰港','月面乐园']
export const districtAt=(d,start=0)=>(Math.floor(Math.max(0,d)/DISTRICT)+start)%areas.length
export const specials=[
  {key:'speaker',action:'low',name:'弹跳音箱',move:'跳过音箱',span:1.05},
  {key:'wave',action:'low',name:'翻卷海浪',move:'跳过海浪',span:1.52},
  {key:'laser',action:'gate',name:'霓虹光栅',move:'下滑穿过',span:1.36},
  {key:'parcel',action:'wall',name:'速递邮车',move:'沿星碟变道',span:3.34},
  {key:'crystal',action:'low',name:'破冰尖峰',move:'跳过冰峰',span:1.14},
  {key:'saucer',action:'gate',name:'低空飞碟',move:'滑过飞碟',span:1.73}
]
export function movingX(o,d){
  if(o.special!=='parcel')return o.x
  const t=clamp((o.d-d)/speedAt(o.d)/1.48,0,1)
  return o.x+o.side*t*t*(3-2*t)*2.92
}
export const clamp=(n,a,b)=>Math.min(b,Math.max(a,n))
export function random(seed) {
  let state=seed|0
  return () => {
    state=(state+0x6D2B79F5)|0
    let z=Math.imul(state^state>>>15,1|state)
    z=z+Math.imul(z^z>>>7,61|z)^z
    return ((z^z>>>14)>>>0)/4294967296
  }
}
export const speedAt=d=>12.4+13.1*(1-Math.exp(-d/889))
const lanes=[-1,0,1]
export const RISE=1.44, PITCH=14, SLOPE=5.8
export function topOf(o,d){
  if(o.type!=='deck')return 0
  let height=0
  for(let j=0;j<(o.levels||1);j++)height+=RISE*clamp((d-o.d-j*PITCH)/SLOPE,0,1)
  return height
}
// The encounter point stays fixed for the generator. The train is moving
// towards that point at 60 percent of the runner's current speed.
export const front=(o,d)=>o.type==='train'?o.d+(o.d-d)*.6:o.d
export class Run {
  constructor(seed=Date.now(),notify=()=>{},start=0){
    this.seed=seed
    this.rnd=random(seed)
    this.notify=notify
    this.state='ready'
    this.d=0
    this.speed=speedAt(0)
    this.x=this.lane=this.y=this.vy=this.time=this.swing=0
    this.onGround=true
    this.slide=this.queue=this.grace=this.landing=0
    this.boost=this.magnet=this.shield=this.safe=0
    this.discs=this.bonus=this.streak=this.charge=this.bestStreak=0
    this.startArea=this.area=start
    this.shifts=this.sequence=0
    this.previousFeature=-5
    this.rowD=41
    this.route=0
    this.items=[]
    this.rows=[]
    this.events=[]
    this.fill()
  }
  get score(){return Math.floor(this.d*5)+this.bonus}
  start(){if(this.state==='ready') this.state='run'}
  pause(){if(this.state==='run')this.state='pause'}
  resume(){if(this.state==='pause')this.state='run'}
  add(type,lane,d,y=0,span=0){
    const o={type,lane,d,y,span,x:lane*LANE,used:false,pass:false}
    this.items.push(o)
    return o
  }
  fill(){
    while (this.rowD<this.d+142) this.nextRow()
  }
  nextRow(){
    // First rows introduce each move. After that we sample a reachable path
    // first and decorate the other two lanes independently of the player.
    const r=this.rnd,id=this.sequence++,d=this.rowD,prev=this.route
    const level=clamp(d/1200,0,1)
    const vel=speedAt(d)
    let levels=1
    const express=id===2||id>4&&id%5===2
    let route=prev
    let action='free'
    let gift=''
    let kinds=['free','free','free']
    if(id===0)action='low'
    if(id===1)action='gate'
    if(id===2){route=-1;kinds=['free','train','wall']}
    if(id===3){action='deck';levels=2;gift='magnet';kinds=['free','low','free']}
    if(id>3){
      if(r()<.69){
        const candidates=lanes.filter(n=>Math.abs(n-prev)===1)
        route=candidates[Math.floor(r()*candidates.length)]
      }
      const v=r()
      action=v<.43?'free':v<.67?'low':v<.89?'gate':'deck'
      for(let lane of lanes){
        if(lane===route)continue
        const t=r()
        kinds[lane+1]=t<.21-.16*level?'free':t<.56?'wall':t<.79?'low':'gate'
      }
      if(route!==prev && action==='free')kinds[prev+1]='wall'
      if(kinds.every(x=>x==='free')&&action==='free')kinds[(route+2)%3]='wall'
      if(id%6===3&&!express)action='deck'
      if(action==='deck')levels=id%6===3?2:r()<.54?2:1
      if(express){
        if(route===prev)route=prev===0?(r()<.5?-1:1):0
        kinds[prev+1]='train'
        action='free'
        if(d>850&&r()<.32){
          for(let l of lanes)if(l!==route)kinds[l+1]='train'
        }
      }
      if(id%10===1)gift='magnet'
      if(id%10===8)gift='star'
      if(id%18===10)gift='shield'
    }
    const area=districtAt(d,this.startArea)
    const theme=specials[area]
    const feature=!express&&action!=='deck'&&(id===0&&theme.action==='low'||id===1&&theme.action==='gate'||id>3&&id-this.previousFeature>=3)
    if(feature){
      this.previousFeature=id
      if(theme.action==='wall'){
        if(route===prev)route=prev===0?(id%2?1:-1):0
        action='free'
        kinds[prev+1]='wall'
      }else action=theme.action
    }
    const introParcel=area===3&&id===0
    if(introParcel)kinds[2]='wall'
    // A delivery van entering the centre from an outer lane needs room to turn.
    if(feature&&theme.action==='wall'&&prev===0)kinds[1-route]='free'
    kinds[route+1]=action
    const span=18.6+(levels-1)*PITCH
    const row={id,d,route,action,kinds,levels,express,area}
    this.rows.push(row)
    for(let l of lanes){
      const type=kinds[l+1]
      if(type==='free')continue
      const o=this.add(type,l,d,0,type==='deck'?span:type==='train'?14.7:type==='wall'?2.96:type==='low'?.42:.52)
      o.row=id
      if((feature&&l===(theme.action==='wall'?prev:route))||(introParcel&&l===1)){
        o.special=theme.key
        o.span=theme.span
        o.side=l===0?-route:l
        row.feature=o
      }
      if(type==='deck')o.levels=levels
    }
    const interval=vel*(1.68-.55*level+r()*.23)
    const space=action==='deck'?span+interval:express?interval+9.2:interval
    // Floating records draw the ideal jump curve. A gap after each obstacle
    // leaves room for landing or changing lane.
    const a=id===0?12:Math.max(this.lastEnd+5,d-vel*.82)
    let first=a
    const deck={type:'deck',d,levels}
    if(action==='low'&&gift)this.add(gift,route,d-vel*.54,1)
    if(action==='low'){
      for(let j=-3;j<=3;j++){
        const off=j*.102
        this.add('disc',route,d+off*vel,.74+Math.max(0,1.95-12.5*off*off))
      }
      for(let k=first;k<d-vel*.306-1.9;k+=3.05)this.add('disc',route,k,.86)
    }else{
      let end=action==='deck'?d+span-1:d+3
      let pickupD=action==='deck'?d+(levels-1)*PITCH+9:d-4
      if(gift)this.add(gift,route,pickupD,action==='deck'?topOf(deck,pickupD)+.98:1.02)
      for(let k=first;k<end;k+=2.94){
        if(gift&&Math.abs(k-pickupD)<2)continue
        const elev=action==='deck'?topOf(deck,k):0
        this.add('disc',route,k,elev+(action==='gate'&&Math.abs(k-d)<3?.51:.86))
      }
    }
    this.lastEnd=d+(action==='deck'?span:0)
    this.route=route
    this.rowD=d+space
  }
  act(cmd){
    if(this.state!=='run')return
    if(cmd==='left'||cmd==='right'){
      const lane=clamp(this.lane+(cmd==='left'?-1:1),-1,1)
      if(this.lane!==lane){
        this.lane=lane
        this.shifts++
        this.notify('lane',cmd)
      }
      return
    }
    if(this.boost>0)return
    if(cmd==='jump'){
      if(this.onGround||this.grace>0){
        this.slide=this.grace=this.queue=0
        this.vy=9.95
        this.onGround=false
        this.notify('jump')
      }else if(this.vy<0)this.queue=.123
    }
    if(cmd==='slide'){
      this.queue=0
      this.slide=.71
      if(!this.onGround)this.vy=-18.4
      this.notify('slide')
    }
  }
  pickup(o){
    o.used=true
    if(o.type==='disc'){
      this.discs++
      this.streak++
      this.bestStreak=Math.max(this.streak,this.bestStreak)
      this.bonus+=10*(this.boost>0?3:this.streak>=12?2:1)
      this.notify('disc',o)
      if(this.boost<=0){
        this.charge=Math.min(CHARGE,this.charge+1)
        this.releaseCharge()
      }
    }else{
      if(o.type==='magnet')this.magnet=9
      if(o.type==='shield')this.shield=1
      if(o.type==='star')this.bonus+=500
      this.notify(o.type,o)
    }
  }
  releaseCharge(){
    if(this.charge<CHARGE)return
    if(this.items.some(o=>o.type==='deck'&&o.levels===2&&Math.abs(this.x-o.x)<1.23&&this.d>=o.d-4&&this.d<o.d+PITCH+SLOPE+3.5))return
    this.boost=FLIGHT
    this.charge=0
    this.slide=this.vy=this.queue=0
    this.notify('fever')
  }
  hit(o){
    if(this.safe>0||this.boost>0||o.used)return
    this.streak=0
    if(this.shield){
      this.shield=0
      this.safe=1.45
      o.used=true
      this.notify('break',o)
    }else{
      this.state='over'
      this.cause=o.special||o.type
      this.notify('over',o)
    }
  }
  step(dt=STEP){
    if(this.state!=='run')return
    const boost=this.boost>0
    this.time+=dt
    for(const k of ['slide','queue','magnet','safe','grace','landing','boost'])this[k]=Math.max(0,this[k]-dt)
    if(boost&&!this.boost){
      this.safe=1.25
      this.vy=-3
      this.notify('land')
    }
    this.speed=speedAt(this.d)*(this.boost?1.33:1)
    this.d+=dt*this.speed
    if(this.charge>=CHARGE)this.releaseCharge()
    this.swing+=dt*(11+this.speed*.27)
    const area=districtAt(this.d,this.startArea)
    if(this.area!==area){this.area=area;this.notify('area',area)}
    const dx=this.lane*LANE-this.x
    const move=dt*(14.8+this.speed*.21)
    this.x+=clamp(dx,-move,move)
    let floor=0
    for(const o of this.items){
      if(o.type!=='deck'||o.used||this.d<o.d||this.d>o.d+o.span||Math.abs(o.x-this.x)>1.23)continue
      const y=topOf(o,this.d)
      if(this.y>=y-.144)floor=Math.max(floor,y)
      else if(this.safe<=0&&this.boost<=0)this.hit(o)
      if(this.state!=='run')return
    }
    if(this.boost){
      this.y+=(3.48-this.y)*Math.min(1,dt*10.5)
      this.onGround=false
      this.vy=0
    }else{
      this.vy-=24.9*dt
      this.y+=this.vy*dt
      if(this.y<=floor){
        if(!this.onGround&&this.vy<-4){
          this.landing=.145
          this.notify('step')
        }
        this.y=floor
        this.onGround=true
        this.vy=0
        if(this.queue>0)this.act('jump')
      }else if(this.onGround){
        this.grace=.089
        this.onGround=false
      }
    }
    for(const o of this.items){
      if(o.used||o.type==='deck')continue
      const dz=front(o,this.d)-this.d,ax=Math.abs(movingX(o,this.d)-this.x)
      if(o.special&&!o.warned&&dz<this.speed*1.25&&dz>0){
        o.warned=true
        if(!this.boost&&o.row>3)this.notify('feature',o)
      }
      if(o.type==='train'&&!o.warned&&dz<this.speed*1.6*(o.row===2?1.46:1.92)&&dz>0){
        o.warned=true
        const row=this.rows.find(v=>v.id===o.row)
        if(row&&!row.warned){row.warned=true;this.notify('warning',row)}
      }
      if(o.span){
        if(dz>.29||dz< -o.span-.17||ax>1.08||this.safe||this.boost)continue
        if(o.type==='low'&&this.y>.72)continue
        if(o.type==='gate'&&this.slide>0&&this.y<.25)continue
        this.hit(o)
        if(this.state!=='run')return
      }else{
        const magnetic=o.type==='disc'&&(this.magnet>0||this.boost>0)
        if(dz> (magnetic?4.8:1.05))continue
        const high=this.slide?.46:.91
        if(dz>=-1.03&&(magnetic||this.boost||(ax<.92&&Math.abs(this.y+high-o.y)<.99)))this.pickup(o)
        else if(dz< -1.1&&!o.pass&&o.type==='disc'){this.streak=0;o.pass=true}
      }
    }
    if(this.items.length&&this.items[0].d+this.items[0].span<this.d-11){
      this.items=this.items.filter(o=>o.d+o.span>this.d-10)
      this.rows=this.rows.filter(o=>o.d>this.d-34)
    }
    this.fill()
  }
}
