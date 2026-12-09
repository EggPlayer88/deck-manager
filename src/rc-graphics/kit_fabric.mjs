/* 랭커 도장깨기 3D 하이라이트 — 사이트 판(2026-12-09 06:13 · site/make_site.mjs 가 무대 kit_fabric.mjs 에서 만듦). 손으로 고치지 말고 무대를 고친 뒤 다시 만들 것. */
/* 일반 글꼴/절차적 원단으로 만든 야구 저지. 외부 유니폼 그림이나 원본 VRM을 수정하지 않는다.
   기존 스킨/실루엣을 유지하며 V넥 겹침, 앞섶, 봉제선, 원단을 옷의 좌표에 그린다. */
import * as THREE from 'three';
import { makeKitTextMask } from './kit_lettering.mjs';
import { makeRamp } from './anime_look.mjs';
const uniformRamp = makeRamp();
const V = (x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const shaped = new WeakMap();
const pantsShaped = new WeakMap();
const clamp = THREE.MathUtils.clamp;
const materials = x=>Array.isArray(x.material)?x.material:[x.material];

function boundaryEdges(g, top) {
  const ix=g.index, groups=g.groups.length?g.groups.filter(x=>x.materialIndex===top):[{start:0,count:ix.count}], edges=new Map();
  for(const gr of groups)for(let t=gr.start;t<gr.start+gr.count;t+=3){
    const ids=[ix.getX(t),ix.getX(t+1),ix.getX(t+2)];
    for(let j=0;j<3;j++){const a=ids[j],b=ids[(j+1)%3],key=a<b?a+','+b:b+','+a;const e=edges.get(key);if(e)e.n++;else edges.set(key,{a,b,n:1});}
  }
  return [...edges.values()].filter(e=>e.n===1);
}
function distSegments(p, edges, points) {
  let best=10;
  for(const e of edges){const a=points[e.a],b=points[e.b],ab=b.clone().sub(a),t=clamp(p.clone().sub(a).dot(ab)/Math.max(ab.lengthSq(),1e-9),0,1);best=Math.min(best,p.distanceTo(a.clone().addScaledVector(ab,t)));}
  return best;
}
export function prepareJersey(root, orig, S) {
  root.traverse(x=>{
    if(!x.isSkinnedMesh)return;
    const source=orig.get(x.name);if(!source)return;
    const top=materials(source).findIndex(m=>/Tops/.test(m.name));if(top<0)return;
    let entry=shaped.get(source);
    if(!entry){
      const geometry=source.geometry.clone(), a=geometry.attributes.position;
      const pos=new Float32Array(a.count*3);for(let i=0;i<a.count;i++)pos.set([a.getX(i),a.getY(i),a.getZ(i)],i*3);
      geometry.setAttribute('position',new THREE.BufferAttribute(pos,3));
      const points=Array.from({length:a.count},(_,i)=>V(a.getX(i),a.getY(i),a.getZ(i)).applyMatrix4(source.matrixWorld));
      const edges=boundaryEdges(geometry,top), neck=edges.filter(e=>[e.a,e.b].every(i=>points[i].distanceTo(S.neckP)<.17&&points[i].y>S.neckP.y-.14));
      const cuffs=edges.filter(e=>[e.a,e.b].every(i=>Math.abs(points[i].x)>S.shoulderW*.5+.045));
      const nZ=S.neckP.z;
      const rest=new Float32Array(points.length*3), edge=new Float32Array(points.length*2);
      points.forEach((p,i)=>{rest.set(p.toArray(),i*3);edge.set([distSegments(p,neck,points),distSegments(p,cuffs,points)],i*2);});
      geometry.setAttribute('jerseyRest',new THREE.BufferAttribute(rest,3));
      geometry.setAttribute('jerseyEdge',new THREE.BufferAttribute(edge,2));
      // Keep the MToon outline groups; only the inner neck is masked below.
      // VRM normals are normalized Int8: recomputing into that array truncates small face normals to zero.
      geometry.deleteAttribute('normal');geometry.computeVertexNormals();geometry.computeBoundingBox();geometry.computeBoundingSphere();
      const model=new THREE.Mesh(geometry,source.material);model.name=source.name;model.matrixWorld.copy(source.matrixWorld);
      const frontNeck=neck.flatMap(e=>[points[e.a],points[e.b]]).filter(p=>p.z>nZ);
      const vTip=frontNeck.length?Math.min(...frontNeck.map(p=>p.y))-.075:S.neckP.y-.13;
      entry={geometry,model,vTip,points,top,neckEdges:neck.length,cuffEdges:cuffs.length};shaped.set(source,entry);
    }
    x.geometry=entry.geometry;x.userData.jerseyShape={vTip:entry.vTip,neckEdges:entry.neckEdges,cuffEdges:entry.cuffEdges};
    orig.set(x.name,entry.model);
  });
}

const outlineMasks = new WeakMap();
export function jerseyOutlineMaterial(material, source) {
  const geometry=source.geometry;
  let mask=outlineMasks.get(geometry);
  if(!mask){
    const uv=geometry.attributes.uv,edge=geometry.attributes.jerseyEdge;
    const c=document.createElement('canvas');c.width=c.height=512;
    const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,512,512);g.fillStyle='#000';
    const flipY=material.map?.flipY??false;
    // Width is sampled per vertex by MToon. Tiny UV disks avoid per-pixel body painting.
    for(let i=0;i<uv.count;i++)if(edge.getX(i)<.026){
      const u=uv.getX(i)*512,v=(flipY?1-uv.getY(i):uv.getY(i))*512;
      g.beginPath();g.arc(u,v,2.5,0,Math.PI*2);g.fill();
    }
    mask=new THREE.CanvasTexture(c);mask.flipY=flipY;mask.colorSpace=THREE.NoColorSpace;
    mask.generateMipmaps=false;mask.minFilter=mask.magFilter=THREE.LinearFilter;
    outlineMasks.set(geometry,mask);
  }
  const m=material.clone();m.outlineWidthMultiplyTexture=mask;m.needsUpdate=true;
  m.userData.jerseyOutline=true;return m;
}

const SHIRT_VERTEX='attribute vec3 jerseyRest; attribute vec2 jerseyEdge; varying vec3 vJerseyRest; varying vec2 vJerseyEdge; varying vec3 vJerseyNormal;\n';
const SHIRT_FRAGMENT=`
varying vec3 vJerseyRest; varying vec2 vJerseyEdge; varying vec3 vJerseyNormal;
uniform vec3 kitTrim; uniform vec3 kitBase; uniform vec3 kitSleeve; uniform vec3 kitPin;
uniform float kitHasPin; uniform float kitTip; uniform float kitShoulder;
uniform vec2 kitArmYZ;
float kitBand(float d,float a,float b){float aa=max(fwidth(d),.00035);return smoothstep(a-aa,a+aa,d)*(1.-smoothstep(b-aa,b+aa,d));}
float kitEdge(float d){float aa=max(fwidth(d)*.5,.00001);return smoothstep(-aa,aa,d);}
`;
export function jerseyMaterial(map, kit, S, shape) {
  const m=new THREE.MeshToonMaterial({name:'jersey_fabric',color:0xe0e0e0,map,gradientMap:uniformRamp,alphaTest:.5,side:THREE.DoubleSide});
  m.userData.keepFabric=true;
  m.onBeforeCompile=sh=>{
    const arm=S.P('leftUpperArm');
    Object.assign(sh.uniforms,{kitTrim:{value:new THREE.Color(kit.trim)},kitBase:{value:new THREE.Color(kit.jersey)},kitSleeve:{value:new THREE.Color(kit.sleeve??kit.jersey)},kitPin:{value:new THREE.Color(kit.pin??kit.jersey)},kitHasPin:{value:kit.pin!=null?1:0},kitTip:{value:shape.vTip},kitShoulder:{value:S.shoulderW/2},kitArmYZ:{value:new THREE.Vector2(arm.y,arm.z)}});
    sh.vertexShader=SHIRT_VERTEX+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvJerseyRest=jerseyRest;vJerseyEdge=jerseyEdge;vJerseyNormal=normal;');
    sh.fragmentShader=SHIRT_FRAGMENT+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec3 p=vJerseyRest;float front=smoothstep(.35,.75,normalize(vJerseyNormal).z);
      diffuseColor.rgb*=abs(p.x)>kitShoulder+.02?kitSleeve:kitBase;
      float neck=kitBand(vJerseyEdge.x,.002,.007);
      float cuff=max(kitBand(vJerseyEdge.y,.006,.012),kitBand(vJerseyEdge.y,.020,.024));
      float piping=max(neck,cuff);
      float placket=front*(1.-smoothstep(kitTip-.008,kitTip+.002,p.y));
      float vEdge=(p.y-kitTip)-abs(p.x)*1.05;
      // The V insert is opaque cloth: only its screen-space edge should blend.
      // Broad normal/width fades tinted the white shoulder like a red stain.
      float collarZone=kitEdge(normalize(vJerseyNormal).z-.55)*kitEdge(.1125-abs(p.x));
      float inner=collarZone*kitEdge(vEdge-.003);
      float vPipe=collarZone*kitBand(abs(vEdge),.001,.0045);
      float panel=placket*(1.-smoothstep(.016,.018,abs(p.x)));
      float edge=placket*kitBand(abs(p.x),.017,.019);
      float seam=placket*kitBand(abs(p.x),.013,.0137);
      float stitch=1.-smoothstep(.45,.8,fract(p.y/.003));
      float stripeCoord=abs(p.x)>kitShoulder+.02?atan(p.y-kitArmYZ.x,p.z-kitArmYZ.y)*.05:p.x;
      float pinAA=max(fwidth(stripeCoord),.00035);
      float pins=kitHasPin*(1.-smoothstep(.00085-pinAA,.00085+pinAA,abs(mod(stripeCoord+.0105,.021)-.0105)))*(1.-panel);
      diffuseColor.rgb=mix(diffuseColor.rgb,kitPin*.60,pins);
      diffuseColor.rgb=mix(diffuseColor.rgb,kitTrim*.60,inner);
      diffuseColor.rgb*=1.-panel*.055-seam*stitch*.14;
      diffuseColor.rgb=mix(diffuseColor.rgb,kitTrim*.68,max(max(piping,edge),vPipe));
      // Anti-aliased knit: fades with distance instead of shimmering in wide shots.
      vec2 texP=p.xy*400.;float fade=1.-smoothstep(.2,.85,max(fwidth(texP.x),fwidth(texP.y)));
      float thread=sin(texP.x*6.283)*sin((texP.y+floor(texP.x)*.5)*6.283);
      diffuseColor.rgb*=1.+thread*.018*fade;
    `).replace('#include <aomap_fragment>',`#include <aomap_fragment>
      // Tint only the indirect (shade) term of bright home cloth; keep the shared ramp unchanged.
      float homeWhite=step(.75,min(kitBase.r,min(kitBase.g,kitBase.b)));
      reflectedLight.indirectDiffuse*=mix(vec3(1.),vec3(.84,.91,1.),homeWhite);
    `);
  };
  m.customProgramCacheKey=()=> 'jersey-toon-v4';return m;
}

/* Rest-space coordinates keep thin trouser stripes continuous around each leg,
   independently of the low-resolution VRoid UV map and of the animated pose. */
export function preparePants(root, orig) {
  root.traverse(x=>{
    if(!x.isSkinnedMesh)return;
    const source=orig.get(x.name);if(!source||!materials(source).some(m=>/Bottoms/.test(m.name)))return;
    let geometry=pantsShaped.get(source);
    if(!geometry){
      geometry=source.geometry.clone();const a=geometry.attributes.position,rest=new Float32Array(a.count*3);
      for(let i=0;i<a.count;i++)rest.set(V().fromBufferAttribute(a,i).applyMatrix4(source.matrixWorld).toArray(),i*3);
      geometry.setAttribute('pantsRest',new THREE.BufferAttribute(rest,3));
      geometry.deleteAttribute('normal');geometry.computeVertexNormals();
      pantsShaped.set(source,geometry);
    }
    x.geometry=geometry;x.userData.kitPants=true;
  });
}
export function pantsMaterial(map,kit,S){
  const m=new THREE.MeshToonMaterial({name:'pants_fabric',color:0xe0e0e0,map,gradientMap:uniformRamp,alphaTest:.5,side:THREE.DoubleSide});
  m.userData.keepFabric=true;
  m.onBeforeCompile=sh=>{
    Object.assign(sh.uniforms,{pantsBase:{value:new THREE.Color(kit.pants)},pantsPin:{value:new THREE.Color(kit.pin??kit.pants)},pantsStripe:{value:new THREE.Color(kit.pantStripe??kit.pants)},pantsBelt:{value:new THREE.Color(kit.belt??kit.pants)},pantsHasPin:{value:kit.pin!=null?1:0},pantsHasStripe:{value:kit.pantStripe!=null?1:0},pantsHasBelt:{value:kit.belt!=null?1:0},pantsWaist:{value:S.pantsTopY},pantsHip:{value:S.P('leftUpperLeg')},pantsKnee:{value:S.P('leftLowerLeg')},pantsAnkle:{value:S.P('leftFoot')}});
    sh.vertexShader='attribute vec3 pantsRest;varying vec3 vPantsRest;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvPantsRest=pantsRest;');
    sh.fragmentShader=`varying vec3 vPantsRest;
uniform vec3 pantsBase,pantsPin,pantsStripe,pantsBelt,pantsHip,pantsKnee,pantsAnkle;
uniform float pantsHasPin,pantsHasStripe,pantsHasBelt,pantsWaist;
`+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec3 p=vPantsRest;
      vec3 lower=mix(pantsAnkle,pantsKnee,clamp((p.y-pantsAnkle.y)/(pantsKnee.y-pantsAnkle.y),0.,1.));
      vec3 center=mix(lower,pantsHip,clamp((p.y-pantsKnee.y)/(pantsHip.y-pantsKnee.y),0.,1.));
      float angle=atan(p.z-center.z,abs(p.x)-abs(center.x));
      // Integer stripe count closes the seam at +/- PI, with footprint filtering.
      float phase=angle*(18./6.28318530718),footprint=abs(dFdx(phase))+abs(dFdy(phase));
      float aa=max(footprint*.5,.0001),dist=abs(fract(phase+.5)-.5),width=.028;
      float pin=1.-smoothstep(width-aa,width+aa,dist);
      pin=mix(width*2.,pin,1.-smoothstep(.20,.65,footprint))*pantsHasPin;
      diffuseColor.rgb*=pantsBase;
      diffuseColor.rgb=mix(diffuseColor.rgb,pantsPin*.60,pin);
      float sideAA=max(fwidth(angle)*.5,.0001);
      float stripe=(1.-smoothstep(.45-sideAA,.45+sideAA,abs(angle)))*pantsHasStripe;
      diffuseColor.rgb=mix(diffuseColor.rgb,pantsStripe*.68,stripe);
      float beltAA=max(fwidth(p.y)*.5,.0001);
      float belt=smoothstep(pantsWaist-.034-beltAA,pantsWaist-.034+beltAA,p.y)*pantsHasBelt;
      diffuseColor.rgb=mix(diffuseColor.rgb,pantsBelt*.68,belt);
    `).replace('#include <aomap_fragment>',`#include <aomap_fragment>
      float homeWhite=step(.75,min(pantsBase.r,min(pantsBase.g,pantsBase.b)));
      reflectedLight.indirectDiffuse*=mix(vec3(1.),vec3(.84,.91,1.),homeWhite);
    `);
  };
  m.customProgramCacheKey=()=> 'pants-toon-v2';return m;
}

function skinAt(g,ids,weights){
  const totals=new Map(),si=g.attributes.skinIndex,sw=g.attributes.skinWeight;
  for(let j=0;j<3;j++)for(let k=0;k<4;k++){const bone=si.array[ids[j]*4+k],w=sw.array[ids[j]*4+k]*weights[j];totals.set(bone,(totals.get(bone)||0)+w);}
  const s=[...totals].sort((a,b)=>b[1]-a[1]).slice(0,4);while(s.length<4)s.push([0,0]);const sum=s.reduce((a,v)=>a+v[1],0);
  return {index:s.map(v=>v[0]),weight:s.map(v=>v[1]/sum)};
}
function surfaceAt(source,x,y){
  const g=source.geometry,a=g.attributes.jerseyRest,ix=g.index;let hit=null;
  const groups=g.groups.length?g.groups.filter(gr=>/Tops/.test(materials(source)[gr.materialIndex]?.name||'')):[{start:0,count:ix.count}];
  for(const gr of groups)for(let t=gr.start;t<gr.start+gr.count;t+=3){
    const ids=[ix.getX(t),ix.getX(t+1),ix.getX(t+2)],ps=ids.map(i=>V().fromBufferAttribute(a,i)),[A,B,C]=ps;
    const den=(B.y-C.y)*(A.x-C.x)+(C.x-B.x)*(A.y-C.y);if(Math.abs(den)<1e-9)continue;
    const u=((B.y-C.y)*(x-C.x)+(C.x-B.x)*(y-C.y))/den,v=((C.y-A.y)*(x-C.x)+(A.x-C.x)*(y-C.y))/den,w=1-u-v;if(Math.min(u,v,w)<0)continue;
    const p=A.clone().multiplyScalar(u).addScaledVector(B,v).addScaledVector(C,w);if(hit&&p.z<hit.p.z)continue;
    hit={p,...skinAt(g,ids,[u,v,w])};
  }return hit;
}
let buttonTex;
function buttonMap(){
  if(buttonTex)return buttonTex;
  const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');
  g.fillStyle='#eeeeec';g.fillRect(0,0,128,128);g.strokeStyle='#aaa9a6';g.lineWidth=3;g.beginPath();g.arc(64,64,47,0,Math.PI*2);g.stroke();
  for(const x of [55,73])for(const y of [55,73]){g.fillStyle='#545454';g.beginPath();g.arc(x,y,4,0,Math.PI*2);g.fill();}
  buttonTex=new THREE.CanvasTexture(c);buttonTex.colorSpace=THREE.SRGBColorSpace;return buttonTex;
}
export function addJerseyButtons(root,orig,S,kit,cache){
  const items=[];root.traverse(x=>{if(x.isSkinnedMesh&&x.userData.jerseyShape&&!materials(x).every(m=>m.isOutline))items.push(x);});
  for(const x of items){
    const source=orig.get(x.name),key='jersey-buttons:'+source.geometry.uuid;let entry=cache.get(key);
    if(!entry){
      const positions=[],normals=[],uvs=[],joints=[],weights=[],indices=[],inv=source.matrixWorld.clone().invert();
      const rest=source.geometry.attributes.jerseyRest;let hem=10;
      for(let i=0;i<rest.count;i++)if(Math.abs(rest.getX(i))<.06)hem=Math.min(hem,rest.getY(i));
      const tip=x.userData.jerseyShape.vTip,start=tip-.025,end=hem+.045,n=8;
      const text=makeKitTextMask(kit),tw=Math.min(kit.lettering.maxWidth??.34,(kit.lettering.height??.09)*text.aspect),textHalf=tw/text.aspect*.52,textY=S.chestY+(kit.lettering.yOffset??-.035);
      for(let b=0;b<n;b++){
        const y=start+(end-start)*b/(n-1);if(Math.abs(y-textY)<textHalf)continue;
        const hit=surfaceAt(source,.001,y);if(!hit)continue;
        const g=new THREE.SphereGeometry(.0045,12,8);g.scale(1,1,.35);g.translate(hit.p.x,hit.p.y,hit.p.z+.002);
        const pos=g.attributes.position,nor=g.attributes.normal,uv=g.attributes.uv,offset=positions.length/3;
        for(let i=0;i<pos.count;i++){const p=V().fromBufferAttribute(pos,i).applyMatrix4(inv);positions.push(...p.toArray());normals.push(nor.getX(i),nor.getY(i),nor.getZ(i));uvs.push(uv.getX(i),uv.getY(i));joints.push(...hit.index);weights.push(...hit.weight);}
        for(const id of g.index.array)indices.push(offset+id);g.dispose();
      }
      const geo=new THREE.BufferGeometry();for(const [name,arr,size] of [['position',positions,3],['normal',normals,3],['uv',uvs,2],['skinWeight',weights,4]])geo.setAttribute(name,new THREE.Float32BufferAttribute(arr,size));
      geo.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(joints,4));geo.setIndex(indices);
      const mat=new THREE.MeshToonMaterial({name:'jersey_buttons',color:kit.jersey,map:buttonMap(),gradientMap:uniformRamp});mat.userData.keepFabric=true;
      entry={geo,mat,count:indices.length};cache.set(key,entry);
    }
    const layer=new THREE.SkinnedMesh(entry.geo,entry.mat);layer.name=x.name+'_buttons';layer.bindMode=x.bindMode;layer.bind(x.skeleton,x.bindMatrix);layer.position.copy(x.position);layer.quaternion.copy(x.quaternion);layer.scale.copy(x.scale);layer.frustumCulled=false;layer.userData.jerseyButtons=true;layer.castShadow=true;layer.receiveShadow=true;x.parent.add(layer);
  }
}

export function embroideryMaterial(map){
  const m=new THREE.MeshToonMaterial({name:'kit_lettering',map,color:0xdddddd,gradientMap:uniformRamp,transparent:true,alphaTest:.05,depthWrite:false,side:THREE.FrontSide,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3});
  m.userData.keepFabric=true;return m;
}
