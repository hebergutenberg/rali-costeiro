/* Etapa 11: reconstrução de movimento por profundidade e transformações dos carros. */
function criarEtapa11(THREE,renderer,scene,camera,comCeu,grade=null){
  const cor=new THREE.WebGLRenderTarget(1,1,{depthBuffer:false,type:comCeu?THREE.HalfFloatType:THREE.UnsignedByteType});
  const ids=new THREE.WebGLRenderTarget(1,1,{depthBuffer:true,stencilBuffer:false});
  ids.texture.minFilter=THREE.NearestFilter;
  ids.texture.magFilter=THREE.NearestFilter;
  const mascara=new THREE.MeshBasicMaterial({color:0xffffff,side:THREE.DoubleSide});
  const preto=new THREE.Color(0x000000);
  const classes=[0x333333,0x666666,0x999999,0xcccccc].map(c=>new THREE.MeshBasicMaterial({color:c,side:THREE.DoubleSide}));
  const cenaQuad=new THREE.Scene(),camQuad=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
  const anteriores=[new THREE.Matrix4(),new THREE.Matrix4(),new THREE.Matrix4()];
  const transformacoes=[new THREE.Matrix4(),new THREE.Matrix4(),new THREE.Matrix4()];
  const anteriorVP=new THREE.Matrix4(),inversaVP=new THREE.Matrix4();
  let pronto=false, frameCamera=null;
  const shader=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{
    imagem:{value:cor.texture},profundidade:{value:null},mask:{value:ids.texture},anteriorVP:{value:anteriorVP},inversaVP:{value:inversaVP},
    movimento0:{value:transformacoes[0]},movimento1:{value:transformacoes[1]},movimento2:{value:transformacoes[2]},tela:{value:new THREE.Vector2(1,1)}},
    vertexShader:'varying vec2 uvB; void main(){uvB=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`
      varying vec2 uvB;uniform sampler2D imagem,profundidade,mask;
      uniform mat4 anteriorVP,inversaVP,movimento0,movimento1,movimento2;uniform vec2 tela;
      float idB(vec2 uv){return floor(texture2D(mask,uv).r*5.+.5);}
      vec3 mundoB(vec2 uv,float depth){vec4 p=inversaVP*vec4(uv*2.-1.,depth*2.-1.,1.);return p.xyz/p.w;}
      void main(){
        float id=idB(uvB);float d=texture2D(profundidade,uvB).r;
        vec3 base=texture2D(imagem,uvB).rgb;
        if(id<.5||id>1.5){
          if(d<.99999){
            vec4 p=vec4(mundoB(uvB,d),1.);
            if(id>1.5&&id<2.5)p=movimento0*p;
            else if(id>2.5&&id<3.5)p=movimento1*p;
            else if(id>3.5)p=movimento2*p;
            vec4 old=anteriorVP*p;vec2 velocidade=uvB-(old.xy/old.w*.5+.5);
            velocidade*=.5;float px=length(velocidade*tela);
            if(px>14.)velocidade*=14./px;
            vec3 soma=base;float peso=1.;
            for(int i=1;i<=8;i++){
              vec2 u=uvB-velocidade*(float(i)/8.);
              if(any(lessThan(u,vec2(0.)))||any(greaterThan(u,vec2(1.))))continue;
              float other=idB(u),od=texture2D(profundidade,u).r;
              if(abs(other-id)>.25)continue;
              float z0=(inversaVP*vec4(uvB*2.-1.,d*2.-1.,1.)).w;
              float z1=(inversaVP*vec4(u*2.-1.,od*2.-1.,1.)).w;
              if(abs(z0-z1)>max(.003,abs(z0)*.06))continue;
              soma+=texture2D(imagem,u).rgb;peso+=1.;
            }
            base=soma/peso;
          }
        }
        gl_FragColor=vec4(base,1.);
        ${comCeu?'#include <encodings_fragment>':''}
      }`});
  const quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),shader);cenaQuad.add(quad);
  function resize(){const size=renderer.getDrawingBufferSize(new THREE.Vector2());cor.setSize(size.x,size.y);ids.setSize(size.x,size.y);shader.uniforms.tela.value.copy(size);pronto=false;}
  function capturarMascara(player,rivals,particles){
    const trocados=[], background=scene.background;
    if(particles)particles.visible=false;
    scene.background=preto;
    scene.traverse(obj=>{
      if(!obj.isMesh || !obj.visible)return;
      let raiz=obj;
      while(raiz.parent && raiz.parent!==scene)raiz=raiz.parent;
      let tipo=raiz===player?0:rivals.findIndex(r=>r.car===raiz)+1;
      if(tipo===0 && raiz!==player)tipo=-1;
      trocados.push([obj,obj.material]);obj.material=tipo<0?mascara:classes[tipo];
      if(tipo<0)obj.material=mascara;
    });
    mascara.color.setRGB(0,0,0);
    renderer.setRenderTarget(ids);renderer.render(scene,camera);
    for(const [obj,material] of trocados)obj.material=material;
    scene.background=background;if(particles)particles.visible=true;
  }
  function render(profundidade,player,rivals,particles){
    camera.updateMatrixWorld(true);player.updateMatrixWorld(true);rivals.forEach(r=>r.car.updateMatrixWorld(true));
    inversaVP.multiplyMatrices(camera.matrixWorld,camera.projectionMatrixInverse);
    if(!pronto){anteriorVP.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);rivals.forEach((r,i)=>anteriores[i].copy(r.car.matrixWorld));pronto=true;}
    rivals.forEach((r,i)=>transformacoes[i].copy(r.car.matrixWorld).invert().premultiply(anteriores[i]));
    capturarMascara(player,rivals,particles);
    shader.uniforms.profundidade.value=profundidade;
    renderer.setRenderTarget(grade?grade.hdr:null);renderer.render(cenaQuad,camQuad);if(grade)grade.render(profundidade);
    anteriorVP.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);rivals.forEach((r,i)=>anteriores[i].copy(r.car.matrixWorld));
  }
  return {cor,resize,render,reset(){pronto=false;}};
}
