// Original 132 BPM electro-pop loop. Audio starts with the first user gesture.
const pitch=n=>440*Math.pow(2,(n-69)/12)
export class Radio{
  constructor(enabled){
    this.enabled=enabled
    this.playing=false
    this.fever=false
    this.part=0
  }
  unlock(){
    if(!this.enabled)return
    if(!this.ac){
      const Context=window.AudioContext||window.webkitAudioContext
      if(!Context)return
      try{
        const a=this.ac=new Context()
        this.out=a.createGain()
        this.out.gain.value=.52
        const limit=a.createDynamicsCompressor()
        this.out.connect(limit).connect(a.destination)
        this.noise=a.createBuffer(1,Math.floor(a.sampleRate*.24),a.sampleRate)
        const samples=this.noise.getChannelData(0)
        for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1
      }catch{this.ac=null;this.enabled=false;return}
    }
    if(this.ac.state==='suspended')this.ac.resume().catch(()=>{})
  }
  toggle(){
    this.enabled=!this.enabled
    this.unlock()
    if(this.ac)this.out.gain.setTargetAtTime(this.enabled?.52:0,this.ac.currentTime,.012)
    if(this.enabled)this.fx('select')
  }
  tone(hz,duration,gain,shape='sine',end=0,delay=0){
    if(!this.ac||!this.enabled)return
    const a=this.ac,at=a.currentTime+delay,osc=a.createOscillator(),v=a.createGain()
    osc.frequency.setValueAtTime(hz,at)
    if(end)osc.frequency.exponentialRampToValueAtTime(end,at+duration)
    osc.type=shape
    v.gain.setValueAtTime(.0001,at)
    v.gain.exponentialRampToValueAtTime(gain,at+.006)
    v.gain.exponentialRampToValueAtTime(.0001,at+duration)
    osc.connect(v).connect(this.out);osc.start(at);osc.stop(at+duration+.01)
  }
  hat(time,duration,gain,high){
    const a=this.ac,noise=a.createBufferSource(),v=a.createGain(),f=a.createBiquadFilter()
    noise.buffer=this.noise
    f.type='highpass';f.frequency.value=high
    v.gain.setValueAtTime(gain,time);v.gain.exponentialRampToValueAtTime(.0001,time+duration)
    noise.connect(f).connect(v).connect(this.out);noise.start(time);noise.stop(time+duration)
  }
  play(reset=true){
    this.unlock()
    if(reset)this.part=0
    this.playing=true
    this.next=(this.ac?.currentTime||0)+.02
  }
  stop(){this.playing=false}
  update(fever,zone){
    this.fever=fever
    const a=this.ac
    if(!this.playing||!this.enabled||!a||a.state!=='running')return
    if(this.next<a.currentTime-.1)this.next=a.currentTime+.014
    while(this.next<a.currentTime+.12){
      const d=Math.max(.001,this.next-a.currentTime),beat=this.part%16,bar=(this.part>>4)%8
      const bass=[45,41,48,43,45,41,43,40][bar]
      const chord=[[69,72,76,79],[65,69,72,76],[67,72,76,83],[67,71,74,81],[69,72,76,81],[65,69,72,76],[67,71,74,81],[64,68,71,76]][bar]
      if([0,6,8,11].includes(beat)||fever&&beat%4===0)this.tone(155,.21,.4,'sine',39,d)
      if(beat%8===4){
        this.hat(a.currentTime+d,.156,.143,1260)
        this.tone(182,.086,.112,'triangle',102,d)
      }
      if(beat%2===0||fever)this.hat(a.currentTime+d,beat%4===2?.091:.041,.048,6400)
      if([0,3,6,8,11,14].includes(beat))this.tone(pitch(bass-12+(beat===3||beat===11?12:0)),.33,.201,'triangle',0,d)
      if([2,7,10,13].includes(beat))chord.forEach((n,i)=>this.tone(pitch(n-12),.365,.039,'triangle',0,d+i*.008))
      if([0,3,5,7,10,12,14].includes(beat)){
        const a=[2,1,3,1,0,2,1,0,3,2,1,3,2,0,3,0][(beat+2*zone)%16]
        const n=chord[(a+(bar%2))%4]+(fever||bar===7?12:0)
        this.tone(pitch(n),zone===4?.49:.34,.065,zone===1||zone===5?'triangle':'sine',0,d)
        if(zone===3||zone===4)this.tone(pitch(n+12),.27,.024,'sine',0,d+.11)
        if(zone===5)this.tone(pitch(n-12),.233,.039,'triangle',pitch(n),d+.063)
        this.tone(pitch(n+12),.117,.018,'sine',0,d+.007)
      }
      this.next+=60/(fever?146:132)/4
      this.part++
    }
  }
  fx(type,streak=0){
    const chirp=(n,d=.15,v=.13,s='sine',end=0,delay=0)=>this.tone(n,d,v,s,end,delay)
    if(type==='disc'){
      const p=pitch([76,79,81,84,88,91,93,96][Math.floor(streak/3)%8])
      chirp(p,.157,.123);chirp(p*1.498,.116,.048,'sine',0,.037)
    }
    if(type==='feature'){
      chirp(659,.15,.085,'sine',787)
      chirp(988,.18,.089,'sine',0,.097)
    }
    if(type==='warning'){
      for(const delay of [0,.23]){
        chirp(466,.32,.177,'triangle',449,delay)
        chirp(622,.32,.129,'triangle',610,delay)
      }
    }
    if(type==='slide')chirp(383,.15,.09,'triangle',67)
    if(type==='jump')chirp(290,.237,.15,'sine',948)
    if(type==='lane')chirp(373,.073,.056,'triangle',647)
    if(type==='select')chirp(613,.118,.113,'sine',934)
    if(['fever','star','magnet','shield','play'].includes(type)){
      const notes=type==='fever'?[72,76,79,83,86,88,91,96]:[69,76,81]
      notes.forEach((n,i)=>chirp(pitch(n),.32,.158,'sine',0,i*.057))
    }
    if(type==='over'||type==='break'){
      chirp(158,.36,.235,'triangle',42)
      if(type==='over')[76,72,69,60].forEach((n,i)=>chirp(pitch(n),.48,.159,'sine',0,.079+i*.117))
    }
  }
}
