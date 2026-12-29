/* Etapa 3: rugosidade procedural e cubemap local de ambiente. */
function criarEtapa3(THREE, comCeu=false, neveSuja=null, neveSujaRough=null, costeiro=false, asfaltoRough=null) {
  const faces=[];
  if(!comCeu)for(let face=0;face<6;face++){
    const canvas=document.createElement('canvas');canvas.width=128;canvas.height=128;
    const ctx=canvas.getContext('2d');
    const sky=ctx.createLinearGradient(0,0,0,128);
    sky.addColorStop(0,face===3?'#d9e6de':'#81aebe');sky.addColorStop(.53,'#d0e6e9');sky.addColorStop(1,'#edf2e6');
    ctx.fillStyle=sky;ctx.fillRect(0,0,128,128);
    ctx.fillStyle='#abc9c8';ctx.beginPath();ctx.moveTo(0,100);ctx.lineTo(22,70);ctx.lineTo(40,91);ctx.lineTo(72,63);ctx.lineTo(103,93);ctx.lineTo(128,72);ctx.lineTo(128,128);ctx.lineTo(0,128);ctx.fill();
    if(face===0||face===4){ctx.fillStyle='#fff9dc';ctx.beginPath();ctx.arc(92,27,10,0,Math.PI*2);ctx.fill();}
    faces.push(canvas);
  }
  const environment=comCeu?null:new THREE.CubeTexture(faces);if(environment){environment.encoding=THREE.sRGBEncoding;environment.minFilter=THREE.LinearFilter;environment.magFilter=THREE.LinearFilter;environment.generateMipmaps=false;environment.needsUpdate=true;}
  function apply(material,kind){if(!material||material.userData.etapa3)return;material.userData.etapa3=true;const previous=material.onBeforeCompile,oldKey=material.customProgramCacheKey(),hasE2=!!material.userData.etapa2;
    material.onBeforeCompile=shader=>{
      if(previous)previous(shader);
      shader.uniforms.ambienteEtapa3={value:environment};shader.uniforms.tipoEtapa3={value:kind};shader.uniforms.neveSujaEtapa3={value:neveSuja};shader.uniforms.neveSujaRoughEtapa3={value:neveSujaRough};shader.uniforms.asfaltoRoughEtapa3={value:asfaltoRough};
      shader.vertexShader=shader.vertexShader.replace('#include <common>',`#include <common>\nattribute float surfaceEtapa3;\nvarying float vSurfaceEtapa3;\nvarying vec3 vWorldEtapa3;\nvarying vec3 vLocalEtapa3;`)
        .replace('#include <begin_vertex>',`#include <begin_vertex>\nvSurfaceEtapa3=surfaceEtapa3;\nvec4 worldPosEtapa3=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nworldPosEtapa3=instanceMatrix*worldPosEtapa3;\n#endif\nvWorldEtapa3=(modelMatrix*worldPosEtapa3).xyz;\nvLocalEtapa3=position;`);
      shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
        uniform samplerCube ambienteEtapa3;
        uniform sampler2D neveSujaEtapa3;
        uniform sampler2D neveSujaRoughEtapa3;
        uniform sampler2D asfaltoRoughEtapa3;
        uniform float tipoEtapa3;
        varying float vSurfaceEtapa3;
        varying vec3 vWorldEtapa3;
        varying vec3 vLocalEtapa3;
        float hashE3(vec2 p){return fract(sin(dot(p,vec2(37.7,219.3)))*43758.5453);}
        float noiseE3(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hashE3(i),hashE3(i+vec2(1.,0.)),f.x),mix(hashE3(i+vec2(0.,1.)),hashE3(i+vec2(1.,1.)),f.x),f.y);}
        vec3 ambienteE3(vec3 dir){return pow(textureCube(ambienteEtapa3,normalize(dir)).rgb,vec3(2.2));}
      `).replace('#include <aomap_fragment>',`#include <aomap_fragment>
        float surfaceE3=tipoEtapa3<0.5?vSurfaceEtapa3:tipoEtapa3;
        ${hasE2?'vec3 normalE3=nE2;':'vec3 normalE3=normalize(cross(dFdx(vWorldEtapa3),dFdy(vWorldEtapa3)));'}
        vec3 cE3=surfaceE3>3.5&&surfaceE3<6.5?vLocalEtapa3:vWorldEtapa3;
        vec2 uvE3=abs(normalE3.y)>0.55?cE3.xz:(abs(normalE3.x)>abs(normalE3.z)?cE3.zy:cE3.xy);
        ${hasE2&&neveSuja?`if(surfaceE3<1.5){float trilhaE3=clamp(trackE2(vRoadEtapa2.x-1.0,vRoadEtapa2.y),0.0,1.0);vec2 uvNeveE3=cE3.xz*0.5;vec3 neveSujaCorE3=texture2D(neveSujaEtapa3,uvNeveE3).rgb;float neveSujaRugE3=texture2D(neveSujaRoughEtapa3,uvNeveE3).r;float misturaSujaE3=trilhaE3*0.82;diffuseColor.rgb=mix(diffuseColor.rgb,neveSujaCorE3,misturaSujaE3);roughnessFactor=mix(roughnessFactor,neveSujaRugE3,misturaSujaE3);}`:''}
        float variationE3=noiseE3(uvE3*1.7), fineE3=noiseE3(uvE3*8.0);
        float roughE3=0.93; float coatE3=0.0;
        if(${costeiro?'true':'false'} && surfaceE3>8.5){float puddleE3=smoothstep(.48,.72,noiseE3(uvE3*2.4+vec2(noiseE3(uvE3*.7),noiseE3(uvE3*.9))));float mapaAsfaltoE3=texture2D(asfaltoRoughEtapa3,uvE3/4.2).r;roughE3=clamp(mix(.68,.46,puddleE3)*(0.78+mapaAsfaltoE3*.25)+(variationE3-.5)*.035,.38,.82);coatE3=mix(.035,.12,puddleE3);diffuseColor.rgb*=mix(.91,1.03,puddleE3);}
        else if(surfaceE3>1.5 && surfaceE3<2.5){roughE3=${costeiro?'mix(0.34,0.48,variationE3)':'mix(0.10,0.14,variationE3)'};roughE3+=0.03*smoothstep(0.72,0.90,fineE3);${costeiro?'diffuseColor.rgb*=.88;':''}}
        else if(surfaceE3>2.5 && surfaceE3<3.5){roughE3=mix(0.78,0.92,variationE3);}
        else if(surfaceE3>3.5 && surfaceE3<4.5){roughE3=mix(0.26,0.38,variationE3);coatE3=0.25;float iceE3=smoothstep(0.70,0.80,noiseE3(uvE3*3.0));roughE3=mix(roughE3,0.16,iceE3);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(0.65,0.81,0.84),iceE3*0.45);}
        else if(surfaceE3>4.5 && surfaceE3<5.5){roughE3=0.07;}
        else if(surfaceE3>5.5 && surfaceE3<6.5){roughE3=0.95;}
        else if(surfaceE3>6.5){roughE3=0.92;${costeiro?'float soilE3=noiseE3(uvE3*2.1);diffuseColor.rgb*=mix(.76,1.10,soilE3);':''}}
        else {roughE3=clamp(0.93+(variationE3-0.5)*0.07,0.86,0.98);}
        ${hasE2?'if(surfaceE3<1.5 && vRoadEtapa2.x>0.5){float compressedE3=trackE2(vRoadEtapa2.x-1.0,vRoadEtapa2.y);roughE3=mix(roughE3,0.62,compressedE3);roughE3+=compressedE3*(variationE3-0.5)*0.07;}':''}
        vec3 viewE3=normalize(cameraPosition-vWorldEtapa3);
        vec3 reflectionE3=reflect(-viewE3,normalE3);
        vec3 tangentE3=normalize(cross(normalE3,abs(normalE3.y)<0.95?vec3(0.,1.,0.):vec3(1.,0.,0.)));
        float fresnelE3=0.20+0.80*pow(1.0-max(dot(normalE3,viewE3),0.0),5.0);
        float strengthE3=(1.0-roughE3)*(1.0-roughE3)*(0.28+0.72*fresnelE3);
        ${costeiro?'if(surfaceE3>1.5 && surfaceE3<2.5)strengthE3*=.48;if(surfaceE3>8.5)strengthE3*=.72;':''}
        if(surfaceE3<1.5)strengthE3*=0.12;
        ${comCeu?'':`
        vec3 sharpE3=ambienteE3(reflectionE3);
        float spreadE3=roughE3*0.65;
        vec3 broadE3=(sharpE3+ambienteE3(reflectionE3+tangentE3*spreadE3)+ambienteE3(reflectionE3-tangentE3*spreadE3))/3.0;
        diffuseColor.rgb=mix(diffuseColor.rgb,broadE3,clamp(strengthE3,0.0,0.85));
        diffuseColor.rgb=mix(diffuseColor.rgb,sharpE3,coatE3*(0.15+0.85*fresnelE3));
        `}
      `);
    };
    material.customProgramCacheKey=()=>`${oldKey}|etapa3-${kind}-${hasE2}`;material.needsUpdate=true;
  }
  return {apply,environment};
}
