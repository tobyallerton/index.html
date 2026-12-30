// UMAY U16F (no incline) modelled from the listing photo. Walker faces -z; motor end at -z. Origin: floor, deck centre.
import {T,V,pi,sin,cos,canvas,ctex,std,add,mesh,rrect,slab,rng} from './util.js'
import {RoundedBoxGeometry} from './lib/RoundedBoxGeometry.js'
export const TM={L:1.2,W:.54,top:.118,belt:.42,zF:-.6,pivot:V(0,.09,-.43),railH:.93}
export function makeTreadmill(){
 const G=new T.Group(),body=add(G,new T.Group()),RB=(w,h,d,r=.008)=>new RoundedBoxGeometry(w,h,d,4,r)
 const blk=std(0x17181a,{roughness:.5}),gry=std(0x34363a,{roughness:.42,metalness:.25}),rail=std(0x2b2d30,{roughness:.36,metalness:.45}),org=std(0xf07a12,{roughness:.5}),dark=std(0x0b0b0c,{roughness:.7})
 // side beams, top rails
 for(const s of[-1,1]){mesh(body,RB(.05,.075,1.02,.006),blk,s*.245,.07,.08);mesh(body,RB(.052,.012,.98,.004),gry,s*.244,.113,.08)
  mesh(body,RB(.062,.105,.1,.02),blk,s*.243,.075,.56);mesh(body,RB(.05,.014,.09,.006),gry,s*.24,.127,.555)
  for(const z of[.29,-.17]){const g=slab(rrect(.15,.036,.014),.012,.003);const o=mesh(body,g,org,s*.268,.088,z);o.rotation.set(0,0,-s*pi/2);o.rotation.order='ZYX';o.rotation.set(0,0,-s*pi/2);o.rotateY(pi/2);mesh(body,RB(.012,.03,.085,.004),org,s*.274,.062,z)
   for(let k=0;k<5;k++){const t=mesh(body,new T.BoxGeometry(.002,.0022,.036),std(0xb85a08),s*.2815,.088,z-.048+k*.024,false);t.rotation.x=(k%2?1:-1)*.85}}
  for(const z of[.44,.04,-.38])mesh(body,RB(.05,.035,.07,.006),dark,s*.225,.018,z)}
 mesh(body,new T.BoxGeometry(.44,.03,1.0),dark,0,.075,.06)
 // running belt: texture scrolls
 const q=rng(7),bt=ctex(canvas(512,1024,g=>{g.fillStyle='#1d1e20';g.fillRect(0,0,512,1024);for(let i=0;i<26000;i++){const v=22+q()*26|0;g.fillStyle=`rgb(${v},${v},${v+2})`;g.fillRect(q()*512,q()*1024,2,2)}g.strokeStyle='rgba(95,97,102,.5)';g.lineWidth=2;for(let y=0;y<1024;y+=32){g.beginPath();g.moveTo(0,y);for(let x=0;x<=512;x+=32)g.lineTo(x,y+(x/32%2?9:0));g.stroke()}}))
 const beltM=std(0xffffff,{map:bt,roughness:.75}),belt=mesh(body,new T.PlaneGeometry(TM.belt,1.06),beltM,0,.1105,.055);belt.rotation.x=-pi/2;bt.repeat.set(1,2.6)
 const rr=mesh(body,new T.CylinderGeometry(.03,.03,TM.belt,32),beltM,0,.081,.578);rr.rotation.z=pi/2
 // motor cover
 const ch=new T.Shape();ch.moveTo(-.60,.02);ch.lineTo(-.60,.085);ch.quadraticCurveTo(-.60,.118,-.57,.124);ch.lineTo(-.455,.146);ch.quadraticCurveTo(-.41,.15,-.405,.122);ch.lineTo(-.405,.02);const cg=new T.ExtrudeGeometry(ch,{depth:.536,bevelEnabled:true,bevelSize:.006,bevelThickness:.008,bevelSegments:4,bevelOffset:-.006,curveSegments:20});cg.rotateY(-pi/2);cg.translate(.268,0,0)
 const cover=mesh(body,cg,gry,0,0,0)
 // LED strip on the cover, faces up and back to the walker
 const lc=document.createElement('canvas');lc.width=768;lc.height=192;const lt=ctex(lc),lm=new T.MeshBasicMaterial({map:lt,toneMapped:false}),led=mesh(body,new T.PlaneGeometry(.215,.054),lm,0,.1415,-.513,false);led.rotation.x=-pi/2-.19;led.position.y=.1372
 let last='';const setLed=(txt,on=1,sub='SPEED')=>{const k=txt+on+sub;if(k===last)return;last=k;const g=lc.getContext('2d');g.fillStyle='#050506';g.fillRect(0,0,768,192);g.fillStyle=on?'#ff2a1c':'#6a1510';g.beginPath();g.arc(84,96,30,0,7);g.fill();g.strokeStyle='#fff';g.lineWidth=6;g.beginPath();g.arc(84,98,13,-1,4.1);g.moveTo(84,78);g.lineTo(84,96);g.stroke();if(on){g.fillStyle='#f4f8ff';g.font='800 132px Inter';g.textBaseline='middle';g.textAlign='center';g.fillText(txt,360,102);g.font='700 44px Inter';g.fillStyle='#9fb4cc';g.fillText(sub,610,100)}lt.needsUpdate=true};setLed('0.0',0)
 // handrail frame: rotates about the pivot. ang 0 = up, 1 = folded along the deck
 const fr=add(G,new T.Group(),0,TM.pivot.y,TM.pivot.z),X=.298,H=TM.railH
 for(const s of[-1,1]){mesh(fr,RB(.034,.5,.056,.006),rail,s*X,.215,0);mesh(fr,RB(.038,.03,.06,.005),blk,s*X,.462,0);mesh(fr,RB(.026,.36,.044,.005),rail,s*X,.64,0)
  const k=mesh(fr,new T.CylinderGeometry(.013,.013,.03,20),blk,s*(X+.03),.44,0);k.rotation.z=pi/2;mesh(fr,RB(.012,.034,.014,.004),blk,s*(X+.046),.44,0)
  const c=new T.CatmullRomCurve3([V(s*X,.8,0),V(s*X,.86,0),V(s*(X-.008),.9,0),V(s*(X-.03),.922,0),V(s*(X-.07),H,0),V(s*(X-.12),H,0)]);mesh(fr,new T.TubeGeometry(c,40,.0175,20),rail)
  const pv=mesh(fr,new T.CylinderGeometry(.024,.024,.045,28),blk,s*(X-.006),0,0);pv.rotation.z=pi/2}
 const bar=mesh(fr,new T.CylinderGeometry(.0175,.0175,.38,24),rail,0,H,0);bar.rotation.z=pi/2
 for(const s of[-1,1]){const g=mesh(fr,new T.CylinderGeometry(.0205,.0205,.11,24),std(0x1a1b1d,{roughness:.9}),s*.155,H,0);g.rotation.z=pi/2}
 const tray=add(fr,new T.Group(),0,H+.012,-.012);mesh(tray,RB(.2,.014,.075,.006),blk,0,.006,-.02);mesh(tray,RB(.2,.018,.008,.003),blk,0,.018,.014);const back=add(tray,new T.Group(),0,.012,-.03);back.rotation.x=-.42;mesh(back,RB(.13,.13,.01,.006),blk,0,.065,-.004)
 const tab=add(back,new T.Group(),0,.0,.008);mesh(tab,RB(.262,.182,.009,.004),std(0x24262a,{roughness:.3,metalness:.6}),0,.093,0);const sc=document.createElement('canvas');sc.width=768;sc.height=512;const st=ctex(sc),scr=mesh(tab,new T.PlaneGeometry(.246,.164),new T.MeshBasicMaterial({map:st,toneMapped:false}),0,.093,.0052,false)
 // drive parts for the cutaway
 const guts=add(body,new T.Group()),cu=std(0xc9702c,{roughness:.35,metalness:.8}),stl=std(0xb9bec6,{roughness:.25,metalness:.9}),mot=add(guts,new T.Group(),.03,.075,-.535)
 {const a=mesh(mot,new T.CylinderGeometry(.036,.036,.17,40),std(0x3b6fd6,{roughness:.35,metalness:.4}));a.rotation.z=pi/2;for(let i=-3;i<=3;i++){const r=mesh(mot,new T.TorusGeometry(.0365,.0035,10,40),cu,i*.02,0,0);r.rotation.y=pi/2}}
 const pul=(r,x,y,z)=>{const g=add(guts,new T.Group(),x,y,z),c=mesh(g,new T.CylinderGeometry(r,r,.022,40),stl);c.rotation.z=pi/2;for(let i=0;i<5;i++){const h=mesh(g,new T.CylinderGeometry(r*.17,r*.17,.0235,14),dark,0,cos(i*1.257)*r*.6,sin(i*1.257)*r*.6,false);h.rotation.z=pi/2}return g}
 const p1=pul(.02,.165,.075,-.535),p2=pul(.03,.165,.078,-.44),sh=mesh(guts,new T.CylinderGeometry(.006,.006,.08,12),stl,.13,.075,-.535);sh.rotation.z=pi/2
 const fr1=add(guts,new T.Group(),-.02,.078,-.44),fc=mesh(fr1,new T.CylinderGeometry(.029,.029,.36,36),stl);fc.rotation.z=pi/2;for(let i=0;i<6;i++){const l=mesh(fr1,new T.BoxGeometry(.355,.003,.005),org,0,cos(i*1.047)*.0292,sin(i*1.047)*.0292,false);l.rotation.x=i*1.047}
 {const s=(z,y,r,a)=>V(.165,y+cos(a)*r,z+sin(a)*r),p=[];for(let i=0;i<=12;i++)p.push(s(-.535,.075,.021,pi+i/12*pi));for(let i=0;i<=12;i++)p.push(s(-.44,.078,.031,i/12*pi));mesh(guts,new T.TubeGeometry(new T.CatmullRomCurve3(p,true,'catmullrom',.1),120,.0035,8,true),dark)}
 return{G,body,fr,belt,bt,cover,guts,p1,p2,fr1,mot,led,setLed,tab,scr,sc,st,back,
  fold(k){fr.rotation.x=k*(pi/2);fr.position.set(0,TM.pivot.y+k*.012,TM.pivot.z);back.rotation.x=-.42+.42*k},
  run(d){bt.offset.y=((d*2.45)%1+1)%1;const a=d/.03;p2.rotation.x=fr1.rotation.x=a;p1.rotation.x=mot.rotation.x=a*1.5},
  xray(k){cover.material=k?XR:gry;guts.visible=!!k;led.visible=!k}}}
const XR=new T.MeshPhysicalMaterial({color:0x9fb6d0,transparent:true,opacity:.16,roughness:.1,depthWrite:false})
