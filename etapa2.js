/* Etapa 2: memória de passagens e relevo fino calculado por fragmento. */
function criarEtapa2(THREE, comCeu=false) {
  const width=1024, height=1024, lateral=128, data=new Uint8Array(width*height);
  const texture=new THREE.DataTexture(data,width,height,THREE.RedFormat,THREE.UnsignedByteType);
  texture.minFilter=THREE.LinearFilter;texture.magFilter=THREE.LinearFilter;texture.generateMipmaps=false;texture.unpackAlignment=1;texture.needsUpdate=true;
  let dirty=false;
  function stamp(s,side){const row=Math.floor(s);if(row<0||row>=8192)return;const block=Math.floor(row/1024),y=row%1024;for(const wheel of [-1.2,1.2]){const center=Math.round((side+wheel+16)*4);for(let x=center-2;x<=center+2;x++){if(x<0||x>=lateral)continue;const weight=Math.max(0,1-Math.abs(x-center)/2.5),index=y*width+block*lateral+x,value=Math.round(weight*255);if(value>data[index]){data[index]=value;dirty=true;}}}}
  function record(fromS,fromSide,toS,toSide){const steps=Math.max(1,Math.ceil(Math.abs(toS-fromS)*2),Math.ceil(Math.abs(toSide-fromSide)*4));for(let i=0;i<=steps;i++){let t=i/steps;stamp(fromS+(toS-fromS)*t,fromSide+(toSide-fromSide)*t);}}
  function flush(){if(dirty){texture.needsUpdate=true;dirty=false;}}
  function reset(){data.fill(0);texture.needsUpdate=true;dirty=false;}
  function apply(material,kind){if(!material||material.userData.etapa2)return;material.userData.etapa2=true;
    material.onBeforeCompile=shader=>{
      shader.uniforms.rastroEtapa2={value:texture};shader.uniforms.tipoEtapa2={value:kind};
      shader.vertexShader=shader.vertexShader.replace('#include <common>',`#include <common>\nattribute vec2 roadCoordEtapa2;\nvarying vec2 vRoadEtapa2;\nvarying vec3 vWorldEtapa2;\nvarying vec3 vLocalEtapa2;`)
        .replace('#include <begin_vertex>',`#include <begin_vertex>\nvRoadEtapa2=roadCoordEtapa2;\nvWorldEtapa2=(modelMatrix*vec4(position,1.0)).xyz;\nvLocalEtapa2=position;`);
      shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
        uniform sampler2D rastroEtapa2;
        uniform float tipoEtapa2;
        varying vec2 vRoadEtapa2;
        varying vec3 vWorldEtapa2;
        varying vec3 vLocalEtapa2;
        float hashE2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
        float noiseE2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(hashE2(i),hashE2(i+vec2(1.,0.)),f.x),mix(hashE2(i+vec2(0.,1.)),hashE2(i+vec2(1.,1.)),f.x),f.y);}
        float trackE2(float s,float l){if(s<0.0||s>=8192.0||abs(l)>15.8)return 0.0;float block=floor(s/1024.0);float row=mod(s,1024.0);vec2 uv=vec2((block*128.0+(l+16.0)*4.0+0.5)/1024.0,(row+0.5)/1024.0);return texture2D(rastroEtapa2,uv).r;}
      `).replace('#include <color_fragment>',`#include <color_fragment>
        vec3 dxE2=dFdx(vWorldEtapa2),dyE2=dFdy(vWorldEtapa2);
        vec3 nE2=normalize(cross(dxE2,dyE2));
        if(!gl_FrontFacing)nE2=-nE2;
        vec3 coordE2=tipoEtapa2>0.5?vLocalEtapa2:vWorldEtapa2;
        vec2 sampleE2=abs(nE2.y)>0.55?coordE2.xz:(abs(nE2.x)>abs(nE2.z)?coordE2.zy:coordE2.xy);
        float grainE2=noiseE2(sampleE2*9.0);
        float crustE2=noiseE2(sampleE2*2.7);
        float hE2=(grainE2-0.5)*0.018+(crustE2-0.5)*0.035;
        float treadE2=0.0;
        if(tipoEtapa2<0.5 && vRoadEtapa2.x>0.5){
          float sE2=vRoadEtapa2.x-1.0,lE2=vRoadEtapa2.y;
          float middleE2=trackE2(sE2,lE2),nearE2=max(trackE2(sE2,lE2-0.38),trackE2(sE2,lE2+0.38));
          float rimE2=max(nearE2-middleE2,0.0);
          treadE2=middleE2*(0.5+0.5*cos(sE2*18.0+lE2*6.0));
          hE2+=-0.10*middleE2+0.045*rimE2+0.035*treadE2;
          diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(0.68,0.69,0.64),middleE2*0.52);
        }
        float detE2=dot(dxE2,cross(dyE2,nE2));
        float fadeE2=1.0-smoothstep(12.0,90.0,distance(cameraPosition,vWorldEtapa2));
        if(abs(detE2)>0.000001){vec3 gradE2=(cross(dyE2,nE2)*dFdx(hE2)+cross(nE2,dxE2)*dFdy(hE2))/detE2;nE2=normalize(nE2-gradE2*fadeE2);}
        vec3 sunE2=normalize(vec3(-0.85,0.34,0.40));
        float lightE2=0.60+0.40*max(dot(nE2,sunE2),0.0);
        ${comCeu?'':'diffuseColor.rgb*=lightE2;'}
      `);
    };
    material.customProgramCacheKey=()=>`etapa2-${kind}`;material.needsUpdate=true;
  }
  return {record,flush,reset,apply,data};
}
