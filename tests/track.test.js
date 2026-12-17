import test from 'node:test'
import assert from 'node:assert/strict'
import {Run,LANE,CHARGE,front,FLIGHT} from '../src/run.js'
function training(){
  const r=new Run(19)
  r.start()
  r.items=[]
  r.rowD=900
  return r
}
function until(r,metres){
  while(r.d<metres&&r.state==='run')r.step()
}
test('train moves towards runner and still blocks while tail passes',()=>{
  for(let d of [0,21,31]){
    const r=training()
    const o=r.add('train',0,20,0,14.7)
    assert.ok(front(o,0)>front(o,11))
    if(d){r.x=-LANE;r.lane=-1;until(r,d);r.act('right')}
    until(r,44)
    assert.equal(r.state,d===31?'run':'over')
    if(r.state==='over')assert.equal(r.cause,'train')
  }
})
test('two climbs with a landing and a delayed boost at the summit',()=>{
  const r=training()
  const ramp=r.add('deck',0,2,0,32.6)
  ramp.levels=2
  until(r,11)
  assert.equal(r.y,1.44)
  r.charge=CHARGE-1
  r.pickup(r.add('disc',0,r.d,2.31))
  assert.equal(r.boost,0)
  until(r,19)
  assert.ok(r.y>1.44&&r.y<2.88)
  until(r,24)
  assert.equal(r.y,2.88)
  assert.equal(r.boost,0)
  until(r,27)
  assert.ok(r.boost>FLIGHT-.25&&r.boost<=FLIGHT)
})
test('18 row shield interval and a clear route on all express rows',()=>{
  const r=new Run(939)
  while(r.sequence<180)r.nextRow()
  const trains=r.rows.filter(o=>o.kinds.includes('train'))
  assert.ok(trains.length>30&&trains.some(o=>o.kinds.filter(v=>v==='train').length===2))
  assert.ok(trains.every(o=>o.kinds[o.route+1]==='free'))
  assert.equal(r.items.filter(o=>o.type==='shield').length,10)
  assert.ok(r.items.find(o=>o.type==='deck').levels===2)
})
