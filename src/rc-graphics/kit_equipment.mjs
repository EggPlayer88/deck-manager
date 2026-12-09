/* 랭커 도장깨기 3D 하이라이트 — 사이트 판(2026-12-09 06:13 · site/make_site.mjs 가 무대 kit_equipment.mjs 에서 만듦). 손으로 고치지 말고 무대를 고친 뒤 다시 만들 것. */
/* Procedural anime glove/mitt and padded chest shell. No external artwork.
   One surface mesh per item; details share its texture/vertices, not extra draw calls. */
import * as THREE from 'three';
import {makeRamp} from './anime_look.mjs';
const ramp=makeRamp(),V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const clamp=THREE.MathUtils.clamp;
const textures=new Map(); // Exactly two small neutral atlases, independent of loaded models/kits.
function gloveShape(catcher){
  const points=catcher?[[-.05,-.07],[.03,-.13,.15,-.115],[.235,-.09,.25,0],[.255,.1,.17,.135],[.12,.17,.06,.15],[0,.12,-.05,.06],[-.075,0,-.05,-.07]]:
    [[-.05,-.065],[.06,-.1,.17,-.085],[.225,-.07,.215,-.035],[.237,-.017,.228,.006],[.242,.027,.225,.046],[.226,.072,.19,.076],[.15,.078,.125,.085],[.135,.135,.09,.152],[.045,.165,.028,.12],[0,.08,-.05,.06],[-.07,0,-.05,-.065]];
  const s=new THREE.Shape();s.moveTo(...points[0]);for(const p of points.slice(1))s.quadraticCurveTo(...p);return s;
}
function gloveMap(catcher){
  if(textures.has(catcher))return textures.get(catcher);
  const c=document.createElement('canvas');c.width=512;c.height=256;const g=c.getContext('2d'),N=256;
  const outline=gloveShape(catcher).getSpacedPoints(56),center=new THREE.Vector2(.085,.015);
  for(let face=0;face<2;face++){
    g.setTransform(1,0,0,1,0,0);g.fillStyle='#ededed';g.fillRect(face*N,0,N,N);
    g.setTransform(N/.36,0,0,-N/.34,face*N+.09*N/.36,.19*N/.34);
    g.lineCap='round';g.lineJoin='round';
    if(face===0){
      g.fillStyle='#b2b2b2';g.strokeStyle='#717171';g.lineWidth=.004;
      g.beginPath();g.ellipse(.085,.015,catcher?.105:.091,catcher?.088:.073,0,0,Math.PI*2);g.fill();g.stroke();
      g.fillStyle='#c7c7c7';g.beginPath();g.ellipse(.082,.014,.068,.051,0,0,Math.PI*2);g.fill();
    }
    // Finger divisions and thumb pocket: broad enough to survive a phone-sized view.
    g.strokeStyle='#656565';g.lineWidth=.0035;
    for(const y of [-.045,-.008,.031]){
      g.beginPath();g.moveTo(face?.028:.14,y);g.bezierCurveTo(.11,y-.008,.17,y+.003,.213,y+.004);g.stroke();
    }
    g.beginPath();g.moveTo(.01,.025);g.bezierCurveTo(.018,.075,.065,.113,.104,.126);g.stroke();
    // Wrist reinforcement and a small, open web between thumb and index.
    g.strokeStyle='#a0a0a0';g.lineWidth=.008;g.beginPath();g.moveTo(-.03,-.044);g.lineTo(-.028,.038);g.stroke();
    g.strokeStyle='#686868';g.lineWidth=.004;
    for(let j=0;j<3;j++){g.beginPath();g.moveTo(.087+j*.012,.086);g.lineTo(.106+j*.012,.12-j*.008);g.stroke();}
    // Inset welt and short crossed edge laces, baked into the same neutral atlas.
    g.strokeStyle='#777777';g.lineWidth=.004;g.beginPath();
    outline.forEach((p,i)=>{const q=p.clone().sub(center).multiplyScalar(.92).add(center);i?g.lineTo(q.x,q.y):g.moveTo(q.x,q.y);});g.closePath();g.stroke();
    for(let j=1;j<outline.length-1;j+=3){
      const a=outline[j].clone().sub(center),t=outline[j+1].clone().sub(outline[j-1]).normalize().multiplyScalar(.003);
      const q=a.clone().multiplyScalar(.87).add(center).sub(t),r=a.clone().multiplyScalar(.975).add(center).add(t);
      g.strokeStyle='#505050';g.lineWidth=.006;g.beginPath();g.moveTo(q.x,q.y);g.lineTo(r.x,r.y);g.stroke();
      g.strokeStyle='#f4f4f4';g.lineWidth=.0025;g.stroke();
    }
  }
  const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=2;textures.set(catcher,tex);return tex;
}
function gloveGeometry(catcher,sg){
  const outline=gloveShape(catcher).getSpacedPoints(56);outline.pop();const N=outline.length,center=new THREE.Vector2(.085,.015),pos=[],uv=[],ix=[],rings=[.25,.5,.75,1],sides=[];
  // Leave room for the hand behind the recessed pocket, not through its front.
  const thickness=catcher?.085:.070,depth=catcher?.030:.024;
  const put=(x,y,r,face)=>{
    const z=face===0?thickness/2-depth*(1-r*r)**2:-thickness/2-depth*.65*(1-r*r);
    const id=pos.length/3;pos.push(x*sg,y,z);uv.push(((x+.09)/.36+face)/2,(y+.15)/.34);return id;
  };
  for(let face=0;face<2;face++){
    const hub=put(center.x,center.y,0,face),rows=[];
    for(const r of rings)rows.push(outline.map(p=>{const q=p.clone().sub(center).multiplyScalar(r).add(center);return put(q.x,q.y,r,face);}));
    const tri=(a,b,c)=>{if((face===0)===(sg>0))ix.push(a,b,c);else ix.push(a,c,b);};
    for(let j=0;j<N;j++){const k=(j+1)%N;tri(hub,rows[0][j],rows[0][k]);for(let r=1;r<rows.length;r++){tri(rows[r-1][j],rows[r][j],rows[r][k]);tri(rows[r-1][j],rows[r][k],rows[r-1][k]);}}
    sides.push(rows.at(-1));
  }
  for(let j=0;j<N;j++){const k=(j+1)%N,a=sides[0][j],b=sides[1][j],c=sides[1][k],d=sides[0][k];if(sg>0)ix.push(a,b,c,a,c,d);else ix.push(a,c,b,a,d,c);}
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geo.setIndex(ix);geo.rotateX(Math.PI/2);geo.computeVertexNormals();return geo;
}
// Only the cloned, gloved hand: keep animated rotations and wrist/attachment intact.
// Scaling the root of each finger shortens its entire chain, with no per-frame work.
export function fitGlovedHand(bones,side){
  for(const name of ['ThumbMetacarpal','IndexProximal','MiddleProximal','RingProximal','LittleProximal']){
    const bone=bones[side+name];if(!bone)continue;
    bone.scale.multiplyScalar(.35);
  }
}
export function makeKitGlove(catcher,sg,kit,cache){
  const key=`equipment:glove:${catcher?1:0}:${sg}`;let item=cache.get(key);
  if(!item){
    const color=new THREE.Color(catcher?0x83552f:(kit.glove??0x6b3a1e));if(!catcher)color.lerp(new THREE.Color(0xbd854b),.35);
    const material=new THREE.MeshToonMaterial({name:catcher?'catcher_mitt':'field_glove',color,map:gloveMap(catcher),gradientMap:ramp});
    material.userData.keepFabric=true;item={geometry:gloveGeometry(catcher,sg),material};cache.set(key,item);
  }
  const mesh=new THREE.Mesh(item.geometry,item.material);mesh.userData.kitEquipment=catcher?'mitt':'glove';return mesh;
}

function chestGeometry(half){
  const nx=16,ny=30,pos=[],col=[],ix=[],sides=[];
  const pad=new THREE.Color(0x4b5b71),edge=new THREE.Color(0x1c2532);
  for(let face=0;face<2;face++){
    const start=pos.length/3;sides.push(start);
    for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
      const u=i/nx*2-1,t=j/ny,w=half*(.76+.24*Math.sin(Math.PI*t*.75)),x=u*w;
      const y=(t-.5)*.40-.024*(1-u*u)*Math.max(0,(t-.9)/.1),phase=t*5,bulge=Math.sin(Math.PI*phase)**2;
      const inset=clamp((1-Math.abs(u))/.10,0,1)*clamp(Math.min(t,1-t)/.035,0,1);
      const centerSeam=clamp((Math.abs(x)-.003)/.006,0,1);
      const z=.035*(1-u*u)+(face===0?.010*bulge*inset*centerSeam:-.012);
      pos.push(x,y,z);
      const band=Math.abs(Math.sin(Math.PI*phase))>.35?1:.10;
      const ink=face===0?inset*band*(.3+.7*centerSeam):.15,c=edge.clone().lerp(pad,ink);col.push(c.r,c.g,c.b);
    }
    for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const a=start+j*(nx+1)+i,b=a+1,c=a+nx+2,d=a+nx+1;if(face===0)ix.push(a,b,c,a,c,d);else ix.push(a,c,b,a,d,c);}
  }
  const border=[];for(let i=0;i<=nx;i++)border.push(i);for(let j=1;j<=ny;j++)border.push(j*(nx+1)+nx);for(let i=nx-1;i>=0;i--)border.push(ny*(nx+1)+i);for(let j=ny-1;j>0;j--)border.push(j*(nx+1));
  for(let i=0;i<border.length;i++){const a=border[i],b=border[(i+1)%border.length],c=b+sides[1],d=a+sides[1];ix.push(a,d,c,a,c,b);}
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(col,3));geo.setIndex(ix);geo.computeVertexNormals();return geo;
}
export function makeKitChest(S,cache){
  const key='equipment:chest';let item=cache.get(key);
  if(!item){const material=new THREE.MeshToonMaterial({name:'catcher_chest',color:0xffffff,vertexColors:true,gradientMap:ramp});material.userData.keepFabric=true;item={geometry:chestGeometry(S.shoulderW*.40),material};cache.set(key,item);}
  const mesh=new THREE.Mesh(item.geometry,item.material);mesh.userData.kitEquipment='chest';return mesh;
}

/* One merged, vertex-colored cage; helmet remains the existing separate dome.
   Fit uses actual rest vertices rather than morph-expanded face bounding boxes. */
function maskGeometry(vrm,S,r,origin,umpire=false){
  const scale=r/.132,face=[],hair=[],v=V();
  vrm.scene.traverse(o=>{
    if(!o.isMesh||!o.geometry?.attributes.position)return;
    const names=(Array.isArray(o.material)?o.material:[o.material]).map(m=>m?.name||'').join(' ');
    const dst=/Face_00_SKIN/.test(names)?face:/HAIR/i.test(names)?hair:null;if(!dst)return;
    const a=o.geometry.attributes.position;
    for(let i=0;i<a.count;i++)dst.push(v.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld).clone());
  });
  const eyeTop=Math.max(...Object.values(S.eyes).map(e=>e.ymax));
  const top=Math.min(origin.y-r*.14,eyeTop+.035*scale);
  const bottom=Math.min(...face.map(p=>p.y))-.010*scale;
  const band=face.filter(p=>p.y>=bottom&&p.y<=top&&p.z>origin.z+.02*scale);
  const half=Math.max(.083*scale,...band.map(p=>Math.abs(p.x-origin.x)))+.013*scale;
  const frontal=[...face,...hair].filter(p=>p.y>=bottom&&p.y<=top&&Math.abs(p.x-origin.x)<=half);
  const front=Math.max(S.faceFrontZ,...frontal.map(p=>p.z))+.024*scale;
  const cy=(top+bottom)/2,h=(top-bottom)/2,items=[];
  const cage=umpire?0x252a30:0x303b4b,padding=umpire?0x101216:0x131c29;
  const point=(x,y,offset=0)=>V(x*half,cy+y*h-origin.y,front-origin.z-.035*scale*x*x+offset);
  const tube=(points,radius,segments,closed,color)=>{
    const curve=new THREE.CatmullRomCurve3(points,closed,'centripetal');
    items.push([new THREE.TubeGeometry(curve,segments,radius,6,closed),color]);
  };
  // Rounded rectangular rim, slightly tapered at the jaw.
  tube([[-.70,1],[.70,1],[.96,.78],[1,.30],[.94,-.45],[.68,-.95],[0,-1],[-.68,-.95],[-.94,-.45],[-1,.30],[-.96,.78]].map(([x,y])=>point(x,y)),.0058*scale,28,true,cage);
  // Broad eye opening above these two horizontal rails.
  for(const y of [.12,-.43])tube([point(-.97,y),point(-.5,y+.015),point(0,y+.02),point(.5,y+.015),point(.97,y)],.0045*scale,8,false,cage);
  for(const x of [-.40,.40])tube([point(x,1),point(x,.45),point(x,-.2),point(x*.92,-.96)],.0042*scale,8,false,cage);
  const pad=(x,y,sx,sy,sz)=>{
    const g=new THREE.SphereGeometry(1,8,4);g.scale(sx,sy,sz);
    const p=point(x,y,-.009*scale);g.translate(p.x,p.y,p.z);items.push([g,padding]);
  };
  pad(0,.94,half*.73,.014*scale,.011*scale); // forehead
  pad(0,-.92,half*.57,.015*scale,.013*scale); // chin
  for(const x of [-.94,.94])pad(x,-.24,.012*scale,h*.28,.013*scale);
  // Short temple fastenings meet the side padding without changing the helmet.
  for(const sign of [-1,1]){
    const g=new THREE.BoxGeometry(.018*scale,.015*scale,.037*scale),p=point(sign*.92,.45,-.025*scale);
    g.translate(p.x,p.y,p.z);items.push([g,padding]);
  }
  const pos=[],norm=[],col=[],ix=[],helmetR=r*1.02,helmetBottom=helmetR*Math.cos(Math.PI*.62);
  let helmetAdjusted=0;
  for(const [g,hex]of items){
    const a=g.attributes.position,c=new THREE.Color(hex),base=pos.length/3;
    // Keep the cage/padding ahead of the unchanged dome, including larger heads.
    for(let i=0;i<a.count;i++){
      const x=a.getX(i),y=a.getY(i),z=a.getZ(i),rr=helmetR*helmetR-x*x-y*y;
      if(y>=helmetBottom&&y<=helmetR&&rr>0&&z>=0){
        const safe=Math.sqrt(rr)+.005*scale;if(z<safe){a.setZ(i,safe);helmetAdjusted++;}
      }
    }
    g.computeVertexNormals();
    for(let i=0;i<a.count;i++){pos.push(a.getX(i),a.getY(i),a.getZ(i));norm.push(g.attributes.normal.getX(i),g.attributes.normal.getY(i),g.attributes.normal.getZ(i));col.push(c.r,c.g,c.b);}
    if(g.index)for(let i=0;i<g.index.count;i++)ix.push(base+g.index.getX(i));else for(let i=0;i<a.count;i++)ix.push(base+i);
    g.dispose();
  }
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geometry.setAttribute('normal',new THREE.Float32BufferAttribute(norm,3));geometry.setAttribute('color',new THREE.Float32BufferAttribute(col,3));geometry.setIndex(ix);
  geometry.computeBoundingBox();geometry.computeBoundingSphere();
  return {geometry,fit:{half,top,bottom,front,helmetAdjusted}};
}
export function makeKitMask(vrm,S,r,origin,cache,role='catcher'){
  const umpire=role==='umpire',key=umpire?'equipment:umpire-mask':'equipment:catcher-mask';let entry=cache.get(key);
  if(!entry){
    const shape=maskGeometry(vrm,S,r,origin,umpire),material=new THREE.MeshToonMaterial({name:umpire?'umpire_mask':'catcher_mask',color:0xffffff,vertexColors:true,gradientMap:ramp});
    material.userData.keepFabric=true;entry={...shape,material};cache.set(key,entry);
  }
  const mesh=new THREE.Mesh(entry.geometry,entry.material);mesh.userData.kitEquipment=umpire?'umpire-mask':'mask';mesh.userData.maskFit=entry.fit;return mesh;
}

