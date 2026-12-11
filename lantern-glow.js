import * as T from './assets/three.module.js';

const billboardVertex=`varying vec2 vUv;
 void main(){
  vUv=uv;
  vec4 center=modelViewMatrix*vec4(0.,0.,0.,1.);
  gl_Position=projectionMatrix*(center+vec4(position.xy,0.,0.));
 }`;

export function createLanternGlow({width,height,haloWidth,haloHeight,clock,glow={value:1},haloOpacity=.27,phase=0}){
 const halo=new T.ShaderMaterial({
  uniforms:{glow,haloOpacity:{value:haloOpacity}},vertexShader:billboardVertex,
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false,
  fragmentShader:`varying vec2 vUv;uniform float glow,haloOpacity;
   void main(){
    float radius=length(vUv*2.-1.);
    float falloff=pow(1.-smoothstep(0.,1.,radius),3.);
    gl_FragColor=vec4(.64,.26,.065,falloff*haloOpacity*glow);
   }`
 });

 const flame=new T.ShaderMaterial({
  uniforms:{glow,t:clock,phase:{value:phase}},vertexShader:billboardVertex,
  transparent:true,depthWrite:false,toneMapped:false,
  fragmentShader:`varying vec2 vUv;uniform float glow,t,phase;
   void main(){
    float y=vUv.y;
    float x=(vUv.x-.5)*2.-sin(t*6.+phase+y*4.)*.13*y;
    float width=.67*pow(max(0.,1.-y),.9)*smoothstep(0.,.23,y);
    float shape=(1.-smoothstep(width-.08,width+.08,abs(x)))*smoothstep(0.,.08,y)*(1.-smoothstep(.90,1.,y));
    float core=(1.-smoothstep(.15,.85,length(vec2(x*1.9,(y-.27)*2.))));
    vec3 color=mix(vec3(.66,.15,.025),vec3(1.12,.70,.32),core);
    gl_FragColor=vec4(color*glow,shape);
   }`
 });
 const group=new T.Group();
 const flameMesh=new T.Mesh(new T.PlaneGeometry(width,height),flame);
 flameMesh.renderOrder=1;
 const haloMesh=new T.Mesh(new T.PlaneGeometry(haloWidth,haloHeight),halo);
 haloMesh.position.y=-height*.05;
 haloMesh.renderOrder=2;
 group.add(flameMesh,haloMesh);
 return group;
}
