/* Etapa 8: aproximação de dispersão em neve, em espaço de mundo. */
function aplicarEtapa8(material, camera, terreno) {
  if (!material || material.userData.etapa8) return;
  material.userData.etapa8 = true;
  const anterior = material.onBeforeCompile;
  const chave = material.customProgramCacheKey();
  const temSol = Boolean(material.userData.etapa5);
  const temOclusao = Boolean(material.userData.etapa4);
  material.onBeforeCompile = shader => {
    anterior.call(material, shader);
    shader.uniforms.cameraEtapa8 = {value: camera.position};
    shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>
      attribute float neveTipoE8;
      attribute vec2 neveEstradaE8;
      varying float tipoE8;
      varying vec2 estradaE8;
      varying vec3 mundoE8;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        tipoE8=neveTipoE8;
        estradaE8=neveEstradaE8;
        mundoE8=(modelMatrix*vec4(position,1.)).xyz;`);
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>
      uniform vec3 cameraEtapa8;
      varying float tipoE8;
      varying vec2 estradaE8;
      varying vec3 mundoE8;
      float cristalE8(vec3 p) { return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453); }`)
      .replace('#include <envmap_fragment>', `#include <envmap_fragment>
        float neveE8=${terreno?'1.-step(.25,abs(tipoE8-1.))':'1.'};
        ${temOclusao?'neveE8*=1.-step(.5,ambientPassE4);':''}
        if(neveE8>0.5) {
          vec3 nE8=normalize(cross(dFdx(mundoE8),dFdy(mundoE8)));
          vec3 viewE8=normalize(cameraEtapa8-mundoE8);
          vec3 solE8=${temSol?'solDirE5':'normalize(vec3(.48,.14,-.87))'};
          float visE8=${temSol?'visSolE5':'1.'};
          float finaE8=${terreno?'mix(.38,1.,step(.5,estradaE8.x))':'.42'};
          float monticuloE8=${terreno?'mix(.35,1.,smoothstep(7.,23.,abs(estradaE8.y)))':'.5'};
          float contraE8=pow(max(dot(viewE8,solE8),0.),3.);
          float bordaE8=pow(1.-abs(dot(nE8,viewE8)),2.);
          float bordaSombraE8=clamp(fwidth(visE8)*2.5,0.,1.);
          float passagemE8=(1.-visE8)*(.045+.09*bordaSombraE8);
          float translucidezE8=finaE8*(.05+monticuloE8*.12)*contraE8*(.35+.65*bordaE8);
          outgoingLight+=neveE8*(vec3(.95,.60,.30)*(passagemE8+translucidezE8));
          outgoingLight+=neveE8*(1.-visE8)*vec3(.010,.027,.060)*finaE8;
          float pertoE8=1.-smoothstep(6.,25.,distance(cameraEtapa8,mundoE8));
          vec3 celulaE8=floor(mundoE8*15.);
          float brilhoE8=step(.995,cristalE8(celulaE8))*pow(max(dot(reflect(-solE8,nE8),viewE8),0.),10.);
          outgoingLight+=vec3(.15,.18,.20)*brilhoE8*pertoE8*visE8;
        }`);
  };
  material.customProgramCacheKey = () => `${chave}|etapa8-${terreno}-${temSol}-${temOclusao}`;
  material.needsUpdate = true;
}
