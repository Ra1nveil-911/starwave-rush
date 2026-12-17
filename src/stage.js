import * as T from 'three'
import {pose,light} from './doll.js'
import {shadowTexture,paint} from './paint.js'

export class Stage{
  constructor(){
    this.scene=new T.Scene()
    this.camera=new T.OrthographicCamera(-1,1,1,-1,.3,60)
    this.camera.position.set(0,0,10)
    light(this.scene)
    this.root=new T.Group()
    this.scene.add(this.root)
    this.player=new T.Group()
    this.root.add(this.player)
    const deck=new T.Group()
    this.root.add(deck)
    this.deck=deck
    deck.rotation.x=.185
    deck.position.set(0,-.024,0)
    function plate(rad,h,y,c){
      const m=new T.Mesh(new T.CylinderGeometry(rad,rad*.985,h,80),new T.MeshPhongMaterial({color:c,shininess:58}))
      m.position.y=y
      deck.add(m)
      return m
    }
    plate(1.231,.086,-.114,0x7956ce)
    plate(1.263,.069,-.052,0xffb3e3)
    plate(1.271,.034,-.012,0xffffff)
    const tex=paint(512,512,(c,w,h)=>{
      c.translate(256,256)
      const g=c.createConicGradient?.(0,0,0)
      if(g){
        const a=['#b097fa','#90fcff','#ffe0ec','#ca91ff','#adeafe','#ebf8ff','#ffbef3','#b097fa']
        a.forEach((x,i)=>g.addColorStop(i/(a.length-1),x))
      }
      c.fillStyle=g||'#ac89ff'
      c.fillRect(-256,-256,512,512)
      const ring=(r,width,cx)=>{
        c.strokeStyle=cx;c.lineWidth=width
        c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.stroke()
      }
      for(let j=0;j<17;j++)ring(102+j*8,1.74,'#8162cb72')
      ring(248,7,'white');ring(236,4,'#9e6aff')
      ring(87,18,'#faf5ff');ring(58,44,'#ff73b9')
    })
    const record=new T.Mesh(new T.CircleGeometry(1.263,80),new T.MeshBasicMaterial({map:tex}))
    record.rotation.x=-Math.PI/2
    record.position.y=.009
    this.record=record
    deck.add(record)
    const shadow=new T.Mesh(new T.PlaneGeometry(1.62,1.34),new T.MeshBasicMaterial({map:shadowTexture(),transparent:true,opacity:.66,depthWrite:false}))
    shadow.rotation.x=-Math.PI/2
    shadow.position.y=.028
    deck.add(shadow)
    this.turn=0
    this.index=0
  }
  show(doll,i){
    this.player.clear()
    this.player.add(doll)
    this.index=i
    this.turn=1
    doll.scale.setScalar(1)
    doll.position.set(0,.039,0)
    doll.rotation.set(0,-.12,0)
  }
  layout(w,h,box){
    const x=box.left+box.width*.5,y=box.top+box.height*.481
    const scale=Math.min(box.height/4.02,box.width/2.61)
    const cam=this.camera
    cam.left=-w/2;cam.right=w/2;cam.top=h/2;cam.bottom=-h/2
    cam.updateProjectionMatrix()
    this.root.scale.setScalar(scale)
    this.root.position.set(x-w*.5,h*.5-y-1.39*scale,-2*scale)
    cam.position.z=3*scale
    cam.far=9*scale
    cam.updateProjectionMatrix()
  }
  draw(renderer,clock,dt,reduced){
    const d=this.player.children[0]
    if(!d)return
    const t=reduced?.48:clock
    this.turn=reduced?0:Math.max(0,this.turn-dt*4)
    pose(d,t,this.index)
    d.rotation.y=-.15+.127*Math.sin(.92*t)+.86*this.turn**2
    d.position.y=.059+this.turn*.13+.019*Math.sin(t*2.85)
    this.deck.rotation.y=.033*Math.sin(t*1.72)
    this.record.rotation.z=.14*t
    renderer.render(this.scene,this.camera)
  }
}
