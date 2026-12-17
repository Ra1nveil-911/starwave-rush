import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {crew} from './crew.js'
const loader = new GLTFLoader()
export function light(scene) {
  const amb = new T.HemisphereLight(0xfffbff,0xffe1fc,2.21)
  const key = new T.DirectionalLight(0xfff7ea,1.55)
  key.position.set(-3,6,4)
  const rim = new T.DirectionalLight(0xb5efff,2.13)
  rim.position.set(3,3,-4)
  const fill=new T.DirectionalLight(0xffe4f3,.41)
  fill.position.set(0,-1,4)
  scene.add(amb,key,rim,fill)
}
export async function doll(index){
  const key=crew[index].key
  const {scene:root}=await loader.loadAsync('./assets/'+key+'.glb')
  const mat=new T.MeshPhongMaterial({vertexColors:true,shininess:26,specular:0x21172c})
  const p={}
  root.traverse(o=>{if(o.isMesh){
    o.material.dispose()
    o.material=mat
    p[o.name.slice(key.length+1)]=o
  }})
  root.userData.p=p
  return root
}
export function pose(d,t,i=0){
  let p=d.userData.p
  p.body.position.y=.82+Math.sin(t*2.85)*.035
  p.body.rotation.set(.045,.04*Math.sin(t*1.7),.028)
  p.head.rotation.set(-.026+Math.cos(t*2.85)*.032,.07*Math.cos(t*1.2),-.11+.045*Math.sin(t*1.5))
  p.eyes.scale.y=Math.abs(Math.cos(t*1.21+.44))<.054?.06:1
  p.armL.rotation.set(-.26,0,-.42+.15*Math.sin(t*2.4))
  p.armR.rotation.set(-.7,-.25,1.02+.1*Math.sin(t*2.3))
  p.wristL.rotation.x=-.31
  p.wristR.rotation.set(-1.05+.23*Math.cos(5*t),.21,.52)
  p.legL.rotation.set(-.16,.08,-.16)
  p.kneeL.rotation.x=.14
  p.legR.rotation.set(.28,-.19,.31)
  p.kneeR.rotation.x=.64
  if(p.tailL) {
    p.tailL.rotation.x=.14*Math.sin(t*2.6)
    p.tailR.rotation.x=-.14*Math.sin(t*2.6)
    p.tailL.rotation.z=-.086-.09*Math.cos(t*2.1)
    p.tailR.rotation.z=.086+.09*Math.cos(t*2.1)
  }
}
