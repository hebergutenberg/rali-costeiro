/* Etapa 5. Tudo passa pelo mesmo panorama equiretangular em RGB linear. */
function gerarCeuEtapa5(THREE, cinematica=false) {
  const width = 1024, height = 512;
  const pixels = new Float32Array(width * height * 4);
  const altitude = (cinematica?27:8) * Math.PI / 180, azimute = (cinematica?22:29) * Math.PI / 180;
  const sun = new THREE.Vector3(Math.sin(azimute)*Math.cos(altitude), Math.sin(altitude), -Math.cos(azimute)*Math.cos(altitude));
  const warm = cinematica?[1.0,.90,.78]:[1.0,0.67,0.40], zenith = cinematica?[.035,.30,.92]:[0.105,0.31,0.65];
  const smooth = (a,b,x) => {const t = Math.min(1,Math.max(0,(x-a)/(b-a))); return t*t*(3-2*t);};
  function grain(x,z) {
    const ix = Math.floor(x), iz = Math.floor(z);
    const u = smooth(0,1,x-ix), v = smooth(0,1,z-iz);
    function hash(a,b) {
      const h = Math.imul(a,374761393) ^ Math.imul(b,668265263);
      return ((Math.imul(h^(h>>>13),1274126177)>>>0)/4294967295);
    }
    const a = hash(ix,iz), b = hash(ix,iz+1);
    return (a+(hash(ix+1,iz)-a)*u)*(1-v)+(b+(hash(ix+1,iz+1)-b)*u)*v;
  }
  for (let y=0; y<height; y++) {
    const pitch = ((y+.5)/height-.5)*Math.PI;
    const dy = Math.sin(pitch), cp = Math.cos(pitch);
    for (let x=0; x<width; x++) {
      const yaw = ((x+.5)/width-.5)*Math.PI*2;
      const dx = Math.cos(yaw)*cp, dz = Math.sin(yaw)*cp;
      const toward = Math.max(0,dx*sun.x+dy*sun.y+dz*sun.z);
      const high = smooth(0,.7,dy);
      const ground = smooth(-.40,-.025,dy);
      const glow = Math.pow(toward,18)*Math.exp(-Math.abs(dy-.06)*3.2);
      const horizon = Math.exp(-Math.abs(dy)*4.5)*(.24+.85*glow);
      const disk = smooth(Math.cos(.015),Math.cos(.008),toward);
      const halo = .38*Math.exp(-(1-toward)*180);
      const cx = dx/(.34+Math.max(dy,0))*3.3;
      const cz = dz/(.34+Math.max(dy,0))*6.3;
      const warpX=(grain(cx*.31+2.4,cz*.28-1.1)-.5)*1.8;
      const warpZ=(grain(cx*.25-4.2,cz*.33+3.7)-.5)*2.4;
      const wx=cx+warpX,wz=cz+warpZ;
      const cumulus=grain(wx*.47,wz*.36)*.59+grain(wx*.91+3.8,wz*.69-2.7)*.29+grain(wx*1.85-1.2,wz*1.42+1.6)*.12;
      const coverage=smooth(-.15,.22,dy)*(1-.25*smooth(.70,.95,dy));
      const cloudBody=smooth(.42,.60,cumulus+(1-coverage)*.12)*coverage;
      const underside=(1-smooth(.06,.20,dy))*.34;
      const cloud = cinematica?Math.max(cloudBody,smooth(.51,.69,grain(wx*.34+1.7,wz*.28-2.1))*coverage*.86):cloudBody*.86;
      const sunSide=grain(wx*.47-.20,wz*.36+.30);
      const lit=cloud*smooth(.37,.66,sunSide)*(0.46+0.54*toward);
      const i = (y*width+x)*4;
      for (let c=0; c<3; c++) {
        const base = (cinematica?[.44,.68,.91]:[.47,.64,.83])[c]*(1-high)+zenith[c]*high;
        const sky = base*(1-.52*horizon)+warm[c]*horizon*.56;
        const cloudShade=cinematica?[.27,.35,.50][c]:[.43,.49,.58][c];
        const cloudLight=cinematica?[.92,.93,.98][c]:[.91,.91,.90][c];
        const haze = sky*(1-cloud*.82)+cloud*cloudShade*(1-underside*.45)+lit*cloudLight*(.38+.62*toward);
        pixels[i+c] = ([.26,.30,.36][c]*(1-ground)+haze*ground)+(disk*18+halo*.72)*warm[c];
      }
      pixels[i+3] = 1;
    }
  }
  return {width,height,pixels};
}

/* Radiance RGBE, com linhas RLE modernas ou pixels contíguos, orientação -Y +X. */
function lerHdrEtapa5(buffer) {
  const bytes = new Uint8Array(buffer);
  let pos = 0, format = false;
  function line() {
    let end = pos;
    while (end < bytes.length && bytes[end] !== 10 && end-pos < 2048) end++;
    if (end === bytes.length || bytes[end] !== 10) throw new Error('Cabeçalho HDR incompleto.');
    const result = String.fromCharCode(...bytes.subarray(pos,end)).trim();
    pos = end+1;
    return result;
  }
  if (!/^#\?(RADIANCE|RGBE)$/.test(line())) throw new Error('O arquivo precisa estar no formato Radiance RGBE.');
  for (let entry = line(); entry; entry = line()) if (entry === 'FORMAT=32-bit_rle_rgbe') format = true;
  const dimensions = /^-Y (\d+) \+X (\d+)$/.exec(line());
  if (!format || !dimensions) throw new Error('Use um HDR RGBE exportado com orientação -Y +X.');
  const [,h,w] = dimensions, height = Number(h), width = Number(w);
  if (width !== height*2 || width < 16 || width > 8192) throw new Error('O panorama HDR deve ter proporção 2:1, com até 8192 pixels de largura.');
  const pixels = new Float32Array(width*height*4), row = new Uint8Array(width*4);
  function byte() {
    if (pos >= bytes.length) throw new Error('O arquivo HDR está incompleto.');
    return bytes[pos++];
  }
  for (let y=height-1; y>=0; y--) {
    if (width>=8 && width<=32767 && bytes[pos]===2 && bytes[pos+1]===2 && bytes[pos+2]<128 && 256*bytes[pos+2]+bytes[pos+3]===width) {
      pos+=4;
      for (let c=0; c<4; c++) {
        for (let x=0; x<width;) {
          const token=byte(), count=token>128?token-128:token;
          if (count===0 || x+count>width) throw new Error('Linha RLE inválida no HDR.');
          if (token>128) {
            const value=byte();
            for (let j=0;j<count;j++) row[(x+j)*4+c]=value;
          } else {
            for (let j=0;j<count;j++) row[(x+j)*4+c]=byte();
          }
          x+=count;
        }
      }
    } else {
      for (let x=0; x<width*4; x++) row[x]=byte();
      for (let x=0; x<width; x++) {
        if (row[x*4]===1 && row[x*4+1]===1 && row[x*4+2]===1) throw new Error('Converta o HDR de RLE legado para Radiance RGBE moderno.');
      }
    }
    for (let x=0; x<width; x++) {
      const src=x*4, dst=(y*width+x)*4;
      const scale = row[src+3] ? Math.pow(2,row[src+3]-136) : 0;
      for (let c=0; c<3; c++) pixels[dst+c]=row[src+c]*scale;
      pixels[dst+3]=1;
    }
  }
  return {width,height,pixels};
}

function criarEtapa5(THREE, renderer, scene, etapa6 = false, camera = null, cinematica=false, clima=null) {
  const isMobileE5 = Boolean(window.RALI_MOBILE);
  const shadowResolution = isMobileE5 ? 512 : 1024;
  const shadow = new THREE.WebGLRenderTarget(shadowResolution,shadowResolution,{stencilBuffer:false});
  shadow.depthTexture = new THREE.DepthTexture(shadowResolution,shadowResolution,THREE.UnsignedIntType);
  const shadowCamera = new THREE.OrthographicCamera(-38,38,38,-38,.3,210);
  const farShadow = etapa6 ? new THREE.WebGLRenderTarget(1024,1024,{stencilBuffer:false}) : null;
  if (farShadow) farShadow.depthTexture = new THREE.DepthTexture(1024,1024,THREE.UnsignedIntType);
  const farCamera = etapa6 ? new THREE.OrthographicCamera(-150,150,150,-150,.3,400) : null;
  const farMatrix = new THREE.Matrix4();
  const shadowMaterial = new THREE.MeshDepthMaterial({side:THREE.DoubleSide});
  const shadowCutouts = new Map();
  const pendingShadowCutoutMaps = new Set();
  let rebuildShadowAfterCutoutsLoad=false;
  const light = new THREE.DirectionalLight(0xffffff);
  light.name = 'Sol do panorama HDR';
  scene.add(light);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const shadowMatrix = new THREE.Matrix4();
  const uniforms = {
    ceuE5:{value:null}, pmremE5:{value:null}, cubeSizeE5:{value:new THREE.Vector3()},
    solDirE5:{value:new THREE.Vector3()}, solCorE5:{value:light.color}, posCameraE5:{value:camera.position},
    matrizSombraE5:{value:shadowMatrix}, sombraE5:{value:shadow.depthTexture},
    sombraAtivaE5:{value:0}, sombraLongeE6:{value:farShadow?farShadow.depthTexture:shadow.depthTexture}, matrizLongeE6:{value:farMatrix}
  };
  let panorama, ambiente;
  function montarCeu({width,height,pixels}) {
    let peak=-1, peakIndex=0;
    for(let i=0; i<pixels.length; i+=4) {
      const l=.2126*pixels[i]+.7152*pixels[i+1]+.0722*pixels[i+2];
      if (l>peak) {peak=l;peakIndex=i;}
    }
    if (!(peak>0)) throw new Error('O panorama HDR não contém luz.');
    const x=(peakIndex/4)%width,y=Math.floor(peakIndex/4/width);
    const yaw=((x+.5)/width-.5)*Math.PI*2, pitch=((y+.5)/height-.5)*Math.PI;
    const direction=new THREE.Vector3(Math.cos(yaw)*Math.cos(pitch),Math.sin(pitch),Math.sin(yaw)*Math.cos(pitch));
    const maximum=Math.max(pixels[peakIndex],pixels[peakIndex+1],pixels[peakIndex+2]);
    // Preserve midtones in the coastal HDRI. Scaling the entire panorama by
    // its brightest sun pixel made the sky and its PMREM far too dim.
    const scale=1;
    const halfPixels = new Uint16Array(pixels.length);
    for(let i=0;i<pixels.length;i+=4){
      for(let c=0;c<3;c++) halfPixels[i+c]=THREE.DataUtils.toHalfFloat(Math.min(60000,pixels[i+c]*scale));
      halfPixels[i+3]=THREE.DataUtils.toHalfFloat(1);
    }
    const texture=new THREE.DataTexture(halfPixels,width,height,THREE.RGBAFormat,THREE.HalfFloatType);
    texture.mapping=THREE.EquirectangularReflectionMapping;
    texture.minFilter=THREE.LinearFilter;texture.magFilter=THREE.LinearFilter;
    texture.wrapS=THREE.RepeatWrapping;texture.needsUpdate=true;
    let target;
    try {target=pmrem.fromEquirectangular(texture);}
    catch(error){texture.dispose();throw error;}
    const previousSky=panorama,previousEnv=ambiente;
    panorama=texture;ambiente=target;
    scene.background=panorama;
    scene.environment=ambiente.texture;
    uniforms.ceuE5.value=panorama;uniforms.pmremE5.value=ambiente.texture;
    uniforms.cubeSizeE5.value.set(1/ambiente.width,1/ambiente.height,Math.log2(ambiente.height/4));
    uniforms.solDirE5.value.copy(direction);
    light.position.copy(direction).multiplyScalar(100);
    light.color.setRGB(pixels[peakIndex]/maximum,pixels[peakIndex+1]/maximum,pixels[peakIndex+2]/maximum);
    if (previousSky) previousSky.dispose();
    if (previousEnv) previousEnv.dispose();
  }
  function panoramaInicial(){
    if(cinematica&&etapas.etapa15&&etapas.etapa19&&typeof CUMULOS!=='undefined')return ceuDeVerao(CUMULOS,clima?.sky||null);
    const hdr=cinematica&&typeof HDR_CEU_RALI_1536!=='undefined'?HDR_CEU_RALI_1536:typeof HDR_CEU_KLOPPENHEIM_05_PURESKY_1K!=='undefined'?HDR_CEU_KLOPPENHEIM_05_PURESKY_1K:null;
    if(!cinematica||!hdr)return gerarCeuEtapa5(THREE,cinematica);
    const raw=atob(hdr),bytes=new Uint8Array(raw.length);
    for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
    const pano=lerHdrEtapa5(bytes.buffer);
    // No panorama de fábrica, iluminar a encosta a partir do mar.
    if(etapas.etapa15){
      const stride=pano.width*4,offset=Math.round(pano.width*3/16)*4;
      const row=new Float32Array(stride);
      for(let y=0;y<pano.height;y++){
        const line=pano.pixels.subarray(y*stride,(y+1)*stride);
        row.set(line);
        line.set(row.subarray(stride-offset));
        line.set(row.subarray(0,stride-offset),offset);
      }
    }
    return pano;
  }
  montarCeu(panoramaInicial());

  function aplicar(material) {
    if(material.userData.etapa5)return;
    material.userData.etapa5=true;
    const prior=material.onBeforeCompile, key=material.customProgramCacheKey();
    const hasNormals=!!material.userData.etapa2, hasRoughness=!!material.userData.etapa3;
    const foliage=material.userData.coastalFoliage===true;
    const coastalRock=material.userData.coastalRock===true;
    const rallyCar=material.userData.coastalRallyCar===true;
    const coastalRoad=material.userData.surfaceType===9;
    // MeshStandard/Physical já recebem o PMREM de scene.environment e incluem
    // cube_uv_reflection_fragment no shader base. Só materiais básicos precisam
    // declarar esse helper aqui para as amostras customizadas da etapa 5.
    const hasCubeUv=material.isMeshStandardMaterial||material.isMeshPhysicalMaterial;
    material.onBeforeCompile=shader=>{
      prior.call(material,shader);
      Object.assign(shader.uniforms,uniforms);
      shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 mundoE5;')
        .replace('#include <begin_vertex>','#include <begin_vertex>\nvec4 worldPositionE5=vec4(transformed,1.0);\n#ifdef USE_INSTANCING\nworldPositionE5=instanceMatrix*worldPositionE5;\n#endif\nmundoE5=(modelMatrix*worldPositionE5).xyz;');
      shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
        varying vec3 mundoE5;
        uniform sampler2D ceuE5,pmremE5,sombraE5,sombraLongeE6;
        uniform vec3 cubeSizeE5,solDirE5,solCorE5,posCameraE5;
        uniform mat4 matrizSombraE5,matrizLongeE6;
        uniform float sombraAtivaE5;
        ${hasCubeUv?'':`#define ENVMAP_TYPE_CUBE_UV
        #define CUBEUV_TEXEL_WIDTH cubeSizeE5.x
        #define CUBEUV_TEXEL_HEIGHT cubeSizeE5.y
        #define CUBEUV_MAX_MIP cubeSizeE5.z
        #include <cube_uv_reflection_fragment>`}
        ${isMobileE5?`
        float filtrarE6(sampler2D mapa, vec3 p) {
          vec2 t = vec2(1.35 / 512.);
          float lit = step(p.z - .0006, texture2D(mapa, p.xy + vec2(-t.x, -t.y)).r);
          lit += step(p.z - .0006, texture2D(mapa, p.xy + vec2( t.x, -t.y)).r);
          lit += step(p.z - .0006, texture2D(mapa, p.xy + vec2(-t.x,  t.y)).r);
          lit += step(p.z - .0006, texture2D(mapa, p.xy + vec2( t.x,  t.y)).r);
          return lit * 0.25;
        }`:`
        float filtrarE6(sampler2D mapa, vec3 p) {
          float bloqueio=0., quantos=0.;
          for(int i=0;i<12;i++) {
            float ang=float(i)*2.39996;
            vec2 offset=vec2(cos(ang),sin(ang))*sqrt((float(i)+.5)/12.)*4./1024.;
            float d=texture2D(mapa,p.xy+offset).r;
            if(d<p.z-.00035){bloqueio+=d;quantos+=1.;}
          }
          if(quantos<.5)return 1.;
          float separacao=max(0.,p.z-bloqueio/quantos);
          float raio=clamp(1.+separacao*190.,1.,9.);
          float lit=0.;
          for(int i=0;i<16;i++) {
            float ang=float(i)*2.39996;
            vec2 offset=vec2(cos(ang),sin(ang))*sqrt((float(i)+.5)/16.)*raio/1024.;
            lit+=step(p.z-.00035,texture2D(mapa,p.xy+offset).r);
          }
          return lit/16.;
        }`}
        float visibilidadeSolE5(vec3 geometricNormal) {
          if(sombraAtivaE5<0.5)return 1.;
          vec3 p=(matrizSombraE5*vec4(mundoE5+geometricNormal*.1,1.)).xyz*.5+.5;
          float edge=min(min(p.x,1.-p.x),min(p.y,1.-p.y));
          ${etapa6?`
          vec3 q=(matrizLongeE6*vec4(mundoE5+geometricNormal*.1,1.)).xyz*.5+.5;
          float distante=1.;
          if(q.z>0. && q.z<1. && all(greaterThan(q.xy,vec2(.01))) && all(lessThan(q.xy,vec2(.99))))distante=filtrarE6(sombraLongeE6,q);
          if(p.z<0. || p.z>1. || edge<.005)return distante;
          return mix(distante,filtrarE6(sombraE5,p),smoothstep(.025,.12,edge));`: 
          `if(p.z<0. || p.z>1. || edge<.002)return 1.; return mix(1.,filtrarE6(sombraE5,p),smoothstep(.006,.065,edge));`}
        }
      `).replace('reflectedLight.indirectDiffuse *= diffuseColor.rgb;',`reflectedLight.indirectDiffuse *= diffuseColor.rgb;
        vec3 geomE5=normalize(cross(dFdx(mundoE5),dFdy(mundoE5)));
        if(!gl_FrontFacing)geomE5=-geomE5;
        vec3 normalE5=${hasNormals?'nE2':'geomE5'};
        vec3 viewE5=normalize(posCameraE5-mundoE5);
        vec3 albedoE5=clamp(diffuseColor.rgb,0.,1.);
        ${foliage?(clima?.treeColors?'albedoE5=clamp(albedoE5*1.12,0.,1.);':'albedoE5=clamp(albedoE5*vec3(1.62,1.72,1.05)+vec3(.025,.045,.008),0.,1.);'):''}
        vec3 diffuseE5=textureCubeUV(pmremE5,normalize(normalE5+vec3(0.,.55,0.)),1.).rgb;
        vec3 ambienteE5=albedoE5*(${clima?.night?'vec3(.07,.10,.17)+min(diffuseE5,vec3(1.0))*.34':'vec3(.20,.25,.31)+min(diffuseE5,vec3(1.0))*.58'});
        ${foliage?(clima?.treeColors?'ambienteE5+=albedoE5*vec3(.32,.29,.27);':'ambienteE5+=albedoE5*vec3(.72,.82,.24);'):''}
        ${rallyCar?'ambienteE5+=albedoE5*vec3(.14,.13,.11);':''}
        float visSolE5=visibilidadeSolE5(geomE5);
        ${foliage?'visSolE5=max(visSolE5,.58);':''}
        ${coastalRock?'visSolE5=max(visSolE5,.28);':''}
        ${etapa6?`ambienteE5*=mix(${foliage?'vec3(.88,1.,.74)':'vec3(.55,.67,.94)'},vec3(1.),visSolE5);`:''}
        vec3 diretaE5=albedoE5*solCorE5*max(dot(normalE5,solDirE5),0.)*visSolE5*1.38;
        ${hasRoughness?`
        vec3 reflE5=reflect(-viewE5,normalE5);
        vec3 specE5=textureCubeUV(pmremE5,reflE5,roughE3).rgb;
        ambienteE5+=min(specE5,vec3(2.5))*strengthE3*${coastalRoad?'.42':rallyCar?'.08':'.42'};
        if(coatE3>0.) ambienteE5+=min(textureCubeUV(pmremE5,reflE5,.10).rgb,vec3(2.))*coatE3*(.15+.85*fresnelE3)*${rallyCar?'.15':'.6'};`:''}
        vec3 horizonteE5=vec3(-viewE5.x,.045,-viewE5.z);
        horizonteE5=normalize(horizonteE5+vec3(.0001,0.,0.));
        vec3 fogE5=min(texture2D(ceuE5,equirectUv(horizonteE5)).rgb,vec3(1.0));
        float fogMixE5=${cinematica?'min(.16,1.-exp(-max(distance(posCameraE5,mundoE5)-70.,0.)*.0010))':'min(.38,1.-exp(-max(distance(posCameraE5,mundoE5)-50.,0.)*.0023))'};
      `).replace('vec3 outgoingLight = reflectedLight.indirectDiffuse;',`vec3 outgoingLight = mix(ambienteE5+diretaE5,fogE5,fogMixE5);`);
    };
    material.customProgramCacheKey=()=>`${key}|etapa5-${hasNormals}-${hasRoughness}-${foliage}-${rallyCar}-${coastalRoad}`;
  }

  function atualizarSombra(alvo) {
    const background=scene.background;
    const previousOverride=scene.overrideMaterial,restored=[];
    function materialSombra(original) {
      if(original?.sombraVento)return original.sombraVento;
      if(!original || !(original.alphaTest>0) || !original.map)return shadowMaterial;
      const image=original.map.image;
      if(!image || !(image.naturalWidth||image.videoWidth||image.width)){
        pendingShadowCutoutMaps.add(original.map);
        rebuildShadowAfterCutoutsLoad=true;
      }
      let result=shadowCutouts.get(original.uuid);
      if(!result){result=new THREE.MeshDepthMaterial({map:original.map,alphaMap:original.alphaMap||null,alphaTest:original.alphaTest,side:original.side||THREE.DoubleSide});shadowCutouts.set(original.uuid,result);}
      return result;
    }
    scene.background=null;
    const hiddenGrass=[];
    scene.traverse(object=>{
      if(!object.isMesh || !object.material)return;
      if(isMobileE5 && object.visible && object.name && (object.name.startsWith('capim-em-bloco-') || object.name.startsWith('flores-'))){
        hiddenGrass.push(object);
        object.visible=false;
        return;
      }
      const previous=object.material;restored.push([object,previous]);
      object.material=Array.isArray(previous)?previous.map(materialSombra):materialSombra(previous);
    });
    scene.overrideMaterial=null;
    function renderMapa(camera, target, matrix, extent, distance) {
      camera.position.copy(alvo).addScaledVector(uniforms.solDirE5.value,distance);
      camera.up.set(0,1,0);
      if(Math.abs(uniforms.solDirE5.value.y)>.98)camera.up.set(0,0,1);
      camera.lookAt(alvo);camera.updateMatrixWorld(true);
      if(etapa6){
        const right=new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld,0);
        const up=new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld,1);
        const texel=2*extent/shadowResolution;
        for(const axis of [right,up]) {
          const v=camera.position.dot(axis);
          camera.position.addScaledVector(axis,Math.round(v/texel)*texel-v);
        }
        camera.updateMatrixWorld(true);
      }
      matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
      renderer.setRenderTarget(target);renderer.render(scene,camera);
    }
    try {
      renderMapa(shadowCamera,shadow,shadowMatrix,38,95);
      if(etapa6)renderMapa(farCamera,farShadow,farMatrix,150,180);
    } finally {
      renderer.setRenderTarget(null);
      for(const [object,material] of restored)object.material=material;
      for(const g of hiddenGrass)g.visible=true;
      scene.overrideMaterial=previousOverride;scene.background=background;
    }
    uniforms.sombraAtivaE5.value=1;
  }

  function precisaAtualizarSombra(){
    if(!rebuildShadowAfterCutoutsLoad)return false;
    for(const texture of pendingShadowCutoutMaps){const image=texture.image;if(!image || !(image.naturalWidth||image.videoWidth||image.width))return false;}
    rebuildShadowAfterCutoutsLoad=false;pendingShadowCutoutMaps.clear();return true;
  }

  return {aplicar, atualizarSombra, precisaAtualizarSombra, particulas:uniforms, carregarHdr:buffer=>montarCeu(lerHdrEtapa5(buffer))};
}



function ceuDeVerao(dados, skyPreset=null){
  const width=dados.largura,height=width/2,pixels=new Float32Array(width*height*4);
  const campo=atob(dados.dados);
  const sol=skyPreset?.sunAzimuth ?? 1.379;
  const altura=skyPreset?.sunHeight ?? .54;
  const zen=skyPreset?.zenith ?? [.013,.109,.58];
  const hor=skyPreset?.horizon ?? [.26,.45,.43];
  const cShade=skyPreset?.cloudShade ?? [.10,.191,.39];
  const cLight=skyPreset?.cloudLight ?? [1.78,1.49,1.18];
  const sCol=skyPreset?.sunColor ?? [1.0,.89,.69];
  const isNight=Boolean(skyPreset?.night);
  const hasStars=Boolean(skyPreset?.stars);
  const hasAurora=Boolean(skyPreset?.aurora);
  const cosSol=Math.cos(altura),sinSol=Math.sin(altura);
  const azimutes=new Float32Array(width);
  for(let x=0;x<width;x++)azimutes[x]=Math.cos(((x+.5)/width-.25)*2*Math.PI-sol);
  for(let y=0;y<height;y++){
    const h=((y+.5)/height-.5)*Math.PI;
    const v=Math.sin(h),l=Math.cos(h),linha=y-height/2;
    const horizonte=Math.exp(-Math.abs(v)*(isNight?5.2:6.8));
    const baixo=Math.max(0,Math.min(1,1+v*13));
    const r=(zen[0]+hor[0]*horizonte)*baixo+(isNight?.012:.041)*(1-baixo);
    const g=(zen[1]+hor[1]*horizonte)*baixo+(isNight?.018:.086)*(1-baixo);
    const b=(zen[2]+hor[2]*horizonte)*baixo+(isNight?.042:.106)*(1-baixo);
    for(let x=0;x<width;x++){
      const idx=(y*width+x)*4;
      const ang=Math.max(0,1-(azimutes[x]*l*cosSol+v*sinSol));
      const halo=isNight?(.015/(1+ang*20)):(.045/(1+ang*15)+.39/(1+ang*170)+20*Math.exp(-ang*36000));
      let alpha=0,luz=0;
      if(linha>=0 && linha<dados.linhas){
        const i=(x*dados.linhas+linha)*2;
        alpha=campo.charCodeAt(i)/255*Math.min(1,linha/16)*(isNight?.42:1);
        luz=campo.charCodeAt(i+1)/255*Math.min(1,linha/16)*(isNight?.18:1);
      }
      let pr=r*(1-alpha)+cShade[0]*alpha+cLight[0]*luz+halo*sCol[0];
      let pg=g*(1-alpha)+cShade[1]*alpha+cLight[1]*luz+halo*sCol[1];
      let pb=b*(1-alpha)+cShade[2]*alpha+cLight[2]*luz+halo*sCol[2];
      if(hasAurora && v>0.10 && v<0.62){
        const lon=(x/width)*Math.PI*2;
        const band1=Math.sin(lon*3.0+Math.sin(lon*2.0+v*4.0)*0.9);
        const band2=Math.sin(lon*5.0-v*3.2+1.7);
        const vert=Math.sin((v-0.10)/0.52*Math.PI);
        const curtain=Math.max(0,band1*0.6+band2*0.4)*vert*(1-alpha*0.7);
        const ribbon=Math.pow(curtain,1.8)*1.15;
        pr+=ribbon*0.10;
        pg+=ribbon*1.28;
        pb+=ribbon*(0.65+0.65*v);
      }
      if(hasStars && v>0.06){
        const sh=Math.sin(x*12.9898+y*78.233)*43758.5453;
        const st=sh-Math.floor(sh);
        if(st>0.9965){
          const bright=(0.6+0.9*((st-0.9965)/0.0035))*(1-alpha*0.85);
          pr+=bright*0.92;pg+=bright*0.95;pb+=bright*1.05;
        }
      }
      pixels[idx]=pr;
      pixels[idx+1]=pg;
      pixels[idx+2]=pb;
      pixels[idx+3]=1;
    }
  }
  return {width,height,pixels};
}
