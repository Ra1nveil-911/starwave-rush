import test from 'node:test'
import assert from 'node:assert/strict'
import {Run,STEP,LANE,CHARGE,FLIGHT} from '../src/run.js'
const ticks=(r,n)=>{for(let k=0;k<n;k++)r.step()}
function practice(){
  const r=new Run(20)
  r.start()
  r.items=[]
  r.rowD=999
  return r
}
test('idle, pause, resume, crash and repeat',()=>{
  const r=new Run(88)
  ticks(r,720)
  assert.equal(r.d,0)
  r.start()
  ticks(r,105)
  r.pause()
  const s=JSON.stringify(r)
  r.act('left')
  ticks(r,990)
  assert.equal(JSON.stringify(r),s)
  r.resume()
  ticks(r,600)
  assert.equal(r.state,'over')
  assert.equal(r.cause,'speaker')
  const d=r.d
  r.act('jump')
  ticks(r,100)
  assert.equal(r.d,d)
  assert.equal(new Run(88).score,0)
})
test('safe clear and matching crash for every barrier',()=>{
  for(const [type,move,span] of [['low','jump',.42],['gate','slide',.52],['wall','left',2.96]]){
    for(const action of [true,false]){
      const r=practice()
      r.add(type,0,5,0,span)
      if(action)r.act(move)
      ticks(r,110)
      assert.equal(r.state,action?'run':'over',type)
    }
  }
})
test('lane boundaries, double movement and a midair dive',()=>{
  const r=practice()
  for(let j=0;j<4;j++)r.act('left')
  ticks(r,30)
  assert.equal(r.x,-LANE)
  r.act('right');r.act('right');r.act('jump')
  ticks(r,45)
  assert.equal(r.x,LANE)
  assert.ok(r.y>1.9)
  r.act('slide')
  ticks(r,16)
  assert.equal(r.y,0)
  assert.ok(r.slide>.4)
})
test('shield expires after one collision, magnet and fever cross lanes',()=>{
  const r=practice()
  r.add('shield',0,1,1)
  r.add('magnet',0,1,1)
  r.add('disc',1,2,.75)
  r.add('wall',0,6,0,2.96)
  r.add('wall',0,29,0,2.96)
  ticks(r,120)
  assert.equal(r.discs,1);assert.equal(r.shield,0);assert.ok(r.safe>0)
  ticks(r,300)
  assert.equal(r.state,'over')
  const f=practice()
  for(let i=0;i<CHARGE;i++)f.add('disc',0,i*.1,.8)
  f.add('wall',0,5,0,2.96)
  for(let i=0;i<120&&!f.boost;i++)f.step()
  assert.equal(f.boost,FLIGHT)
  ticks(f,180)
  assert.ok(f.boost>0&&f.y>2.6&&f.charge===0)
  ticks(f,Math.ceil((FLIGHT+.65)/STEP)-180)
  assert.ok(!f.boost&&f.onGround&&f.safe>0)
})
test('ramp rises smoothly, then lands',()=>{
  const r=practice()
  r.add('deck',0,.3,0,18.6)
  ticks(r,90)
  assert.ok(r.onGround&&r.y===1.44)
  ticks(r,160)
  assert.ok(r.onGround&&r.y===0)
})
test('long play through repeated districts, with and without buffs',()=>{
  for(let seed=0;seed<8;seed++){
    let changes=0
    const r=new Run(seed,ev=>{if(ev==='area')changes++})
    r.start()
    let max=0
    for(let i=0;i<34000;i++){
      const o=r.rows.find(row=>row.d>r.d)
      if(!o)throw new Error('stream stalled')
      const sec=(o.d-r.d)/r.speed
      if(sec<.86&&r.lane!==o.route) r.act(o.route>r.lane?'right':'left')
      if(sec<=.38&&!o.did){
        if(o.action==='low')r.act('jump')
        if(o.action==='gate')r.act('slide')
        o.did=true
      }
      if(seed%2===0)r.items=r.items.filter(x=>x.span)
      r.step()
      max=Math.max(max,r.items.length)
      assert.equal(r.state,'run','seed '+seed+' at '+r.d+' cause '+r.cause+' lane '+r.lane+' row '+JSON.stringify(o))
    }
    assert.ok(r.d>5500&&r.speed<35&&max<130&&changes>=15)
    if(seed%2)assert.ok(r.discs>500)
  }
})
