import * as T from './assets/three.module.js';

// These replacement garments carry the sculptor's vertex colours but no cloth UVs.
const garments = new Map([
  ['Ivan hand-painted pink linen', 'linen'], ['Ivan umber woven trousers', 'wool'],
  ['Tailored jacquard jacket', 'brocade'], ['Midnight wool flares', 'wool'],
  ['Draped indigo ritual coat', 'loom'], ['Woven charcoal leggings', 'wool'],
  ['Padded travelling coat', 'quilt']
]);

function cloth(kind) {
  const size = 128, canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const c = canvas.getContext('2d');
  c.fillStyle = '#e6e2d9'; c.fillRect(0, 0, size, size);
  c.lineWidth = 2;
  for (let i = 0; i < size; i += 4) {
    c.fillStyle = i % 12 ? '#fff9ed69' : '#9d8e7944';
    c.fillRect(i, 0, 1, size);
    c.fillStyle = '#6e627338'; c.fillRect(0, i, size, 1);
  }
  function seam(points) {
    c.beginPath(); c.moveTo(...points[0]); for (const p of points.slice(1)) c.lineTo(...p);
    c.strokeStyle = '#75634988'; c.lineWidth = 4; c.stroke();
    c.strokeStyle = '#fff2c8'; c.lineWidth = 1.4; c.setLineDash([3,2]); c.stroke(); c.setLineDash([]);
  }
  if (kind === 'brocade') {
    // Split pomegranate, calyx and seeds in a staggered silk repeat.
    for (const [x,y] of [[32,32],[96,96]]) {
      c.save(); c.translate(x,y);
      c.fillStyle = '#c9ad8b'; c.beginPath(); c.ellipse(0,3,14,16,0,0,Math.PI*2); c.fill();
      seam([[-7,-11],[-10,-19],[-2,-16],[2,-22],[5,-15],[11,-17],[7,-10]]);
      c.fillStyle = '#f9ead2';
      for(const [a,b] of [[-5,-2],[4,-3],[0,4],[-5,9],[5,8]]){c.beginPath();c.ellipse(a,b,1.8,2.4,.4,0,Math.PI*2);c.fill();}
      c.restore();
    }
  } else if (kind === 'loom') {
    for(const y of [26,88]) {
      seam([[0,y],[32,y+14],[64,y],[96,y+14],[128,y]]);
      seam([[0,y+7],[32,y+21],[64,y+7],[96,y+21],[128,y+7]]);
    }
  } else if (kind === 'quilt') {
    for (const x of [-128,0,128]) {seam([[x,0],[x+128,128]]);seam([[x+128,0],[x,128]]);}
  }
  const map = new T.CanvasTexture(canvas); map.colorSpace = T.SRGBColorSpace;
  map.wrapS = map.wrapT = T.RepeatWrapping; map.anisotropy = 4; return map;
}

function finishPortrait(mesh) {
  const m = mesh.material;
  let paint;
  if (m.name === 'Deep brown iris') {
    m.roughness = .33;
    paint = `vec2 eye=(vec2(abs(vPortrait.x),vPortrait.y)-vec2(.045,1.618))/vec2(.010,.011);
      float irisRadius=length(eye);
      float amber=smoothstep(.22,.6,irisRadius)*(1.-smoothstep(.72,1.,irisRadius));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.18,.078,.03),amber*.8);
      diffuseColor.rgb*=mix(.24,1.,smoothstep(.30,.43,irisRadius));
      vec2 catchlight=eye-vec2(sign(vPortrait.x)*-.23,.36);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.88,.77,.57),1.-smoothstep(.07,.20,length(catchlight)));`;
  } else if (/curls|sculpted olive hair|beard|moustache/.test(m.name)) {
    const curls=m.name==='Deep burgundy curls';
    if(curls){
      const p=mesh.geometry.attributes.position,n=mesh.geometry.attributes.normal,dir=new T.Vector3(),old=new T.Vector3();
      for(let i=0;i<p.count;i++){
        dir.set(p.getX(i)/(.205**2),(p.getY(i)-1.775)/(.169**2),(p.getZ(i)+.037)/(.163**2)).normalize();
        old.fromBufferAttribute(n,i).lerp(dir,.72).normalize();n.setXYZ(i,old.x,old.y,old.z);
      }
    }
    const phase=curls?'sin(vPortrait.x*375.+vPortrait.z*140.)*2.7+vPortrait.y*490.+sin(vPortrait.z*280.-vPortrait.y*270.)*1.6':'vPortrait.x*690.+vPortrait.z*302.+sin(vPortrait.y*64.+vPortrait.x*45.)*3.';
    paint=`float phase=${phase};
      float strand=cos(phase)*exp(-fwidth(phase)*.55);
      diffuseColor.rgb*=1.07+.24*strand;
      diffuseColor.rgb+=vec3(.018,.009,.006)*max(strand,0.);`;
  } else return;
  m.defines={...m.defines,PORTRAIT_FINISH:m.name==='Deep brown iris'?1:m.name==='Deep burgundy curls'?2:3};
  m.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 vPortrait;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvPortrait=position;');
    shader.fragmentShader='varying vec3 vPortrait;\n'+shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+paint);
  };
}

export function finishGarments(model, id) {
  const maps = new Map();
  model.traverse(mesh => {
    if (!mesh.isMesh || Array.isArray(mesh.material)) return;
    finishPortrait(mesh);
    const m = mesh.material, kind = garments.get(m.name);
    if (!kind || mesh.geometry.attributes.uv || !globalThis.document) return;
    const pos = mesh.geometry.attributes.position, uv = new Float32Array(pos.count * 2);
    for(let i=0;i<pos.count;i++) {
      uv[i*2] = (pos.getX(i) + .58*pos.getZ(i))*5;
      uv[i*2+1] = pos.getY(i)*5;
    }
    mesh.geometry.setAttribute('uv',new T.BufferAttribute(uv,2));
    if(!maps.has(kind)) maps.set(kind,cloth(kind));
    m.map = maps.get(kind); m.roughness = kind === 'brocade' ? .74 : .94;
  });
  if(id === 'player') model.traverse(mesh => {
    if(!mesh.isSkinnedMesh || !mesh.material.map) return;
    // Small brass-thread compass on the back of the travelling coat. Bind-pose
    // coordinates keep the embroidery sewn to the cloth during locomotion.
    const m=mesh.material;
    m.defines={...m.defines,TRAVELER_EMBROIDERY:1};
    m.onBeforeCompile = shader => {
      shader.vertexShader='varying vec3 vCoatRest;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvCoatRest=position;');
      shader.fragmentShader='varying vec3 vCoatRest;\n'+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
        vec2 p=(vCoatRest.xy-vec2(0.,1.24))/.085;
        float r=length(p);
        float edge=max(.025,fwidth(r));
        float ring=1.-smoothstep(.016,.016+edge,abs(r-.82));
        vec2 quadrant=abs(p);
        float rose=max(quadrant.x,quadrant.y)+4.8*min(quadrant.x,quadrant.y);
        float star=1.-smoothstep(.96,1.+edge,rose);
        float brass=max(ring,star)*smoothstep(.045,.09,-vCoatRest.z);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.39,.225,.083),brass*.85);`);
    };
  });
  return maps;
}
