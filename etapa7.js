// Mesmo campo em metros para o brilho do pavimento e a emissão de gotas.
function chuvaCosteiraGLSL(){
  return `
    float hashChuva(vec2 p){
      vec3 a=fract(p.xyx*vec3(.1031,.1030,.0973));
      a+=dot(a,a.yzx+33.33);
      return fract((a.x+a.y)*a.z);
    }
    float chuva(vec2 p){
      vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
      return mix(mix(hashChuva(i),hashChuva(i+vec2(1,0)),f.x),
                 mix(hashChuva(i+vec2(0,1)),hashChuva(i+1.),f.x),f.y);
    }
    vec3 filmeDeAgua(vec2 estrada){
      vec2 pChuva=estrada*vec2(.38,.72);
      float agua=.55*chuva(pChuva*.51)+.29*chuva(pChuva*1.8)+.16*chuva(pChuva*6.);
      float poco=smoothstep(.32,.59,agua+.08*smoothstep(4.,6.8,abs(estrada.y)));
      
      float seco=smoothstep(.39,.65,chuva(vec2(estrada.x*.049,2.7)+vec2(.021*estrada.y,0.)));
      float trilha=abs(abs(estrada.y)-2.8);
      float umidade=${etapas.etapa16?'1.-smoothstep(.34,.68,seco+.25*(1.-agua)+.12*(1.-smoothstep(.15,.45,trilha)))':'1.'};
      return vec3(poco,umidade,agua);
    }`;
}

function criarEtapa7(THREE, renderer, scene, camera, nivel, costeiro=false, pistaMolhada=false) {
  const isMobileE7 = Boolean(window.RALI_MOBILE);
  const target = new THREE.WebGLRenderTarget(1, 1, {type: isMobileE7 ? THREE.UnsignedByteType : THREE.HalfFloatType, depthBuffer: true});
  const espelho = new THREE.PerspectiveCamera();
  let alturaReflexo=nivel;
  const plano = new THREE.Plane(new THREE.Vector3(0, 1, 0), -alturaReflexo - 0.02);
  const active = {value: 0};
  const resolution = {value: new THREE.Vector2(1, 1)};
  const cameraPos = {value: camera.position};
  const matrizReflexo = {value: new THREE.Matrix4()};
  const matrizBias = new THREE.Matrix4().set(
    .5,0,0,.5,
    0,.5,0,.5,
    0,0,.5,.5,
    0,0,0,1
  );
  const tex = {value: target.texture};
  const surfaceMaterials=new Set();
  const ruidoChuva=chuvaCosteiraGLSL();
  function aplicar(material, terreno, agua=false) {
    surfaceMaterials.add(material);
    const previous = material.onBeforeCompile;
    const key = material.customProgramCacheKey();
    const normalDetalhada = Boolean(material.userData.etapa2);
    material.onBeforeCompile = shader => {
      previous.call(material, shader);
      Object.assign(shader.uniforms, {reflexoE7:tex, resolucaoE7:resolution, ativaE7:active, cameraE7:cameraPos, matrizReflexoE7:matrizReflexo});
      shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>
        attribute float geloE7; attribute vec2 estradaE7; uniform mat4 matrizReflexoE7;
        varying float vGeloE7; varying vec2 vEstradaE7; varying vec3 mundoE7; varying vec4 coordReflexoE7;`)
        .replace('#include <project_vertex>', `vGeloE7=geloE7; vEstradaE7=estradaE7; mundoE7=(modelMatrix*vec4(transformed,1.)).xyz;
          coordReflexoE7=matrizReflexoE7*vec4(mundoE7,1.);
          #include <project_vertex>`);
      shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>
        ${costeiro?ruidoChuva:''}
        uniform sampler2D reflexoE7; uniform vec2 resolucaoE7; uniform float ativaE7;
        uniform vec3 cameraE7; varying float vGeloE7; varying vec2 vEstradaE7; varying vec3 mundoE7; varying vec4 coordReflexoE7;`)
        .replace('#include <output_fragment>', `
          float maskE7=${costeiro?(agua?'step(1.5,vGeloE7)*step(vGeloE7,2.5)*step(44.,vEstradaE7.y)':'step(8.5,vGeloE7)*step(abs(vEstradaE7.y),7.15)'):terreno?'step(1.5,vGeloE7)*step(vGeloE7,2.5)*step(760.,vEstradaE7.x-1.)*step(vEstradaE7.x-1.,1050.)*step(7.05,abs(vEstradaE7.y))':'1.'};
          if(ativaE7>0.5 && maskE7>0.5) {
            vec3 dE7=normalize(cameraE7-mundoE7);
            float fresnelE7=pow(1.-clamp(abs(dE7.y),0.,1.),3.);
            vec2 uvE7=coordReflexoE7.xy/max(coordReflexoE7.w,0.0001);
            float margemE7=min(min(uvE7.x,uvE7.y),min(1.-uvE7.x,1.-uvE7.y));
            float validoE7=smoothstep(0.,.045,margemE7)*step(0.,coordReflexoE7.z)*step(coordReflexoE7.z,coordReflexoE7.w);
            vec3 normalGeloE7=${normalDetalhada?'nE2':'normalize(cross(dFdx(mundoE7),dFdy(mundoE7)))'};
            vec2 waveE7=normalGeloE7.xz*.004;
            ${agua?`
            vec2 marUV=mundoE7.xz*vec2(.13,.72);
            float mare=chuva(marUV)+.4*chuva(marUV*2.4)-.7;
            waveE7+=vec2(.006,.043)*mare;
            `:''}
            vec2 vE7=vec2(0.,2.6/resolucaoE7.y);
            ${pistaMolhada?`
            vec2 pChuva=vEstradaE7*vec2(.38,.72);
            float longe=1.-smoothstep(18.,85.,distance(mundoE7,cameraE7));
            vec3 filme=filmeDeAgua(vEstradaE7);
            float umidade=filme.y;
            float poco=filme.x*umidade;
            vec2 tremor=vec2(chuva(pChuva*vec2(12.,4.)),chuva(pChuva*vec2(18.,6.)+41.))-.5;
            waveE7=longe*tremor*vec2(.004,.014)*mix(1.,.42,poco);
            vE7.y=mix(2.3,.55,poco)/resolucaoE7.y;
            `:''}
            vec2 sampleE7=clamp(uvE7+waveE7,vec2(.002),vec2(.998));
            vec3 mirrorE7=(texture2D(reflexoE7,sampleE7).rgb*2.+texture2D(reflexoE7,clamp(sampleE7+vE7,vec2(.002),vec2(.998))).rgb+texture2D(reflexoE7,clamp(sampleE7-vE7,vec2(.002),vec2(.998))).rgb)*.25;
            ${pistaMolhada?`
            // Emprega a cor do agregado e limita o pico especular do sol no betume.
            vec3 baseChuva=outgoingLight/(1.+3.6*outgoingLight);
            baseChuva=mix(baseChuva,diffuseColor.rgb*vec3(.44,.51,.61),.38);
            float brilho=max(max(mirrorE7.r,mirrorE7.g),mirrorE7.b);
            mirrorE7/=1.+.48*brilho;
            float peso=(.14+.52*poco)*(.58+.42*fresnelE7)*longe*validoE7;
            baseChuva+=vec3(.018,.025,.038)*(1.+tremor.x*.6);
            peso*=.07+.93*umidade;
            baseChuva=mix(vec3(.19,.175,.145)*(.82+.35*filme.z+.13*tremor.y),baseChuva,.42+.58*umidade);
            outgoingLight=mix(baseChuva*(1.-.22*poco),mirrorE7,peso);
            `:agua?`
            vec3 oceano=mix(vec3(.013,.34,.36),vec3(.008,.145,.29),smoothstep(45.,200.,vEstradaE7.y));
            oceano*=1.+mare*.48;
            outgoingLight=mix(oceano,mirrorE7,(.12+.23*fresnelE7)*validoE7);
            outgoingLight+=vec3(.46,.65,.71)*smoothstep(.47,.65,mare);
            `:`outgoingLight=mix(outgoingLight,mirrorE7,(.035+.65*fresnelE7)*maskE7*validoE7);`}
          }
          #include <output_fragment>`);
    };
    material.customProgramCacheKey=()=>key+'|etapa7-'+terreno+'-'+pistaMolhada;
    material.needsUpdate=true;
  }
  const _size=new THREE.Vector2(),_forward=new THREE.Vector3();
  let qualityScale=costeiro?0.6:1,skipFrames=costeiro&&!pistaMolhada?2:1,enabled=true;
  let cachedHidden=null,cachedChildCount=-1,cachedMaterialCount=-1;
  function invalidateCache(){cachedHidden=null;cachedChildCount=-1;cachedMaterialCount=-1;}
  function setQuality(opts={}){
    if(typeof opts.scale==='number')qualityScale=Math.max(0.25,Math.min(1,opts.scale));
    if(typeof opts.skipFrames==='number')skipFrames=Math.max(1,Math.floor(opts.skipFrames));
    if(typeof opts.enabled==='boolean')enabled=opts.enabled;
    resize();
    if(!enabled)active.value=0;
  }
  function resize() {
    renderer.getDrawingBufferSize(_size);
    target.setSize(Math.max(1,Math.ceil(_size.x*qualityScale)),Math.max(1,Math.ceil(_size.y*qualityScale)));
    resolution.value.set(target.width,target.height);
  }
  let renderCount=0;
  function render(s) {
    if(!enabled){active.value=0;return;}
    if(skipFrames>1&&(++renderCount%skipFrames!==1))return;
    active.value = 0;
    if (!costeiro && (s<650 || s>1160 || camera.position.y<=nivel+.05)) return;
    espelho.copy(camera);
    const n=plano.normal;
    espelho.position.copy(camera.position).addScaledVector(n,-2*(plano.distanceToPoint(camera.position)+.02));
    camera.getWorldDirection(_forward).reflect(n);
    espelho.up.set(0,1,0).applyQuaternion(camera.quaternion).reflect(n).negate();
    espelho.lookAt(_forward.add(espelho.position));espelho.updateMatrixWorld(true);
    matrizReflexo.value.multiplyMatrices(espelho.projectionMatrix,espelho.matrixWorldInverse).premultiply(matrizBias);
    const oldPlanes=renderer.clippingPlanes,oldLocal=renderer.localClippingEnabled;
    renderer.clippingPlanes=[plano];renderer.localClippingEnabled=true;
    if(surfaceMaterials.size && (!cachedHidden || cachedChildCount!==scene.children.length || cachedMaterialCount!==surfaceMaterials.size)){
      cachedHidden=[];
      scene.traverse(o=>{
        if(!o.isMesh)return;
        const materials=Array.isArray(o.material)?o.material:[o.material];
        if(materials.some(material=>surfaceMaterials.has(material)) ||
           (pistaMolhada && (o.name.startsWith('linha-amarela-') || o.name.startsWith('faixa-lateral-') || o.name==='sombra-de-contato-do-carro' || o.name==='mar-costeiro-azul' || (isMobileE7 && (o.name.startsWith('capim-em-bloco-') || o.name.startsWith('flores-')))))){
          cachedHidden.push(o);
        }
      });
      cachedChildCount=scene.children.length;
      cachedMaterialCount=surfaceMaterials.size;
    }
    const prevVis=[];
    if(cachedHidden){
      for(let k=0;k<cachedHidden.length;k++){
        const o=cachedHidden[k];
        prevVis[k]=o.visible;
        o.visible=false;
      }
    }
    try {renderer.setRenderTarget(target);renderer.render(scene,espelho);}
    finally {
      renderer.setRenderTarget(null);
      if(cachedHidden){
        for(let k=0;k<cachedHidden.length;k++)cachedHidden[k].visible=prevVis[k];
      }
      renderer.clippingPlanes=oldPlanes;renderer.localClippingEnabled=oldLocal;
    }
    active.value=1;
  }
  function setLevel(y){alturaReflexo=y;plano.constant=-alturaReflexo-.02;}
  function alinhar(a,b,lateral){
    plano.setFromCoplanarPoints(a,b,lateral);
    if(plano.normal.y<0)plano.negate();
    plano.constant-=.02;
  }
  return {aplicar,resize,render,setLevel,alinhar,setQuality,invalidateCache};
}

