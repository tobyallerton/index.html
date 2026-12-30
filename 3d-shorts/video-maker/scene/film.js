import {T,V,pi,sin,cos,abs,min,max,cl,ss,mix,lin,rng,canvas,ctex,std,add,mesh,rrect,slab} from './util.js'
import {makeTreadmill} from './treadmill.js'
import {makePerson} from './person.js'
import {makeRoom} from './room.js'
import * as K from './props.js'
import * as X from './extras.js'
import {makeProduct} from './product.js'
import {GLTFLoader} from './lib/loaders/GLTFLoader.js'
import {RoomEnvironment} from './lib/RoomEnvironment.js'
await Promise.all([600,700,800,900].map(w=>document.fonts.load(w+' 40px Inter')))
const CFG=await(await fetch('config.json')).json()
const HH=+(new URLSearchParams(location.search).get('h')||1280),WW=HH*9/16
const R=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});R.setPixelRatio(1);R.setSize(WW,HH);document.body.append(R.domElement)
R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;R.toneMapping=T.ACESFilmicToneMapping
const S=new T.Scene(),C=new T.PerspectiveCamera(36,9/16,.02,60);S.add(C);const BG=new T.Color(0xd9d0c2);S.background=BG
S.environment=new T.PMREMGenerator(R).fromScene(new RoomEnvironment(),.04).texture
const GL=new GLTFLoader(),load=f=>GL.loadAsync(f)
const sun=add(S,new T.DirectionalLight(0xffe2b8,4)),key=add(S,new T.DirectionalLight(0xfff4e6,1)),hemi=add(S,new T.HemisphereLight(0xfff6ea,0xc9a47c,1));S.add(sun.target,key.target)
sun.castShadow=true;sun.shadow.mapSize.set(4096,4096);Object.assign(sun.shadow.camera,{left:-3.2,right:3.2,top:3,bottom:-3,near:.5,far:12});sun.shadow.normalBias=.008;sun.shadow.bias=-.0002;sun.shadow.radius=3
key.castShadow=true;key.shadow.mapSize.set(2048,2048);key.shadow.normalBias=.006;key.shadow.bias=-.0002;key.shadow.radius=5
const roomG=add(S,new T.Group()),F=await makeRoom(roomG,load)
const tint=(o,fn)=>{o.traverse(m=>{if(m.isMesh){m.castShadow=m.receiveShadow=true;if(fn){m.material=m.material.clone();m.material.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n{vec3 c=diffuseColor.rgb;float l=dot(c,vec3(.3,.59,.11));'+fn+'}')};m.material.customProgramCacheKey=()=>fn}}});return o}
const get=async(n,fn)=>tint((await load('assets/'+n+'.glb')).scene,fn)
// telly
const tv=add(roomG,await get('television','float g=smoothstep(.02,.12,c.g-c.r);diffuseColor.rgb=mix(c,vec3(l)*vec3(.62,.42,.27),g);'),.75,0,2.42);tv.rotation.y=pi
const show=K.live(768,512),tvS=add(roomG,new T.Mesh(new T.PlaneGeometry(1.16,.66),new T.MeshBasicMaterial({map:show.t,toneMapped:false})),.75,.9,2.3);tvS.rotation.y=pi
{roomG.updateMatrixWorld(true);const rc=new T.Raycaster(),z=(x,y)=>{rc.set(V(x,y,1.2),V(0,0,1));return rc.intersectObject(tv,true)[0]?.point.z??9};const z0=z(.75,.95),on=(x,y)=>abs(z(x,y)-z0)<.012;let L=.75,Rr=.75,To=.95,Bo=.95;while(on(L-.005,.95)&&L>-1)L-=.005;while(on(Rr+.005,.95)&&Rr<2.5)Rr+=.005;while(on(.75,To+.005)&&To<2)To+=.005;while(on(.75,Bo-.005)&&Bo>.2)Bo-=.005;tvS.geometry.dispose();tvS.geometry=new T.PlaneGeometry(Rr-L-.02,To-Bo-.02);tvS.position.set((L+Rr)/2,(To+Bo)/2,z0-.004);window.tvb=[L,Rr,Bo,To,z0]}
// new treadmill: wrapper handles place, inner group handles tilt
const PR=await makeProduct(CFG,load);const tw=add(roomG,new T.Group()),tm=makeTreadmill();tw.add(tm.G);tm.scr.material=new T.MeshBasicMaterial({map:show.t,toneMapped:false});const tmBlob=F.blob(tw,.85,1.5,.6)
const TP=V(.75,0,.95),HOME=()=>{tw.position.copy(TP);tw.rotation.set(0,pi,0);tm.G.position.set(0,0,0);tm.G.rotation.set(0,0,0);tm.fold(0);tm.xray(0)}
const p=await makePerson(load);S.add(p.G);const pBlob=F.blob(S,.5,.5,.45,.004)
// old treadmill buried in washing
const old=add(roomG,new T.Group(),.75,0,.75);{const o=await get('treadmill','float s=max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b));diffuseColor.rgb=mix(c,vec3(l)*vec3(.92,.88,.8),smoothstep(.05,.2,s)*.9);');old.add(o);F.blob(old,2.1,1.05,.6)
 const M=K.clothMat,c=[M(['#e9e4d8','#5d86b8'],'stripe'),M(['#d9594c']),M(['#6f9a8d','#e8efe9'],'dot'),M(['#f0ece2']),M(['#37507c']),M(['#e3b04b','#f7ead0'],'stripe'),M(['#b9566f','#f3dde2'],'check'),M(['#8c8f96']),M(['#efefee','#d85c48'],'dot')]
 const D=(m,w,a,b,x,y,z,r,s,rx=0)=>{const d=K.drape(m,w,a,b,s);d.position.set(x,y,z);d.rotation.set(0,r,rx);old.add(d);return d}
 old.D=D;old.c=c;old.H=(m,rx,ry,rz,x,y,z,s,r=0)=>{const h=K.heap(m,rx,ry,rz,s);h.position.set(x,y,z);h.rotation.y=r;old.add(h);return h}}
const sock=K.makeSock(0xd5473c);old.add(sock)
const basket=add(roomG,await get('laundry-basket'),0,0,0)
const plug=add(roomG,K.makePlug()),cable=add(roomG,new T.Mesh(new T.BufferGeometry(),std(0xf0eee8,{roughness:.5})));cable.castShadow=true
const boxers=add(S,K.makeBoxers()),airer=add(roomG,K.makeAirer()),box2=K.makeBoxers();airer.add(box2)
const tin=add(roomG,X.makeTin()),card=add(roomG,X.makeCard()),coins=[...Array(5)].map((_,i)=>{const c=add(roomG,new T.Group());const m=mesh(c,new T.CylinderGeometry(.0115,.0115,.0028,40),std([0xd9b14a,0xc7cbd1,0xb8763c][i%3],{roughness:.25,metalness:.95}));return c})
const phone=X.makePhone();S.add(phone)
// street outside the window
const street=add(roomG,new T.Group());{const g=mesh(street,new T.PlaneGeometry(30,60),std(0x5d6064,{roughness:.9}),-17.6,-.35,0);g.rotation.x=-pi/2;mesh(street,new T.BoxGeometry(.6,.9,40),std(0x4f7a43,{roughness:1}),-3.6,-.25,0);const b=ctex(canvas(1024,512,g=>{g.fillStyle='#a9684e';g.fillRect(0,0,1024,512);g.strokeStyle='rgba(235,215,200,.35)';g.lineWidth=2;for(let y=0;y<512;y+=16){g.beginPath();g.moveTo(0,y);g.lineTo(1024,y);g.stroke();for(let x=(y/16%2)*20;x<1024;x+=40){g.beginPath();g.moveTo(x,y);g.lineTo(x,y+16);g.stroke()}}for(const x of[90,400,710]){g.fillStyle='#f4f1ea';g.fillRect(x,120,190,240);g.fillStyle='#8fb0c4';g.fillRect(x+14,134,75,212);g.fillRect(x+101,134,75,212)}}));b.repeat.set(3,1);const h=mesh(street,new T.PlaneGeometry(36,7),std(0xffffff,{map:b,roughness:1}),-13,3,0,false);h.rotation.y=pi/2}
const van=add(street,await get('delivery-van'),-7,-.35,0);{const vs=X.vanSign,t=vs.t;for(const s of[1,-1]){const m=add(van,new T.Mesh(new T.PlaneGeometry(2.7,1.0),new T.MeshBasicMaterial({map:t,transparent:true})),s*1.235,1.7,-.95);m.rotation.y=s*pi/2}}
// kitchen
const kit=add(S,new T.Group(),14,0,0);{const tile=ctex(canvas(512,512,g=>{g.fillStyle='#dfe8e6';g.fillRect(0,0,512,512);const q=rng(5);for(let y=0;y<8;y++)for(let x=0;x<4;x++){const v=236+q()*14|0;g.fillStyle=`rgb(${v-8},${v},${v-3})`;g.fillRect(x*128+(y%2)*64+2,y*64+2,124,60);if(y%2&&x===3)g.fillRect(-62,y*64+2,124,60)}}));tile.repeat.set(4,3);mesh(kit,new T.PlaneGeometry(6,2.6),std(0xffffff,{map:tile,roughness:.3}),0,1.3,-.6);const ft=ctex(canvas(512,512,g=>{for(let y=0;y<4;y++)for(let x=0;x<4;x++){g.fillStyle=(x+y)%2?'#c9b49a':'#efe6d8';g.fillRect(x*128,y*128,128,128)}}));ft.repeat.set(5,4);const f=mesh(kit,new T.PlaneGeometry(9,7),std(0xffffff,{map:ft,roughness:.35}),0,0,2.6);f.rotation.x=-pi/2
 const cw=std(0x3f6b63,{roughness:.5}),tp=std(0xd9b98a,{roughness:.5});for(const[x,w]of[[.95,1.6],[-1.9,1.4]]){mesh(kit,new T.BoxGeometry(w,.86,.56),cw,x,.43,-.3);mesh(kit,new T.BoxGeometry(w+.03,.04,.6),tp,x,.88,-.29);for(let i=0;i<2;i++){mesh(kit,slab(rrect(w/2-.05,.7,.01),.014,.004),std(0x4a7a71,{roughness:.45}),x+(i-.5)*w/2,.43,-.02).rotation.x=pi/2}mesh(kit,new T.BoxGeometry(w,.6,.3),cw,x,1.85,-.44)}}
const fr=add(kit,await get('refrigerator'),-.6,0,-.22);fr.scale.setScalar(1.16)
// rainy street
const wet=add(S,new T.Group(),40,0,0),rainN=700,rain=new T.InstancedMesh(new T.BoxGeometry(.13,.0035,.0035),new T.MeshBasicMaterial({color:0xbfd4ee,transparent:true,opacity:.6}),rainN),rq=rng(61),rd=[...Array(rainN)].map(()=>[rq(),rq(),rq(),rq()]),ob=new T.Object3D();rain.frustumCulled=false;{const g=mesh(wet,new T.PlaneGeometry(40,20),std(0x2a3038,{roughness:.22,metalness:.35}),0,0,0);g.rotation.x=-pi/2;const b=ctex(canvas(1024,512,g=>{g.fillStyle='#4a3a38';g.fillRect(0,0,1024,512);g.strokeStyle='rgba(20,15,15,.6)';g.lineWidth=2;for(let y=0;y<512;y+=16){g.beginPath();g.moveTo(0,y);g.lineTo(1024,y);g.stroke();for(let x=(y/16%2)*20;x<1024;x+=40){g.beginPath();g.moveTo(x,y);g.lineTo(x,y+16);g.stroke()}}}));b.repeat.set(3,1);mesh(wet,new T.PlaneGeometry(16,5),std(0xffffff,{map:b,roughness:1}),0,2.5,-2.4);for(const x of[-2.7,2.2]){mesh(wet,new T.BoxGeometry(1,1.2,.06),std(0xe8e2d6),x,1.7,-2.38);mesh(wet,new T.PlaneGeometry(.88,1.08),new T.MeshBasicMaterial({color:0xffc76a}),x,1.7,-2.34,false);mesh(wet,new T.BoxGeometry(.05,1.1,.03),std(0xe8e2d6),x,1.7,-2.33)}const bm=std(0x15181c,{metalness:.6,roughness:.4});mesh(wet,new T.CylinderGeometry(.04,.055,3,16),bm,.85,1.5,-1.5);mesh(wet,new T.SphereGeometry(.15,24,16),new T.MeshBasicMaterial({color:0xffe2a0,toneMapped:false}),.85,3.05,-1.5,false);const pl=add(wet,new T.PointLight(0xffc878,26,9,1.7),.85,2.95,-1.1);wet.add(rain)}
const brolly=K.makeUmbrella();S.add(brolly)
// arrows on the cutaway
const arr=add(tm.body,new T.Group()),am=new T.MeshBasicMaterial({color:0xff7a1a,toneMapped:false,transparent:true}),arrs=[0,1,2].map(()=>{const s=new T.Shape();s.moveTo(0,.06);s.lineTo(.045,0);s.lineTo(.018,0);s.lineTo(.018,-.06);s.lineTo(-.018,-.06);s.lineTo(-.018,0);s.lineTo(-.045,0);const m=new T.Mesh(new T.ShapeGeometry(s),am);m.rotation.set(pi/2,0,0);m.scale.set(1,1,1);m.material.side=T.DoubleSide;m.position.y=.114;arr.add(m);return m})
// build the washing mountain in the old treadmill's own frame (console end = -x)
{const b=new T.Box3().setFromObject(old.children[0]),{D,H,c}=old,q=pi/2
 D(c[0],.44,.55,.5,-.62,1.24,.0,q,1);D(c[1],.36,.42,.62,-.55,1.27,-.24,q,2);D(c[2],.34,.6,.4,-.5,1.0,.3,.1,3);D(c[8],.34,.5,.45,-.5,1.02,-.33,pi-.1,4);D(c[5],.3,.36,.5,-.66,1.31,.2,q+.15,5)
 H(c[3],.44,.3,.36,.05,.2,.02,1);H(c[4],.36,.26,.32,.45,.2,.06,2,.6);H(c[6],.32,.26,.3,-.2,.36,.1,3,1.2);H(c[1],.26,.22,.26,.28,.42,-.06,4,.3);H(c[5],.24,.2,.24,.02,.55,.04,5,.9);H(c[7],.24,.18,.22,.62,.33,-.08,6,2);H(c[2],.2,.17,.2,.18,.67,.05,7)
 D(c[7],.4,.28,.3,.25,.3,.36,0,8);D(c[6],.36,.24,.3,-.15,.3,.36,0,9)}
S.add(PR.G);const prBlob=F.blob(S,1,1,.5,.0045);const label=X.makeLabel();S.add(label);
const hide=[prBlob,roomG,kit,wet,p.G,pBlob,phone,boxers,brolly,old,basket,plug,cable,airer,tin,card,tw,street,arr,...coins]
const foot=(n)=>{const v=[];p.G.position.set(0,0,0);p.G.rotation.set(0,0,0);p.G.updateMatrixWorld(true);const N=40,D=n==='run'?.63:1;const q=[...Array(N+1)].map((_,i)=>{p.anim(n,i/N);return['LeftToeBase','RightToeBase'].map(b=>p.wp(p.B[b]))});for(let i=0;i<N;i++){const k=q[i][0].y<q[i][1].y?0:1;v.push(-(q[i+1][k].z-q[i][k].z)*N/D)}v.sort((a,b)=>a-b);return v[N/2]}
const VW=foot('walk'),VR=foot('run')
const soleOf=n=>{const o=[];p.G.position.set(0,0,0);p.G.rotation.set(0,0,0);p.G.updateMatrixWorld(true);for(let i=0;i<20;i++){p.anim(n,i/20);o.push(new T.Box3().setFromObject(p.m,true).min.y)}return o},SOLE={walk:soleOf('walk'),run:soleOf('run')};p.reset();const SR=new T.Box3().setFromObject(p.m,true).min.y
{const base=p.anim;p.anim=(n,ph)=>{base(n,ph);const u=(((ph%1)+1)%1)*20,i=Math.floor(u),A=SOLE[n],h=mix(A[i%20],A[(i+1)%20],u-i),k=n==='run'?min(...A):h;p.B.Hips.position.y-=k*100;p.G.updateMatrixWorld(true)};const br=p.reset;p.reset=()=>{br();p.B.Hips.position.y-=SR*100;p.G.updateMatrixWorld(true)}}
window.info={SOLE:JSON.stringify(SOLE.walk.map(v=>+v.toFixed(3)))+JSON.stringify(SOLE.run.map(v=>+v.toFixed(3))),SR,VW,VR,tv:window.tvb,sofa:new T.Box3().setFromObject(F.sofa),table:new T.Box3().setFromObject(F.table)}
const TAB=info.table.max.y
// ---------- helpers
const look=(c,l,fov=36)=>{C.fov=fov;C.updateProjectionMatrix();C.position.copy(c);C.lookAt(l);C.updateMatrixWorld()}
const light=(o={})=>{const s=o.sun??4,k=o.key??.9;sun.intensity=s;const at=o.at||V(0,0,.2);sun.position.copy(at).add(o.sd||V(-5.2,3.9,1.9));sun.target.position.copy(at);key.intensity=k;const kt=o.kt||V(.75,.8,.9);key.position.copy(kt).add(o.kd||V(-1.2,2,1.8));key.target.position.copy(kt);const r=o.kr||1.6;Object.assign(key.shadow.camera,{left:-r,right:r,top:r,bottom:-r,near:.1,far:9});key.shadow.camera.updateProjectionMatrix();hemi.intensity=o.hemi??1.15;hemi.color.set(o.hc||0xfff6ea);S.environmentIntensity=o.env??.42;R.toneMappingExposure=o.exp??.95;BG.set(o.bg||0xd9d0c2);F.sky.visible=!o.street}
const stand=(x,y,z,r)=>{p.G.position.set(x,y,z);p.G.quaternion.identity();p.G.rotation.set(0,r,0);p.G.visible=true;p.G.updateMatrixWorld(true);pBlob.visible=true;pBlob.position.set(x,y+.004,z);pBlob.material.opacity=.32}
const nod=(yaw,pitch=0)=>{p.turn('neck',V(0,1,0),yaw*.4);p.turn('Head',V(0,1,0),yaw*.6);const a=p.ax(1,0,0);p.turn('Head',a,pitch)}
const idle=(t)=>{p.reset();const a=p.ax(1,0,0),f=p.ax(0,0,1),u=V(0,-1,0);for(const[s,k]of[['Left',1],['Right',-1]]){const o=p.ax(k,0,0);p.aim(s+'Arm',s+'ForeArm',u.clone().addScaledVector(o,.28).addScaledVector(f,.03));p.aim(s+'ForeArm',s+'Hand',u.clone().addScaledVector(o,.1).addScaledVector(f,.22))}p.turn('Spine',a,.012*sin(t*2.2))}
const hips=()=>{for(const[s,k]of[['Left',1],['Right',-1]]){const h=p.wp(p.B.Hips).add(p.ax(k*.215,.13,.05));p.hand(s,h,p.ax(k,.1,-.5),p.ax(-k*.5,-.5,.55))}}
const WALK=1.0                   // belt metres per second at one walk cycle a second / run cycle
const grip=()=>{for(const[s,x]of[['Left',-.155],['Right',.155]]){const w=tm.G.localToWorld(V(x,1.043,-.352));p.hand(s,w,tm.G.localToWorld(V(x*2.6,.4,.3)).sub(w),V(0,-1,0).add(p.ax(0,0,.5)))}}
const onBelt=(t,mode='walk',rate=1,g=1)=>{stand(TP.x,.112,TP.z+.02,0);p.anim(mode,mode==='walk'?t*rate:t*rate/.63);pBlob.visible=false;tw.updateMatrixWorld(true);tm.run(t*rate*(mode==='walk'?VW:VR));if(g)grip()}
const cableTo=(pts,r=.004)=>{cable.geometry.dispose();cable.geometry=new T.TubeGeometry(new T.CatmullRomCurve3(pts),120,r,10);cable.visible=true}
const phoneAt=(x,y,d,rx,ry,rz,s=1)=>{phone.visible=true;phone.position.copy(C.localToWorld(V(x,y,-d)));phone.quaternion.copy(C.quaternion).multiply(new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)));phone.scale.setScalar(s)}
const lie=(t)=>{p.reset();p.G.visible=true;p.G.position.set(-.2,.57,-1.36);p.G.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(V(0,0,1),V(-1,0,0),V(0,-1,0)));p.G.updateMatrixWorld(true);const br=.008*sin(t*1.6)
 for(const s of['Left','Right']){const k=s==='Left'?1:-1;p.aim(s+'UpLeg',s+'Leg',V(1,-.02,k*.06));p.aim(s+'Leg',s+'Foot',V(1,.1,k*.03));p.aim(s+'Foot',s+'ToeBase',V(.75,-.7,0))}
 p.aim('RightArm','RightForeArm',V(.5,-.05,-.5));p.aim('RightForeArm','RightHand',V(1,-.1,.1));p.aim('LeftArm','LeftForeArm',V(-.25,-.35,.9));p.aim('LeftForeArm','LeftHand',V(.02+.05*sin(t*1.9),-1,.06));p.aim('LeftHand','LeftHand',V(0,-1,0));p.turn('Head',V(1,0,0),1.0);p.turn('Spine',V(0,0,1),br)}
p.aim=(f=>(n,c,d)=>n===c?0:f(n,c,d))(p.aim)
function reset(){PR.G.visible=false;label.visible=false;tm.tab.visible=true;hide.forEach(o=>o.visible=false);roomG.visible=true;C.up.set(0,1,0);phone.scale.setScalar(1);tm.setLed('0.0',0);am.opacity=1;F.table.visible=F.rug.visible=true;tmBlob.visible=true;brolly.rotation.set(0,0,0);basket.scale.setScalar(1)}

const kick=u=>1-Math.pow(1-cl(u),3)
const DARK=()=>light({kt:V(-.8,.5,-1.2)})
const has=a=>a&&a.length&&a[0]
// ---------- product placement: big things stand on the floor, small ones on the coffee table
const H=PR.h,WD=PR.w,small=H<.45&&WD<.6,FL=V(.35,0,-.35),TB=V(-1.2,TAB,-.12)
const putP=(rot=0,at)=>{const q=at||(small?TB:FL);PR.G.visible=true;PR.G.position.copy(q);PR.G.rotation.set(0,rot,0);prBlob.visible=true;prBlob.position.set(q.x,q.y+.0045,q.z);prBlob.scale.set(WD*1.45,PR.d*1.5+.04,1);return V(q.x,q.y+H/2,q.z)}
const wide=max(1,(WD*.8+(PR.flat?0:PR.d)*.65)*.98/max(H*.56,WD*.98))   // deep products need a wider reveal
const R0=max(H*.56,WD*.98)                       // radius that must fit the narrow frame
// keep the camera inside the room and in front of the telly: if it can't back away far enough, use a wider lens
const inRoom=(c,dir,d)=>{for(const[k,lo,hi]of[['x',-2.1,2.1],['y',.06,2.35],['z',-1.2,2.05]]){if(dir[k]>1e-5)d=min(d,(hi-c[k])/dir[k]);if(dir[k]<-1e-5)d=min(d,(lo-c[k])/dir[k])}return max(.05,d)}
const orbit=(c,an,el,k,fov=36,lift=0)=>{const need=R0*k,dir=V(sin(an)*cos(el),sin(el),cos(an)*cos(el)),d=inRoom(c,dir,need/Math.tan(fov/2*pi/180));look(c.clone().addScaledVector(dir,d),V(c.x,c.y-need*lift*.75,c.z),min(74,2*Math.atan(need/d)*180/pi))}
const prodLight=c=>light({kt:c.clone(),kd:V(-1,1.6,1.8),kr:max(.35,R0*1.5),key:1.2,at:small?c.clone().setY(.4):undefined})
const TREAD=PR.kind==='treadmill'
// ---------- every shot: (seconds into shot, seconds long, words in the script file)
const SHOTS={
 sofa(s,d,a,t){DARK();lie(t);F.table.visible=false;const u=s/d;look(V(-1.95,1.35,.75).lerp(V(-1.9,1.22,.5),u),V(-1.3,.42,-1.3),52)},
 phone(s,d,a,t){DARK();lie(t);F.table.visible=false;const u=s/d;look(V(-1.35,1.15,.7).lerp(V(-1.38,1.1,.55),u),V(-1.36,.5,-1.3),46);phone.big(a[0]||'0',a[1]||'',a[2]||'');const k=.8+.2*kick(s/.32);phoneAt(mix(.09,.027,k),mix(-.2,-.026,k),.30,-.05,-.22+.05*sin(t*2),.05)},
 question(s,d,a,t){DARK();lie(t);F.table.visible=false;look(V(-.62,1.0,.4),V(-.72,.6,-1.3),44);phone.ask(min(1,.1+s/1.0),a[0]||'ARE YOU ALIVE?',a[1]||'Yes',a[2]||'Sort of');phoneAt(0,0,.2-.012*s/d,-.04,.12-.1*s/d,-.02)},
 alert(s,d,a,t){DARK();lie(t);F.table.visible=false;look(V(-1.35,1.15,.7),V(-1.36,.5,-1.3),46);phone.alert(a[0]||'WHO IS THIS?',a[1]||'');phoneAt(.0+.0012*sin(t*60)*Math.exp(-s*2),-.01,.25,-.04,.1,-.02)},
 fridge(s,d,a,t){setKit();const n=1.7,q=min(s*max(1,n/d),9),u=q/n;if(u<1){stand(14+1.65-1.72*min(1,u/.92),0,.45,-pi/2);p.anim('walk',q*1.15)}else{stand(13.93,0,.45,-pi/2);idle(t)}{const h=ss(1.05,1.5,q);if(h>0)p.hand('Right',p.wp(p.B.RightHand).lerp(V(13.62,1.12,.33),h),V(.2,-1,.3))}look(V(14.0,1.3,4.7),V(13.98,.92,0),41)},
 forgot(s0,d,a,t){setKit();const s=s0*3.02/d,x=-.05+.75*min(1,s/1.62)-max(0,s-2.35)*1.1,back=ss(2.05,2.35,s),mid=ss(1.55,1.75,s)*(1-back);stand(14+x,0,.62,mix(pi/2,-pi/2,back));if(s<=1.62)p.anim('walk',s*1.05);else if(s<2.35){idle(t);nod(-1.1*mid,-.05*mid);const h=p.wp(p.B.Head).add(p.ax(-.07,-.05,.17));if(mid>.05)p.hand('Right',p.wp(p.B.RightHand).lerp(h,mid),p.ax(-.7,-1,.2),p.ax(.35,1,-.1))}else p.anim('walk',(s-2.35)*1.05);const z=ss(.95,1.7,s)*(1-ss(2.35,2.8,s));look(V(14.0,1.3,4.7).lerp(V(14.5,1.45,3.3),z),V(14.0,.92,0).lerp(V(14.62,1.2,0),z),41)},
 rain(s0,d,a,t){const s=s0*5.2/d;roomG.visible=false;wet.visible=true;light({sun:.25,key:.9,hemi:.42,hc:0x8fa6d8,env:.12,exp:1.05,bg:0x0d1420,at:V(40,0,0),kt:V(40,1,0),kd:V(2.6,2.6,1.6),kr:2.4});const g=ss(2.9,3.9,s),x=40.35-.0875*min(s,3)-ss(3.9,5.2,s)*.55;stand(x,0,0,pi/2);p.anim('walk',s0*1.1);p.G.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(V(0,0,1),-mix(.05,.5,g)));p.G.updateMatrixWorld(true);const fly=ss(4.35,5.3,s),hh=p.wp(p.B.Spine).add(V(.34,.12,.14));p.hand('Right',hh,V(-.2,-1,.4));p.hand('Left',hh.clone().add(V(0,-.08,-.05)),V(-.2,-1,-.4));brolly.visible=true;const inv=s>3.75;brolly.a.visible=!inv;brolly.b.visible=inv;const tl=mix(-.12,-1.12,g),top=V(sin(-tl),cos(tl),0);brolly.rotation.set(0,0,tl+fly*7);brolly.position.copy(hh).addScaledVector(top,.7).add(V(-3.2*fly,1.1*fly,.2*fly));const sp=mix(3.5,9,g),dy=mix(1,.06,g);for(let j=0;j<rainN;j++){const r=rd[j],X=(((r[0]*7-s0*sp*mix(.35,1,g))%7)+7)%7-3.5,Y=(((r[1]*3.6-s0*sp*dy)%3.6)+3.6)%3.6;ob.position.set(X,Y,r[2]*4.4-2.2);ob.rotation.set(0,0,Math.atan2(dy,mix(.35,1,g)));ob.scale.setScalar(.7+r[3]*.8);ob.updateMatrix();rain.setMatrixAt(j,ob.matrix)}rain.instanceMatrix.needsUpdate=true;look(V(40.35,1.25,4.6),V(40.33,1.12,0),46)},
 card(s,d,a,t){cardSet();card.write(a);card.position.set(-1.2,TAB+.002,-.1);card.rotation.set(-pi/2,0,.22);card.spider.position.x=.03;card.spider.position.y=-.004-.012*ss(d*.5,d*.9,s)+.001*sin(t*9);card.spider.rotation.z=pi+.25*sin(t*6);look(V(-1.19,TAB+.31,.1).lerp(V(-1.195,TAB+.27,.06),s/d),V(-1.198,TAB,-.092),32)},
 tin(s,d,a,t){cardSet();tin.visible=true;tin.write(a);tin.position.set(-1.2,TAB,-.15);tin.rotation.y=pi/2;const k=ss(.15,1.0,s);card.write(CFG.lastCard||['MEMBERSHIP','Visits: 0']);card.position.set(-1.2,TAB+mix(.36,.115,k),-.15);card.rotation.set(0,mix(.5,0,ss(0,.4,s)),0);card.visible=k<.985;coins.forEach((c,j)=>{const q=s-1.0-j*.2;c.visible=q>0&&q<.42;c.position.set(-1.2+(j%2?.012:-.012),TAB+max(.18,.42-1.35*q*q),-.15);c.rotation.set(pi/2+.5*sin(q*11),0,.2)});look(V(-1.1,TAB+.27,.62).lerp(V(-1.12,TAB+.25,.55),s/d),V(-1.2,TAB+.145,-.15),30)},
 washing(s,d){light({kt:V(.75,.6,.75)});setOld(0);look(V(-1.7,1.7,2.35).lerp(V(-1.35,1.5,2.2),s/d),V(.72,.6,.72),50)},
 plug(s,d){light({kt:V(.75,.6,.75)});setOld(ss(.2,1.35,s));plug.visible=true;plug.position.set(-.28,.03,1.75);plug.rotation.set(-.25,-.55,.12);look(V(-.72,.3,2.5).lerp(V(-.62,.24,2.36),s/d),V(.2,.24,1.2),58)},
 product(s,d){const c=putP(PR.flat?0:.0);prodLight(c);const k=kick(s/.5);orbit(c,PR.flat?mix(-.3,-.12,s/d):mix(-.75,-.4,s/d),.2,mix(1.3,1.12,k)*wide,36,.12)},
 spin(s,d,a,t){const c=putP(PR.flat?.32*sin(s/d*2*pi):s/d*2*pi);prodLight(c);orbit(c,0,.22,1.2*max(1,wide*.8),36,.12)},
 close(s,d,a){const c=putP(0);prodLight(c);const y=a[0]==='top'?.3:a[0]==='bottom'?-.3:0;c.y+=H*y;orbit(c,PR.flat?mix(.16,.04,s/d):mix(.55,.25,s/d),.14,mix(.72,.6,s/d),34)},
 fact(s,d,a){const c=putP(0);prodLight(c);orbit(c,PR.flat?.1:mix(.45,.3,s/d),.16,1.6,36,-.28);label.show(a[0]||'',a[1]||'');label.visible=true;const k=kick(s/.28);const z=Math.tan(C.fov*pi/360)/Math.tan(18*pi/180);label.position.copy(C.localToWorld(V(0,.116*z,-.5)));label.quaternion.copy(C.quaternion);label.scale.setScalar(z*mix(.6,1,k))},
 show(s,d,a,t){const q=small?TB:V(.95,0,-.55),c=putP(PR.flat?-.1:-.25,q);light({kt:V(q.x-.2,.9,q.z),kd:V(-1,2,2.4)});const px=small?-.62:q.x-WD/2-.42,pz=small?-.35:q.z+.05;stand(px,0,pz,small?-.35:.35);idle(t);nod(mix(small?-.5:.5,0,ss(d*.45,d*.45+.4,s)),.05);hips();const L=px-.42,Rr=q.x+WD/2+.08,m=V((L+Rr)/2,max(1.72,H)*.5+.02,q.z),need=max((Rr-L)/2/(9/16),max(1.72,H)*.56),dir=V(-.1,.16,1).normalize(),dd=inRoom(m,dir,need/Math.tan(22*pi/180));look(m.clone().addScaledVector(dir,dd),V(m.x,m.y-need*.05,m.z),min(80,2*Math.atan(need/(dd-.15))*180/pi))},
 van(s,d,a,t){light({street:1,bg:0xbcd3e6,sun:3.2});street.visible=true;X.vanSign.write(a[0]||'SORRY WE MISSED YOU');van.position.set(-7,-.35,mix(1.5,-7,Math.pow(cl(s/d),1.7)));van.rotation.y=pi;const x=.75-.9*min(1,s/d);stand(x,0,.6,-pi/2);p.anim('run',s/.63*.9);look(V(2.22,1.42,1.6),V(-.3,1.13,.62),56)},
 oops(s,d,a,t){light({kt:V(.8,.6,-.8),kd:V(-1,2,2.4)});airer.visible=true;airer.position.set(.69,0,-.3);airer.rotation.y=-.35;const c=d*.62,f=ss(c,c+.28,s),q=s-c-.28,bn=q>0?.05*sin(q*30)*Math.exp(-q*9):0;airer.open(mix(.42,1.545,f*f)-abs(bn));boxAir(1,f);stand(.2,0,-.85,.45);idle(t);nod(.15,.1+.5*ss(c+.2,c+.5,s));hips();look(V(-.2,1.25,2.05).lerp(V(-.08,1.2,1.95),s/d),V(.53,.7,-.7),44)},
 pants(s,d,a,t){light({kt:V(.4,.9,-1),kd:V(-1,2,2.4)});stand(.42,0,-.95,mix(.9,.1,ss(d*.4,d*.6,s)));idle(t);nod(mix(.45,-.2,ss(d*.4,d*.6,s)),.08);hold(t,s);look(V(.2,1.42,1.55).lerp(V(.25,1.4,1.35),s/d),V(.45,1.0,-1.1),40)},
 walk(s,d,a,t){if(!TREAD)return SHOTS.show(s,d,a,t);light();HOME();tw.visible=true;tm.setLed(a[0]||'3.0',1,'MPH');onBelt(t);look(V(-1.6,1.15,2.0).lerp(V(-1.45,1.1,1.95),s/d),V(.86,.86,1.02),47)},
 fold(s,d,a,t){if(!TREAD)return SHOTS.show(s,d,a,t);light({kt:V(.9,.7,-1.4),kd:V(-1,2,2.4)});WALL();tw.visible=true;const q=s*2.7/d,f=ss(.1,1.0,q),r=ss(1.05,2.15,q);tm.fold(f);tm.G.rotation.x=-r*pi/2*.955;place(r);stand(.42,0,-1.12,.5);idle(t);nod(.35,.16*(1-r));hips();look(V(-.2,1.35,1.75).lerp(V(-.05,1.3,1.6),s/d),V(.86,.72,-1.4),44)}
}
window.SHOTS=Object.keys(SHOTS)
window.frame=t=>{let i=CFG.shots.length-1;while(i>0&&t<CFG.shots[i].a)i--;const q=CFG.shots[i];reset();tm.tab.visible=false;show.t&&K.drawShow(show,Math.floor(t*3)%2);SHOTS[q.shot](max(0,t-q.a),q.b-q.a,q.args,t);R.render(S,C);return R.domElement.toDataURL('image/jpeg',.95).split(',')[1]}
function setKit(){roomG.visible=false;kit.visible=true;light({sun:2.2,at:V(14,0,0),sd:V(3,4,4.5),kt:V(14.2,.9,.4),kd:V(-2,2,3),hemi:1.25,env:.4})}
function cardSet(){light({sun:3,at:V(-1.2,.4,-.1),kt:V(-1.2,TAB,-.12),kd:V(-.5,.9,.7),kr:.4,hemi:1.1});card.visible=true}
function setOld(k){old.visible=basket.visible=sock.visible=true;old.rotation.y=-pi/2;old.position.set(.8,0,.78);basket.position.set(-.05,0,.55);sock.position.set(.72+.0,mix(.52,.09,k*k),.47+.03*k);sock.rotation.set(.1,.3,mix(.25,-.9,k));cableTo([V(.8,.12,1.62),V(.62,.02,1.85),V(.3,.008,1.62),V(.02,.008,1.95),V(-.2,.012,1.92),V(-.272,.0,1.755)])}
function WALL(){tw.position.set(1.12,0,-1.3);tw.rotation.set(0,pi,0);tm.G.rotation.set(0,0,0);tm.G.position.set(0,0,0);tm.xray(0)}
// keep the motor end on the floor while it tips up, and slide it back to the wall
function place(r){tm.G.position.set(0,0,0);tm.G.updateMatrixWorld(true);const th=-tm.G.rotation.x,y=[V(0,.02,-.606),V(0,.13,-.606)].map(v=>v.y*cos(th)-(-v.z)*sin(th)*1).reduce((a,b)=>min(a,b));tm.G.position.y=max(0,-y);tw.position.z=mix(-1.2,-1.72,r);tmBlob.scale.set(1,mix(1,.35,r),1)}
function airSet(){light({kt:V(.8,.6,-.8),kd:V(-1,2,2.4)});WALL();tw.visible=true;tm.fold(1);tm.G.rotation.x=-pi/2*.955;place(1);airer.visible=true;airer.position.set(.69,0,-.3);airer.rotation.y=-.35}
function boxAir(v,f=0){box2.visible=!!v;box2.scale.setScalar(.8);box2.position.set(0,-.1*(1-f)+.02*f,mix(.075,.12,f));box2.rotation.x=mix(-.42,-1.5,f)}
function hold(t,s){const l=p.ax(.19,0,0),c=p.wp(p.B.Spine).add(p.ax(0,.0,.36));boxers.visible=true;boxers.quaternion.copy(p.G.quaternion);boxers.position.copy(c).add(V(0,-.2,0));boxers.rotation.z=.03*sin(t*3);for(const[n,k]of[['Left',1],['Right',-1]])p.hand(n,c.clone().add(p.ax(k*.185,-.03,.0)),p.ax(k,-.8,-.2),p.ax(-k*.3,.3,1))}
window.ready=true
