const {PI,sin,cos}=Math
const white=0xfffbfd,pink=0xff6399,plum=0x713986,gold=0xffdb52,mint=0x90fff0,indigo=0x342d85
function letter(put,x,y,z,size){
  put('round',0xfff3e3,x,y,z,size,.64*size,.13*size)
  for(const s of [-1,1])put('small',0xf76b94,x+s*.207*size,y+.073*size,z+.073*size,.53*size,.041*size,.02*size,0,0,s*.61)
  put('star',pink,x,y-.055*size,z+.108*size,.159*size,.159*size,.15*size)
}
function bloom(put,x,y,z,r,turn){
  for(let i=0;i<5;i++){
    const a=turn+i*PI*.4
    put('lamp',0xffedf1,x+r*cos(a),y+r*sin(a),z,1.45*r,1.32*r,.6*r)
  }
  put('lamp',gold,x,y,z+.12*r,1.45*r)
}
function planet(put,x,y,z,r,k,phase){
  put('globe',k,x,y,z,r)
  put('ring',0xffe195,x,y,z,1.53*r,1.53*r,.45*r,.35,1.28,.33+phase*.22)
  put('ring',0xffa8ff,x,y,z,1.83*r,1.83*r,.26*r,.35,1.28,.33+phase*.22)
}
function wheel(put,s,z,t){
  const x=14*s,h=5.94,r=6.1
  for(const side of [-1,1])put('block',0xbc72ff,x+side*1.57,1.4,z,.55,10.2,.68,0,0,.34*side)
  for(const rr of [r,r*.81,r*.31])put('ring',rr===r?0xffbcfc:0x72eaff,x,h,z,rr*2,rr*2,.99)
  for(let k=0;k<12;k++){
    const a=t*.26+k*PI/6
    const ex=x+cos(a)*r,ey=h+sin(a)*r
    put('small',white,x+r*cos(a)/2,h+r*sin(a)/2,z,.09,r,.16,0,0,a-PI/2)
    put('round',[0xf85aa8,0x51fff5,gold][k%3],ex,ey-.37,z+.22,1.51,1.14,1.27)
    put('small',indigo,ex,ey-.27,z+.87,1.12,.39,.05)
    put('lamp',white,ex,ey+.27,z+.33,.28)
  }
  put('star',gold,x,h,z+.2,1.4,1.4,.51,0,0,t*.25)
}
export function landmarks(put,area,j,s,z,t,reduce){
  const time=reduce?0:t,k=Math.abs(j)+(s>0?3:0),n=k%6
  if(area===3){
    // A post office, avenue of cherry trees and floating airmail.
    if(k%4===1){
      const x=9.56*s
      put('block',0xffe0b9,x,1.08,z,6.51,7.28,7.23)
      for(const side of [-1,1]){
        put('block',0xe24c78,x+side*1.81,5.57,z,4.56,.47,8.2,0,0,-side*.47)
        put('block',0xfbae95,x+side*1.63,4.76,z,3.24,1,7.29)
        put('round',plum,x+side*1.81,1.96,z+3.68,1.65,2.28,.29)
        put('round',0x91daec,x+side*1.81,1.96,z+3.81,1.39,2.05,.16)
        put('small',white,x+side*1.81,1.96,z+3.93,.08,1.97,.07)
        put('small',white,x+side*1.81,1.96,z+3.93,1.39,.076,.07)
        put('block',pink,x-s*3.35,2.39,z+side*2.54,.36,5.51,.27)
      }
      put('round',0xf06c92,x,1.51,z+3.69,1.41,3.34,.35)
      put('sign6',white,x,4.23,z+3.86,3.58,1.68,.03)
      put('sign6',white,x-s*3.34,3.41,z,3.45,1.7,.05,-s*PI/2)
      letter(put,x,5.84,z+3.81,1.78)
    }else if(k%2===0){
      const x=s*(6.58+.19*n)
      put('block',0xae5766,x,.35,z,.5,5.22,.52)
      for(const a of [-1,1]){
        put('block',0xbe586a,x+a*.59,2,z,.29,2.11,.33,0,0,-a*.71)
        put('globe',0xff97c2,x+a*.89,3.41,z+sin(j+a)*.64,3.25,2.71,3.06)
      }
      put('globe',0xffccdd,x,4.55,z,3.84,2.63,3.12)
      bloom(put,x-.49,3.89,z+1.73,.26,j)
      bloom(put,x+.75,3.37,z+1.81,.16,j+.3)
      for(let i=0;i<5;i++){
        const a=i*1.23+j
        put('lamp',i%2?white:0xff9aba,s*(4.35+cos(a+time)*1.78),4.73-(i+.63*time+.18*k)%4.54,z+sin(a),.15,.081,.074,0,0,a+time)
      }
    }else{
      put('round',0xe63567,s*5.47,.92,z,1.05,1.97,.99)
      put('round',0xff88aa,s*5.47,1.9,z,1.21,.35,1.08)
      put('small',plum,s*5.47,1.49,z+.51,.72,.18,.07)
      letter(put,s*5.47,.96,z+.52,.73)
    }
    if(n===0){
      const y=7.3+sin(time+j)
      put('globe',pink,s*13,y,z,3.75,4.48,3.75)
      put('globe',0xffebce,s*13,y,z,2.28,4.61,3.92)
      put('round',0xaf5b6a,s*13,y-2.99,z,1.17,.98,1.22)
      for(const a of [-1,1])put('block',plum,s*13+a*.57,y-2.23,z,.06,1.16,.09,0,0,-a*.24)
      letter(put,s*13,y,z+1.98,1.36)
    }
  }else if(area===4){
    // Glacier piers and a striped lighthouse.
    if(n===0){
      const x=s*10.2
      put('disc',0x5b75af,x,-1,z,5.83,4.83,5.83)
      for(let i=0;i<6;i++)put('disc',i%2===0?0xff526e:white,x,1.92+1.24*i,z,3.1-i*.195,1.28,3.1-i*.195)
      put('disc',indigo,x,8.93,z,3.31,.44,3.31)
      put('disc',0xffffad,x,9.87,z,1.83,1.68,1.83)
      put('cone',0xee406e,x,11.28,z,3.05,1.72,3.05)
      put('glint',white,x,9.91,z+1.16,.67+sin(time*3)*.25)
    }else{
      const q=s*(8.89+n*.48)
      for(let i=0;i<3;i++){
        const h=4.96+((k*7+i*5)%7)
        put('cone',[0x72e4f5,0xa4efff,0x5d9eff][i],q+i*s*1.64,h*.5-2.15,z+i*.94,4.33,h,4.53,0,0,-s*(i-.8)*.169)
      }
      put('round',0xcafeff,s*7.18,-1.34,z,4.24,1.75,5.21)
      if(k%2===0){
        const x=s*5.63
        put('block',0x244994,x,.21,z,.35,2.13,.35)
        for(let i=0;i<3;i++){
          put('cone',0x1c88a3,x,1+i*.91,z,2.51-i*.48,2.25,2.51-i*.48)
          put('cone',white,x,1.37+i*.91,z,2.22-i*.46,1.84,2.22-i*.46)
        }
      }
    }
    for(let i=0;i<4;i++){
      const a=i*4.5+j
      put('lamp',0xf2ffff,s*(3.44+cos(a+time)*2.33),6.1-(i*1.46+.71*time+.151*k)%5.9,z+sin(a),.079)
    }
  }else{
    if(n===0)wheel(put,s,z,time)
    else if(n===2||n===5){
      const x=s*(7.48+.56*n)
      put('disc',0xbe5deb,x,-.77,z,4.71,2.32,4.71)
      put('ring',mint,x,.39,z,4.78,4.78,.8,0,PI/2)
      planet(put,x,4.25+.66*sin(time+j),z,3.51,n===2?0xff7bab:0x6bcaff,j)
    }else{
      const x=6.42*s
      put('disc',0x744dc9,x,1.1,z,.26,7.49,.26)
      put('star',gold,x,5.51,z,.98,.98,.72,0,0,time*.52+j)
      put('ring',mint,x,5.51,z,2.43,2.43,.59)
      if(n===1){
        put('globe',0xa16cf3,s*15,.72,z,9,6,9)
        put('ring',0xffdb8f,s*15,1,z,11,11,1,0,PI/2)
      }
    }
    for(let i=0;i<3;i++){
      const a=1.7*i+j+time*.54
      put('glint',i%2?white:0xffd675,s*(5.28+.8*cos(a)),2.46+2.33*sin(a),z+i*.65,.115,.18,.11)
    }
  }
}

// Each landmark has a distinctive silhouette. Arrow plates retain the
// same meaning at day, dusk and night.
export function drawSpecial(put,o,x,z,t,reduce){
  const k=o.special,tm=reduce?0:t
  const front=z+.015
  put('shade',white,x,.016,z-.53,3.58,2.38,.01,0,-PI/2)
  if(o.type==='low'&&z<0){
    for(const side of [-1,1]){
      put('small',0xff7823,x+side*1.036,.031,z+1.87,.095,.018,3.67)
      for(let j=0;j<2;j++)put('small',0xfff8d5,x+side*.39,.035,z+1.143+j*.94,.139,.033,.93,side*.97)
      put('glint',gold,x+side*1.069,1.04,z-.47,.114,.158,.12)
    }
  }
  if(k==='speaker'){
    put('round',indigo,x,.426,z-.51,2.41,.854,1.04)
    put('round',0x9553ee,x,.49,z-.488,2.36,.71,1.046)
    put('round',pink,x,.864,z-.46,1.21,.243,.39)
    for(let s of [-1,1]){
      const xx=x+s*.806
      put('disc',indigo,xx,.437,front+.04,.69,.103,.69,0,PI/2)
      put('ring',mint,xx,.437,front+.108,.578+.047*sin(tm*9))
      put('globe',pink,xx,.437,front+.12,.23,.23,.122)
      for(let i=0;i<3;i++){
        const h=.092+.095*(1+sin(tm*12+i))
        put('small',[mint,gold,pink][i],x+s*(.56+.181*i),.85+h/2,z-.24,.111,h,.12)
      }
    }
    put('low',white,x,.439,front+.131,.794,.56,.01)
  }else if(k==='wave'){
    for(let i=0;i<9;i++){
      const xx=x+(i-4)*.258,yy=.64+.137*sin(2*tm+.92*i)
      put('globe',0x128ade,xx,yy*.46,z-.767,.523,yy+.104,1.42)
      put('globe',0x31e8ef,xx,yy*.83,z-.56,.46,.292,.847)
      put('lamp',0xe4ffff,xx,yy+.057,z-.302,.36,.223,.314)
      const p=(tm*1.62+.71*i)%1
      put('lamp',white,xx,yy+p*.455,z-.32-p*.21,.096*(1-p))
    }
    put('low',white,x,.343,front,1.18,.432,.01)
  }else if(k==='laser'){
    for(let s of [-1,1]){
      put('round',indigo,x+s*1.13,1.33,z-.68,.221,2.68,1.361)
      put('small',mint,x+s*1.13,1.17,front,.059,2.19,.054)
      put('globe',gold,x+s*1.13,2.63,z-.67,.282)
    }
    for(let i=0;i<4;i++){
      const yy=1.483+i*.323
      put('small',i%2?0xff23b3:0x7641fa,x,yy,z-.29,2.31,.173,.157)
      put('small',white,x,yy,z-.191,2.31,.05,.057)
      put('glint',mint,x+sin(tm*4+i)*.936,yy,z-.08,.111)
      put('small',pink,x,yy,z-1.22,2.3,.095,.104)
    }
    put('gate',white,x,1.99,front,1.12,.59,.01)
  }else if(k==='parcel'){
    const offset=o.x
    if(z<0){
      put('small',0xff6380,offset,.036,z-.09,2.376,.022,.203)
      for(let i=0;i<4;i++)for(let s of [-1,1]){
        put('small',gold,offset+s*1.112,.031,z-1.062*i,.115,.026,.795)
      }
    }
    for(let s of [-1,1]){
      for(let a of [.56,2.72]){
        put('disc',0x4f346a,x+s*1.064,.368,z-a,.682,.297,.682,PI/2,0,PI/2)
        put('disc',white,x+s*1.237,.368,z-a,.319,.067,.319,0,0,PI/2)
      }
    }
    put('round',0xef4f80,x,1.05,z-1.661,2.216,1.342,3.28)
    put('round',0xffe5c9,x,1.824,z-2.4,2.18,1.554,1.837)
    put('round',0xffacc6,x,1.863,z-.89,2.15,1.07,1.236)
    put('round',0x492965,x,1.88,z-.42,1.941,.957,.42)
    put('round',0x6dc6fa,x,1.88,z-.327,1.751,.779,.345)
    put('small',white,x,2.134,z-.14,1.63,.095,.054)
    put('round',pink,x,2.38,z-.78,2.162,.19,1.19)
    put('lamp',gold,x,2.55,z-.814,.46,.305,.36)
    put('wall',white,x,.88,front+.053,.799,.79,.02)
    for(const s of [-1,1]){
      put('lamp',0xffffb6,x+s*.783,.92,front,.375,.266,.108)
      put('block',white,x+s*.574,.425,front,.88,.132,.127)
    }
    letter(put,x,1.92,z-.072,.808)
    bloom(put,x+.67,2.48,z-.314,.17,tm*.42)
  }else if(k==='crystal'){
    for(let i=0;i<7;i++){
      const xx=x+(i-3)*.323
      const h=.656+.27*(i%2)+.102*sin(i*2+tm*3)
      put('cone',i%2?0x407dff:0x258fc9,xx,h*.47,z-.585,.794,h,.81,0,0,cos(i)*.19)
      put('cone',0xa6fffe,xx,h*.65,z-.478,.574,h*.71,.619,0,0,cos(i)*.18)
      if(i%2)put('glint',white,xx,h+.083,z-.363,.14,.166,.14,0,0,tm)
    }
    put('round',0x497bdc,x,.16,z-.536,2.424,.36,1.087)
    put('low',white,x,.32,front,1.188,.512,.019)
  }else if(k==='saucer'){
    const yy=1.756+.068*sin(tm*4)
    put('globe',0xc3a0ff,x,yy,z-.78,2.406,.58,1.882)
    put('globe',0x53eff8,x,yy+.335,z-.78,1.336,1.048,1.32)
    put('ring',pink,x,yy,z-.78,2.423,1.963,.938,0,PI/2)
    put('star',gold,x,yy+.385,z-.122,.258,.257,.19,0,0,.45*tm)
    for(let i=0;i<10;i++){
      const a=i*PI/5+tm*1.8
      put('lamp',i%2?gold:mint,x+1.11*cos(a),yy,z-.78+.925*sin(a),.142)
    }
    put('gate',white,x,yy+.026,front+.26,1.299,.57,.01)
    put('ring',mint,x,.052,z-.78,2.04,1.45,.35,0,PI/2)
  }
}
