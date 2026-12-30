import {T,V,pi,sin,cos,abs,min,max,cl,ss,mix,lin,rng,canvas,ctex,std,add,mesh,rrect,slab} from './util.js'
import {makeRobot,makeDock} from './robot.js'
import {makeRoom} from './room.js'
import {GLTFLoader} from './lib/loaders/GLTFLoader.js'
import {RoomEnvironment} from './lib/RoomEnvironment.js'
const Q=new URLSearchParams(location.search),HH=+(Q.get('h')||1280),WW=HH*9/16
const R=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});R.setPixelRatio(1);R.setSize(WW,HH);document.body.append(R.domElement)
R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;R.toneMapping=T.ACESFilmicToneMapping;R.localClippingEnabled=true
const S=new T.Scene(),C=new T.PerspectiveCamera(36,9/16,.02,30);S.background=new T.Color(0xd9d0c2)
const pm=new T.PMREMGenerator(R);S.environment=pm.fromScene(new RoomEnvironment(),.04).texture
const GL=new GLTFLoader(),load=f=>GL.loadAsync(f)
const sun=add(S,new T.DirectionalLight(0xffe2b8,4.2),-5.2,3.9,1.9);S.add(sun.target);sun.target.position.set(0,0,-.2);sun.castShadow=true;sun.shadow.mapSize.set(4096,4096);Object.assign(sun.shadow.camera,{left:-3.2,right:3.2,top:3,bottom:-3,near:.5,far:12});sun.shadow.normalBias=.006;sun.shadow.bias=-.0002;sun.shadow.radius=3
const key=add(S,new T.DirectionalLight(0xfff4e6,1));S.add(key.target);key.castShadow=true;key.shadow.mapSize.set(2048,2048);Object.assign(key.shadow.camera,{left:-.6,right:.6,top:.6,bottom:-.6,near:.2,far:6});key.shadow.normalBias=.002;key.shadow.bias=-.0002;key.shadow.radius=5
const hemi=add(S,new T.HemisphereLight(0xfff6ea,0xc9a47c,1)),uplight=new T.DirectionalLight(0xf4f6ff,0);add(S,uplight,.4,-2,.5);S.add(uplight.target)
const F=await makeRoom(S,load),bot=makeRobot(),dock=makeDock();S.add(bot.G);add(S,dock.G,1.32,0,-1.862)
const botBlob=F.blob(bot.G,.43,.43,.6,.0016);{const g=add(S,new T.Group(),1.32,0,-1.8);F.blob(g,.42,.42,.6)}
const DOCK=V(1.32,0,-1.605)
// cat
const cg=await load('assets/cat.glb'),cat=new T.Group(),cm=cg.scene;cat.add(cm);S.add(cat);cm.scale.setScalar(.72)
cm.traverse(m=>{if(m.isMesh){m.castShadow=m.receiveShadow=true;m.frustumCulled=false;m.material.side=T.DoubleSide;m.material.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
{vec3 c=diffuseColor.rgb;float l=dot(c,vec3(.3,.59,.11)),mx=max(c.r,max(c.g,c.b));float sat=(mx-min(c.r,min(c.g,c.b)))/max(mx,.001);float warm=smoothstep(.12,.42,sat);
float eye=smoothstep(.70,.84,c.g/max(c.r,.001))*smoothstep(.5,.7,sat)*smoothstep(.08,.2,l);float k=(1.-eye)*max(warm,1.-smoothstep(.1,.28,l));
diffuseColor.rgb=mix(c,mix(vec3(.30,.085,.018),vec3(.93,.50,.21),smoothstep(0.,.33,l)),k*.9);}`)}}})
const mixr=new T.AnimationMixer(cm);let curA='';const catPose=(n,t)=>{if(curA!==n){mixr.stopAllAction();mixr.clipAction(cg.animations.find(a=>a.name===n)).play();curA=n}const d=cg.animations.find(a=>a.name===n).duration;mixr.setTime(((t%d)+d)%d)}
const catBlob=F.blob(cat,.42,.8,.5,.0014)
// generic, unbranded robot lying upside down
const old=add(S,new T.Group(),1.05,0,.62),oldRoll=new T.Group()
{const w=std(0xcfd0cd,{roughness:.5}),g2=std(0x8f918f,{roughness:.6}),d=std(0x2a2a2a,{roughness:.8});const s=new T.Shape();s.absarc(0,0,.168,0,2*pi);s.holes.push(rrect(.215,.075,.008,0,0,T.Path));mesh(old,slab(s,.07,.008),w);mesh(old,new T.BoxGeometry(.22,.01,.08),d,0,.008,0)
const f=rrect(.24,.1,.008);f.holes.push(rrect(.205,.068,.005,0,0,T.Path));mesh(old,slab(f,.006,.001),g2,0,.069,0);add(old,oldRoll,0,.062,0)
const c=mesh(oldRoll,new T.CylinderGeometry(.014,.014,.2,28),std(0x4f6b7a,{roughness:.6}));c.rotation.z=pi/2
const q=rng(5),bg=new T.CylinderGeometry(.0006,.0008,.016,4),im=new T.InstancedMesh(bg,std(0x35505f,{roughness:.8}),1500),o=new T.Object3D();for(let i=0;i<1500;i++){const u=q(),k=i%5,a=k*2*pi/5+u*2.2+(q()-.5)*.16,x=(u-.5)*.192;o.position.set(x,cos(a)*.021,sin(a)*.021);o.rotation.set(a,0,0);o.updateMatrix();im.setMatrixAt(i,o.matrix)}im.castShadow=true;oldRoll.add(im)
for(const x of[-.128,.128]){mesh(old,new RoundB(.02,.03,.07),d,x,.068,-.012)}mesh(old,new T.SphereGeometry(.02,24,16),d,0,.066,.125);F.blob(old,.42,.42,.6)}
function RoundB(a,b,c){return new T.BoxGeometry(a,b,c)}
const wrapN=110,wraps=[];{const q=rng(17),cols=[0xd98a45,0xc26a25,0xe9ad6c,0xa9551c].map(c=>std(c,{roughness:.55}));for(let i=0;i<wrapN;i++){const x0=(q()-.5)*.17*(1-.35*q()),dx=(q()-.5)*.05,r=.0265+q()*.007*(1-abs(x0)/.12),n=2+q()*2.5,a0=q()*6.28,p=[];for(let k=0;k<=36;k++){const u=k/36,a=a0+u*n*2*pi;p.push(V(x0+dx*u+.002*sin(k*1.7+i),cos(a)*(r+.0012*sin(k*2.3+i)),sin(a)*(r+.0012*sin(k*1.9))))}if(q()>.45){const e=p.at(-1);p.push(e.clone().multiply(V(1,1.3,1.35)).add(V((q()-.5)*.02,.004,0)))}
 const m=mesh(oldRoll,new T.TubeGeometry(new T.CatmullRomCurve3(p),110,.00042+q()*.0003,4),cols[i%4]);wraps.push(m)}}
const scis=add(S,new T.Group()),bl=[];{const st=std(0xc9ced4,{roughness:.2,metalness:.9}),hd=std(0x1b1c1f,{roughness:.45});for(const s of[1,-1]){const b=add(scis,new T.Group(),0,s*.0012,0),sh=new T.Shape();sh.moveTo(-.008*s,-.012);sh.lineTo(-.007*s,.02);sh.quadraticCurveTo(-.006*s,.07,.0015*s,.098);sh.lineTo(.0045*s,.02);sh.lineTo(.007*s,-.012);const g=new T.ExtrudeGeometry(sh,{depth:.0016,bevelEnabled:true,bevelSize:.0004,bevelThickness:.0004,bevelSegments:1});g.rotateX(pi/2);mesh(b,g,st);
 const arm=mesh(b,new T.TubeGeometry(new T.CatmullRomCurve3([V(0,0,-.006),V(.006*s,0,-.03),V(.013*s,0,-.05)]),12,.0052,10),hd),rg=mesh(b,new T.TorusGeometry(.02,.0052,12,36),hd,.0205*s,0,-.073);rg.rotation.x=pi/2;rg.scale.set(.9,1.25,1);bl.push(b)}const pv=mesh(scis,new T.CylinderGeometry(.0042,.0042,.007,20),st)}
// camera-facing hair ribbons, rebuilt every frame
const NH=64,NP=16,hr=rng(29),strands=[...Array(NH)].map((_,i)=>{const c=[...Array(3)].map(()=>V(hr()-.5,hr()-.5,hr()-.5)),a=hr()*6.28,l=.35+hr()*.65,bend=(hr()-.5)*3.4;return{c,a,l,bend,o:V(hr()-.5,hr()-.5,hr()-.5),s:hr(),w:.7+hr()*.6,tw:hr()*6}})
const hg=new T.BufferGeometry(),hp=new Float32Array(NH*NP*2*3),hn=new Float32Array(NH*NP*6),hc=new Float32Array(NH*NP*6),hi=[];{const pal=[0xe08a3e,0xc7681f,0xf0b372,0xd97c30,0xf6d3a6].map(x=>new T.Color(x));strands.forEach((s,i)=>{const c=pal[i%5];for(let k=0;k<NP;k++){for(let e=0;e<2;e++)hc.set([c.r,c.g,c.b],(i*NP+k)*6+e*3);if(k<NP-1){const a=(i*NP+k)*2;hi.push(a,a+1,a+2,a+1,a+3,a+2)}}})}
hg.setAttribute('position',new T.BufferAttribute(hp,3));hg.setAttribute('normal',new T.BufferAttribute(hn,3));hg.setAttribute('color',new T.BufferAttribute(hc,3));hg.setIndex(hi)
const hair=new T.Mesh(hg,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.5}));hair.frustumCulled=false;hair.castShadow=true;S.add(hair)
// path(u) in world space. stretch 0 = loose tuft lying on the floor, 1 = streaming along the path
let lastHair=null
function setHair(path,u,stretch,size=.05,len=.35,width=.0009,spread=.014){lastHair=[path,u,stretch,size,len,width,spread];let j=0;const cam=C.position,tmp=V(),side=V(),p0=V();const at=(s,k)=>{const f=k/(NP-1),th=s.a+s.bend*(f-.5),r=(f-.5)*s.l*2;const cx=path(u);tmp.set(cx.x+cos(th)*r*size+s.o.x*size*.8,cx.y+.0012+abs(s.o.y)*size*.22*(1+sin(f*pi)*.8),cx.z+sin(th)*r*size+s.o.z*size*.8)
 if(stretch>0){const uu=u-(s.s*.7+f*.55)*len*stretch,b=path(max(0,uu)),g=spread*(1-.3*f);b.x+=s.o.x*g+.004*sin(f*7+s.tw)*spread/.014;b.y+=s.o.y*g;b.z+=s.o.z*g+.003*cos(f*6+s.tw)*spread/.014;tmp.lerp(b,stretch)}return tmp.clone()}
 for(const s of strands){const p=[];for(let k=0;k<NP;k++)p.push(at(s,k));for(let k=0;k<NP;k++){const d=p[min(NP-1,k+1)].clone().sub(p[max(0,k-1)]),v=cam.clone().sub(p[k]).normalize();side.crossVectors(d,v).normalize().multiplyScalar(width*s.w*(k==0||k==NP-1?.35:1)*.5);const n=v.lerp(V(0,1,0),.3).normalize();for(const e of[1,-1]){hp[j]=p[k].x+side.x*e;hp[j+1]=p[k].y+side.y*e;hp[j+2]=p[k].z+side.z*e;hn[j]=n.x;hn[j+1]=n.y;hn[j+2]=n.z;j+=3}}}
 hg.attributes.position.needsUpdate=hg.attributes.normal.needsUpdate=true}
// glass floor for the underneath views
const glass=add(S,new T.Group());{const g=new T.Mesh(new T.PlaneGeometry(4.8,4.8),new T.MeshBasicMaterial({map:F.floor.material.map,transparent:true,opacity:.13,side:T.DoubleSide,depthWrite:false}));g.rotation.x=-pi/2;g.position.set(0,-.004,.3);g.renderOrder=5;glass.add(g)
 const seams=ctex(canvas(1024,1024,(c)=>{c.clearRect(0,0,1024,1024);const q=rng(4);c.fillStyle='rgba(255,240,215,.55)';for(let r=0;r<12;r++){c.fillRect(0,r*85.3,1024,2);let x=q()*300;while(x<1024){c.fillRect(x,r*85.3,2,85.3);x+=390+q()*250}}}));seams.repeat.set(2.4,2.4);const h=new T.Mesh(new T.PlaneGeometry(4.8,4.8),new T.MeshBasicMaterial({map:seams,transparent:true,opacity:.45,side:T.DoubleSide,depthWrite:false}));h.rotation.x=-pi/2;h.position.set(0,-.005,.3);h.renderOrder=6;glass.add(h)}
const joists=add(glass,new T.Group());{const img=ctex(F.plank);img.repeat.set(1.4,.12);const jm=std(0xb98a5c,{map:img,roughness:.8});for(const s of[-1,1]){const j=mesh(joists,new T.BoxGeometry(.05,.16,5),jm,s*.262,-.09,.3)}}
// stain, vibration rings, dimension mark, laser, trail
const stain=mesh(S,new T.PlaneGeometry(.17,.17),new T.MeshBasicMaterial({map:ctex(canvas(256,256,(g)=>{const q=rng(8);g.strokeStyle='rgba(74,36,12,.8)';for(let k=0;k<7;k++){g.lineWidth=3+q()*7;g.beginPath();g.ellipse(128+q()*5,128+q()*5,84+q()*8,82+q()*8,0,q()*6,q()*4+5);g.stroke()}g.fillStyle='rgba(90,46,18,.38)';g.beginPath();g.arc(128,128,82,0,7);g.fill();for(let k=0;k<16;k++){g.beginPath();g.fillStyle='rgba(74,36,12,.7)';const a=q()*6.3,r=98+q()*24;g.arc(128+cos(a)*r,128+sin(a)*r,2+q()*5,0,7);g.fill()}})),transparent:true,side:T.DoubleSide,depthWrite:false}),0,.0004,0,false);stain.rotation.x=-pi/2
const sclip=new T.Plane(V(0,0,1),0);stain.material.clippingPlanes=[sclip]
const rings=add(bot.G,new T.Group(),0,-.001,-.095),ringM=[];for(let i=0;i<5;i++){const w=.2+i*.032,h=.05+i*.032,o=rrect(w,h,h/2-.001),q=.0022;o.holes.push(new T.Path(rrect(w-2*q,h-2*q,h/2-q-.001).getPoints(24)));const m=new T.MeshBasicMaterial({color:0x2f7dff,transparent:true,side:T.DoubleSide,depthWrite:false,toneMapped:false});const r=new T.Mesh(new T.ShapeGeometry(o,24),m);r.rotation.x=pi/2;r.renderOrder=8;rings.add(r);ringM.push(m)}
const dim=add(S,new T.Group());{const m=new T.MeshBasicMaterial({color:0xff7a1a,transparent:true,toneMapped:false,depthTest:false});dim.m=m;const b=(w,h,x,y)=>{const o=new T.Mesh(new T.PlaneGeometry(w,h),m);o.position.set(x,y,0);o.renderOrder=9;dim.add(o);return o};dim.lo=b(.02,.0009,0,0);dim.hi=b(.02,.0009,0,.008);dim.v=b(.0009,1,0,0);const c=canvas(256,96,(g)=>{g.fillStyle='#fff';g.font='800 76px Inter';g.textAlign='center';g.textBaseline='middle';g.fillText('8 mm',128,50)});dim.tx=new T.Mesh(new T.PlaneGeometry(.04,.015),new T.MeshBasicMaterial({map:ctex(c),color:0xff7a1a,transparent:true,toneMapped:false,depthTest:false}));dim.tx.renderOrder=9;dim.add(dim.tx)}
const fanM=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{a:{value:0},k:{value:1},rad:{value:3}},vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 p;uniform float a,k,rad;void main(){float r=length(p.xz);float d=mod(a-atan(p.x,p.z),6.28318);float s=exp(-d*2.6)+.9*exp(-d*60.);gl_FragColor=vec4(vec3(.16,.5,1.)*s*k*(1.-smoothstep(rad*.55,rad,r))*smoothstep(.03,.06,r),1.);}'})
const fan=add(S,new T.Mesh(new T.CircleGeometry(3.4,96).rotateX(-pi/2),fanM));fan.renderOrder=7
S.updateMatrixWorld(true)
const LP=V(1.0,.092,.15),dots=[];{const rc=new T.Raycaster(),obs=[F.sofa,F.room,F.lamp,F.plant,F.table,F.bed,F.slip,dock.G,F.snake];for(let i=0;i<720;i++){const a=i/720*2*pi;rc.set(LP,V(sin(a),0,cos(a)));const h=rc.intersectObjects(obs,true).filter(h=>h.object.isMesh)[0];if(h&&h.distance<3.6)dots.push([a,h.point.addScaledVector(V(sin(a),0,cos(a)),-.01)])}}
const dg=new T.BufferGeometry().setFromPoints(dots.map(d=>d[1]));const da=new T.BufferAttribute(new Float32Array(dots.length*3),3);dg.setAttribute('color',da);const dotP=add(S,new T.Points(dg,new T.PointsMaterial({size:.022,vertexColors:true,transparent:true,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false})))
// neat lanes
const lanes=[];{const xs=[.42,.72,1.02,1.32,1.62],a=-.95,b=2.0;xs.forEach((x,i)=>{const up=i%2==0;const z0=up?a:b,z1=up?b:a;for(let k=0;k<=30;k++)lanes.push(V(x,0,mix(z0,z1,k/30)));if(i<4)for(let k=1;k<10;k++){const q=k/10*pi;lanes.push(V(x+.15-.15*cos(q),0,z1+(up?1:-1)*.15*sin(q)))}})}
const laneL=[0];for(let i=1;i<lanes.length;i++)laneL.push(laneL[i-1]+lanes[i].distanceTo(lanes[i-1]));const LT=laneL.at(-1),laneAt=s=>{s=max(0,min(LT-1e-4,s));let i=1;while(laneL[i]<s)i++;const f=(s-laneL[i-1])/(laneL[i]-laneL[i-1]);return[lanes[i-1].clone().lerp(lanes[i],f),lanes[i].clone().sub(lanes[i-1])]}
const ribbon=(w,y,m)=>{const p=[],x=[],N=500;for(let i=0;i<=N;i++){const[a,d]=laneAt(i/N*LT);d.normalize();p.push(a.x-d.z*w/2,y,a.z+d.x*w/2,a.x+d.z*w/2,y,a.z-d.x*w/2);if(i<N){const k=i*2;x.push(k,k+1,k+2,k+1,k+3,k+2)}}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(x);const o=new T.Mesh(g,m);o.N=N;o.frustumCulled=false;S.add(o);return o}
const trA=ribbon(.27,.002,new T.MeshBasicMaterial({color:0x8fd0ff,transparent:true,opacity:.3,side:T.DoubleSide,depthWrite:false})),trB=ribbon(.016,.004,new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.95,side:T.DoubleSide,depthWrite:false,toneMapped:false}))
// crumbs/dust
const NC=170,cr=rng(43),crumb=new T.InstancedMesh(new T.IcosahedronGeometry(.0022,0),std(0xffffff,{roughness:.9}),NC),cd=[...Array(NC)].map((_,i)=>{crumb.setColorAt(i,new T.Color([0xc99a5b,0x8a6238,0xe2c08a,0x6e5336][i%4]));return{x:cr(),z:cr(),s:.5+cr()*1.1,r:cr()*6,u:cr()}});crumb.castShadow=true;crumb.frustumCulled=false;S.add(crumb);const ob=new T.Object3D()
const setCrumbs=fn=>{crumb.visible=true;cd.forEach((c,i)=>{const p=fn(c,i);if(p){ob.position.copy(p);ob.scale.setScalar(c.s*(p.k??1))}else ob.scale.setScalar(0);ob.rotation.set(c.r,c.r*2,0);ob.updateMatrix();crumb.setMatrixAt(i,ob.matrix)});crumb.instanceMatrix.needsUpdate=true}
const look=(p,t,f=36,up)=>{C.up.set(...(up||[0,1,0]));C.position.set(...p);C.fov=f;C.updateProjectionMatrix();C.lookAt(...t)}
const L=(a,b,k)=>a.map((x,i)=>mix(x,b[i],k))
const place=(x,z,r=0,y=0)=>{bot.G.position.set(x,y,z);bot.G.rotation.set(0,r,0)}
const light=(s,k,h,e,u=0,kp=[1,1.6,1.2],tg=[0,0,0])=>{sun.intensity=s;key.intensity=k;hemi.intensity=h;S.environmentIntensity=e;uplight.intensity=u;key.position.set(tg[0]+kp[0],tg[1]+kp[1],tg[2]+kp[2]);key.target.position.set(...tg)}
const underMode=(x,z)=>{F.floor.visible=false;glass.visible=true;joists.position.x=x;S.background.set(0xefe7da);botBlob.visible=false;for(const o of[F.slip,F.slipBlob])o.visible=false}
// robot-frame path of the hair: floor -> side brush sweep -> roller -> duct -> bin
const HP=new T.CatmullRomCurve3([V(-.155,.002,.175),V(-.165,.004,.115),V(-.13,.004,.05),V(-.075,.004,.032),V(-.03,.004,.03),V(-.008,.006,.0235),V(-.002,.02,.0235),V(0,.036,.021),V(0,.05,.008),V(0,.06,-.02),V(0,.064,-.05),V(0,.05,-.09),V(0,.036,-.115)],false,'centripetal');HP.arcLengthDivisions=600
const toW=p=>p.applyMatrix4(bot.G.matrixWorld)
export const CUT=[0,3.72,5.82,11.62,14.36,16.55,19.42,21.5,25.3,27.78,31.78,36.55,38.72,41.6,43.28,48.95,51.72,53.5]
function reset(){F.floor.visible=F.ceil.visible=F.room.visible=true;glass.visible=false;botBlob.visible=true;F.slip.visible=F.slipBlob.visible=F.lamp.visible=true;S.background.set(0xd9d0c2);bot.clip(null);bot.G.visible=true;cat.visible=false;old.visible=scis.visible=hair.visible=stain.visible=rings.visible=dim.visible=fan.visible=dotP.visible=trA.visible=trB.visible=crumb.visible=false;bot.pad.position.set(0,0,0);bot.pad.visible=true;dock.ghost(0);bot.satin.opacity=1;bot.gloss.opacity=1;bot.inn.visible=false;bot.lens.emissiveIntensity=.0;hair.material.emissive.set(0);hair.material.depthTest=crumb.material.depthTest=true;hair.renderOrder=crumb.renderOrder=0;hair.material.transparent=crumb.material.transparent=false;F.lamp.traverse(o=>{if(o.material?.name?.includes('glow'))o.material.emissiveIntensity=1})}
function frame(t){
 reset();let i=0;while(i<CUT.length-1&&t>=CUT[i+1])i++;const t0=CUT[i],t1=CUT[i+1]??57.4,k=(t-t0)/(t1-t0),e=ss(0,1,k),T0=t-t0
 bot.side.rotation.y=-t*11;bot.roller.rotation.x=-t*23;bot.spin.rotation.y=t*9
 const catSleep=()=>{cat.visible=true;cat.position.set(.58,.034,-1.67);cat.rotation.y=1.5;catPose('sleep',t*.35);catBlob.visible=false}
 if(i>13){bot.side.rotation.y=.5;bot.spin.rotation.y=.4;bot.lens.emissiveIntensity=0}if(i>=11&&i<=14)catSleep()
 hair.material.color.set(i===5||i===14?0xffd870:0xffffff)
 switch(i){
 case 0:{ // glass floor, cat leaves a tuft behind, robot glides in
  const z=mix(.02,.27,k);place(1,z);bot.drive(z);underMode(1);light(.6,.6,1.6,.75,2.6,[.6,1.8,.6],[1,0,.3]);
  cat.visible=t<3.6;cat.position.set(1.09,0,.62+t*.27);cat.rotation.y=0;catPose('walk',t*.75);catBlob.visible=false
  hair.visible=true;look([1+mix(-.22,-.02,e),mix(-1.5,-1.12,e),mix(-.35,.3,e)],[1,0,mix(.39,.34,e)],37,[0,0,1]);const h=V(.86,.001,.585);setHair(()=>h.clone(),0,0,.042);break}
 case 1:{ // push in on the hair as the brush approaches
  const z=mix(.285,.4,k);place(1,z);bot.drive(z);underMode(1);light(.6,.6,1.6,.75,2.6,[.6,1.8,.6],[1,0,.4]);
  hair.visible=true;look(L([.93,-.72,.46],[.885,-.42,.52],e),L([.93,0,.47],[.875,0,.535],e),37,[0,0,1]);const h=V(.86,.001,.585);setHair(()=>h.clone(),0,0,.042);break}
 case 2:{ // generic robot, clogged roller
  bot.G.visible=false;old.visible=true;const spin=T0<2.4?T0*7:7*2.4+(1-Math.exp(-(T0-2.4)*4))*1.75;oldRoll.rotation.x=spin;const n=mix(26,wrapN,cl(T0/2.3));wraps.forEach((w,j)=>w.visible=j<n);old.rotation.y=.25
  light(3.4,1.5,.8,.55,0,[.5,1.2,1],[1.05,.05,.62]);const b=t>8.95;scis.visible=b;const pp=ss(8.95,9.6,t),sn=[9.62,10.12,10.62,11.05];let op=.34;for(const s of sn)op=min(op,.34-.32*Math.exp(-(((t-s-.1)/.085)**2)));const adv=.012*[...sn].filter(s=>t>s+.1).length
  scis.position.set(1.05+mix(.2,.052,pp)-adv*.5,.112+.02*(1-pp),.62+mix(.2,.052,pp)-adv*.5);scis.rotation.set(.16,pi+.78,0,'YXZ');bl[0].rotation.y=op;bl[1].rotation.y=-op
  look(L([1.2,.42,.98],[1.13,.3,.86],e),L([1.05,.05,.62],[1.055,.066,.625],e),34);break}
 case 3:{ // side brush flicks the hair in
  const z=mix(.405,.5,k);place(1,z);bot.drive(z);underMode(1);light(.5,.6,1.5,.75,2.8,[.6,1.8,.6],[1,0,.5]);bot.G.updateMatrixWorld(true);hair.visible=true
  const h=V(.86,.001,.585),u=ss(.7,2.6,T0)*.5;const p=s=>{const q=toW(HP.getPointAt(cl(s)));return s<.06?h.clone().lerp(q,ss(.7,1.05,T0)*cl(s/.06+.0)):q};
  if(T0<.7)setHair(()=>h.clone(),0,0,.042);else setHair(s=>{const q=toW(HP.getPointAt(cl(s)));return h.clone().lerp(q,ss(.7,1.1,T0))},u,ss(.8,1.5,T0),.042,.2,.0009,.02)
  look(L([.885,-.62,.54],[.93,-.56,.545],e),L([.885,0,.535],[.935,0,.53],e),37,[0,0,1]);break}
 case 4:{ // roller and comb close-up
  const z=mix(.5,.56,k);place(1,z);bot.drive(z);underMode(1);light(.5,.6,1.3,.7,3,[.6,1.8,.6],[1,0,.5]);bot.roller.rotation.x=-T0*9;bot.G.updateMatrixWorld(true);hair.visible=true
  const u=mix(.44,.7,ss(-.1,1.8,T0));setHair(s=>toW(HP.getPointAt(cl(s))),u,1,.04,.3,.0008,.05)
  look([mix(.945,.995,e),mix(-.36,-.27,e),z+mix(-.10,-.09,e)],[mix(.955,.99,e),.012,z+.002],38,[0,0,1]);break}
 case 5:{ // cutaway
  const z=.6+T0*.012;place(1,z);bot.drive(z);bot.clip(new T.Plane(V(-1,0,0),1.0015));light(1,1.15,.8,.5,0,[2,.9,.5],[1,.04,.6]);bot.G.updateMatrixWorld(true);hair.visible=true;bot.roller.rotation.x=-T0*10
  const u=mix(.5,1.0,ss(.0,2.5,T0));setHair(s=>{const q=HP.getPointAt(cl(s));q.x=.006;return toW(q)},u,mix(1,.25,ss(2.1,2.75,T0)),.024,.26,.0008,.011)
  setCrumbs(c=>{const s=.38+((c.u+T0*.55)%1)*.6;if(T0<.2)return;const q=HP.getPointAt(cl(s));q.x=.004+c.x*.004;q.y+=(c.z-.5)*.008;q.z+=(c.r/6-.5)*.008;const w=toW(q);w.k=.42;return w})
  look([1.62,mix(.05,.045,e),z+mix(.01,-.05,e)],[1,.036,z+mix(-.005,-.045,e)],mix(36,32,e));break}
 case 6:{ // cruising, not bumping
  const z=mix(-.35,.42,k),x=1.02;place(x,z,0);bot.drive(z);light(4.6,.9,.75,.5,0,[.8,1.6,1.4],[x,0,z]);catSleep();bot.lens.emissiveIntensity=2
  look(L([.52,.2,1.02],[.6,.17,1.12],e),L([1.0,.06,z],[1.02,.06,z],e),38);break}
 case 7:{ // turret laser maps the room
  place(LP.x,LP.z,-.35);light(1.5,.5,.32,.26,0,[.8,1.6,1.4],[1,0,.15]);catSleep();bot.lens.emissiveIntensity=7;const a=T0*4.4+2.2;bot.spin.rotation.y=a+.35;fan.visible=dotP.visible=true;fan.position.set(LP.x,.0915,LP.z);fanM.uniforms.a.value=a;fanM.uniforms.k.value=ss(.35,1,T0)*.85
  dots.forEach(([q],j)=>{const seen=a-2.2>((q-2.2)%(2*pi)+2*pi)%(2*pi)&&T0>.35,d=((a-q)%(2*pi)+2*pi)%(2*pi),b=seen?.38+1.5*Math.exp(-d*3):0;da.setXYZ(j,.2*b,.62*b,1.1*b)});da.needsUpdate=true
  const m=ss(.8,2.9,T0);look(L([1.28,.3,.8],[1.5,.95,1.95],m),L([1,.08,.16],[.86,.06,-.55],m),mix(34,46,m));break}
 case 8:{ // neat lanes from above
  F.ceil.visible=F.slip.visible=F.slipBlob.visible=false;const s=mix(.35,.97,k)*LT,[p,d]=laneAt(s);place(p.x,p.z,Math.atan2(d.x,d.z));light(3.4,.6,1,.55,0,[.5,2,.5],[1,0,.5]);trA.visible=trB.visible=true;for(const o of[trA,trB])o.geometry.setDrawRange(0,Math.floor(s/LT*o.N)*6);catSleep();bot.lens.emissiveIntensity=3
  look([mix(.86,.98,e),mix(4.5,4.3,e),.62],[mix(.86,.98,e),0,.3],41,[0,0,-1]);break}
 case 9:{ // slipper avoidance
  light(4.4,.9,.75,.5,0,[.8,1.6,1.4],[1,0,.7]);const pts=new T.CatmullRomCurve3([V(.9,0,-.25),V(.9,0,.2),V(.92,0,.5),V(1.13,0,.72),V(1.29,0,1.0),V(1.29,0,1.3),V(1.2,0,1.62)]);const u=T0<1.15?mix(0,.33,T0/1.15):T0<1.75?mix(.33,.345,ss(1.15,1.75,T0)):mix(.345,1,ss(1.75,4.3,T0)),p=pts.getPointAt(u),d=pts.getTangentAt(u);place(p.x,p.z,Math.atan2(d.x,d.z));bot.drive(u*2);bot.lens.emissiveIntensity=2;catSleep()
  beam.visible=true;beamM.opacity=.34*ss(.35,.8,T0)*(1-ss(2.3,2.8,T0));beam.position.copy(p);beam.rotation.y=Math.atan2(d.x,d.z)
  look(L([.85,.66,2.45],[.95,.52,2.4],e),L([.93,.05,.75],[1.05,.04,.98],e),37);break}
 case 10:{ // vibrating mop from below
  const z=mix(.42,.86,ss(.2,1,k)*.9+k*.1);place(1,z);bot.drive(z);underMode(1);light(.5,.6,1.35,.7,2.7,[.6,1.8,.6],[1,0,.5]);const v=T0*2*pi*13;bot.pad.position.set(.0018*sin(v),0,.0007*cos(v));bot.roller.rotation.x=-T0*9;rings.visible=true;ringM.forEach((m,j)=>m.opacity=.75*max(0,sin(T0*7-j*.95))**2*ss(.35,.8,T0))
  stain.visible=true;stain.position.set(1.0,.0004,.52);sclip.normal.set(0,0,-1);sclip.constant=1e3;const front=z-.1;sclip.constant=-0;sclip.normal.set(0,0,1);sclip.constant=-(z-.155);  // cleaned once the pad has wiped it
  sclip.normal.set(0,0,1);sclip.constant=-min(.62,z-.1);stain.material.opacity=1
  look(L([1.02,-.86,.5],[1.0,-.72,z-.045],e),L([1,0,.5],[1,0,z-.07],e),37,[0,0,1]);break}
 case 11:{ // approaching the rug
  const x=mix(.72,.345,k),z=.12;place(x,z,-pi/2);bot.drive(-x);light(4.4,.8,.8,.5,0,[.6,1.4,1.5],[x,0,z]);look(L([.72,.17,1.2],[.5,.15,1.15],e),L([.58,.07,.1],[.31,.06,.1],e),36);break}
 case 12:{ // mop lifts
  const x=mix(.345,.31,ss(0,1,k)),z=.12;place(x,z,-pi/2);bot.drive(-x);light(3.6,2.4,1.1,.9,.5,[.5,.5,1.6],[x,0,z]);const up=ss(.45,1.55,T0)*.0082;bot.pad.position.y=up;dim.visible=true;dim.position.set(x+.078,.001,z+.142);const o=ss(.35,.6,T0);dim.m.opacity=o;dim.tx.material.opacity=ss(1.0,1.4,T0);dim.hi.position.y=up;dim.v.scale.y=max(.0005,up);dim.v.position.y=up/2;dim.lo.position.x=dim.hi.position.x=0;dim.tx.position.set(.031,.0045,0)
  look(L([x+.10,.035,.74],[x+.085,.028,.6],e),L([x+.03,.036,.12],[x+.062,.022,.12],e),36);break}
 case 13:{ // onto the rug
  const x=mix(.30,-.22,ss(-.15,1.1,k)),z=.12,edge=.1,c=(a)=>ss(edge+.02,edge-.03,a)*.009,f=c(x-.12),b=c(x+.12);place(x,z,-pi/2,0);bot.G.position.y=(f+b)/2;bot.G.rotation.set(0,-pi/2,0);bot.G.rotateX(-Math.atan2(f-b,.24));bot.pad.position.y=.0082;bot.drive(-x);light(4.4,.8,.8,.5,0,[.6,1.4,1.5],[x,0,z]);setCrumbs(c=>{const q=V(-.65+c.x*.6,.0105,-.03+c.z*.34);return q.x<x-.02?q:null})
  look(L([.55,.33,1.2],[.3,.36,1.25],e),L([.2,.04,.1],[-.1,.04,.08],e),37);break}
 case 14:{ // dock cutaway: fur goes into the bag
  place(DOCK.x,DOCK.z);light(2.2,1.5,.85,.5,0,[.5,1.3,1.8],[1.32,.1,-1.7]);const g=ss(.55,1.3,T0);dock.ghost(g);bot.satin.opacity=mix(1,.3,g);const n=4.9,u=T0-1.05;hair.visible=T0>.95;const pth=s=>{s=cl(s);const w=s<.12?DOCK.clone().add(V(0,mix(.04,.058,s/.12),mix(-.1,-.0,s/.12))).lerp(V(1.32,.058,-1.672),s/.12):dock.path.getPointAt((s-.12)/.88).add(dock.G.position);return w}
  const q=ss(0,2.6,u);setHair(pth,mix(.02,1,q),mix(1,0,ss(2.05,2.7,u)),.05,.34,.0021,.019);hair.material.emissive.set(0x4a2600);for(const o of[hair,crumb]){o.material.depthTest=false;o.material.transparent=true;o.renderOrder=o===hair?21:20}
  const fill=ss(1.6,4.3,T0);dock.bag.scale.set(mix(.058,.071,fill),mix(.046,.064,fill),mix(.05,.062,fill));dock.bag.position.y=mix(.252,.262,fill)
  setCrumbs(c=>{if(T0<1.2)return;const a=(T0-1.2-c.u*2.6)/1.15;if(a<0)return;if(a<1&&T0<5){const p=pth(a);p.x+=(c.x-.5)*.02;p.y+=(c.z-.5)*.02;p.k=.8;return p}return V(1.34+(c.x-.5)*.085,.214+c.z*.012*(1+fill)+abs(sin(c.r))*.012,-1.862+(c.r/6-.5)*.075)})
  look(L([1.0,.55,-.45],[1.08,.46,-.53],e),L([1.335,.085,-1.72],[1.33,.115,-1.75],e),mix(37,34,e));break}
 case 15:{ // tidy room
  place(DOCK.x,DOCK.z);light(4.6,.6,.8,.52,0,[.6,1.6,1.5],[1,0,-1.4]);catSleep();look(L([.6,.9,2.4],[.72,.8,2.0],e),L([.66,.42,-1.6],[.84,.36,-1.6],e),47);break}
 case 16:{ // the cat is not bothered
  place(DOCK.x,DOCK.z);light(4.2,.9,.85,.55,0,[.2,1.3,1.6],[.74,0,-1.5]);catSleep();look(L([.95,.42,-.36],[.93,.35,-.5],e),L([.82,.13,-1.55],[.83,.13,-1.55],e),39);break}
 case 17:{ // product hero
  place(DOCK.x-.0,DOCK.z+.0);light(3.6,1.9,.85,.7,0,[-.6,1.2,1.6],[1.3,0,-1.6]);catSleep();look(L([.86,.5,-.02],[.93,.42,-.42],e),L([1.28,.08,-1.7],[1.32,.07,-1.7],e),36);break}}
 botBlob.position.y=.0016
 if(hair.visible&&lastHair)setHair(...lastHair) // ribbons must face this frame's camera, set above by look()
 if(i!==9)beam.visible=false
 S.updateMatrixWorld(true);R.render(S,C)}
const beamM=new T.MeshBasicMaterial({color:0x2f86ff,transparent:true,side:T.DoubleSide,depthWrite:false}),beam=add(S,new T.Group());{const s=new T.Shape();s.moveTo(-.02,.17);s.lineTo(.02,.17);s.lineTo(.2,.62);s.lineTo(-.2,.62);const g=new T.ShapeGeometry(s);g.rotateX(pi/2);const m=new T.Mesh(g,beamM);m.position.y=.006;beam.add(m);const m2=m.clone();m2.position.y=.045;beam.add(m2)}
window.frame=t=>{frame(t);return R.domElement.toDataURL('image/jpeg',.954).split(',')[1]}
window.info={cuts:CUT,dots:dots.length}
window.ready=true
window.catTest=(r,az)=>{frame(52.5);cat.rotation.y=r;C.position.set(.74+sin(az)*1.0,.55,-1.55+cos(az)*1.0);C.fov=40;C.updateProjectionMatrix();C.lookAt(.74,.12,-1.55);S.updateMatrixWorld(true);F.room.visible=false;R.render(S,C);const b=new T.Box3().setFromObject(cm,true);window.info.catbox=[b.min.toArray(),b.max.toArray()];return R.domElement.toDataURL('image/jpeg',.9).split(',')[1]}
