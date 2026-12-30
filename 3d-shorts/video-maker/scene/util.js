import * as T from 'three'
export {T}
export const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),pi=Math.PI,{sin,cos,abs,min,max}=Math
export const cl=x=>max(0,min(1,x)),ss=(a,b,t)=>{const x=cl((t-a)/(b-a));return x*x*(3-2*x)},mix=(a,b,t)=>a+(b-a)*t,lin=(a,b,t)=>cl((t-a)/(b-a))
export const rng=s=>()=>(s=s*16807%2147483647)/2147483647
export const canvas=(w,h,fn)=>{const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);return c}
export const ctex=(c,srgb=true)=>{const t=new T.CanvasTexture(c);if(srgb)t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;return t}
export const std=(color,o={})=>new T.MeshStandardMaterial({color,roughness:.6,...o})
export const add=(p,o,x=0,y=0,z=0)=>{p.add(o);o.position.set(x,y,z);return o}
export const mesh=(p,g,m,x,y,z,sh=true)=>{const o=add(p,new T.Mesh(g,m),x,y,z);o.castShadow=o.receiveShadow=sh;return o}
export const rrect=(w,h,r,cx=0,cy=0,S=T.Shape)=>{const s=new S(),x=cx-w/2,y=cy-h/2;s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.absarc(x+w-r,y+r,r,-pi/2,0);s.lineTo(x+w,y+h-r);s.absarc(x+w-r,y+h-r,r,0,pi/2);s.lineTo(x+r,y+h);s.absarc(x+r,y+h-r,r,pi/2,pi);s.lineTo(x,y+r);s.absarc(x+r,y+r,r,pi,1.5*pi);return s}
// extrude a shape drawn in (x,z) so that it sits flat, from y0 to y0+h
export const slab=(s,h,b=0)=>{const g=new T.ExtrudeGeometry(s,{depth:h-2*b,bevelEnabled:b>0,bevelSize:b,bevelThickness:b,bevelOffset:-b,bevelSegments:3,curveSegments:48});g.translate(0,0,b);g.rotateX(pi/2);g.translate(0,h,0);return g}
export const textPlane=(txt,w,color='#c9ccd0',font='300 88px "Inter"',sp='6px')=>{const c=canvas(768,128,(g)=>{g.fillStyle=color;g.font=font;g.letterSpacing=sp;g.textAlign='center';g.textBaseline='middle';g.fillText(txt,384,64)});return new T.Mesh(new T.PlaneGeometry(w,w/6),new T.MeshStandardMaterial({map:ctex(c),transparent:true,roughness:.4,metalness:.5,polygonOffset:true,polygonOffsetFactor:-2}))}
