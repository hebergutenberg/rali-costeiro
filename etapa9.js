/* Etapa 9: partículas instanciadas, com trajetórias calculadas no shader. */
function criarEtapa9(THREE, scene, sol, costeiro=false) {
  const historySize = 256, rate = 60, carros = 4;
  const spray=costeiro&&etapas.etapa17;
  const slots=spray?96:32;
  const trilha=spray?new THREE.DataTexture(new Float32Array(historySize*carros*4),historySize,carros,THREE.RGBAFormat,THREE.FloatType):null;
  const dados = new Float32Array(historySize * carros * 4);
  const historico = new THREE.DataTexture(dados, historySize, carros, THREE.RGBAFormat, THREE.FloatType);
  historico.minFilter = THREE.NearestFilter;
  historico.magFilter = THREE.NearestFilter;
  historico.generateMipmaps = false;
  historico.needsUpdate = true;
  const geometry = new THREE.InstancedBufferGeometry();
  const quad = new THREE.PlaneGeometry(1,1);
  geometry.index = quad.index;
  geometry.setAttribute('position',quad.getAttribute('position'));
  geometry.setAttribute('uv',quad.getAttribute('uv'));
  const instancias = 4 * 4 * 2 * slots, valores = new Float32Array(instancias * 4);
  let index=0;
  for(let car=0;car<4;car++) for(let wheel=0;wheel<4;wheel++) for(let layer=0;layer<2;layer++) for(let slot=0;slot<slots;slot++) {
    valores.set([car,wheel,layer,slot],index*4);index++;
  }
  geometry.setAttribute('particulaE9',new THREE.InstancedBufferAttribute(valores,4));
  geometry.instanceCount=instancias;
  const uniforms={historicoE9:{value:historico},tempoE9:{value:0},solDirE9:sol?sol.solDirE5:{value:new THREE.Vector3(.48,.14,-.87).normalize()},solCorE9:sol?sol.solCorE5:{value:new THREE.Color(0xffdbb0)},matrizE9:sol?sol.matrizSombraE5:{value:new THREE.Matrix4()},sombraE9:sol?sol.sombraE5:{value:historico},matrizLongeE9:sol?sol.matrizLongeE6:{value:new THREE.Matrix4()},sombraLongeE9:sol?sol.sombraLongeE6:{value:historico},temSombraE9:{value:sol?1:0},costeiroE9:{value:costeiro?1:0}};
  if(spray)uniforms.estradaE17={value:trilha};
  const material = new THREE.ShaderMaterial({uniforms,transparent:true,depthWrite:false,side:THREE.DoubleSide,
    vertexShader:`
      ${spray?'uniform sampler2D estradaE17;'+chuvaCosteiraGLSL():''}
      attribute vec4 particulaE9;
      uniform sampler2D historicoE9;uniform float tempoE9;
      varying vec2 uvE9;varying float alphaE9;varying vec3 mundoE9;varying float camadaE9;
      float hashE9(float x){return fract(sin(x*127.13)*43758.5453);}
      vec4 poseE9(float tick,float car){return texture2D(historicoE9,vec2((mod(tick,256.)+.5)/256.,(car+.5)/4.));}
      void main(){
        float car=particulaE9.x,wheel=particulaE9.y,layer=particulaE9.z,slot=particulaE9.w;
        float seed=car*1031.+wheel*137.+slot*7.+layer*997.;
        float life=mix(${spray?'.21,.46':'.55,1.35'},hashE9(seed+3.));
        float cycle=mod(tempoE9+hashE9(seed)*life,life);
        float born=tempoE9-cycle;
        float tick=floor(born*60.);
        vec4 pose=poseE9(tick,car),old=poseE9(tick-1.,car);
        float speed=pose.w;
        ${spray?`
        vec2 histUV=vec2((mod(tick,256.)+.5)/256.,(car+.5)/4.);
        vec2 histNext=vec2((mod(tick+1.,256.)+.5)/256.,histUV.y);
        float f=tick<floor(tempoE9*60.)?fract(born*60.):0.;
        pose=mix(pose,texture2D(historicoE9,histNext),f);
        vec4 pista=mix(texture2D(estradaE17,histUV),texture2D(estradaE17,histNext),f);
        float frente=wheel<2.?1.04:-1.14;
        float lado=mod(wheel,2.)<.5?-1.:1.;
        vec2 contato=vec2(pista.x+1.+frente*cos(pista.z),pista.y+.82*lado);
        vec3 filme=filmeDeAgua(contato);
        float agua=filme.y*(.23+.77*filme.x)*step(abs(contato.y),7.15);
        float fluxo=agua*smoothstep(.4,18.,pose.w);
        if(tick<1.||fluxo<.005||hashE9(seed+29.)>sqrt(fluxo)){
          gl_Position=vec4(2.,2.,2.,1.);return;
        }
        vec3 frente3=vec3(-sin(pista.z)*cos(pista.w),sin(pista.w),-cos(pista.z)*cos(pista.w));
        vec3 lateral3=vec3(cos(pista.z),0.,-sin(pista.z))*lado;
        vec3 cima=cross(lateral3*lado,frente3);
        vec3 origem=pose.xyz+frente3*(frente-.17)+.82*lateral3+cima*${etapas.realismo?'(-.072)':'.048'};
        float rnd=hashE9(seed+9.+floor(born/life)*.17);
        float forca=smoothstep(.4,26.,pose.w);
        float jato=1.4+forca*(1.4+3.6*rnd);
        float salto=(.75+hashE9(seed+2.)*1.94)*(.5+.5*forca);
        vec3 velocity=frente3*(pose.w*(.43+.32*rnd)-1.)+lateral3*jato+cima*salto;
        vec3 world=origem+velocity*cycle-vec3(0.,4.905*cycle*cycle,0.);
        velocity.y-=9.81*cycle;
        float size=layer<.5?mix(.012,.036,rnd):mix(.17,.38,rnd)*(.86+cycle*1.3);
        alphaE9=sqrt(fluxo)*(1.-smoothstep(life*.36,life,cycle))*smoothstep(-.03,.015,dot(world-origem,cima)+.05);
        `:`
        vec2 delta=pose.xz-old.xz;
        vec2 forward=length(delta)>.0001?normalize(delta):vec2(0.,-1.);
        vec2 side=vec2(-forward.y,forward.x);
        float lateral=mod(wheel,2.)<.5?-1.:1.;
        float rear=wheel<2.?1.4:-1.4;
        vec3 origin=pose.xyz+vec3(side.x*lateral*1.15-forward.x*rear,.35,side.y*lateral*1.15-forward.y*rear);
        float random=hashE9(seed+9.);
        vec3 velocity=vec3(forward.x*(speed*.30-1.5)+side.x*lateral*(.8+random*2.),2.1+random*2.,forward.y*(speed*.30-1.5)+side.y*lateral*(.8+random*2.));
        vec3 world=origin+velocity*cycle+vec3(0.,-2.8*cycle*cycle,0.);
        float size=layer<.5?mix(.035,.11,random):mix(.30,.72,random)*(0.4+cycle);
        alphaE9=(born>=0.&&tick>0.&&speed>.4&&world.y>pose.y-.35)?smoothstep(.4,8.,speed)*step(hashE9(seed+29.),clamp(speed/28.,0.,1.))*(1.-smoothstep(life*.45,life,cycle)):0.;
        `}
        vec4 view=modelViewMatrix*vec4(world,1.);
        vec2 stretched=position.xy*size;
        if(layer<.5){
          stretched.y*=2.2;
          vec2 flight=(viewMatrix*vec4(velocity,0.)).xy;
          vec2 up=length(flight)>.001?normalize(flight):vec2(0.,1.);
          stretched=vec2(up.y,-up.x)*stretched.x+up*stretched.y;
        }
        view.xy+=stretched;
        gl_Position=projectionMatrix*view;
        uvE9=uv;camadaE9=layer;mundoE9=world;
      }`,
    fragmentShader:`
      uniform vec3 solDirE9,solCorE9;uniform mat4 matrizE9,matrizLongeE9;uniform sampler2D sombraE9,sombraLongeE9;uniform float temSombraE9,costeiroE9;
      varying vec2 uvE9;varying float alphaE9;varying vec3 mundoE9;varying float camadaE9;
      void main(){
        vec2 d=uvE9*2.-1.;float r=length(d);
        float soft=camadaE9<.5?1.-smoothstep(.45,1.,r):pow(max(0.,1.-r*r),2.);
        float sombra=1.;vec3 p=(matrizE9*vec4(mundoE9,1.)).xyz*.5+.5;
        if(temSombraE9>.5){
          if(p.z>0. && p.z<1. && all(greaterThan(p.xy,vec2(.002))) && all(lessThan(p.xy,vec2(.998)))) sombra=step(p.z-.001,texture2D(sombraE9,p.xy).r);
          else {vec3 q=(matrizLongeE9*vec4(mundoE9,1.)).xyz*.5+.5;if(q.z>0. && q.z<1. && all(greaterThan(q.xy,vec2(.002))) && all(lessThan(q.xy,vec2(.998)))) sombra=step(q.z-.001,texture2D(sombraLongeE9,q.xy).r);}
        }
        vec3 eye=normalize(cameraPosition-mundoE9);float contra=pow(max(dot(eye,solDirE9),0.),3.);
        vec3 neveE9=mix(vec3(.39,.57,.77),vec3(.82,.88,.91)+solCorE9*.12,sombra)+solCorE9*contra*.24;
        vec3 sprayE9=mix(vec3(.30,.50,.55),vec3(.77,.90,.92)+solCorE9*.10,sombra)+solCorE9*contra*.18;
        vec3 cor=mix(neveE9,sprayE9,costeiroE9);
        float a=alphaE9*soft*(camadaE9<.5?.8:${spray?'.26':'.16'});if(a<.005)discard;
        gl_FragColor=vec4(cor,a);
        #include <tonemapping_fragment>
        #include <encodings_fragment>
      }`});
  const particles = new THREE.Mesh(geometry,material);
  particles.frustumCulled=false;
  particles.renderOrder=20;
  scene.add(particles);
  let previousTick=-1, previous=[];
  function atualizar(time, positions) {
    uniforms.tempoE9.value=time;
    const tick=Math.floor(time*rate);
    if(previousTick<0) previous=positions.map(p=>({...p}));
    const start=Math.max(previousTick+1,tick-historySize+1,0);
    for(let t=start;t<=tick;t++) for(let c=0;c<carros;c++) {
      const amount=previousTick<0?1:Math.max(0,Math.min(1,(t-previousTick)/Math.max(1,tick-previousTick)));
      const p=positions[c],last=previous[c],i=((c*historySize)+(t%historySize))*4;
      if(spray){
        const data=trilha.image.data;
        data[i]=last.s+(p.s-last.s)*amount;
        data[i+1]=last.side+(p.side-last.side)*amount;
        data[i+2]=last.yaw+(p.yaw-last.yaw)*amount;
        data[i+3]=last.pitch+(p.pitch-last.pitch)*amount;
      }
      dados[i]=last.x+(p.x-last.x)*amount;dados[i+1]=last.y+(p.y-last.y)*amount;
      dados[i+2]=last.z+(p.z-last.z)*amount;dados[i+3]=last.speed+(p.speed-last.speed)*amount;
    }
    if(tick<start)return;
    historico.needsUpdate=true;
    if(spray)trilha.needsUpdate=true;
    previousTick=tick;previous=positions.map(p=>({...p}));
  }
  function reset(){if(spray){trilha.image.data.fill(0);trilha.needsUpdate=true;}dados.fill(0);historico.needsUpdate=true;previousTick=-1;previous=[];uniforms.tempoE9.value=0;}
  return {atualizar,reset,mesh:particles};
}
