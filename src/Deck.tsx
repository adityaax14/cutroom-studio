import {useEffect,useRef,useState} from "react";
import * as T from "three";
import {RoomEnvironment} from "three/examples/jsm/environments/RoomEnvironment.js";
import {RoundedBoxGeometry} from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import {artwork,type Release} from "./catalog";

export type Medium="Vinyl"|"Cassette"|"Film reel";
function buildModel(medium:Medium,release:Release,accent:string,invalidate:()=>void){
 const root=new T.Group();
 const spinners:T.Group[]=[];
 const chrome=new T.MeshStandardMaterial({color:0xc7c8ca,roughness:.24,metalness:.98});
 const charcoal=new T.MeshStandardMaterial({color:0x141516,roughness:.45,metalness:.48});
 const black=new T.MeshStandardMaterial({color:0x060708,roughness:.32,metalness:.16});
 const enamel=new T.MeshStandardMaterial({color:accent,metalness:.64,roughness:.3});
 const ivory=new T.MeshStandardMaterial({color:0xf1eee1,metalness:.35,roughness:.36});
 const art=new T.TextureLoader().load(artwork(release.art),invalidate);
 art.colorSpace=T.SRGBColorSpace;
 art.anisotropy=4;
 if(release.art==="last-transmission"){art.repeat.x=.333;art.offset.x=.53}
 const cover=new T.MeshBasicMaterial({map:art});
 const sleeve=new T.Group();
 const reelTail=new T.Group();
 function mesh(parent:T.Group,geometry:T.BufferGeometry,material:T.Material,x:number,y:number,z:number){
   const item=new T.Mesh(geometry,material);item.position.set(x,y,z);parent.add(item);return item;
 }
 function box(parent:T.Group,w:number,h:number,d:number,material:T.Material,x:number,y:number,z:number,r=.02){
   return mesh(parent,new RoundedBoxGeometry(w,h,d,2,r),material,x,y,z);
 }
 function disk(parent:T.Group,r:number,depth:number,material:T.Material,x:number,y:number,z:number){
   const item=mesh(parent,new T.CylinderGeometry(r,r,depth,96),material,x,y,z);
   item.rotation.x=Math.PI/2;return item;
 }
 function ring(parent:T.Group,r:number,tube:number,material:T.Material,x:number,y:number,z:number){
   return mesh(parent,new T.TorusGeometry(r,tube,6,96),material,x,y,z);
 }
 function group(x:number,y:number,z:number){
   const assembly=new T.Group();assembly.position.set(x,y,z);root.add(assembly);spinners.push(assembly);return assembly;
 }
 if(medium==="Vinyl"){
   root.add(sleeve);
   sleeve.position.z=.12;
   box(sleeve,2.46,2.46,.092,ivory,0,0,0);
   mesh(sleeve,new T.PlaneGeometry(2.455,2.455),cover,0,0,.049);
   const record=group(0,0,0);
   const grooves=new T.MeshStandardMaterial({color:0x16181c,metalness:.82,roughness:.31});
   disk(record,1.19,.075,black,0,0,0);
   ring(record,1.18,.013,charcoal,0,0,.034);
   for(let i=0;i<64;i++)ring(record,.432+i*.0115,i%13===0?.004:.0026,grooves,0,0,.038);
   disk(record,.415,.012,enamel,0,0,.043);
   mesh(record,new T.CircleGeometry(.351,64),cover,0,0,.052);
   ring(record,.371,.005,ivory,0,0,.053);
   disk(record,.053,.02,chrome,0,0,.059);
   disk(record,.023,.012,black,0,0,.073);
   root.rotation.z=.09;
 }else if(medium==="Cassette"){
   const plastic=new T.MeshPhysicalMaterial({color:accent,metalness:.25,roughness:.23,clearcoat:1,transparent:true,opacity:.68});
   box(root,3.65,2.27,.32,charcoal,0,0,0,.12);
   box(root,3.6,2.22,.35,plastic,0,0,.012,.1);
   box(root,3.26,1.39,.05,black,0,.2,.19,.07);
   box(root,3.14,.28,.024,ivory,0,.695,.229);
   const label=document.createElement("canvas"); label.width=1024; label.height=96;
   const ctx=label.getContext("2d")!;
   ctx.fillStyle="#efeada";ctx.fillRect(0,0,1024,96);ctx.fillStyle="#26221e";ctx.font="bold 54px monospace";ctx.fillText("A   /   "+release.title.toUpperCase(),25,67,960);
   const tape=new T.CanvasTexture(label);tape.colorSpace=T.SRGBColorSpace;
   mesh(root,new T.PlaneGeometry(3.12,.279),new T.MeshBasicMaterial({map:tape}),0,.695,.245);
   box(root,.95,.32,.02,enamel,0,.025,.219);
   for(let i=-4;i<=4;i++)box(root,.012,i%2?.09:.17,.01,ivory,i*.08,.028,.235);
   for(const side of [-1,1]){
     const hub=group(side*.82,.035,.236);
     disk(hub,.43,.025,black,0,0,0);
     for(let i=0;i<6;i++)ring(hub,.28+.026*i,.01,charcoal,0,0,.02);
     ring(hub,.233,.042,ivory,0,0,.04);
     for(let i=0;i<6;i++){
       const a=i*Math.PI/3;
       box(hub,.067,.087,.04,ivory,.178*Math.sin(a),.178*Math.cos(a),.045).rotation.z=-a;
     }
     for(const y of [-.95,.95]){
       disk(root,.063,.025,chrome,side*1.62,y,.195);
       box(root,.09,.015,.01,black,side*1.62,y,.21).rotation.z=.6;
     }
   }
   box(root,2.5,.43,.115,enamel,0,-.865,.17,.06);
   for(const x of [-.95,-.65,.65,.95])disk(root,.068,.025,black,x,-.88,.235);
   root.rotation.z=-.13;
 }else{
   const reel=group(-.53,.06,0);
   const flange=new T.Shape();
   flange.absarc(0,0,1.2,0,Math.PI*2,false);
   for(let i=0;i<5;i++){
     const a=2*Math.PI*i/5;
     const opening=new T.Path();
     opening.absarc(.737*Math.cos(a),.737*Math.sin(a),.328,0,Math.PI*2,true);
     flange.holes.push(opening);
   }
   const plate=new T.ExtrudeGeometry(flange,{depth:.042,bevelThickness:.012,bevelSize:.014,bevelSegments:3,curveSegments:40});
   for(const z of [-.26,.2])mesh(reel,plate,enamel,0,0,z);
   disk(reel,1.058,.34,black,0,0,0);
   for(let i=0;i<27;i++)ring(reel,.42+i*.023,.004,charcoal,0,0,.172);
   ring(reel,1.19,.008,chrome,0,0,.258);
   disk(reel,.297,.1,chrome,0,0,.26);
   disk(reel,.17,.025,charcoal,0,0,.313);
   disk(reel,.081,.01,black,0,0,.33);
   for(let i=0;i<5;i++){
     const a=i*Math.PI*.4;
     disk(reel,.03,.03,black,.225*Math.cos(a),.225*Math.sin(a),.311);
   }
   root.add(reelTail);
   reelTail.position.set(-.57,-.96,0);
   // A strip of film exits the spool and curls toward the viewer.
   for(let i=0;i<9;i++){
     const t=i/8;
     const panel=new T.Group();reelTail.add(panel);
     panel.position.set(.29*i,.42*t*t,.6*t*t);
     panel.rotation.set(-.36*(1-t),-.45*t,.34*t);
     box(panel,.31,.43,.016,black,0,0,0);
     mesh(panel,new T.PlaneGeometry(.257,.29),cover,0,0,.01);
     for(const y of [-.18,.18])for(const x of [-.104,0,.104])box(panel,.05,.036,.012,ivory,x,y,.009);
   }
   root.rotation.z=.09;
 }
 let plasticRef:T.MeshPhysicalMaterial|undefined;
 if(medium==="Cassette"){
   root.traverse(o=>{if(o instanceof T.Mesh&&o.material instanceof T.MeshPhysicalMaterial)plasticRef=o.material});
 }
 const resources=new Set<T.BufferGeometry|T.Material|T.Texture>([art,chrome,charcoal,black,enamel,ivory,cover]);
 root.traverse(o=>{
   if(o instanceof T.Mesh){resources.add(o.geometry);resources.add(o.material);if(o.material.map)resources.add(o.material.map)}
 });
 return {root,setAccent:(next:string)=>{enamel.color.set(next);plasticRef?.color.set(next)},animate:(elapsed:number,angle:number)=>{
   const reveal=1-(1-Math.min(1,elapsed/1.1))**3;
   if(medium==="Vinyl"){
     sleeve.position.x=-.82*reveal;spinners[0].position.x=.93*reveal;
   }
   if(medium==="Film reel")reelTail.scale.x=Math.max(.001,reveal);
   for(const part of spinners)part.rotation.z=-angle;
 },dispose:()=>resources.forEach(resource=>resource.dispose())};
}

export default function Deck({release,accent,medium,playing,action}:{release:Release;accent:string;medium:Medium;playing:boolean;action:()=>void}){
 const host=useRef<HTMLDivElement>(null);
 const [fallback,setFallback]=useState(false);
 const running=useRef(playing);
 const accentRef=useRef(accent);
 const wake=useRef<()=>void>(()=>{});
 const recolor=useRef<(next:string)=>void>(()=>{});
 accentRef.current=accent;
 useEffect(()=>{running.current=playing;wake.current()},[playing]);
 useEffect(()=>{recolor.current(accent);wake.current()},[accent]);
 useEffect(()=>{
   const el=host.current!;
   let renderer:T.WebGLRenderer;
   try{renderer=new T.WebGLRenderer({alpha:true,antialias:true})}catch{setFallback(true);return}
   const scene=new T.Scene();
   const camera=new T.PerspectiveCamera(34,1,.1,60);
   const generator=new T.PMREMGenerator(renderer);
   const room=new RoomEnvironment();
   const env=generator.fromScene(room,.04);
   scene.environment=env.texture;
   room.dispose();generator.dispose();
   const key=new T.DirectionalLight(0xffffff,2.25);key.position.set(3,4,5);scene.add(key);
   const glow=new T.PointLight(accentRef.current,16,10);glow.position.set(-3,-1,3);scene.add(glow);
   renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));el.append(renderer.domElement);
   const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
   let req=0,dead=false,angle=0,previous=performance.now();
   const start=previous;
   const model=buildModel(medium,release,accentRef.current,invalidate);
   scene.add(model.root);
   recolor.current=(next:string)=>{glow.color.set(next);model.setAccent(next)};
   const pitch=medium==="Film reel"?-.2:.11;
   model.root.rotation.x=pitch;
   model.root.rotation.y=medium==="Film reel"?-.35:-.24;
   function draw(now:number){
     req=0;
     const elapsed=(now-start)/1000;
     if(running.current&&!reduced)angle+=Math.max(0,Math.min(now-previous,60))*(medium==="Film reel"?.001:.0025);
     previous=now;
     model.animate(reduced?2:elapsed,angle);
     renderer.render(scene,camera);
     if(!reduced&&(elapsed<1.12||running.current))invalidate();
   }
   function invalidate(){if(!dead&&!req)req=requestAnimationFrame(draw)}
   wake.current=invalidate;
   const resize=new ResizeObserver(()=>{
     const w=el.clientWidth,h=el.clientHeight;
     if(!w||!h)return;
     camera.aspect=w/h;camera.position.z=Math.max(5.8,8.5/camera.aspect);
     camera.updateProjectionMatrix();renderer.setSize(w,h);invalidate();
   });
   resize.observe(el);
   let pointer:{x:number;y:number;rx:number;ry:number}|null=null;
   function down(e:PointerEvent){
     el.setPointerCapture(e.pointerId);
     pointer={x:e.clientX,y:e.clientY,rx:model.root.rotation.x,ry:model.root.rotation.y};
   }
   function move(e:PointerEvent){
     const rect=el.getBoundingClientRect();
     key.position.x=(e.clientX-rect.left)/rect.width*9-4.5;
     key.position.y=5-(e.clientY-rect.top)/rect.height*6;
     if(pointer){
       model.root.rotation.y=pointer.ry+(e.clientX-pointer.x)*.012;
       model.root.rotation.x=Math.min(1.3,Math.max(-1.3,pointer.rx+(e.clientY-pointer.y)*.009));
     }
     invalidate();
   }
   function up(e:PointerEvent){
     if(pointer&&Math.hypot(e.clientX-pointer.x,e.clientY-pointer.y)<5)el.dispatchEvent(new Event("preview"));
     pointer=null;
   }
   function cancel(){pointer=null}
   function rotate(e:KeyboardEvent){
     if(e.key==="ArrowRight"||e.key==="ArrowLeft"){
       e.preventDefault();model.root.rotation.y+=e.key==="ArrowRight"?.25:-.25;invalidate();
     }
   }
   el.addEventListener("pointerdown",down);el.addEventListener("pointermove",move);el.addEventListener("pointerup",up);
   el.addEventListener("pointercancel",cancel);el.addEventListener("keydown",rotate);
   invalidate();
   return ()=>{
     dead=true;cancelAnimationFrame(req);resize.disconnect();recolor.current=()=>{};
     el.removeEventListener("pointerdown",down);el.removeEventListener("pointermove",move);el.removeEventListener("pointerup",up);
     el.removeEventListener("pointercancel",cancel);el.removeEventListener("keydown",rotate);
     model.dispose();env.dispose();renderer.dispose();renderer.domElement.remove();
   };
 },[medium,release.id,release.art,release.title]);
 useEffect(()=>{const el=host.current!;el.addEventListener("preview",action);return()=>el.removeEventListener("preview",action)},[action]);
 return <div ref={host} role="button" tabIndex={0} aria-label={medium+" preview. Use left and right arrows to rotate, Enter to preview."} className="deck-object" onClick={()=>{if(fallback)action()}} onKeyDown={e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();e.stopPropagation();action()}}}>
   {fallback&&<img alt={medium} src={import.meta.env.BASE_URL+"studio/"+({"Vinyl":"released","Film reel":"total","Cassette":"production"}[medium])+".webp"}/>}
 </div>
}
