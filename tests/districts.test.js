import test from 'node:test'
import assert from 'node:assert/strict'
import {Run} from '../src/run.js'
function go(r,d){
  while(r.d<d&&r.state==='run')r.step()
}
test('the old charge threshold no longer launches, one flight ends after 4.5 seconds',()=>{
  const r=new Run(9)
  r.items=[];r.rowD=888
  r.start()
  for(let i=0;i<55;i++)r.pickup(r.add('disc',0,r.d))
  assert.equal(r.boost,0)
  r.pickup(r.add('disc',0,r.d))
  assert.equal(r.boost,4.5)
  for(let i=0;i<535;i++)r.step()
  assert.ok(r.boost>0)
  for(let i=0;i<8;i++)r.step()
  assert.equal(r.boost,0)
  assert.equal(r.charge,0)
})
test('all six special hazards stop an idle player and accept the posted move',()=>{
  for(let a=0;a<6;a++){
    for(const act of [false,true]){
      const r=new Run(45,()=>{},a)
      r.start()
      const item=r.items.find(x=>x.special)
      assert.ok(item)
      r.items=[item]
      r.rowD=555
      r.d=item.d-7
      r.x=item.x
      r.lane=item.lane
      if(act)r.act(item.type==='low'?'jump':item.type==='gate'?'slide':'left')
      go(r,item.d+6)
      assert.equal(r.state,act?'run':'over',item.special)
      if(!act)assert.equal(r.cause,item.special)
    }
  }
})
test('each starting district can complete two circuits without any pickups',()=>{
  for(let a=0;a<6;a++){
    const seen=[a],hits=new Set()
    const r=new Run(200+a,(name,data)=>{if(name==='area')seen.push(data)},a)
    r.start()
    let last=-1
    while(r.d<4321){
      if(last!==r.sequence){
        r.items=r.items.filter(x=>x.span)
        last=r.sequence
      }
      const next=r.rows.find(x=>x.d>r.d)
      const seconds=(next.d-r.d)/r.speed
      if(seconds<.72&&r.lane!==next.route)r.act(next.route>r.lane?'right':'left')
      if(seconds<.35&&!next.did){
        next.did=true
        if(next.feature)hits.add(next.feature.special)
        if(next.action==='low')r.act('jump')
        if(next.action==='gate')r.act('slide')
      }
      r.step()
      assert.equal(r.state,'run','start='+a+' d='+r.d+' cause='+r.cause)
    }
    assert.equal(r.discs,0)
    assert.equal(hits.size,6)
    assert.deepEqual(seen,Array.from({length:13},(_,i)=>(a+i)%6))
  }
})
