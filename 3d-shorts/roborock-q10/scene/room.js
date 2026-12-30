import {T,V,pi,sin,cos,rng,canvas,ctex,std,add,mesh,rrect,slab} from './util.js'
import {RoundedBoxGeometry} from './lib/RoundedBoxGeometry.js'
export async function makeRoom(S,load){
 const img=await new T.ImageLoader().loadAsync('assets/wood.jpg'),q=rng(91),N=2048
 const plank=canvas(N,N,(g)=>{const rows=12,h=N/rows;for(let r=0;r<rows;r++){let x=-q()*700;while(x<N){const w=780+q()*500,sx=q()*(img.width*.5),sy=q()*(img.height*.8);g.save();g.beginPath();g.rect(x,r*h,w,h);g.clip();g.drawImage(img,sx,sy,img.width*.5,img.height*.12,x,r*h,w,h);g.globalCompositeOperation='color';g.fillStyle='#c08a52';g.fillRect(x,r*h,w,h);g.globalCompositeOperation='screen';g.fillStyle=`rgba(205,165,118,${.42+q()*.2})`;g.fillRect(x,r*h,w,h);g.globalCompositeOperation='multiply';const t=235+q()*20|0;g.fillStyle=`rgb(${t},${t-6},${t-14})`;g.fillRect(x,r*h,w,h);g.restore();g.fillStyle='rgba(52,30,14,.75)';g.fillRect(x+w-2,r*h,2.5,h);x+=w}g.fillStyle='rgba(52,30,14,.75)';g.fillRect(0,r*h,N,2.5)}})
 const ft=ctex(plank);ft.repeat.set(2.4,2.4);ft.anisotropy=16
 const floor=mesh(S,new T.PlaneGeometry(4.8,4.8),std(0xffffff,{map:ft,roughness:.42,metalness:0}),0,0,.3);floor.rotation.x=-pi/2
 const wall=std(0xd9d2c6,{roughness:.95}),wt=std(0xf6f2ea,{roughness:.6}),room=add(S,new T.Group())
 const W=2.3,Zb=-2,Zf=2.7,H=2.5
 mesh(room,new T.BoxGeometry(4.8,H,.1),wall,0,H/2,Zb-.05);mesh(room,new T.BoxGeometry(.1,H,4.9),wall,W+.05,H/2,.35);mesh(room,new T.BoxGeometry(4.8,H,.1),wall,0,H/2,Zf+.05)
 // left wall with a window opening
 {const s=new T.Shape();s.moveTo(-2.05,0);s.lineTo(2.75,0);s.lineTo(2.75,H);s.lineTo(-2.05,H);s.lineTo(-2.05,0);const h=new T.Path();h.moveTo(-.9,.55);h.lineTo(1.5,.55);h.lineTo(1.5,2.15);h.lineTo(-.9,2.15);h.lineTo(-.9,.55);s.holes.push(h);const g=new T.ExtrudeGeometry(s,{depth:.1,bevelEnabled:false});g.rotateY(-pi/2);mesh(room,g,wall,-W,0,0)
 for(const z of[-.9,.3,1.5])mesh(room,new T.BoxGeometry(.05,1.6,.05),wt,-W-.03,1.35,z);for(const y of[.55,1.35,2.15])mesh(room,new T.BoxGeometry(.05,.05,2.45),wt,-W-.03,y,.3)
 const sky=mesh(room,new T.PlaneGeometry(5,4),new T.MeshBasicMaterial({color:0xfff6e6}),-W-1.2,1.4,.3,false);sky.rotation.y=pi/2}
 for(const[w,d,x,z]of[[4.8,.018,0,Zb+.009],[.018,4.8,W-.009,.3],[.018,4.8,-W+.009,.3]]){mesh(room,new T.BoxGeometry(w,.13,d),wt,x,.065,z);mesh(room,new T.BoxGeometry(w+(w<1?.008:0),.014,d+(d<1?.008:0)),wt,x,.1,z)}
 const ceil=mesh(S,new T.PlaneGeometry(4.8,4.9),std(0xf3eee6,{roughness:1}),0,H,.3,false);ceil.rotation.x=pi/2
 // furniture
 const tint=(o,fn)=>o.traverse(m=>{if(m.isMesh&&fn){m.material=m.material.clone();m.material.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n{vec3 c=diffuseColor.rgb;float l=dot(c,vec3(.3,.59,.11));'+fn+'}')};m.material.customProgramCacheKey=()=>fn}})
 const put=async(n,x,z,r=0,s=1,fn)=>{const o=(await load('assets/'+n+'.glb')).scene.clone(true);o.traverse(m=>{if(m.isMesh)m.castShadow=m.receiveShadow=true});tint(o,fn);o.scale.setScalar(s);o.rotation.y=r;add(S,o,x,0,z);return o}
 const soft='diffuseColor.rgb=mix(c,vec3(l)*vec3(1.05,.92,.76),.85);'
 const F={}
 F.sofa=await put('chesterfield-sofa',-.95,-1.48,0,.98,'diffuseColor.rgb=c*vec3(.88,.8,.72);')
 F.table=await put('coffee-table',-1.2,-.12,pi/2,.82,'float g=smoothstep(.0,.06,c.g-c.r);diffuseColor.rgb=mix(c*vec3(.55,.42,.32),vec3(l)*vec3(.5,.36,.25),g);')
 F.lamp=await put('floor-lamp',.2,-1.78,0,.98,'diffuseColor.rgb=mix(c,vec3(l)*vec3(.95,.8,.6),.6);')
 F.plant=await put('monstera-plant',1.93,-1.55,.6,.95,'float g=smoothstep(.02,.12,c.g-c.r);diffuseColor.rgb=mix(vec3(l)*vec3(1.05,.95,.85),c*vec3(.30,.42,.22),g);')
 F.snake=await put('snake-plant',-2.05,-1.72,.3,1.15,'diffuseColor.rgb=c*vec3(.75,.75,.65);')
 F.slip=await put('slippers',.86,1.12,-.55,1,'float p=smoothstep(.02,.12,c.b-c.g);diffuseColor.rgb=mix(c*vec3(.95,.88,.78),vec3(l)*vec3(.98,.80,.62)*.85,p);')
 // rug
 const rt=canvas(512,512,(g)=>{g.fillStyle='#e9dfcd';g.fillRect(0,0,512,512);for(let y=0;y<128;y++)for(let x=0;x<128;x++){const v=(x+y)%2?18:-10,k=q()*16-8;g.fillStyle=`rgb(${226+v+k|0},${215+v+k|0},${196+v+k|0})`;g.fillRect(x*4,y*4,4,4)}}),rm=ctex(rt),rb=ctex(rt,false);for(const t of[rm,rb])t.repeat.set(4,4)
 const rug=add(S,new T.Group(),-.75,0,-.12),RW=1.7,RD=1.15,rg=slab(rrect(RW,RD,.01),.009,.003);mesh(rug,rg,std(0xffffff,{map:rm,bumpMap:rb,bumpScale:3,roughness:1}));for(const s of[-1,1])mesh(rug,new T.BoxGeometry(.018,.0006,RD-.1),std(0x9c6b46,{roughness:1}),s*(RW/2-.08),.0092,0)
 {const g=new T.CylinderGeometry(.0016,.0011,.034,5);g.rotateZ(pi/2);const n=150,im=new T.InstancedMesh(g,std(0xe6dac4,{roughness:1}),n*2),m=new T.Matrix4(),e=new T.Euler();for(let i=0;i<n*2;i++){const s=i<n?-1:1;m.makeRotationFromEuler(e.set(0,(q()-.5)*.5,s*-.09));m.setPosition(s*(RW/2+.014),.0032,-RD/2+.02+(i%n)/(n-1)*(RD-.04));im.setMatrixAt(i,m)}im.castShadow=true;rug.add(im)}
 // cat bed: soft round cushion
 const bed=add(S,new T.Group(),.74,0,-1.55),bmT=canvas(256,256,(g)=>{g.fillStyle='#b9ab97';g.fillRect(0,0,256,256);for(let i=0;i<7000;i++){const v=150+q()*70|0;g.fillStyle=`rgba(${v},${v-12},${v-32},.4)`;g.fillRect(q()*256,q()*256,2,3)}}),bt=ctex(bmT);bt.repeat.set(10,4);const bm=std(0xd8c9b2,{map:bt,bumpMap:bt,bumpScale:2,roughness:1})
 bed.scale.set(1.2,1,1.2);const to=mesh(bed,new T.TorusGeometry(.255,.065,24,64),bm,0,.062,0);to.rotation.x=pi/2;mesh(bed,new T.CylinderGeometry(.24,.26,.05,48),std(0xefe4d2,{map:bt,roughness:1}),0,.03,0)
 // artwork above the sofa
 for(const[x,c]of[[-1.32,['#c9825a','#e8d6bd','#5a6b58']],[-.6,['#50645f','#e8d6bd','#c79a5b']]]){const a=canvas(384,512,(g)=>{g.fillStyle=c[1];g.fillRect(0,0,384,512);g.fillStyle=c[0];g.beginPath();g.arc(190,200,105,0,7);g.fill();g.fillStyle=c[2];g.beginPath();g.ellipse(200,470,240,150,0,0,7);g.fill()});mesh(room,new RoundedBoxGeometry(.54,.7,.03,2,.005),std(0x6b4a30),x,1.5,Zb+.02);mesh(room,new T.PlaneGeometry(.49,.65),std(0xffffff,{map:ctex(a),roughness:.8}),x,1.5,Zb+.037,false)}
 // soft contact shadows
 const bl=ctex(canvas(128,128,(g)=>{const r=g.createRadialGradient(64,64,10,64,64,64);r.addColorStop(0,'rgba(0,0,0,1)');r.addColorStop(.6,'rgba(0,0,0,.55)');r.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=r;g.fillRect(0,0,128,128)}))
 F.blob=(p,w,d,o=.45,y=.0012)=>{const m=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map:bl,transparent:true,opacity:o,depthWrite:false}));m.rotation.x=-pi/2;m.position.y=y;m.renderOrder=1;p.add(m);return m}
 for(const[x,z,w,d,o]of[[-.95,-1.48,2.5,1.25,.55],[.74,-1.55,.8,.8,.5],[1.93,-1.55,.5,.5,.45],[-2.05,-1.72,.5,.5,.45],[.2,-1.78,.42,.42,.35],[.9,1.13,.38,.4,.4]]){const g=add(S,new T.Group(),x,0,z);F.blob(g,w,d,o);if(z>1)F.slipBlob=g}
 return{...F,floor,room,ceil,rug,bed,plank}
}
