/* Etapa 12: brilho HDR, correção de cor e atmosfera por pista como último passe. */
function criarEtapa12(THREE, renderer, costeiro=false, clima=null) {
  const tintVec = new THREE.Color(clima?.tint ?? 0xffffff);
  const exposure = clima?.exposure ?? (costeiro ? 0.92 : 0.85);
  const sat = clima?.saturation ?? (costeiro ? 1.04 : 0.96);

  const hdr=new THREE.WebGLRenderTarget(1,1,{depthBuffer:false,type:THREE.HalfFloatType});
  const brilho=new THREE.WebGLRenderTarget(1,1,{depthBuffer:false,type:THREE.HalfFloatType});
  const scene=new THREE.Scene(),camera=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
  const vert='varying vec2 uvC;void main(){uvC=uv;gl_Position=vec4(position.xy,0.,1.);}';
  const bright=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,vertexShader:vert,
    uniforms:{imagem:{value:hdr.texture},texel:{value:new THREE.Vector2(1,1)}},fragmentShader:`
      varying vec2 uvC;uniform sampler2D imagem;uniform vec2 texel;
      vec3 luz(vec2 uv){vec3 c=texture2D(imagem,uv).rgb;float l=max(max(c.r,c.g),c.b);return c*smoothstep(1.1,1.8,l);}
      void main(){vec3 c=luz(uvC)*4.;
        c+=(luz(uvC+vec2(texel.x*2.,0.))+luz(uvC-vec2(texel.x*2.,0.))+luz(uvC+vec2(0.,texel.y*2.))+luz(uvC-vec2(0.,texel.y*2.)))*2.;
        c+=luz(uvC+texel*vec2(2.,2.))+luz(uvC+texel*vec2(-2.,2.))+luz(uvC+texel*vec2(2.,-2.))+luz(uvC-texel*2.);
        gl_FragColor=vec4(c/16.,1.);}`});
  const grade=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,vertexShader:vert,
    uniforms:{
      imagem:{value:hdr.texture},
      brilho:{value:brilho.texture},
      depth:{value:null},
      texel:{value:new THREE.Vector2(1,1)},
      uTint:{value:tintVec},
      uExposure:{value:exposure},
      uSat:{value:sat}
    },fragmentShader:`
      varying vec2 uvC;uniform sampler2D imagem,brilho,depth;uniform vec2 texel;
      uniform vec3 uTint;uniform float uExposure,uSat;
      float ruido(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
      vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
      void main(){
        vec3 c=texture2D(imagem,uvC).rgb;
        vec3 b=texture2D(brilho,uvC).rgb*4.;
        b+=texture2D(brilho,uvC+vec2(texel.x,0.)).rgb+texture2D(brilho,uvC-vec2(texel.x,0.)).rgb;
        b+=texture2D(brilho,uvC+vec2(0.,texel.y)).rgb+texture2D(brilho,uvC-vec2(0.,texel.y)).rgb;
        c+=b*${costeiro?'.012':'.025'};
        float lum=dot(c,vec3(.2126,.7152,.0722));
        float sombra=1.-smoothstep(.04,.55,lum),luz=smoothstep(.45,2.0,lum);
        c*=mix(vec3(1.),vec3(.94,.98,1.06),sombra*.55);
        c*=mix(vec3(1.),vec3(1.035,1.012,.975),luz*.65);
        c*=uTint;
        c=aces(c*uExposure);
        c=mix(vec3(dot(c,vec3(.2126,.7152,.0722))),c,uSat);
        c=(c-.5)*${costeiro?'1.02':'.96'}+.5;
        float vignette=smoothstep(.22,.80,length((uvC-.5)*vec2(1.,.85)));
        c*=1.-.095*vignette;
        float sky=step(.999995,texture2D(depth,uvC).r);
        c+=(ruido(gl_FragCoord.xy)-.5)*.004*sky;
        gl_FragColor=vec4(clamp(c,0.,1.),1.);
        #include <encodings_fragment>
      }`});
  const quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),bright);scene.add(quad);
  function resize(){
    const size=renderer.getDrawingBufferSize(new THREE.Vector2());hdr.setSize(size.x,size.y);
    brilho.setSize(Math.max(1,Math.ceil(size.x/2)),Math.max(1,Math.ceil(size.y/2)));
    bright.uniforms.texel.value.set(1/size.x,1/size.y);
    grade.uniforms.texel.value.set(1/brilho.width,1/brilho.height);
  }
  function render(depth,image=hdr.texture){grade.uniforms.depth.value=depth;bright.uniforms.imagem.value=image;grade.uniforms.imagem.value=image;quad.material=bright;renderer.setRenderTarget(brilho);renderer.render(scene,camera);quad.material=grade;renderer.setRenderTarget(null);renderer.render(scene,camera);grade.uniforms.imagem.value=hdr.texture;bright.uniforms.imagem.value=hdr.texture;}
  return {hdr,resize,render};
}
