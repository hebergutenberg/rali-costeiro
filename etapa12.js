/* Etapa 12: Motion blur radial de velocidade, aberração cromática, brilho HDR e correção fílmica ACES por pista. */
function criarEtapa12(THREE, renderer, costeiro=false, clima=null) {
  const tintVec = new THREE.Color(clima?.tint ?? 0xffffff);
  const exposure = clima?.exposure ?? (costeiro ? 0.94 : 0.85);
  const sat = clima?.saturation ?? (costeiro ? 1.06 : 0.96);
  let lightMode = Boolean(window.RALI_MOBILE);

  const hdr=new THREE.WebGLRenderTarget(1,1,{depthBuffer:false,type:THREE.HalfFloatType});
  const brilho=new THREE.WebGLRenderTarget(1,1,{depthBuffer:false,type:THREE.HalfFloatType});
  const scene=new THREE.Scene(),camera=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
  const vert='varying vec2 uvC;void main(){uvC=uv;gl_Position=vec4(position.xy,0.,1.);}';
  const bright=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,vertexShader:vert,
    uniforms:{imagem:{value:hdr.texture},texel:{value:new THREE.Vector2(1,1)}},fragmentShader:`
      varying vec2 uvC;uniform sampler2D imagem;uniform vec2 texel;
      vec3 luz(vec2 uv){vec3 c=texture2D(imagem,uv).rgb;float l=max(max(c.r,c.g),c.b);return c*smoothstep(.92,1.65,l);}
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
      uSat:{value:sat},
      uSpeedNorm:{value:0},
      uNitro:{value:0},
      uLightMode:{value:lightMode?1:0},
      uFlash:{value:0}
    },fragmentShader:`
      varying vec2 uvC;uniform sampler2D imagem,brilho,depth;uniform vec2 texel;
      uniform vec3 uTint;uniform float uExposure,uSat,uSpeedNorm,uNitro,uLightMode,uFlash;
      float ruido(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
      vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
      void main(){
        vec2 toEdge=uvC-vec2(.5,.52);
        float distC=length(toEdge);
        float radial=smoothstep(.20,.82,distC);
        float blurAmt=(uSpeedNorm*uSpeedNorm*.018+uNitro*.014)*radial;
        float caAmt=(uSpeedNorm*.0022+uNitro*.0038)*radial;

        // Motion blur radial direcional (3 amostras no mobile, 5 no PC)
        vec3 c=texture2D(imagem,uvC).rgb;
        if(blurAmt>.0004){
          vec2 dir=toEdge*blurAmt;
          if(uLightMode>.5){
            c=(c*2.+texture2D(imagem,clamp(uvC-dir*.42,.001,.999)).rgb+texture2D(imagem,clamp(uvC-dir*.95,.001,.999)).rgb)*.25;
          }else{
            vec3 acc=c*2.;
            acc+=texture2D(imagem,clamp(uvC-dir*.25,.001,.999)).rgb;
            acc+=texture2D(imagem,clamp(uvC-dir*.55,.001,.999)).rgb;
            acc+=texture2D(imagem,clamp(uvC-dir*.85,.001,.999)).rgb;
            acc+=texture2D(imagem,clamp(uvC-dir*1.15,.001,.999)).rgb;
            c=acc/6.;
          }
        }
        // Aberração cromática sutil nas bordas em alta velocidade / Nitro
        if(caAmt>.0004){
          vec2 caOff=toEdge*caAmt;
          c.r=mix(c.r,texture2D(imagem,clamp(uvC+caOff,.001,.999)).r,.72);
          c.b=mix(c.b,texture2D(imagem,clamp(uvC-caOff,.001,.999)).b,.72);
        }

        // Bloom HDR cinematográfico (1 amostra bilinear no mobile, 5 no PC)
        vec3 b=texture2D(brilho,uvC).rgb;
        if(uLightMode>.5){
          b*=8.;
        }else{
          b*=4.;
          b+=texture2D(brilho,uvC+vec2(texel.x,0.)).rgb+texture2D(brilho,uvC-vec2(texel.x,0.)).rgb;
          b+=texture2D(brilho,uvC+vec2(0.,texel.y)).rgb+texture2D(brilho,uvC-vec2(0.,texel.y)).rgb;
        }
        c+=b*${costeiro?'.042':'.030'};

        float lum=dot(c,vec3(.2126,.7152,.0722));
        float sombra=1.-smoothstep(.04,.52,lum),luz=smoothstep(.42,1.9,lum);
        c*=mix(vec3(1.),vec3(.93,.98,1.07),sombra*.55);
        c*=mix(vec3(1.),vec3(1.045,1.015,.96),luz*.65);
        c*=uTint;
        c+=vec3(.78,.88,1.)*uFlash;
        c=aces(c*uExposure);
        c=mix(vec3(dot(c,vec3(.2126,.7152,.0722))),c,uSat);
        c=(c-.5)*${costeiro?'1.05':'.98'}+.5;
        float vignette=smoothstep(.24,.84,length((uvC-.5)*vec2(1.,.86)));
        c*=1.-(.095+.07*uNitro)*vignette;
        float sky=step(.999995,texture2D(depth,uvC).r);
        c+=(ruido(gl_FragCoord.xy)-.5)*.004*sky;
        gl_FragColor=vec4(clamp(c,0.,1.),1.);
        #include <encodings_fragment>
      }`});
  const quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),bright);scene.add(quad);
  function setMotion(speedNorm, nitro){
    grade.uniforms.uSpeedNorm.value=Math.max(0,Math.min(1,speedNorm||0));
    grade.uniforms.uNitro.value=Math.max(0,Math.min(1,nitro||0));
  }
  function setFlash(val){
    grade.uniforms.uFlash.value=Math.max(0,Math.min(1,val||0));
  }
  function setLightMode(val){
    lightMode=Boolean(val);
    grade.uniforms.uLightMode.value=lightMode?1:0;
    resize();
  }
  function resize(){
    const size=renderer.getDrawingBufferSize(new THREE.Vector2());hdr.setSize(size.x,size.y);
    const div=lightMode?4:2;
    brilho.setSize(Math.max(1,Math.ceil(size.x/div)),Math.max(1,Math.ceil(size.y/div)));
    bright.uniforms.texel.value.set(1/size.x,1/size.y);
    grade.uniforms.texel.value.set(1/brilho.width,1/brilho.height);
  }
  function render(depth,image=hdr.texture){grade.uniforms.depth.value=depth;bright.uniforms.imagem.value=image;grade.uniforms.imagem.value=image;quad.material=bright;renderer.setRenderTarget(brilho);renderer.render(scene,camera);quad.material=grade;renderer.setRenderTarget(null);renderer.render(scene,camera);grade.uniforms.imagem.value=hdr.texture;bright.uniforms.imagem.value=hdr.texture;}
  return {hdr,resize,render,setMotion,setLightMode,setFlash};
}
