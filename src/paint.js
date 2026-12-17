import * as T from 'three'
export const palettes=[
  {road:'#91b8f0',tile:'#adcaf9',side:'#6c73c8',rim:'#faf0ff',edge:'#ff88c0',rail:'#80eeff',fog:0xffdef9,water:0x87d4f8,sign:'#fb599d',glass:'#78ccfe',roof:0xffcfec,tree:0xffa7cd},
  {road:'#c199e6',tile:'#dbb6e7',side:'#8561bd',rim:'#fff6c8',edge:'#ff805e',rail:'#ffe473',fog:0xffdeca,water:0xffafcd,sign:'#fd7965',glass:'#99b8f6',roof:0xffde86,tree:0x65e3cc},
  {road:'#47438a',tile:'#5a53a1',side:'#2c286c',rim:'#9fdaff',edge:'#fb48ba',rail:'#59faff',fog:0xb173e0,water:0x6644ab,sign:'#ec41ba',glass:'#615ac4',roof:0xaf8bef,tree:0xb964ec},
  {road:'#e493b5',tile:'#ffbfc8',side:'#a14c88',rim:'#fffcf0',edge:'#ef5686',rail:'#ffeb9b',fog:0xffdace,water:0xffbcae,roof:0xffe8ba,tree:0xffafcd},
  {road:'#427ec3',tile:'#83d6ec',side:'#2f518d',rim:'#f0fffd',edge:'#79f5e6',rail:'#88ffff',fog:0x8fddf5,water:0x45afcc,roof:0xddffff,tree:0x72bfda},
  {road:'#282566',tile:'#5146a1',side:'#271a4a',rim:'#c9a1ff',edge:'#ffad47',rail:'#fe82e4',fog:0x8461c8,water:0x3e2380,roof:0xc282f6,tree:0xb385fc}
]
export function paint(w,h,draw){
  const canvas=document.createElement('canvas')
  canvas.width=w;canvas.height=h
  draw(canvas.getContext('2d'),w,h)
  const texture=new T.CanvasTexture(canvas)
  texture.colorSpace=T.SRGBColorSpace
  texture.anisotropy=4
  return texture
}
function rect(c,x,y,w,h,color,r=0){
  c.fillStyle=color
  c.beginPath()
  if(r&&c.roundRect)c.roundRect(x,y,w,h,r)
  else c.rect(x,y,w,h)
  c.fill()
}
function poly(c,points,color){
  c.beginPath()
  for(let i=0;i<points.length;i+=2)c.lineTo(points[i],points[i+1])
  c.closePath()
  c.fillStyle=color
  c.fill()
}
function text(c,str,x,y,size,color,weight='900',font='Fredoka, "Microsoft YaHei", sans-serif'){
  c.font=weight+' '+size+'px '+font
  c.fillStyle=color
  c.textAlign='center'
  c.textBaseline='middle'
  c.fillText(str,x,y)
}
export function roadTexture(area){
  const p=palettes[area]
  const tex=paint(1024,1024,(c,w,h)=>{
    rect(c,0,0,w,h,p.side)
    for(let i=0;i<3;i++){
      const x=32+i*320
      const g=c.createLinearGradient(x,0,x+320,0)
      g.addColorStop(0,p.road);g.addColorStop(.48,p.tile);g.addColorStop(1,p.road)
      rect(c,x,0,320,1024,g)
      for(let j=0;j<4;j++){
        const y=j*256
        rect(c,x,y,320,3,area===2?'#211d5449':'#4550ab40')
        rect(c,x,y+3,320,2,'#ffffff50')
        for(const a of [x+21,x+299]){
          rect(c,a,y+18,4,4,'#3334793a',2)
          rect(c,a,y+234,4,4,'#3334793a',2)
        }
      }
      if(area>=3){
        c.save()
        c.globalAlpha=.28
        c.translate(x+158,235)
        if(area===3){
          for(let i=0;i<5;i++){
            c.rotate(Math.PI*2/5)
            c.fillStyle='#fffcdb';c.beginPath();c.ellipse(0,37,18,32,0,0,Math.PI*2);c.fill()
          }
        }else if(area===4){
          for(let i=0;i<6;i++){
            c.rotate(Math.PI/3)
            rect(c,-3,0,6,70,'white')
            poly(c,[-3,44,-25,59,-25,52,-3,37],'white')
            poly(c,[3,44,25,59,25,52,3,37],'white')
          }
        }else {
          c.strokeStyle='#e4cdff';c.lineWidth=6
          c.beginPath();c.arc(0,0,42,0,Math.PI*2);c.stroke()
          c.beginPath();c.ellipse(0,0,77,19,-.38,0,Math.PI*2);c.stroke()
        }
        c.restore()
      }
      for(let t of [0,45]){
        poly(c,[x+119,536+t,x+160,505+t,x+201,536+t,x+201,555+t,x+160,525+t,x+119,555+t],'#ffffff55')
      }
    }
    for(let x of [352,672]){
      rect(c,x-10,0,20,h,p.side)
      rect(c,x-5,0,10,h,p.rim)
      for(let j=0;j<4;j++)rect(c,x-5,j*256+92,10,68,p.rail)
    }
    for(let x of [0,992]){
      rect(c,x+6,0,23,h,p.edge)
      for(let j=-1;j<10;j++)poly(c,[x+4,j*111,x+29,j*111+24,x+29,j*111+77,x+4,j*111+53],p.rim)
      rect(c,x+1,0,4,h,p.rim)
    }
  })
  tex.wrapT=T.RepeatWrapping
  return tex
}
export function signTexture(kind){
  const signs=[
    ['#fa579d','#ffe6fa','POP!','STARWAVE RADIO'],['#6952e8','#99f4ff','DISCO','WAVE  •  98.5'],['#ff8762','#fff2bd','SODA','SWEET CLUB'],
    ['#298cd2','#cbfff0','바다','OCEAN DRIVE'],['#ce4ebf','#ffe5fc','서울','NIGHT MARKET'],['#6953d7','#fff5f9','MIX 05','PLAY YOUR SONG'],
    ['#fd5b86','#fff9e8','POST','CHERRY MAIL'],['#2276b8','#a4ffef','ICE','POLAR PORT'],['#893dea','#fff48e','LUNA','ORBIT PARK']
  ]
  return paint(512,256,(c,w,h)=>{
    const [a,b,u,v]=signs[kind]
    rect(c,0,0,w,h,a)
    rect(c,10,10,492,236,b,26)
    rect(c,17,17,478,222,a,22)
    c.save();c.transform(1,0,-.12,1,11,0)
    text(c,u,258,108,u.length<5?124:100,b,'900')
    c.restore()
    text(c,v,256,202,30,b,'800')
    text(c,'✦',61,72,48,b);text(c,'✦',446,164,40,b)
    for(let t of [42,465])rect(c,t,43,5,5,b)
  })
}
export function blockTexture(kind){
  return paint(512,kind==='wall'?512:192,(c,w,h)=>{
    const gate=kind==='gate',wall=kind==='wall'
    const dark=gate?'#8c277d':wall?'#552760':'#aa4619'
    const fg=gate?'#ff428b':wall?'#eb326b':'#ff9224'
    rect(c,0,0,w,h,dark,20)
    rect(c,9,9,w-18,h-18,fg,15)
    rect(c,18,18,w-36,10,'#fff2c9',5)
    rect(c,18,h-28,w-36,8,'#ffffffaa',5)
    if(wall){
      rect(c,26,48,460,414,'#961653',20)
      for(let i=0;i<9;i++){
        for(let y of [52,420])poly(c,[35+i*50,y,60+i*50,y,77+i*50,y+36,52+i*50,y+36],'#ffb6cf')
      }
      rect(c,42,98,428,310,'#eb326b',24)
      c.save();c.translate(256,250);c.rotate(Math.PI/4)
      rect(c,-147,-35,294,70,'#fff3ed',23);rect(c,-35,-147,70,294,'#fff3ed',23)
      c.restore()
    }else{
      c.save()
      if(gate){c.translate(0,h);c.scale(1,-1)}
      for(let x of [109,256,403]){
        poly(c,[x-65,101,x,40,x+65,101,x+65,154,x,94,x-65,154],dark)
        poly(c,[x-64,95,x,36,x+64,95,x+64,138,x,80,x-64,138],'#fff8db')
      }
      c.restore()
    }
  })
}
export function facadeTexture(k){
  const p=palettes[k]
  return paint(512,768,(c,w,h)=>{
    rect(c,0,0,w,h,p.side)
    for(let j=0;j<6;j++){
      rect(c,0,j*128+4,w,117,k===2?'#463774':'#e7e4ff')
      for(let i=0;i<4;i++){
        const x=i*128+9,y=j*128+16
        const g=c.createLinearGradient(x,y,x+111,y+96)
        g.addColorStop(0,p.glass);g.addColorStop(1,k===2?'#212565':'#a491e6')
        rect(c,x,y,111,96,k===2&&(j*7+i*9)%5<2?'#f8aacc':g,5)
        poly(c,[x+7,y+50,x+49,y+4,x+85,y+4,x+8,y+89],'#ffffff30')
        rect(c,x+2,y+6,106,3,'#ffffff66')
        rect(c,x+54,y,4,98,p.side)
      }
    }
  })
}
export function shadowTexture(){
  return paint(128,128,(c,w,h)=>{
    const g=c.createRadialGradient(64,64,4,64,64,63)
    g.addColorStop(0,'#251259c2');g.addColorStop(.65,'#3422879f');g.addColorStop(1,'#48266a00')
    rect(c,0,0,w,h,g)
  })
}
