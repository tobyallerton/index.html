import {T,V,add,std} from './util.js'
import {makeTreadmill} from './treadmill.js'
// product = a .glb 3D model, a .png/.jpg cut-out standing upright, or a built-in model
export async function makeProduct(cfg,load){
 const G=new T.Group(),src=cfg.product;let o,flat=false,kind=''
 if(src==='umay-treadmill'){const t=makeTreadmill();t.fold(0);t.xray(0);t.tab.visible=false;o=t.G;kind='treadmill';o.rotation.y=Math.PI}
 else if(/\.glb$/i.test(src)){o=(await load('project/'+encodeURIComponent(src))).scene;o.traverse(m=>{if(m.isMesh)m.castShadow=m.receiveShadow=true})}
 else{flat=true;const tx=await new T.TextureLoader().loadAsync('project/'+encodeURIComponent(src));tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=8;const r=tx.image.width/tx.image.height,g=new T.PlaneGeometry(r,1);g.translate(0,.5,0);o=new T.Mesh(g,new T.MeshStandardMaterial({map:tx,alphaTest:.5,side:T.DoubleSide,roughness:.8,emissive:0xffffff,emissiveMap:tx,emissiveIntensity:.28}));o.castShadow=true;o.customDepthMaterial=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map:tx,alphaTest:.5})}
 if(cfg.turn&&!flat)o.rotation.y+=cfg.turn*Math.PI/180
 const box=()=>new T.Box3().setFromObject(o,true);let b=box(),z=b.getSize(V());if(kind!=='treadmill')o.scale.multiplyScalar(cfg.height/z.y);o.updateMatrixWorld(true);b=box();z=b.getSize(V());const c=b.getCenter(V());o.position.x-=c.x;o.position.z-=c.z;o.position.y-=b.min.y;G.add(o)
 return{G,h:z.y,w:flat?z.x:Math.max(z.x,z.z*.7),d:Math.max(z.z,.05),flat,kind}}
