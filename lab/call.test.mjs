import test from 'node:test'
import assert from 'node:assert/strict'
import '../docs/logic.js'

test('identical kills can conceal opposite timing constraints',()=>{
  const [early,late]=Swing.drillMarks()
  assert.deepEqual(Swing.callCheck(early,250,1600),{result:'after',gap:550})
  assert.deepEqual(Swing.callCheck(late,250,1600),{result:'before',gap:250})
  assert.deepEqual(Swing.callCheck(late,900,1600),{result:'after',gap:200})
  assert.deepEqual(Swing.callCheck(early,0,1600),{result:'after',gap:300})
})
test('both boundaries and everything inside are uncertain',()=>{
  const window={inside:500,outside:700}
  for(const delay of [500,501,600,699,700])assert.deepEqual(Swing.callCheck(window,delay,1600),{result:'unclear'})
  assert.deepEqual(Swing.callCheck(window,499,1600),{result:'before',gap:1})
  assert.deepEqual(Swing.callCheck(window,701,1600),{result:'after',gap:1})
})
test('missing, reversed and out-of-range marks cannot support an inference',()=>{
  for(const marks of [null,{}, {inside:null,outside:600},{inside:700,outside:700},
    {inside:780,outside:770},{inside:-2001,outside:-100},{inside:100,outside:1601},
    {inside:-10.2,outside:800}]){
    assert.deepEqual(Swing.callCheck(marks,250,1600),{result:'invalid'})
  }
  assert.deepEqual(Swing.callCheck({inside:10,outside:50},-1,1600),{result:'invalid'})
  assert.deepEqual(Swing.callCheck({inside:-10,outside:300},900,640),{result:'post'})
})
test('no overlap between definite and uncertain outcomes across a sweep of call times',()=>{
  for(let t=0;t<1600;t++){
    const {result,gap}=Swing.callCheck({inside:100,outside:550},t,1600)
    assert.equal(result,t<100?'before':t<=550?'unclear':'after')
    if(gap!==undefined)assert.ok(gap>0)
  }
})
