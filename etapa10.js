/* Etapa 10: integração volumétrica em meia resolução. */
function criarEtapa10(THREE, renderer, camera, luz) {
  const alvo=new THREE.WebGLRenderTarget(1,1,{depthBuffer:false,stencilBuffer:false,type:THREE.HalfFloatType});
  const cena=new THREE.Scene(), tela=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
  const farois=[new THREE.Vector3(),new THREE.Vector3()];
  const direcaoFarol=new THREE.Vector3();
  const uniforms={
    depth:{value:null}, inversa:{value:new THREE.Matrix4()}, mundoCamera:{value:camera.position},
    sombras:{value:luz?luz.sombraE5.value:null}, matriz:{value:luz?luz.matrizSombraE5.value:new THREE.Matrix4()},
    sombrasLonge:{value:luz?luz.sombraLongeE6.value:null}, matrizLonge:{value:luz?luz.matrizLongeE6.value:new THREE.Matrix4()},
    direcaoSol:luz?luz.solDirE5:{value:new THREE.Vector3(.48,.14,-.87).normalize()}, corSol:luz?luz.solCorE5:{value:new THREE.Color(0xffd6aa)},
    temSol:{value:luz?1:0}, farol0:{value:farois[0]}, farol1:{value:farois[1]}, frente:{value:direcaoFarol}
  };
  const material=new THREE.ShaderMaterial({uniforms,depthTest:false,depthWrite:false,
    vertexShader:'varying vec2 uvV; void main(){uvV=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`
      precision highp float;
      varying vec2 uvV;
      uniform sampler2D depth,sombras,sombrasLonge;
      uniform mat4 inversa,matriz,matrizLonge;
      uniform vec3 mundoCamera,direcaoSol,corSol,farol0,farol1,frente;
      uniform float temSol;
      float randomV(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      vec3 worldV(vec2 uv,float z){vec4 p=inversa*vec4(uv*2.-1.,z*2.-1.,1.);return p.xyz/p.w;}
      float sunlightV(vec3 p){
        if(temSol<.5)return 0.;
        vec3 q=(matriz*vec4(p,1.)).xyz*.5+.5;
        if(q.z>0.&&q.z<1.&&all(greaterThan(q.xy,vec2(.002)))&&all(lessThan(q.xy,vec2(.998)))) return step(q.z-.001,texture2D(sombras,q.xy).r);
        q=(matrizLonge*vec4(p,1.)).xyz*.5+.5;
        if(q.z>0.&&q.z<1.&&all(greaterThan(q.xy,vec2(.002)))&&all(lessThan(q.xy,vec2(.998))))return step(q.z-.001,texture2D(sombrasLonge,q.xy).r);
        return 1.;
      }
      float coneV(vec3 p,vec3 lamp){vec3 delta=p-lamp;float d=length(delta);float angle=dot(delta/max(d,.001),frente);return smoothstep(.90,.98,angle)*exp(-d*.13)*smoothstep(0.,1.,d);}
      void main(){
        float z=texture2D(depth,uvV).r;
        vec3 end=worldV(uvV,min(z,.99999));vec3 ray=end-mundoCamera;
        float distanceV=min(length(ray),65.);vec3 dir=normalize(ray);float stepV=distanceV/12.;
        float jitter=randomV(gl_FragCoord.xy);vec3 result=vec3(0.);
        float phase=.3+.7*pow(max(dot(dir,direcaoSol),0.),4.);
        for(int i=0;i<12;i++){
          float d=(float(i)+jitter)*stepV;vec3 p=mundoCamera+dir*d;
          float dens=exp(-max(p.y,0.)*.035)*exp(-d*.012);
          float sun=sunlightV(p)*phase*.00050;
          float lamps=(coneV(p,farol0)+coneV(p,farol1))*.0020;
          result+=(corSol*sun+vec3(1.,.91,.75)*lamps)*dens*stepV;
        }
        gl_FragColor=vec4(result,1.);
      }`});
  const quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),material);cena.add(quad);
  function resize(){const s=renderer.getDrawingBufferSize(new THREE.Vector2());alvo.setSize(Math.max(1,Math.ceil(s.x/2)),Math.max(1,Math.ceil(s.y/2)));}
  function render(profundidade,carro){
    carro.updateMatrixWorld(true);
    farois[0].set(-.8,.75,-2.3).applyMatrix4(carro.matrixWorld);
    farois[1].set(.8,.75,-2.3).applyMatrix4(carro.matrixWorld);
    direcaoFarol.set(0,-.035,-1).transformDirection(carro.matrixWorld).normalize();
    uniforms.depth.value=profundidade;
    uniforms.inversa.value.multiplyMatrices(camera.matrixWorld,camera.projectionMatrixInverse);
    renderer.setRenderTarget(alvo);renderer.render(cena,tela);
  }
  return {alvo,resize,render};
}
