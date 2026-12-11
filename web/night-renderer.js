import * as T from './assets/three.module.js';

// Linear HDR is kept until the last pass so only light sources acquire a soft bloom.
export class NightRenderer{
 constructor(renderer,compact=false){
  this.renderer=renderer;this.compact=compact;this.scene=new T.Scene();this.camera=new T.OrthographicCamera(-1,1,1,-1,0,1);this.quad=new T.Mesh(new T.PlaneGeometry(2,2));this.quad.frustumCulled=false;this.scene.add(this.quad);
  const hdrType=renderer.capabilities.isWebGL2&&renderer.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType;const target=(depth=false)=>new T.WebGLRenderTarget(1,1,{type:hdrType,depthBuffer:depth,stencilBuffer:false,minFilter:T.LinearFilter,magFilter:T.LinearFilter});this.hdr=target(true);this.hdr.samples=0;this.a=target();this.b=target();this.c=target();
  const vertexShader='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
  this.extract=new T.ShaderMaterial({depthTest:false,depthWrite:false,toneMapped:false,uniforms:{tInput:{value:null},uTexel:{value:new T.Vector2()}},vertexShader,fragmentShader:`varying vec2 vUv;uniform sampler2D tInput;uniform vec2 uTexel;
   vec3 highlight(vec2 uv){
    vec3 c=texture2D(tInput,uv).rgb;
    float peak=max(c.r,max(c.g,c.b));
    float knee=clamp((peak-.68)/.7,0.,1.);
    float excess=max(peak-1.03,0.)+.175*knee*knee*(1.-smoothstep(1.38,1.73,peak));
    return c*(min(1.45,excess)/max(peak,.001));
   }
   void main(){
    vec2 d=uTexel*.75;
    vec3 rgb=highlight(vUv-d)+highlight(vUv+d)+highlight(vUv+vec2(d.x,-d.y))+highlight(vUv+vec2(-d.x,d.y));
    gl_FragColor=vec4(rgb*.25,1.);
   }`});
  this.blur=new T.ShaderMaterial({depthTest:false,depthWrite:false,toneMapped:false,uniforms:{tInput:{value:null},uStep:{value:new T.Vector2()}},vertexShader,fragmentShader:'varying vec2 vUv;uniform sampler2D tInput;uniform vec2 uStep;void main(){vec3 c=texture2D(tInput,vUv).rgb*.227027;c+=(texture2D(tInput,vUv+uStep*1.384615).rgb+texture2D(tInput,vUv-uStep*1.384615).rgb)*.316216;c+=(texture2D(tInput,vUv+uStep*3.230769).rgb+texture2D(tInput,vUv-uStep*3.230769).rgb)*.070270;gl_FragColor=vec4(c,1.);}'});
  this.compactBlur=new T.ShaderMaterial({depthTest:false,depthWrite:false,toneMapped:false,uniforms:{tInput:{value:this.a.texture},uStep:{value:new T.Vector2()}},vertexShader,fragmentShader:`varying vec2 vUv;uniform sampler2D tInput;uniform vec2 uStep;
   void main(){
    vec2 d=uStep*1.25;
    vec3 c=texture2D(tInput,vUv).rgb*.25;
    c+=(texture2D(tInput,vUv+d).rgb+texture2D(tInput,vUv-d).rgb+texture2D(tInput,vUv+vec2(d.x,-d.y)).rgb+texture2D(tInput,vUv+vec2(-d.x,d.y)).rgb)*.1875;
    gl_FragColor=vec4(c,1.);
   }`});
  this.compose=new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{tScene:{value:this.hdr.texture},tBloom:{value:this.c.texture},uTime:{value:0},uBloom:{value:.31},uTexel:{value:new T.Vector2(1,1)}},vertexShader,fragmentShader:`varying vec2 vUv;uniform sampler2D tScene;uniform sampler2D tBloom;uniform float uTime;uniform float uBloom;uniform vec2 uTexel;
  float hash(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
  float luma(vec3 c){return dot(c,vec3(.299,.587,.114));}
  vec3 smoothScene(vec2 uv){
   vec3 c=texture2D(tScene,uv).rgb;
   vec3 north=texture2D(tScene,uv+vec2(0.,uTexel.y)).rgb,south=texture2D(tScene,uv-vec2(0.,uTexel.y)).rgb;
   vec3 east=texture2D(tScene,uv+vec2(uTexel.x,0.)).rgb,west=texture2D(tScene,uv-vec2(uTexel.x,0.)).rgb;
   float x=abs(luma(west)-luma(east)),y=abs(luma(north)-luma(south));
   float edge=smoothstep(.04,.25,max(x,y));
   return mix(c,x>y?(west+east)*.5:(north+south)*.5,edge*.27);
  }
  void main(){vec3 c=smoothScene(vUv)+texture2D(tBloom,vUv).rgb*uBloom;float vignette=1.-.16*pow(length((vUv-.5)*vec2(1.05,1.)),1.5);c*=vignette;c+=vec3((hash(gl_FragCoord.xy+fract(uTime))-.5)/1800.);gl_FragColor=vec4(max(c,0.),1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  }`});
 }
 resize(w,h){const r=this.renderer.getPixelRatio(),width=Math.max(1,Math.floor(w*r)),height=Math.max(1,Math.floor(h*r));this.hdr.setSize(width,height);this.compose.uniforms.uTexel.value.set(1/width,1/height);this.extract.uniforms.uTexel.value.copy(this.compose.uniforms.uTexel.value);const divisor=this.compact?4:3,bw=Math.max(1,Math.floor(width/divisor)),bh=Math.max(1,Math.floor(height/divisor));this.a.setSize(bw,bh);this.b.setSize(bw,bh);this.c.setSize(this.compact?1:bw,this.compact?1:bh);this.compactBlur.uniforms.uStep.value.set(1/bw,1/bh);}
 pass(material,target){this.quad.material=material;this.renderer.setRenderTarget(target);this.renderer.render(this.scene,this.camera);}
 render(scene,camera,time){const r=this.renderer;r.setRenderTarget(this.hdr);r.render(scene,camera);this.sceneDrawCalls=r.info.render.calls;this.sceneTriangles=r.info.render.triangles;this.extract.uniforms.tInput.value=this.hdr.texture;this.pass(this.extract,this.a);
  if(this.compact){this.pass(this.compactBlur,this.b);this.compose.uniforms.tBloom.value=this.b.texture;}
  else{
   // The paired Gaussian samples assume adjacent texels in the reduced buffer.
   this.blur.uniforms.tInput.value=this.a.texture;this.blur.uniforms.uStep.value.set(1/this.a.width,0);this.pass(this.blur,this.b);this.blur.uniforms.tInput.value=this.b.texture;this.blur.uniforms.uStep.value.set(0,1/this.a.height);this.pass(this.blur,this.c);this.compose.uniforms.tBloom.value=this.c.texture;
  }
  this.compose.uniforms.uTime.value=time;this.pass(this.compose,null);}
 dispose(){for(const t of [this.hdr,this.a,this.b,this.c])t.dispose();for(const m of [this.extract,this.blur,this.compactBlur,this.compose])m.dispose();this.quad.geometry.dispose();}
}
