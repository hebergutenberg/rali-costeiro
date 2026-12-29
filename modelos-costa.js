/* Copas costeiras originais: galhos cônicos e folhas recortadas, todos instanciados. */
function criarLotesArvoresCosteiras(THREE,scene,recursos){
  const chunkSize=140,capacity=190,axis=new THREE.Vector3(0,1,0),q=new THREE.Quaternion(),scale=new THREE.Vector3(),position=new THREE.Vector3(),matrix=new THREE.Matrix4(),chunks=new Map();
  function leafTexture(){const canvas=document.createElement('canvas');canvas.width=128;canvas.height=128;const ctx=canvas.getContext('2d');ctx.clearRect(0,0,128,128);const grad=ctx.createLinearGradient(26,112,101,15);grad.addColorStop(0,'#426c37');grad.addColorStop(.48,'#82ae4d');grad.addColorStop(1,'#cee58a');ctx.fillStyle=grad;ctx.beginPath();ctx.moveTo(64,4);ctx.bezierCurveTo(84,28,111,73,64,124);ctx.bezierCurveTo(17,73,44,28,64,4);ctx.fill();ctx.strokeStyle='#527742';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(64,118);ctx.lineTo(64,13);ctx.stroke();for(let i=0;i<5;i++){const y=35+i*13;ctx.beginPath();ctx.moveTo(64,y);ctx.lineTo(48-i*2,y-9);ctx.moveTo(64,y+5);ctx.lineTo(80+i*2,y-5);ctx.stroke();}const texture=new THREE.CanvasTexture(canvas);texture.encoding=THREE.sRGBEncoding;texture.anisotropy=4;texture.needsUpdate=true;return texture;}

  function folhasDeVerao(){
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=256;
    const ctx=canvas.getContext('2d');
    let estado=2319;
    const rand=()=>((estado=Math.imul(1664525,estado)+1013904223>>>0)/4294967296);
    // Ramos sobrepostos, com vazios entre os conjuntos de folhas.
    for(let i=0;i<58;i++){
      const a=i*2.4,r=99*Math.sqrt(rand()),x=128+Math.cos(a)*r,y=128+Math.sin(a)*r*.87;
      for(let k=0;k<19;k++){
        const u=x+36*(rand()-.5),v=y+43*(rand()-.5);
        const luz=Math.round(19+(255-v)*.16+rand()*14);
        ctx.fillStyle='hsl('+Math.round(76+rand()*21)+',52%,'+luz+'%)';
        ctx.beginPath();
        ctx.ellipse(u,v,5+rand()*6,2+rand()*3,a+rand()*1.7,0,Math.PI*2);
        ctx.fill();
      }
    }
    const tex=new THREE.CanvasTexture(canvas);
    tex.encoding=THREE.sRGBEncoding;tex.anisotropy=4;
    return tex;
  }
  function clusterTexture(){if(etapas.etapa16)return folhasDeVerao();const canvas=document.createElement('canvas');canvas.width=256;canvas.height=256;const ctx=canvas.getContext('2d');ctx.clearRect(0,0,256,256);const mass=ctx.createRadialGradient(108,94,16,128,128,150);mass.addColorStop(0,'#a9cd69');mass.addColorStop(.62,'#6e9b48');mass.addColorStop(1,'#355c34');ctx.fillStyle=mass;ctx.beginPath();ctx.ellipse(128,128,118,100,0,0,Math.PI*2);ctx.fill();for(let i=0;i<64;i++){const x=(i*73+19)%256,y=(i*137+41)%256,len=25+(i*17%37),angle=(i*2.399)%Math.PI*2;ctx.save();ctx.translate(x,y);ctx.rotate(angle);const grad=ctx.createLinearGradient(0,-len/2,0,len/2),shade=i%4;grad.addColorStop(0,['#c4e47b','#b6d476','#9fc666','#d2e990'][shade]);grad.addColorStop(1,['#47763d','#416b39','#355f35','#598243'][shade]);ctx.fillStyle=grad;ctx.beginPath();ctx.moveTo(0,-len/2);ctx.bezierCurveTo(len*.43,-len*.18,len*.39,len*.23,0,len/2);ctx.bezierCurveTo(-len*.39,len*.23,-len*.43,-len*.18,0,-len/2);ctx.fill();ctx.restore();}const texture=new THREE.CanvasTexture(canvas);texture.encoding=THREE.sRGBEncoding;texture.anisotropy=4;texture.needsUpdate=true;return texture;}
  function geometryAttributes(g){const count=g.getAttribute('position').count;g.setAttribute('roadCoordEtapa2',new THREE.Float32BufferAttribute(new Float32Array(count*2),2));g.setAttribute('surfaceEtapa3',new THREE.Float32BufferAttribute(new Float32Array(count).fill(7),1));g.setAttribute('aoEtapa4',new THREE.Float32BufferAttribute(new Float32Array(count),1));g.setAttribute('roadEtapa4',g.getAttribute('roadCoordEtapa2'));g.computeVertexNormals();g.computeBoundingSphere();return g;}
  function buildVariant(seed){let state=seed>>>0;const random=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;},bp=[],bi=[],bc=[],bu=[],lp=[],lu=[],li=[],lc=[],cp=[],cu=[],ci=[],cc=[];
    function branch(a,b,r0,r1){const start=bp.length/3,delta=new THREE.Vector3().subVectors(b,a),dir=delta.clone().normalize(),helper=Math.abs(dir.y)>.91?new THREE.Vector3(1,0,0):new THREE.Vector3(0,1,0),u=new THREE.Vector3().crossVectors(dir,helper).normalize(),v=new THREE.Vector3().crossVectors(dir,u).normalize(),segments=etapas.etapa18&&a.x===0&&a.z===0&&b.x===0&&b.z===0?10:5;for(let ring=0;ring<2;ring++){const center=ring?b:a,r=ring?r1:r0;for(let j=0;j<=segments;j++){const t=j*Math.PI*2/segments,p=center.clone().addScaledVector(u,Math.cos(t)*r).addScaledVector(v,Math.sin(t)*r);bp.push(p.x,p.y,p.z);bu.push(j/segments,center.y*6);if(etapas.etapa18)bc.push(.84,.85,.76);else bc.push(.66,.49,.32);}}for(let j=0;j<segments;j++){const a0=start+j,b0=a0+1,stride=segments+1;bi.push(a0,b0,a0+stride,b0,b0+stride,a0+stride);}}
    if(etapas.etapa16){
      for(let i=0;i<12;i++)branch(new THREE.Vector3(0,i/12,0),new THREE.Vector3(0,(i+1)/12,0),.027-.00175*i,.027-.00175*(i+1));
    }else branch(new THREE.Vector3(0,0,0),new THREE.Vector3(0,1,0),.027,.006);
    for(let i=0;i<11;i++){const y=.30+i*.052,angle=i*2.399+random()*.4,len=(.24+random()*.16)*(1-y*.38),end=new THREE.Vector3(Math.cos(angle)*len,y+.10+random()*.04,Math.sin(angle)*len);branch(new THREE.Vector3(0,y,0),end,.012*(1-y*.5),.003);for(let j=0;j<4;j++){const t=.36+j*.15,twig=end.clone().lerp(new THREE.Vector3(Math.cos(angle)*len*1.25,y+.28,Math.sin(angle)*len*1.25),t),sideAngle=angle+(j%2?1:-1)*(.4+random()*.45),tip=twig.clone().add(new THREE.Vector3(Math.cos(sideAngle)*(.07+random()*.06),.035+random()*.05,Math.sin(sideAngle)*(.07+random()*.06)));if(etapas.etapa16)branch(end,twig,.003,.002);branch(twig,tip,.004,.0015);}}
    const leafColors=[[.91,.96,.72],[.98,.98,.77],[.79,.91,.62],[.92,1,.69],[.83,.94,.68]];
    for(let cluster=0;cluster<(etapas.etapa16?32:46);cluster++){const a=cluster*2.399+random()*.7,y=.36+random()*.57,r=.13+random()*.21,cx=Math.cos(a)*r,cz=Math.sin(a)*r*.86,spread=etapas.etapa16?.118+random()*.064:.20+random()*.14;for(let plane=0;plane<4;plane++){const angle=plane*Math.PI/4+random()*.18,width=.18+random()*.10,height=.15+random()*.09,ux=Math.cos(angle)*width*.5,uz=Math.sin(angle)*width*.5,o=cp.length/3;cp.push(cx-ux,y-height*.5,cz-uz,cx+ux,y-height*.5,cz+uz,cx+ux,y+height*.5,cz+uz,cx-ux,y+height*.5,cz-uz);cu.push(0,0,1,0,1,1,0,1);ci.push(o,o+1,o+2,o,o+2,o+3);const tint=.80+random()*.20;for(let k=0;k<4;k++)cc.push(tint,tint*.98,tint*.84);}for(let j=0;j<(etapas.etapa16?12:44);j++){const theta=random()*Math.PI*2,rad=Math.sqrt(random())*spread,x=cx+Math.cos(theta)*rad,z=cz+Math.sin(theta)*rad*.86,yy=y+(random()-.5)*spread*1.25;let dir=new THREE.Vector3((random()-.5)*1.2,(random()-.20)*.85,(random()-.5)*1.2).normalize(),right=new THREE.Vector3().crossVectors(dir,Math.abs(dir.y)>.9?new THREE.Vector3(1,0,0):new THREE.Vector3(0,1,0)).normalize(),length=etapas.etapa16?.008+random()*.008:.020+random()*.018,width=length*(.32+random()*.10),center=new THREE.Vector3(x,yy,z),tip=center.clone().addScaledVector(dir,length*.5),base=center.clone().addScaledVector(dir,-length*.5),o=lp.length/3;lp.push(base.x-right.x*width,base.y-right.y*width,base.z-right.z*width,base.x+right.x*width,base.y+right.y*width,base.z+right.z*width,tip.x,tip.y,tip.z);lu.push(0,0,1,0,.5,1);li.push(o,o+1,o+2);const color=leafColors[Math.floor(random()*leafColors.length)];for(let k=0;k<3;k++)lc.push(color[0],color[1],color[2]);}}
    const branches=new THREE.BufferGeometry();branches.setAttribute('position',new THREE.Float32BufferAttribute(bp,3));branches.setAttribute('color',new THREE.Float32BufferAttribute(bc,3));branches.setAttribute("uv",new THREE.Float32BufferAttribute(bu,2));branches.setIndex(bi);geometryAttributes(branches);
    const leaves=new THREE.BufferGeometry();leaves.setAttribute('position',new THREE.Float32BufferAttribute(lp,3));leaves.setAttribute('uv',new THREE.Float32BufferAttribute(lu,2));leaves.setAttribute('color',new THREE.Float32BufferAttribute(lc,3));leaves.setIndex(li);geometryAttributes(leaves);
    const canopy=new THREE.BufferGeometry();canopy.setAttribute('position',new THREE.Float32BufferAttribute(cp,3));canopy.setAttribute('uv',new THREE.Float32BufferAttribute(cu,2));canopy.setAttribute('color',new THREE.Float32BufferAttribute(cc,3));canopy.setIndex(ci);geometryAttributes(canopy);

    if(etapas.etapa16){
      const lean=(seed%7-3)*.052;
      for(const g of [branches,leaves,canopy]){
        const pos=g.attributes.position;
        for(let i=0;i<pos.count;i++){
          const y=pos.getY(i);
          pos.setX(i,pos.getX(i)+lean*y+.039*Math.sin(y*5));
          pos.setZ(i,pos.getZ(i)+.061*Math.sin(y*4));
        }
        g.computeVertexNormals();
        g.computeBoundingSphere();
      }
      const n=canopy.attributes.normal, v=new THREE.Vector3();
      for(let i=0;i<n.count;i++){
        v.fromBufferAttribute(canopy.attributes.position,i);
        v.y=(v.y-.55)*1.4;
        v.normalize();n.setXYZ(i,v.x,v.y,v.z);
      }
    }
    return {branches,leaves,canopy};
  }
  const variants=[buildVariant(0x29a1),buildVariant(0x8173),buildVariant(0x504b)];
  const leafMat=new THREE.MeshStandardMaterial({name:'folhas recortadas e iluminadas',map:leafTexture(),color:0xffffff,vertexColors:true,roughness:.82,metalness:0,alphaTest:.36,side:THREE.DoubleSide});
  const canopyMat=new THREE.MeshStandardMaterial({name:'grupos densos de folhas translúcidas',map:clusterTexture(),color:0xffffff,vertexColors:true,roughness:.86,metalness:0,alphaTest:.34,side:THREE.DoubleSide});
  const barkMat=new THREE.MeshStandardMaterial({name:'casca castanha áspera',color:etapas.etapa16?0x594334:0x8d6949,vertexColors:true,roughness:.94,metalness:0,side:THREE.DoubleSide});
  if(etapas.etapa16){
    canopyMat.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>',
        '#include <normal_fragment_begin>\n normal *= faceDirection;');
    };
    canopyMat.customProgramCacheKey=()=>'copa-verao';
  }
  if(etapas.etapa18){
    const loader=new THREE.TextureLoader();
    barkMat.map=loader.load('assets/coast-plane-bark-color.png');
    barkMat.normalMap=loader.load('assets/coast-plane-bark-normal.png');
    barkMat.normalScale.set(.62,.62);
    barkMat.map.encoding=THREE.sRGBEncoding;
    for(const tex of [barkMat.map,barkMat.normalMap]){
      tex.wrapS=tex.wrapT=THREE.RepeatWrapping;
      tex.anisotropy=4;
    }
    barkMat.color.setHex(0xd1b59a);
  }
  barkMat.userData.vento='galho';
  canopyMat.userData.vento='copa';
  leafMat.userData.vento='folha';
  function makeChunk(index){const leaves=[],branches=[],canopies=[];for(let variant=0;variant<3;variant++){const lm=new THREE.InstancedMesh(variants[variant].leaves,leafMat,capacity),bm=new THREE.InstancedMesh(variants[variant].branches,barkMat,capacity),cm=new THREE.InstancedMesh(variants[variant].canopy,canopyMat,capacity);lm.name=`copa-instanciada-${index}-${variant}`;bm.name=`galhos-instanciados-${index}-${variant}`;cm.name=`folhagem-densa-${index}-${variant}`;lm.count=0;bm.count=0;cm.count=0;lm.frustumCulled=false;bm.frustumCulled=false;cm.frustumCulled=false;lm.userData.surfaceType=7;bm.userData.surfaceType=7;cm.userData.surfaceType=7;scene.add(lm,bm,cm);leaves.push(lm);branches.push(bm);canopies.push(cm);}const value={index,leaves,branches,canopies,counts:[0,0,0]};chunks.set(index,value);return value;}
  return {
    add(base,h,variant,angle,s){const c=chunks.get(Math.floor(s/chunkSize))||makeChunk(Math.floor(s/chunkSize)),slot=c.counts[variant]++;if(slot>=capacity)throw new Error(`Limite de árvores costeiras excedido no trecho ${c.index}.`);const shape=(etapas.etapa16?[1.28,.91,1.12]:[.88,1,1.12])[variant%3],size=h;position.set(base.x,base.y,base.z);q.setFromAxisAngle(axis,angle);scale.set(size*shape,size,size*(variant===1?.92:1.08));matrix.compose(position,q,scale);for(const mesh of [c.leaves[variant],c.branches[variant],c.canopies[variant]]){mesh.setMatrixAt(slot,matrix);mesh.count=c.counts[variant];}c.leaves[variant].setColorAt(slot,new THREE.Color([0xf2ffed,0xe6f3d8,0xf2edcf][variant]));c.branches[variant].setColorAt(slot,new THREE.Color(0xffffff));c.canopies[variant].setColorAt(slot,new THREE.Color([0xf2ffed,0xe6f3d8,0xf2edcf][variant]));},
    finish(){for(const c of chunks.values())for(let i=0;i<3;i++)for(const mesh of [c.leaves[i],c.branches[i],c.canopies[i]]){mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;}},
    update(s){for(const c of chunks.values()){const start=c.index*chunkSize,visible=start+chunkSize>=s-100&&start<=s+220;for(const mesh of [...c.leaves,...c.branches,...c.canopies])mesh.visible=visible;}}
  };
}

// Etapa 14. Os lotes têm matriz de mundo identidade, rotação Y e escala por instância.
function criarVentoCosteiro(THREE,scene){
  const relogio={value:0}, materiais=new Set();
  function animar(material,tipo){
    const anterior=material.onBeforeCompile, chave=material.customProgramCacheKey();
    material.customProgramCacheKey=()=>chave+'|vento14-'+tipo;
    material.onBeforeCompile=function(shader,renderer){
      anterior.call(this,shader,renderer);
      shader.uniforms.tempoVento14=relogio;
      shader.vertexShader='uniform float tempoVento14;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        #ifdef USE_INSTANCING
          vec3 raiz14=instanceMatrix[3].xyz;
          vec3 relativo14=mat3(instanceMatrix)*position;
          float t14=tempoVento14;
          vec2 rumo14=vec2(-.86,-.51);
          float fase14=dot(raiz14.xz,rumo14);
          float rajada14=smoothstep(-.55,1.,sin(.19*fase14-1.62*t14)
                            +.36*sin(.37*raiz14.z+.97*t14));
          float brisa14=.30+.70*rajada14;
          float ondula14=sin(2.23*t14-.32*fase14+.18*raiz14.z);
          vec2 desvio14;
          float queda14;
          ${tipo==='capim'?`
            float ponta14=uv.y*uv.y;
            float detalhe14=sin(6.7*t14-1.2*fase14+dot(relativo14.xz,vec2(9.,4.)));
            desvio14=ponta14*relativo14.y*brisa14*
                      (rumo14*(.44+.19*ondula14+.13*detalhe14)+vec2(.05,-.08)*detalhe14);
            queda14=.46*dot(desvio14,desvio14)/max(.1,relativo14.y);
          `:`
            float altura14=max(position.y,0.);
            float ramo14=length(position.xz);
            float flex14=sin(3.4*t14-.6*fase14+dot(relativo14,vec3(.8,.48,1.)));
            desvio14=rumo14*brisa14*(relativo14.y*(.027+.017*ondula14)
                      +ramo14*(.32+.21*flex14));
            queda14=ramo14*brisa14*(.13+.15*flex14);
            ${tipo==='folha'||tipo==='copa'?`
              float vibra14=sin(8.2*t14+dot(raiz14+relativo14,vec3(2.2,1.8,-2.7)));
              float folha14=brisa14*altura14*(.035+.075*uv.y)*vibra14;
              desvio14+=vec2(.56,-.83)*folha14;
              queda14+=folha14;
            `:''}
          `}
          // Converter metros em coordenadas locais sem inverter uma matriz por vértice.
          vec3 delta14=vec3(desvio14.x,-queda14,desvio14.y);
          mat3 eixos14=mat3(instanceMatrix);
          transformed+=(delta14*eixos14)/vec3(dot(eixos14[0],eixos14[0]),
                         dot(eixos14[1],eixos14[1]),dot(eixos14[2],eixos14[2]));
        #endif
      `);
    };
    material.needsUpdate=true;
  }
  scene.traverse(obj=>{
    if(!obj.isInstancedMesh)return;
    const m=obj.material,tipo=m.userData.vento;
    if(!tipo || materiais.has(m))return;
    materiais.add(m);
    m.sombraVento=new THREE.MeshDepthMaterial({map:m.map,alphaTest:m.alphaTest,side:m.side});
    animar(m,tipo);
    animar(m.sombraVento,tipo);
  });
  let ultimaSombra=-1;
  return tempo=>{
    relogio.value=tempo;
    if(tempo-ultimaSombra<1/15)return false;
    ultimaSombra=tempo;
    return true;
  };
}
