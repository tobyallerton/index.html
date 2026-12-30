import * as T from './lib/three.js'
import {GLTFLoader} from './lib/loaders/GLTFLoader.js'
const R=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});R.setSize(720,1280);document.body.append(R.domElement)
R.shadowMap.enabled=true;R.toneMapping=T.ACESFilmicToneMapping
const S=new T.Scene(),C=new T.PerspectiveCamera(32,9/16,.05,50);S.background=new T.Color(0xe6d8c6)
const L=new T.DirectionalLight(0xfff0da,3.2);L.position.set(2,3,2.5);L.castShadow=true;L.shadow.mapSize.set(2048,2048);Object.assign(L.shadow.camera,{left:-1.5,right:1.5,top:1.5,bottom:-1.5});L.shadow.normalBias=.01;S.add(L,new T.HemisphereLight(0xffffff,0xb08a60,1.6))
const f=new T.Mesh(new T.PlaneGeometry(200,200),new T.MeshStandardMaterial({color:0xc49a6c,roughness:.7}));f.rotation.x=-Math.PI/2;f.receiveShadow=true;S.add(f)
const g=await new GLTFLoader().loadAsync('mc.glb'),o=g.scene;S.add(o)
const U={g:{value:0}}
o.traverse(m=>{if(m.isMesh){m.castShadow=m.receiveShadow=true;m.frustumCulled=false
 m.material.onBeforeCompile=s=>{s.uniforms.ging=U.g;s.fragmentShader='uniform float ging;\n'+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
 {vec3 c=diffuseColor.rgb;float l=dot(c,vec3(.3,.59,.11));float mx=max(c.r,max(c.g,c.b)),mn=min(c.r,min(c.g,c.b));
 float warm=smoothstep(.03,.22,(c.r-c.b)/max(mx,.001));float green=smoothstep(.0,.05,(c.g-c.r)/max(mx,.001));
 float k=ging*(1.-green)*max(warm,1.-smoothstep(.12,.3,l));
 vec3 o=mix(vec3(.30,.085,.018),vec3(.95,.50,.20),smoothstep(.0,.33,l));diffuseColor.rgb=mix(c,o,k*.92);}`)}}})
const b=new T.Box3().setFromObject(o),sz=b.getSize(new T.Vector3());window.info={size:sz.toArray(),anims:g.animations.map(a=>[a.name,a.duration])}
const M=new T.AnimationMixer(o),want=['walk','walk','sleep','sleep']
window.frame=t=>{const i=Math.floor(t)%4;U.g.value=i%2;M.stopAllAction();const a=g.animations.find(a=>a.name.toLowerCase().includes(want[i]));M.clipAction(a).play();M.setTime(i<2?a.duration*.3:a.duration*.6);o.updateMatrixWorld(true)
C.position.set(2.0,.95,2.6);C.lookAt(0,.28,0);R.render(S,C);return R.domElement.toDataURL('image/jpeg',.954).split(',')[1]}
window.ready=true
