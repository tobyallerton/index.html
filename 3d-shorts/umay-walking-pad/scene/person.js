import {T,V,pi,sin,cos} from './util.js'
export async function makePerson(load){
 const g=await load('assets/woman.glb'),G=new T.Group(),m=g.scene;G.add(m);const B={};m.traverse(o=>{if(o.isBone)B[o.name]=o;if(o.isMesh){o.castShadow=o.receiveShadow=true;o.frustumCulled=false}})
 const rest={};for(const k in B)rest[k]=[B[k].position.clone(),B[k].quaternion.clone()]
 const M=new T.AnimationMixer(m),clip=n=>g.animations.find(a=>a.name===n);let cur=''
 const wp=o=>o.getWorldPosition(V()),wq=o=>o.getWorldQuaternion(new T.Quaternion()),up=()=>G.updateMatrixWorld(true)
 const P={G,m,B,wp,
  reset(){M.stopAllAction();cur='';for(const k in B){B[k].position.copy(rest[k][0]);B[k].quaternion.copy(rest[k][1])}up()},
  anim(n,ph){P.reset();const c=clip(n);M.clipAction(c).play();M.setTime((((ph%1)+1)%1)*c.duration);const h=B.Hips;h.position.x=rest.Hips[0].x;h.position.z=rest.Hips[0].z;up()},
  // rotate a bone about a world axis
  turn(n,ax,a){const b=B[n],pq=wq(b.parent),w=wq(b),r=new T.Quaternion().setFromAxisAngle(ax.clone().normalize(),a);b.quaternion.copy(pq.invert().multiply(r.multiply(w)));up()},
  // local-to-person axes
  ax(x,y,z){return V(x,y,z).applyQuaternion(wq(G))},
  aim(n,child,dir){const b=B[n],a=wp(b),c=wp(B[child]).sub(a).normalize(),r=new T.Quaternion().setFromUnitVectors(c,dir.clone().normalize()),pq=wq(b.parent),w=wq(b);b.quaternion.copy(pq.invert().multiply(r.multiply(w)));up()},
  ik(a,b,c,target,pole){const A=wp(B[a]),l1=A.distanceTo(wp(B[b])),l2=wp(B[b]).distanceTo(wp(B[c])),d=target.clone().sub(A),L=Math.min(d.length(),(l1+l2)*.998);d.normalize();const x=(l1*l1-l2*l2+L*L)/(2*L),h=Math.sqrt(Math.max(0,l1*l1-x*x)),p=pole.clone().addScaledVector(d,-pole.dot(d)).normalize();P.aim(a,b,d.clone().multiplyScalar(x).addScaledVector(p,h));P.aim(b,c,A.clone().addScaledVector(d,L).sub(wp(B[b])))},
  hand(s,target,pole,dir){P.ik(s+'Arm',s+'ForeArm',s+'Hand',target,pole);if(dir){const b=B[s+'Hand'],e=wp(B[s+'ForeArm']),w=wp(b),r=new T.Quaternion().setFromUnitVectors(w.clone().sub(e).normalize(),dir.clone().normalize()),pq=wq(b.parent),q=wq(b);b.quaternion.copy(pq.invert().multiply(r.multiply(q)));up()}}}
 return P}
