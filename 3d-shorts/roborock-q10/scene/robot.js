import {T,V,pi,sin,cos,max,rng,canvas,ctex,std,add,mesh,rrect,slab,textPlane} from './util.js'
// Local frame: metres, +z = front, y=0 = floor. Built from the listing photos.
const lathe=(pts,a0,a1,n=96)=>new T.LatheGeometry(pts.map(p=>new T.Vector2(...p)),n,a0,a1-a0)
export function makeRobot(){
 const G=new T.Group(),shell=[],S=(c,o)=>{const m=std(c,{side:T.DoubleSide,...o});shell.push(m);return m}
 const body=S(0x2b2c2e,{roughness:.42,metalness:.35}),under=S(0x2c2d30,{roughness:.55,metalness:.1}),gloss=S(0x08080a,{roughness:.09,metalness:.2,transparent:true}),satin=S(0x1d1e20,{roughness:.26,metalness:.45,transparent:true}),dark=S(0x0c0c0d,{roughness:.8})
 const R=.175,prof=r=>[[r-.016,.0135],[r-.005,.0165],[r-.001,.021],[r-.001,.0255],[r-.003,.027],[r,.029],[r,.069],[r-.003,.076],[r-.008,.0795],[r-.014,.0805],[r-.017,.0795],[r-.018,.076]]
 const gap=.028,h=pi*.5+.16
 mesh(G,lathe(prof(R+.0015),-h+gap,h-gap),body);mesh(G,lathe(prof(R-.0015),h,2*pi-h,80),body)
 mesh(G,lathe([[R-.012,.02],[R-.01,.075]],0,2*pi),dark)
 // top deck: glossy front, satin lens-shaped lid at the rear
 const disc=r=>{const s=new T.Shape();s.absarc(0,0,r,0,2*pi);return s}
 mesh(G,slab(disc(R-.0195),.003,.001),gloss,0,.0765,0)
 const lid=new T.Shape(),r=R-.019,a=-.15;lid.absarc(0,0,r,-a,pi+a,false)   // slab maps shape y -> -z ... rear
 lid.absarc(0,.27,Math.hypot(r*cos(a),.27+r*sin(a)),pi+Math.atan2(.27+r*sin(a),r*cos(a)),2*pi-Math.atan2(.27+r*sin(a),r*cos(a)),false)
 const lg=new T.ExtrudeGeometry(lid,{depth:.0016,bevelEnabled:true,bevelSize:.0008,bevelOffset:-.0008,bevelThickness:.0008,curveSegments:64});lg.rotateX(-pi/2)
 const lidM=mesh(G,lg,satin,0,.0797,0)
 const wm=add(G,textPlane('roborock',.06,'#8d9196'),0,.0826,-.115);wm.rotation.set(-pi/2,0,0)
 // turret
 const turret=add(G,new T.Group(),0,.081,.045)
 mesh(turret,new T.CylinderGeometry(.042,.045,.004,64),gloss,0,.001,0);mesh(turret,new T.CylinderGeometry(.031,.033,.014,48),dark,0,.007,0)
 const spin=add(turret,new T.Group(),0,.008,0),lens=std(0x101418,{roughness:.05,metalness:.8,emissive:0x2266ff,emissiveIntensity:0})
 for(const x of[-.012,.012]){const l=mesh(spin,new T.CylinderGeometry(.0042,.0042,.004,20),lens,x,.001,.0315);l.rotation.x=pi/2}
 for(let i=0;i<5;i++){const q=pi*.45+i*pi*.275;const b=mesh(turret,new T.BoxGeometry(.007,.012,.003),body,sin(q)*.0365,.008,cos(q)*.0365);b.rotation.y=q}
 const brushed=ctex(canvas(512,512,(g)=>{const n=g.createConicGradient(0,256,256);[[0,'#2a2b2e'],[.08,'#8b8d92'],[.17,'#26272a'],[.36,'#3a3b3f'],[.5,'#222326'],[.58,'#7b7d82'],[.68,'#26272a'],[.88,'#3f4044'],[1,'#2a2b2e']].forEach(q=>n.addColorStop(...q));g.fillStyle=n;g.fillRect(0,0,512,512);const q=rng(7);for(let i=0;i<200;i++){g.strokeStyle=`rgba(${q()>.5?'255,255,255':'0,0,0'},.05)`;g.beginPath();g.arc(256,256,q()*250,0,7);g.stroke()}}))
 mesh(turret,lathe([[.0,.019],[.036,.019],[.0385,.0175],[.0395,.0155],[.038,.0135],[.03,.0135]],0,2*pi,64),body);mesh(turret,new T.CircleGeometry(.0352,64),std(0xffffff,{map:brushed,roughness:.35,metalness:.55}),0,.0193,0).rotation.x=-pi/2
 // front sensor window and label
 const win=(a0,a1,y0,y1,m,r=R+.0022)=>mesh(G,lathe([[r-.001,y0],[r,y0+.001],[r,y1-.001],[r-.001,y1]],a0,a1,16),m)
 const wc=0;win(wc-.17,wc+.17,.037,.066,dark,R+.002);win(wc-.16,wc-.055,.039,.064,gloss,R+.0027);win(wc-.05,wc+.05,.039,.064,gloss,R+.0027);win(wc+.055,wc+.16,.039,.064,gloss,R+.0027)
 // underside plate with openings
 const U=new T.Shape();U.absarc(0,0,R-.012,0,2*pi)
 U.holes.push(rrect(.184,.056,.005,0,0,T.Path),rrect(.036,.082,.006,.112,0,T.Path),rrect(.036,.082,.006,-.112,0,T.Path))
 {const c=new T.Path();c.absarc(0,.125,.0245,0,2*pi);U.holes.push(c)}
 const ug=new T.ExtrudeGeometry(U,{depth:.003,bevelEnabled:false,curveSegments:64});ug.rotateX(pi/2);ug.translate(0,.0165,0) // shape y -> +z
 mesh(G,ug,under)
 const well=(w,d,h,x,z,m=dark)=>{const g=new T.BoxGeometry(w,h,d);const o=mesh(G,g,new T.MeshStandardMaterial({color:m.color,roughness:.85,side:T.BackSide}),x,.0165+h/2,z);o.material.clipShared=1;shell.push(o.material);return o}
 well(.184,.056,.036,0,0);well(.036,.082,.045,.112,0);well(.036,.082,.045,-.112,0)
 const trim=S(0x4a4c50,{roughness:.45,metalness:.2});{const s=rrect(.205,.076,.006);s.holes.push(rrect(.176,.048,.004,0,0,T.Path));const g=new T.ExtrudeGeometry(s,{depth:.0022,bevelEnabled:true,bevelSize:.0008,bevelThickness:.0006,curveSegments:12});g.rotateX(pi/2);mesh(G,g,trim,0,.0128,0)}
 // seams + screws + cliff sensors
 const seam=S(0x141416,{roughness:.9});for(const[x,z,w,d]of[[-.0,.07,.0012,.062],[.045,.1,.09,.0012],[-.055,.052,.0012,.02],[.06,.05,.09,.0012]])mesh(G,new T.BoxGeometry(w,.0006,d),seam,x,.0133,z)
 for(const[x,z]of[[.09,.075],[-.03,.115],[.035,.12],[-.012,.045],[.012,.045],[.13,.07],[.05,.155],[-.05,.155]])mesh(G,new T.CylinderGeometry(.0028,.0028,.001,16),seam,x,.0132,z)
 const clear=S(0xd8dade,{roughness:.15,metalness:.4});for(const q of[0,.98,-.98]){const o=mesh(G,new T.BoxGeometry(.026,.003,.007),clear,sin(q)*.153,.0135,cos(q)*.153);o.rotation.y=q}
 // roller: dark core, red helical fins and nylon tufts
 const roller=add(G,new T.Group(),0,.0205,0),red=std(0xc4121c,{roughness:.42,side:T.DoubleSide}),L=.166
 const core=mesh(roller,new T.CylinderGeometry(.0125,.0125,L,28),std(0x3a0a0d,{roughness:.6}));core.rotation.z=pi/2
 for(let k=0;k<6;k++){const p=[],ix=[],n=48,r0=.012,r1=.0193,th=.0011;for(let i=0;i<=n;i++){const u=i/n*2-1,x=u*L/2,q=k*pi/3+Math.abs(u)*1.15;for(const[r,s]of[[r0,-1.6],[r1,-1],[r1,1],[r0,1.6]]){p.push(x,r*cos(q)-s*th*sin(q),r*sin(q)+s*th*cos(q))}
  if(i<n)for(let j=0;j<3;j++){const a=i*4+j;ix.push(a,a+1,a+4,a+1,a+5,a+4)}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();mesh(roller,g,red)}
 for(const s of[-1,1]){const c=mesh(roller,new T.CylinderGeometry(.0165,.0165,.004,28),std(0x222326),s*(L/2+.003),0,0);c.rotation.z=pi/2}
 // comb teeth beside the roller
 const comb=add(G,new T.Group(),0,.018,-.0225),cm=std(0xb9bdc3,{roughness:.35,metalness:.5});mesh(comb,new T.BoxGeometry(.168,.005,.004),cm,0,.002,-.0015);{const g=new T.ConeGeometry(.0013,.0095,6);g.rotateX(pi/2);const im=new T.InstancedMesh(g,cm,40),m=new T.Matrix4();for(let i=0;i<40;i++)im.setMatrixAt(i,m.makeTranslation(-.082+i*.0042,.001,.0038));comb.add(im)}
 // wheels
 const wheels=[];for(const x of[.112,-.112]){const w=add(G,new T.Group(),x,.031,0),rb=std(0x111112,{roughness:.9});const c=mesh(w,new T.CylinderGeometry(.0295,.0295,.021,32),rb);c.rotation.z=pi/2;for(let i=0;i<22;i++)for(const s of[-1,1]){const q=i/22*2*pi+s*.07,b=mesh(w,new T.BoxGeometry(.0095,.004,.0042),rb,s*.0055,cos(q)*.0302,sin(q)*.0302);b.rotation.x=q}wheels.push(w);const hub=mesh(G,new T.BoxGeometry(.012,.01,.05),trim,x+Math.sign(x)*.0225,.0185,0)}
 const cas=add(G,new T.Group(),0,.014,.125);mesh(cas,new T.SphereGeometry(.0225,32,16),S(0x6b6e73,{roughness:.3,metalness:.5}),0,.0075,0);const cw=mesh(cas,new T.CylinderGeometry(.0095,.0095,.013,24),std(0x0e0e0f,{roughness:.7}),0,-.0045,0);cw.rotation.z=pi/2
 // side brush (robot's right = -x)
 mesh(G,new T.CylinderGeometry(.036,.038,.004,40),S(0x1a1b1d,{roughness:.6}),-.104,.0145,.098)
 const side=add(G,new T.Group(),-.104,.009,.098);mesh(side,new T.CylinderGeometry(.0125,.0105,.009,28),std(0x85898f,{roughness:.35,metalness:.4}))
 {const bm=std(0xdfe3e8,{roughness:.5,side:T.DoubleSide}),q=rng(3);for(let a=0;a<2;a++)for(let i=0;i<26;i++){const o=(q()-.5)*.016,ln=.074+q()*.01,y=(q()-.5)*.004;const pts=[0,.25,.5,.75,1].map(u=>{const r=.009+u*ln,th=a*pi+.55*u*u+o*3*u;return V(cos(th)*r-sin(th)*o*.4,-.001-.006*u+y*(1-u),sin(th)*r+cos(th)*o*.4)});mesh(side,new T.TubeGeometry(new T.CatmullRomCurve3(pts),8,.00042,4),bm)}}
 // mop pad
 const pad=add(G,new T.Group()),ps=new T.Shape(),pr=.158,px=.137,pz=.046;ps.moveTo(-px,-pz);ps.lineTo(-px,-Math.sqrt(pr*pr-px*px));ps.absarc(0,0,pr,pi+Math.acos(px/pr),2*pi-Math.acos(px/pr),false);ps.lineTo(px,-pz)
 const ft=canvas(256,256,(g)=>{g.fillStyle='#9a9ca0';g.fillRect(0,0,256,256);const q=rng(11);for(let i=0;i<9000;i++){const v=110+q()*100|0;g.fillStyle=`rgba(${v},${v},${v+4},.5)`;g.fillRect(q()*256,q()*256,1+q()*2,1+q()*3)}}),fl=ctex(ft);fl.repeat.set(14,14)
 const fb=ctex(ft,false);fb.repeat.set(14,14);const pg=new T.ExtrudeGeometry(ps,{depth:.0052,bevelEnabled:true,bevelSize:.0012,bevelThickness:.0012,bevelSegments:3,curveSegments:40});pg.rotateX(pi/2);const fleece=std(0xb9bbbf,{side:T.DoubleSide,map:fl,bumpMap:fb,bumpScale:1.2,roughness:1});mesh(pad,pg,fleece,0,.0073,0)
 {const e=new T.ExtrudeGeometry(ps,{depth:.0016,bevelEnabled:true,bevelSize:.0022,bevelThickness:.0006,curveSegments:40});e.rotateX(pi/2);mesh(pad,e,std(0x55585d,{roughness:.9,side:T.DoubleSide}),0,.0092,0)}
 mesh(G,new T.BoxGeometry(.03,.006,.004),std(0xcaa46a,{metalness:.9,roughness:.3}),0,.03,-R+.001)
 // internals for the cutaway (simplified illustration)
 const inn=add(G,new T.Group());inn.visible=false
 const panel=std(0x3b3e43,{roughness:.7}),bin=new T.MeshPhysicalMaterial({color:0x9fb4c8,transparent:true,opacity:.28,roughness:.1,side:T.DoubleSide,depthWrite:false})
 const pp=(pts,m,d,x)=>{const s=new T.Shape(pts.map(p=>new T.Vector2(p[0],p[1])));const g=new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:false});g.rotateY(-pi/2);return mesh(inn,g,m,x,0,0)} // pts=(z,y), extrude toward -x
 pp([[-.156,.0175],[.156,.0175],[.156,.075],[-.156,.075]],std(0x17181a,{roughness:.9}),.002,-.045)
 pp([[.034,.03],[.058,.03],[.058,.07],[.034,.07]],std(0x26402f,{roughness:.6}),.03,-.012);pp([[.064,.026],[.145,.026],[.145,.052],[.064,.052]],std(0x38424f,{roughness:.5}),.03,-.012);pp([[.066,.056],[.12,.056],[.12,.07],[.066,.07]],panel,.03,-.012)
 // duct walls
 pp([[.029,.018],[.031,.018],[.031,.05],[.018,.0615],[-.03,.0735],[-.031,.0715],[.017,.0595],[.029,.049]],std(0x8b9098,{roughness:.4}),.043,-.001)
 pp([[-.027,.018],[-.03,.018],[-.03,.0445],[-.038,.052],[-.036,.054],[-.027,.046]],std(0x8b9098,{roughness:.4}),.043,-.001)
 const bg=new T.BoxGeometry(.04,.05,.106);mesh(inn,bg,bin,-.021,.0485,-.092);inn.add((()=>{const e=add(new T.Group(),new T.LineSegments(new T.EdgesGeometry(bg),new T.LineBasicMaterial({color:0xc5d6e6,transparent:true,opacity:.6})),-.021,.0485,-.092);return e})())
 const cut=mesh(roller,new T.CircleGeometry(.0125,28),std(0x51151a),0,0,0,false);cut.rotation.y=pi/2;cut.visible=false
 const clipMats=[];G.traverse(o=>{if(o.isMesh&&!inn.getObjectById(o.id)&&o!==cut)clipMats.push(o.material)})
 return{G,roller,side,wheels,spin,lens,pad,inn,shell,cas,comb,lidM,satin,gloss,cut,
  clip(p){for(const m of new Set(clipMats)){m.clippingPlanes=p?[p]:null;m.clipShadows=false}inn.visible=!!p;cut.visible=!!p},
  drive(d){for(const w of wheels)w.rotation.x=d/.031;cw.rotation.x=d/.0095}}
}
export function makeDock(){
 const G=new T.Group(),W=.235,D=.205,H=.395,shellM=std(0x26272a,{roughness:.42,metalness:.3,transparent:true,side:T.DoubleSide}),face=std(0x2f3033,{roughness:.3,metalness:.45,transparent:true}),dk=std(0x0b0b0c,{roughness:.6,side:T.DoubleSide,transparent:true})
 // upper housing (front at +z)
 const top=new T.Shape(rrect(W,D,.022).getPoints(12));top.holes.push(rrect(.115,.05,.014,0,.012,T.Path));const tg=new T.ExtrudeGeometry(top,{depth:.012,bevelEnabled:true,bevelSize:.0025,bevelOffset:-.0025,bevelThickness:.0025,bevelSegments:3,curveSegments:16});tg.rotateX(-pi/2);mesh(G,tg,shellM,0,H-.0145,0)
 mesh(G,slab(rrect(.112,.047,.012,0,0),.03),new T.MeshStandardMaterial({color:0x060607,roughness:.8}),0,H-.045,-.012)
 const ub=new T.ExtrudeGeometry(rrect(W,D,.022),{depth:.215,bevelEnabled:false,curveSegments:16});ub.rotateX(-pi/2);mesh(G,ub,shellM,0,.163,0)
 const faceO=mesh(G,new T.BoxGeometry(W-.044,.2,.001),face,0,.274,D/2+.0004)
 const strip=mesh(G,new T.BoxGeometry(W-.004,.012,.002),std(0x4a4c50,{roughness:.3,metalness:.6,transparent:true}),0,.169,D/2)
 const led=mesh(G,new T.BoxGeometry(.012,.0025,.001),new T.MeshBasicMaterial({color:0xeaf4ff}),0,.17,D/2+.0016)
 const lb=add(G,textPlane('roborock',.075),0,.325,D/2+.0016)
 // lower bay: back + sides
 const lo=(w,h,d,x,y,z)=>mesh(G,new T.BoxGeometry(w,h,d),shellM,x,y,z);lo(.012,.163,D,-W/2+.006,.0815,0);lo(.012,.163,D,W/2-.006,.0815,0);const bk=mesh(G,new T.BoxGeometry(W-.02,.163,.05),dk,0,.0815,-D/2+.026)
 const bump=mesh(G,new T.CylinderGeometry(.085,.085,.05,48,1,false,-pi/2,pi),dk,0,.137,-.03)
 // vents on the right side
 const vg=new T.CircleGeometry(.0019,8);vg.rotateY(pi/2);const vi=new T.InstancedMesh(vg,new T.MeshBasicMaterial({color:0x020202}),110),m=new T.Matrix4();for(let i=0;i<110;i++)vi.setMatrixAt(i,m.makeTranslation(W/2+.0006,.045+(i/10|0)*.0068,-.075+(i%10)*.0068+((i/10|0)%2)*.0034));G.add(vi)
 // ramp plate
 const rp=new T.ExtrudeGeometry(rrect(.215,.2,.03),{depth:.002,bevelEnabled:true,bevelSize:.001,bevelThickness:.001,curveSegments:16});rp.rotateX(-pi/2);mesh(G,rp,std(0x77797d,{roughness:.35,metalness:.6}),0,.001,.15)
 // internals: duct + dust bag
 const inn=add(G,new T.Group());inn.visible=false
 const path=new T.CatmullRomCurve3([V(0,.058,.19),V(0,.078,.12),V(-.03,.085,.05),V(-.082,.092,.0),V(-.088,.15,-.005),V(-.088,.26,-.005),V(-.08,.312,0),V(-.045,.312,.01),V(-.005,.29,.012),V(.02,.262,.01)],false,'catmullrom',.35)
 const tube=mesh(inn,new T.TubeGeometry(path,90,.0165,24),new T.MeshPhysicalMaterial({color:0x4aa8ff,transparent:true,opacity:.42,roughness:.1,side:T.DoubleSide,depthWrite:false,emissive:0x2a7fd0,emissiveIntensity:.35}),0,0,0,false)
 const bgm=new T.SphereGeometry(1,48,32),pa=bgm.attributes.position;for(let i=0;i<pa.count;i++){const v=V().fromBufferAttribute(pa,i),sg=(a,e)=>Math.sign(a)*Math.pow(Math.abs(a),e);v.set(sg(v.x,.55),sg(v.y,.6),sg(v.z,.65));const w=1+.025*sin(v.x*9+v.y*5)*cos(v.y*11+v.z*4);pa.setXYZ(i,v.x*w,v.y*w,v.z*w)}bgm.computeVertexNormals()
 const bag=mesh(inn,bgm,new T.MeshPhysicalMaterial({color:0xe2c79c,transparent:true,opacity:.7,roughness:.9,side:T.DoubleSide,depthWrite:false}),.02,.262,.0,false);bag.scale.set(.068,.062,.06)
 const sm=[shellM,face,dk];return{G,inn,path,bag,led,ghost(k){for(const q of sm){q.opacity=mix2(1,.13,k);q.depthWrite=k<.5;q.transparent=k>0}lb.material.opacity=1-k*.6;faceO.visible=k<.6;strip.visible=true;inn.visible=k>.02;tube.material.opacity=.42*k;bag.material.opacity=.7*k;G.traverse(o=>{if(o.isMesh&&sm.includes(o.material))o.castShadow=true})}}
}
const mix2=(a,b,t)=>a+(b-a)*t
