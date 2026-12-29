/* Etapa 4: oclusão de ambiente estática, de contato e em espaço de tela. */
function criarEtapa4(THREE,renderer,scene,camera,comCeu=false,comAO=true,volume=null,motion=null,grade=null){
  const largura=4096,altura=1024,dados=new Uint8Array(largura*altura),carros=[0,1,2,3].map(()=>new THREE.Vector4(-100,0,3.0,1.8));
  const mapa=new THREE.DataTexture(dados,largura,altura,THREE.RedFormat,THREE.UnsignedByteType);mapa.minFilter=THREE.LinearFilter;mapa.magFilter=THREE.LinearFilter;mapa.generateMipmaps=false;mapa.unpackAlignment=1;
  const ambientePass={value:0}, uniforms={mapa:{value:mapa},carros:{value:carros}};
  const config={raioMetros:2.0};
  function marcarArvore(s,l){for(let row=Math.max(0,Math.floor(s-4));row<=Math.min(8191,Math.ceil(s+4));row++)for(let j=Math.max(0,Math.floor((l-4+128)*2));j<=Math.min(511,Math.ceil((l+4+128)*2));j++){const d=Math.hypot((row-s)/3.2,(j/2-128-l)/3.2);if(d>=1)continue;const v=Math.round(180*(1-d)*(1-d)),idx=(row%1024)*largura+Math.floor(row/1024)*512+j;dados[idx]=Math.max(dados[idx],v);}}
  function finalizarArvores(){mapa.needsUpdate=true;}
  function atualizarCarros(lista){lista.forEach((c,i)=>carros[i].set(c.s,c.side,3.0,1.8));}
  function aplicar(material){if(!material||material.userData.etapa4)return;material.userData.etapa4=true;const prior=material.onBeforeCompile,key=material.customProgramCacheKey();
    material.onBeforeCompile=shader=>{if(prior)prior(shader);shader.uniforms.ambientPassE4=ambientePass;shader.uniforms.raizesE4=uniforms.mapa;shader.uniforms.carrosE4=uniforms.carros;
      shader.vertexShader=shader.vertexShader.replace('#include <common>',`#include <common>\nattribute float aoEtapa4;\nattribute vec2 roadEtapa4;\nvarying float vAoE4;\nvarying vec2 vRoadE4;`)
        .replace('#include <begin_vertex>',`#include <begin_vertex>\nvAoE4=aoEtapa4;\nvRoadE4=roadEtapa4;`);
      shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
        uniform float ambientPassE4;
        uniform sampler2D raizesE4;
        uniform vec4 carrosE4[4];
        varying float vAoE4;
        varying vec2 vRoadE4;
        float raizE4(float s,float l){if(s<0.0||s>=8192.0||abs(l)>127.0)return 0.0;vec2 uv=vec2((floor(s/1024.0)*512.0+(l+128.0)*2.0+0.5)/4096.0,(mod(s,1024.0)+0.5)/1024.0);return texture2D(raizesE4,uv).r;}
      `).replace('#include <color_fragment>',`#include <color_fragment>\nvec3 baseAmbienteE4=diffuseColor.rgb;`)
        .replace('#include <envmap_fragment>',`
        float occE4=clamp(vAoE4,0.0,0.8);
        if(vRoadE4.x>0.5){float sE4=vRoadE4.x-1.0,lE4=vRoadE4.y;occE4=max(occE4,raizE4(sE4,lE4)*0.55);
          for(int i=0;i<4;i++){vec2 d=vec2((sE4-carrosE4[i].x)/carrosE4[i].z,(lE4-carrosE4[i].y)/carrosE4[i].w);occE4=max(occE4,0.65*exp(-dot(d,d)*2.3));}}
        ${comCeu?`
        vec3 ambienteE4=ambienteE5*(1.0-occE4);
        if(ambientPassE4>0.5)outgoingLight=ambienteE4*(1.-fogMixE5);
        else outgoingLight=mix(ambienteE4+diretaE5,fogE5,fogMixE5);`:`
        vec3 ambienteE4=baseAmbienteE4*0.60*(1.0-occE4);
        if(ambientPassE4>0.5)outgoingLight=ambienteE4;else outgoingLight=max(vec3(0.0),outgoingLight-baseAmbienteE4*0.60*occE4);`}
        #include <envmap_fragment>
      `);
    };material.customProgramCacheKey=()=>`${key}|etapa4`;material.needsUpdate=true;
  }
  const targetOptions={depthBuffer:true,stencilBuffer:false,type:comCeu?THREE.HalfFloatType:THREE.UnsignedByteType};
  const colorTarget=new THREE.WebGLRenderTarget(1,1,targetOptions);colorTarget.depthTexture=new THREE.DepthTexture(1,1,THREE.UnsignedIntType);
  let ambientTarget=null, occTarget=null;
  function ensureFullTargets(){
    if(ambientTarget&&occTarget)return;
    const size=new THREE.Vector2();renderer.getDrawingBufferSize(size);
    const w=Math.max(1,size.x),h=Math.max(1,size.y);
    ambientTarget=new THREE.WebGLRenderTarget(w,h,targetOptions);
    occTarget=new THREE.WebGLRenderTarget(w,h,{depthBuffer:false,stencilBuffer:false});
    composite.uniforms.tAmbient.value=ambientTarget.texture;
    composite.uniforms.tOcclusion.value=occTarget.texture;
  }
  const quadScene=new THREE.Scene(),quadCamera=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
  const vertex=`varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`;
  const common=`precision highp float; varying vec2 vUv;uniform sampler2D tDepth;uniform mat4 invProjection;uniform float radius;vec3 viewPos(vec2 uv,float depth){vec4 p=invProjection*vec4(uv*2.-1.,depth*2.-1.,1.);return p.xyz/p.w;}`;
  const occMaterial=new THREE.ShaderMaterial({vertexShader:vertex,fragmentShader:common+`
    uniform float projectionScale;void main(){float d=texture2D(tDepth,vUv).x;if(d>=0.999999){gl_FragColor=vec4(1.);return;}vec3 p=viewPos(vUv,d);vec3 n=normalize(cross(dFdx(p),dFdy(p)));if(n.z<0.)n=-n;
    float r=clamp(radius*projectionScale/max(-p.z,0.1)*0.5,0.0005,0.10);float occ=0.;
    for(int i=0;i<8;i++){float a=6.2831853*(float(i)/8.);vec2 uv=clamp(vUv+vec2(cos(a),sin(a))*r*(0.5+0.5*mod(float(i),2.)),0.001,0.999);float sd=texture2D(tDepth,uv).x;if(sd>=0.999999)continue;vec3 v=viewPos(uv,sd)-p;float dist=length(v);if(dist>0.001){occ+=max(dot(n,v/dist)-0.12,0.)*(1.-smoothstep(radius*0.25,radius,dist));}}
    float ao=1.-clamp(occ/8.*1.8,0.,0.65);gl_FragColor=vec4(vec3(ao),1.);}`,
    uniforms:{tDepth:{value:colorTarget.depthTexture},invProjection:{value:camera.projectionMatrixInverse},radius:{value:config.raioMetros},projectionScale:{value:camera.projectionMatrix.elements[5]}},depthTest:false,depthWrite:false});
  const composite=new THREE.ShaderMaterial({vertexShader:vertex,fragmentShader:common+`
    uniform sampler2D tColor;uniform sampler2D tAmbient;uniform sampler2D tOcclusion;uniform vec2 texel;
    ${volume?'uniform sampler2D tVolume;uniform vec2 texelVolume;':''}
    vec3 volumeE10(vec2 uv){
      ${volume?`vec3 c=texture2D(tVolume,uv).rgb*4.;
      c+=texture2D(tVolume,uv+vec2(texelVolume.x,0.)).rgb;
      c+=texture2D(tVolume,uv-vec2(texelVolume.x,0.)).rgb;
      c+=texture2D(tVolume,uv+vec2(0.,texelVolume.y)).rgb;
      c+=texture2D(tVolume,uv-vec2(0.,texelVolume.y)).rgb;return c/8.;`:'return vec3(0.);'}
    }
    void main(){vec3 color=texture2D(tColor,vUv).rgb;float depth=texture2D(tDepth,vUv).x;if(depth>=0.999999){gl_FragColor=vec4(color+volumeE10(vUv),1.);
      ${comCeu?'#include <encodings_fragment>':''}
      return;}float center=viewPos(vUv,depth).z;float sum=0.,weight=0.;
      for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){vec2 u=clamp(vUv+vec2(float(x),float(y))*texel,0.001,0.999);float d=texture2D(tDepth,u).x;float dz=abs(viewPos(u,d).z-center);float w=exp(-dz*5./max(radius,0.01))*((x==0&&y==0)?2.:1.);sum+=texture2D(tOcclusion,u).r*w;weight+=w;}
      float ao=${comAO?'sum/max(weight,0.0001)':'1.'};vec3 ambient=texture2D(tAmbient,vUv).rgb;gl_FragColor=vec4(max(vec3(0.),color-ambient*(1.-ao))+volumeE10(vUv),1.);
      ${comCeu?'#include <encodings_fragment>':''}
    }`,
    uniforms:{tDepth:{value:colorTarget.depthTexture},invProjection:{value:camera.projectionMatrixInverse},radius:{value:config.raioMetros},tColor:{value:colorTarget.texture},tAmbient:{value:null},tOcclusion:{value:null},texel:{value:new THREE.Vector2(1,1)},tVolume:{value:volume?volume.alvo.texture:null},texelVolume:{value:new THREE.Vector2(1,1)}},depthTest:false,depthWrite:false});
  const quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),occMaterial);quadScene.add(quad);
  function resize(){const size=new THREE.Vector2();renderer.getDrawingBufferSize(size);colorTarget.setSize(size.x,size.y);if(ambientTarget)ambientTarget.setSize(size.x,size.y);if(occTarget)occTarget.setSize(size.x,size.y);composite.uniforms.texel.value.set(1/size.x,1/size.y);composite.uniforms.texelVolume.value.set(1/Math.max(1,Math.ceil(size.x/2)),1/Math.max(1,Math.ceil(size.y/2)));}
  function renderSimple(){ambientePass.value=0;if(grade){renderer.setRenderTarget(colorTarget);renderer.render(scene,camera);grade.render(colorTarget.depthTexture,colorTarget.texture);}else{renderer.setRenderTarget(null);renderer.render(scene,camera);}}
  function render(carro,rivals,particles){ensureFullTargets();occMaterial.uniforms.radius.value=config.raioMetros;composite.uniforms.radius.value=config.raioMetros;occMaterial.uniforms.projectionScale.value=camera.projectionMatrix.elements[5];ambientePass.value=0;renderer.setRenderTarget(colorTarget);renderer.render(scene,camera);ambientePass.value=1;renderer.setRenderTarget(ambientTarget);renderer.render(scene,camera);ambientePass.value=0;quad.material=occMaterial;renderer.setRenderTarget(occTarget);renderer.render(quadScene,quadCamera);if(volume)volume.render(colorTarget.depthTexture,carro);quad.material=composite;renderer.setRenderTarget(motion?motion.cor:grade?grade.hdr:null);renderer.render(quadScene,quadCamera);if(motion)motion.render(colorTarget.depthTexture,carro,rivals,particles);else if(grade)grade.render(colorTarget.depthTexture);}
  return {marcarArvore,finalizarArvores,atualizarCarros,aplicar,resize,render,renderSimple,config,dados};
}
