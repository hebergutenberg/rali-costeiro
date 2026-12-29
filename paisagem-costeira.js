/* Costa original em metros: estrada molhada, encosta com folhagem e mar aberto. */
function criarPaisagemCosteiraEtapa13(THREE,scene,point,comprimento,seed,marcarArvore,recursos,clima=null){
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
  const hash=(a,b=0,c=0)=>{let n=(Math.imul(a|0,374761393)+Math.imul(b|0,668265263)+seed+Math.imul(c|0,1442695041))|0;n=Math.imul(n^(n>>>13),1274126177);return((n^(n>>>16))>>>0)/4294967295;};
  const noise=(s,l,salt=0)=>{const x=s/19,y=l/13,ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy,u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy);const a=hash(ix,iy,salt),b=hash(ix+1,iy,salt),c=hash(ix,iy+1,salt),d=hash(ix+1,iy+1,salt);return (a+(b-a)*u)*(1-v)+(c+(d-c)*u)*v;};
  const nivelMar=0,shoreline=45;
  function altura(s,l){const d=Math.abs(l);if(d<=7.16)return .015*Math.sin(s*.14+l*.35);if(l>8.75){const bank=smooth(8.75,shoreline,l),ridge=1.35+Math.sin(s*.006+l*.08)*.35,roadY=point(s,0,0).y;return ridge*(1-bank)-roadY*bank;}if(l>7.16)return .14+(l-7.16)*.16;const rise=smooth(7.1,19,d),broad=Math.sin(s*.008+l*.024)*2.5+Math.sin(s*.021-l*.015)*1.1+Math.max(0,Math.sin(s*.003+l*.006))*6;return rise*(.10*(d-7)+broad+Math.max(0,d-28)*.11);}
  function attrGeometry(pos,uv,road,surface,ao,index,color){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setAttribute('roadCoordEtapa2',new THREE.Float32BufferAttribute(road,2));g.setAttribute('surfaceEtapa3',new THREE.Float32BufferAttribute(surface,1));g.setAttribute('aoEtapa4',new THREE.Float32BufferAttribute(ao,1));g.setAttribute('roadEtapa4',g.getAttribute('roadCoordEtapa2'));if(color)g.setAttribute('color',new THREE.Float32BufferAttribute(color,3));g.setIndex(index);g.computeVertexNormals();g.computeBoundingSphere();return g;}

  // Encosta contínua com gramado fotográfico, mas sem a faixa do asfalto por baixo.
  const sideRows=[-150,-115,-86,-62,-44,-32,-23,-16,-11,-8,-7.16,-6.85,6.85,7.16,8,8.75,9,10,11.5,13.2,17,22,28,35,shoreline];
  const terrainPos=[],terrainUv=[],terrainRoad=[],terrainSurface=[],terrainAo=[],terrainColor=[],terrainIndex=[],rowStep=4,rowCount=Math.ceil((comprimento+360)/rowStep),terrainTint=new THREE.Color();
  for(let r=0;r<=rowCount;r++){
    const s=-180+r*rowStep;
    for(const l of sideRows){const p=point(s,l,altura(s,l));terrainPos.push(p.x,p.y,p.z);terrainUv.push(s/2.6,l/2.6);terrainRoad.push(s+1,l);terrainSurface.push(l>=8.8?8:7);terrainAo.push(0);const n=noise(s,l,11),soil=smooth(28,86,Math.abs(l));terrainTint.setHex(l>=8.8?0x849497:l<0?0x8db562:0xc3d99a);const f=(.82+n*.34)*(1-soil*.12);terrainColor.push(terrainTint.r*f,terrainTint.g*f,terrainTint.b*f);}
  }
  for(let r=0;r<rowCount;r++)for(let j=0;j<sideRows.length-1;j++){const a=r*sideRows.length+j,b=a+sideRows.length,c=a+1,d=b+1;if(sideRows[j]>=-7.17&&sideRows[j+1]<=7.17)continue;terrainIndex.push(a,c,b,b,c,d);}
  const terrainGeo=attrGeometry(terrainPos,terrainUv,terrainRoad,terrainSurface,terrainAo,terrainIndex,terrainColor);
  const terrain=new THREE.Mesh(terrainGeo,recursos.costeira.grama);terrain.name='encosta-costeira-pbr';terrain.frustumCulled=false;scene.add(terrain);

  // Asfalto próprio: mapa PBR de pista, sulcos e brilho especular.
  const roadSides=[-7.16,-5.1,-2.55,0,2.55,5.1,7.16],roadPos=[],roadUv=[],roadCoord=[],roadSurface=[],roadAo=[],roadIndex=[],roadRows=Math.ceil((comprimento+360)/2.5);
  for(let r=0;r<=roadRows;r++){const s=-180+r*2.5;for(const l of roadSides){const p=point(s,l,.025+Math.sin(s*.13+l*.7)*.012);roadPos.push(p.x,p.y,p.z);roadUv.push(s/4.2,l/4.2);roadCoord.push(s+1,l);roadSurface.push(9);roadAo.push(0);}}
  for(let r=0;r<roadRows;r++)for(let j=0;j<roadSides.length-1;j++){const a=r*roadSides.length+j,b=a+roadSides.length,c=a+1,d=b+1;roadIndex.push(a,c,b,b,c,d);}
  const roadGeo=attrGeometry(roadPos,roadUv,roadCoord,roadSurface,roadAo,roadIndex,null);roadGeo.setAttribute('geloE7',roadGeo.getAttribute('surfaceEtapa3'));roadGeo.setAttribute('estradaE7',roadGeo.getAttribute('roadCoordEtapa2'));
  recursos.costeira.asfalto.userData.surfaceType=9;const road=new THREE.Mesh(roadGeo,recursos.costeira.asfalto);road.name='asfalto-molhado-pbr-reflexo';road.frustumCulled=false;scene.add(road);
  function strip(from,to,left,right,y,material,name,step=3,surface=9){const p=[],uv=[],rc=[],sf=[],ao=[],idx=[],n=Math.ceil((to-from)/step);for(let i=0;i<=n;i++){const s=from+i*step;for(const l of [left,right]){const q=point(s,l,typeof y==='function'?y(s,l):y);p.push(q.x,q.y,q.z);uv.push(s/4,l/4);rc.push(s+1,l);sf.push(surface);ao.push(0);}}for(let i=0;i<n;i++){const a=i*2;idx.push(a,a+1,a+2,a+1,a+3,a+2);}const g=attrGeometry(p,uv,rc,sf,ao,idx,null);const m=new THREE.Mesh(g,material);m.name=name;scene.add(m);return m;}
  const edgeMat=new THREE.MeshPhysicalMaterial({color:0xe6e8d9,roughness:.42,metalness:.01,clearcoat:.22});
  strip(-180,comprimento+180,-6.9,-6.78,.064,edgeMat,'faixa-lateral-esquerda');strip(-180,comprimento+180,6.78,6.9,.064,edgeMat,'faixa-lateral-direita');
  const centerMat=new THREE.MeshPhysicalMaterial({color:etapas.etapa16?0xffbb14:0xf0c565,roughness:.34,metalness:.01,clearcoat:.28});if(etapas.etapa16){centerMat.emissive.setHex(0x926100);strip(-170,comprimento+170,-.102,.102,.066,centerMat,"linha-amarela-continua",2);}else for(let s=-170;s<comprimento+170;s+=24)strip(s,s+9,-.08,.08,.068,centerMat,`linha-amarela-${s}`,2);

  // Guarda-corpo e postes costeiros seguem a curva da estrada, como na referência.
  const railMaterial=new THREE.MeshStandardMaterial({name:'aço galvanizado do guarda-corpo',color:0x9db8b8,roughness:.38,metalness:.54,side:THREE.DoubleSide});railMaterial.userData.surfaceType=7;
  // Perfil ondulado de aço com duas nervuras e faces verticais.
  const perfil=[[7.78,.48],[7.69,.54],[7.69,.58],[7.765,.65],[7.69,.72],[7.69,.76],[7.78,.82]];
  const trilho=[],faces=[];
  for(let s=-150;s<=comprimento+150;s+=2){
    const base=altura(s,7.83),start=trilho.length/3;
    for(const [l,h] of perfil){
      const v=point(s,l,base+h);
      trilho.push(v.x,v.y,v.z);
    }
    if(start)for(let j=1;j<perfil.length;j++){
      const a=start+j,b=a-perfil.length;
      faces.push(a-1,b-1,a,a,b-1,b);
    }
  }
  const geoTrilho=new THREE.BufferGeometry();
  geoTrilho.setAttribute('position',new THREE.Float32BufferAttribute(trilho,3));
  geoTrilho.setIndex(faces);
  geoTrilho.computeVertexNormals();
  addSurfaceAttributes(geoTrilho);
  const defensa=new THREE.Mesh(geoTrilho,railMaterial);
  defensa.name='defensa-metalica-costeira';
  scene.add(defensa);
  function addSurfaceAttributes(geometry,surface=7){const count=geometry.getAttribute('position').count;geometry.setAttribute('roadCoordEtapa2',new THREE.Float32BufferAttribute(new Float32Array(count*2),2));geometry.setAttribute('roadEtapa4',geometry.getAttribute('roadCoordEtapa2'));geometry.setAttribute('surfaceEtapa3',new THREE.Float32BufferAttribute(new Float32Array(count).fill(surface),1));geometry.setAttribute('aoEtapa4',new THREE.Float32BufferAttribute(new Float32Array(count),1));}
  const postGeometry=new THREE.BoxGeometry(.09,.86,.12);addSurfaceAttributes(postGeometry);const postMesh=new THREE.InstancedMesh(postGeometry,railMaterial,Math.ceil((comprimento+300)/6));postMesh.name='montantes-do-guarda-corpo-costeiro';postMesh.frustumCulled=false;
  const postPosition=new THREE.Vector3(),postScale=new THREE.Vector3(1,1,1),postMatrix=new THREE.Matrix4(),postQuaternion=new THREE.Quaternion();let postCount=0;
  for(let s=-150;s<comprimento+150;s+=6){const l=7.83,base=point(s,l,altura(s,l)+.43);postPosition.copy(base);postMatrix.compose(postPosition,postQuaternion,postScale);postMesh.setMatrixAt(postCount++,postMatrix);}postMesh.count=postCount;postMesh.instanceMatrix.needsUpdate=true;scene.add(postMesh);
  const poleMaterial=new THREE.MeshStandardMaterial({name:'madeira escura dos postes costeiros',color:0x594c3d,roughness:.9,metalness:0});poleMaterial.userData.surfaceType=7;
  const poleGeometry=new THREE.BoxGeometry(.18,8.5,.18);addSurfaceAttributes(poleGeometry);const poleMesh=new THREE.InstancedMesh(poleGeometry,poleMaterial,Math.ceil((comprimento+192)/48));poleMesh.name='postes-de-energia-costeiros';poleMesh.frustumCulled=false;
  const crossGeometry=new THREE.BoxGeometry(2.5,.14,.16);addSurfaceAttributes(crossGeometry);const crossMesh=new THREE.InstancedMesh(crossGeometry,poleMaterial,poleMesh.instanceMatrix.count);crossMesh.name='travessas-dos-postes-costeiros';crossMesh.frustumCulled=false;
  const poleUp=new THREE.Vector3(0,1,0),polePosition=new THREE.Vector3(),poleScale=new THREE.Vector3(1,1,1),poleMatrix=new THREE.Matrix4(),crossQuaternion=new THREE.Quaternion();let poleCount=0;
  for(let s=-96;s<comprimento+96;s+=48){const l=11.65,ground=point(s,l,altura(s,l)),ahead=point(s+1,l,altura(s+1,l)),angle=Math.atan2(-(ahead.x-ground.x),-(ahead.z-ground.z));polePosition.set(ground.x,ground.y+4.25,ground.z);poleMatrix.compose(polePosition,new THREE.Quaternion(),poleScale);poleMesh.setMatrixAt(poleCount,poleMatrix);crossQuaternion.setFromAxisAngle(poleUp,angle);polePosition.y=ground.y+8.38;poleMatrix.compose(polePosition,crossQuaternion,poleScale);crossMesh.setMatrixAt(poleCount,poleMatrix);poleCount++;}
  poleMesh.count=poleCount;crossMesh.count=poleCount;poleMesh.instanceMatrix.needsUpdate=true;crossMesh.instanceMatrix.needsUpdate=true;scene.add(poleMesh,crossMesh);
  const cableMaterial=new THREE.MeshStandardMaterial({name:'cabos aéreos costeiros',color:0x252b30,roughness:.66,metalness:.22});cableMaterial.userData.surfaceType=7;
  for(const lateral of [10.82,11.65,12.48]){const wirePoints=[];for(let s=-120;s<=comprimento+120;s+=12){const l=lateral,q=point(s,l,altura(s,l)+8.62);wirePoints.push(q);}const cable=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(wirePoints),wirePoints.length*2,.018,5,false),cableMaterial);cable.name=`cabo-aereo-${lateral}`;addSurfaceAttributes(cable.geometry);cable.frustumCulled=false;scene.add(cable);}

  if(etapas.etapa16) instalarSinalizacao(THREE,scene,comprimento,point,altura);
  // Mar com gradação de profundidade, ondulação de vértice e brilho do céu local.
  const seaSides=[shoreline,58,76,100,132,172,220,280,355,445,550,680,820,980],seaPos=[],seaUv=[],seaRoad=[],seaSurface=[],seaAo=[],seaColor=[],seaIndex=[],seaStep=8,seaRows=Math.ceil((comprimento+400)/seaStep),seaTint=new THREE.Color(),shallowSea=new THREE.Color(clima?.waterShallow??0x4ebeb3),deepSea=new THREE.Color(clima?.waterDeep??0x095179);
  for(let r=0;r<=seaRows;r++){const s=-200+r*seaStep;for(const l of seaSides){const p=point(s,l,altura(s,l));seaPos.push(p.x,p.y,p.z);seaUv.push(s/36,l/48);seaRoad.push(s+1,l);seaSurface.push(2);seaAo.push(0);seaTint.copy(shallowSea).lerp(deepSea,smooth(58,220,l));const variation=(hash(Math.floor(s/12),Math.floor(l/14),37)-.5)*.08;seaColor.push(seaTint.r*(1+variation),seaTint.g*(1+variation),seaTint.b*(1+variation));}}
  for(let r=0;r<seaRows;r++)for(let j=0;j<seaSides.length-1;j++){const a=r*seaSides.length+j,b=a+seaSides.length,c=a+1,d=b+1;seaIndex.push(a,c,b,b,c,d);}
  const waterGeo=attrGeometry(seaPos,seaUv,seaRoad,seaSurface,seaAo,seaIndex,seaColor),waterMat=new THREE.MeshPhysicalMaterial({name:'mar azul turquesa com reflexo do céu',color:0xffffff,vertexColors:true,roughness:.39,metalness:.025,clearcoat:.30,clearcoatRoughness:.31,side:THREE.DoubleSide});waterMat.userData.surfaceType=2;
  const waterTime={value:0},waterPrev=waterMat.onBeforeCompile,waterKey=waterMat.customProgramCacheKey();waterMat.onBeforeCompile=shader=>{if(waterPrev)waterPrev(shader);shader.uniforms.tempoMarE13=waterTime;shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nuniform float tempoMarE13; varying vec3 mundoMarE13;').replace('#include <begin_vertex>',`#include <begin_vertex>\nvec4 posMarE13=modelMatrix*vec4(transformed,1.);mundoMarE13=posMarE13.xyz;transformed.y+=sin(mundoMarE13.x*.026+tempoMarE13*.46)*.12+sin(mundoMarE13.z*.036-tempoMarE13*.34)*.065;`).replace('#include <color_fragment>',`#include <color_fragment>\nfloat ondaMarE13=sin(mundoMarE13.z*.28+sin(mundoMarE13.x*.02)*1.2+tempoMarE13*.36);float ripleMarE13=sin(mundoMarE13.z*.74+mundoMarE13.x*.08-tempoMarE13*.27)*.2;float cristaMarE13=smoothstep(-.20,.68,ondaMarE13+ripleMarE13);diffuseColor.rgb*=mix(.78,1.18,cristaMarE13);`).replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>\nnormal=normalize(normal+vec3(cos(mundoMarE13.x*.026+tempoMarE13*.46)*.045,0.,cos(mundoMarE13.z*.036-tempoMarE13*.34)*.045));`);};waterMat.customProgramCacheKey=()=>waterKey+'|mar-costeiro-pbr-e13';waterMat.needsUpdate=true;
  const sea=new THREE.Mesh(waterGeo,waterMat);sea.name='mar-costeiro-azul';sea.frustumCulled=false;scene.add(sea);
  const foamMat=new THREE.MeshBasicMaterial({color:0xc3eee7,transparent:true,opacity:.38,depthWrite:false,side:THREE.DoubleSide});
  for(let k=0;k<3;k++){const p=[],idx=[],step=4.2,n=Math.ceil((comprimento+300)/step);for(let i=0;i<=n;i++){const s=-150+i*step,w=Math.sin(s*.032+k*2.1)*.9+Math.sin(s*.071+k*3.7)*.28;for(let e=0;e<2;e++){const l=shoreline+.08+k*.85+w+(e?.46:0),q=point(s,l,altura(s,l)+.06+k*.014);p.push(q.x,q.y,q.z);}}for(let i=0;i<n;i++){const a=i*2;idx.push(a,a+2,a+1,a+1,a+2,a+3);}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(idx);g.computeVertexNormals();const f=new THREE.Mesh(g,foamMat);f.name=`espuma-em-faixa-${k}`;scene.add(f);}

  // Copas costeiras variadas em instâncias, com folhas recortadas e silhueta limpa no reflexo.
  const trees=criarLotesArvoresCosteiras(THREE,scene,recursos);
  recursos.costeira.folha.userData.vento='capim';
  let treeId=0;function addTree(s,l){const h=etapas.etapa16?7+hash(treeId,2,44)*11:11+hash(treeId,2,44)*9,base=point(s,l,altura(s,l)+(etapas.etapa16?-.32:.04)),variant=Math.floor(hash(treeId,4,44)*3);trees.add(base,h,variant,hash(treeId,5,44)*Math.PI*2,s,l);if(marcarArvore)marcarArvore(s,l);treeId++;}
  for(let s=-70;s<comprimento+100;s+=7)for(let row=0;row<5;row++){if(etapas.etapa16 && row===0){if(hash(s,row,25)>.53)addTree(s+hash(s,row,26)*6,-10.6-6*hash(s,row,27));continue;}if(hash(Math.floor(s*2),row,81)<(etapas.etapa16?.36:.08))continue;addTree(s+hash(Math.floor(s*2),row,82)*6,-(11+row*9.5+hash(Math.floor(s*2),row,83)*5));}
  for(let s=-100;s<comprimento+150;s+=14)for(let row=0;row<4;row++){if(hash(Math.floor(s),row,84)<.26)continue;addTree(s+hash(Math.floor(s),row,85)*12,-(59+row*15+hash(Math.floor(s),row,86)*13));}
  if(etapas.etapa16){
    // Arbustos baixos em ilhas, sem ocupar a pista.
    for(let s=-80;s<comprimento+110;s+=3){
      if(noise(s,1,905)<.36)continue;
      const l=-9.4-hash(s,1,907)*4.2;
      trees.add(point(s,l,altura(s,l)-.23),1.1+hash(s,1,908)*1.9,0,hash(s,1,909)*6.28,s);
    }
  }
  trees.finish();

  // Camadas de capim individuais para quebrar o contorno liso das encostas.

  function grassGeometry(){
    const p=[],uv=[],ix=[],col=[];
    for(let b=0;b<24;b++){
      const a=b*2.39996, radius=.77*Math.sqrt((b+.5)/24);
      const x=Math.cos(a)*radius,z=Math.sin(a)*radius;
      const dir=a+hash(b,2,96)*3.8, dx=Math.cos(dir), dz=Math.sin(dir);
      const width=.035+hash(b,3,96)*.043, h=.42+hash(b,4,96)*.65;
      const lean=.13+hash(b,5,96)*.33, o=p.length/3;
      for(const [level,edge] of [[0,-1],[0,1],[.57,.6],[.57,-.6],[1,0]]){
        const bend=lean*level*level;
        p.push(x+dx*bend-dz*width*edge,h*level-.096,z+dz*bend+dx*width*edge);
        uv.push(edge*.5+.5,level);
        const light=.52+.48*hash(b,6,96);
        col.push(light*(.21+.89*level),light*(.29+.81*level),light*(.13+.38*level));
      }
      ix.push(o,o+1,o+2,o,o+2,o+3,o+2,o+4,o+3);
    }
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
    geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    geo.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
    geo.setIndex(ix);
    geo.computeVertexNormals();
    geo.computeBoundingSphere();
    return geo;
  }
  const grassGeo=grassGeometry(),grassChunks=new Map(),grassMaterial=recursos.costeira.folha,grassChunkSize=140,grassCapacity=4800,grassQ=new THREE.Quaternion(),grassScale=new THREE.Vector3(),grassPos=new THREE.Vector3(),grassMatrix=new THREE.Matrix4(),grassAxis=new THREE.Vector3(0,1,0);
  function grassChunk(index){let c=grassChunks.get(index);if(c)return c;const mesh=new THREE.InstancedMesh(grassGeo,grassMaterial,grassCapacity);mesh.name=`capim-em-bloco-${index}`;mesh.count=0;mesh.frustumCulled=false;mesh.userData.surfaceType=7;scene.add(mesh);c={index,mesh,count:0};grassChunks.set(index,c);return c;}
  function addGrass(s,l,id){const c=grassChunk(Math.floor(s/grassChunkSize)),slot=c.count++;if(slot>=grassCapacity)throw new Error(`Limite de capim excedido no bloco ${c.index}.`);const h=.45+hash(id,7,92)*.53,base=point(s,l,altura(s,l)+.03);grassPos.copy(base);grassQ.setFromAxisAngle(grassAxis,hash(id,8,92)*Math.PI*2);grassScale.set(.70+hash(id,9,92)*.36,h,.70+hash(id,10,92)*.36);grassMatrix.compose(grassPos,grassQ,grassScale);c.mesh.setMatrixAt(slot,grassMatrix);c.mesh.setColorAt(slot,new THREE.Color([0x668b3c,0x86a343,0xb1a647,0x537a3b][Math.floor(hash(id,11,92)*4)]));c.mesh.count=c.count;}
  let grassId=0;for(let s=-150;s<comprimento+160;s+=.75){for(let row=0;row<25;row++){const id=grassId++;if(hash(Math.floor(s*3),row,91)<(row<8?.035:.19))continue;addGrass(s+hash(Math.floor(s*3),row,93)*.65,-(7.94+row*.75+Math.max(0,row-8)*.72+hash(Math.floor(s*3),row,94)*.74),id);}if(hash(Math.floor(s*2),4,95)>.34){const id=grassId++;addGrass(s+hash(Math.floor(s),4,96)*3,8.9+hash(Math.floor(s),4,97)*3,id);}if(hash(Math.floor(s*2),12,98)>.48){const id=grassId++;addGrass(s+hash(Math.floor(s),12,99)*3,16+hash(Math.floor(s),12,100)*19,id);}}
  for(const c of grassChunks.values()){c.mesh.instanceMatrix.needsUpdate=true;if(c.mesh.instanceColor)c.mesh.instanceColor.needsUpdate=true;}

  // Rochas costeiras escuras (granito/basalto) ancoradas na encosta esquerda, sem flutuar no guarda-corpo.
  const rockBase=new THREE.IcosahedronGeometry(1,2),rockPos=rockBase.getAttribute('position');
  for(let i=0;i<rockPos.count;i++){
    const x=rockPos.getX(i),y=rockPos.getY(i),z=rockPos.getZ(i);
    const f=1+.14*Math.sin(x*5.2+y*3.1)*Math.cos(z*4.7-y*2.4)+.06*Math.sin(y*9.5);
    rockPos.setXYZ(i,x*f,y*f*.62,z*f);
  }
  rockBase.computeVertexNormals();
  const rockMat=recursos.rocha.clone();rockMat.name='rocha-costeira-basalto';rockMat.emissive.setHex(0x000000);rockMat.color.setHex(0x606663);rockMat.roughness=.95;rockMat.metalness=0;rockMat.userData.coastalRock=true;
  const rocks=new Map(),rockSize=140,rockCapacity=56,rockQ=new THREE.Quaternion(),rockScale=new THREE.Vector3(),rockPosV=new THREE.Vector3(),rockM=new THREE.Matrix4(),rockAxis=new THREE.Vector3(0,1,0);
  function rockChunk(index){let c=rocks.get(index);if(c)return c;const mesh=new THREE.InstancedMesh(rockBase,rockMat,rockCapacity);mesh.name=`pedras-deformadas-${index}`;mesh.count=0;mesh.frustumCulled=false;mesh.userData.surfaceType=3;scene.add(mesh);c={index,mesh,count:0};rocks.set(index,c);return c;}
  for(let s=-40,id=0;s<comprimento+100;s+=15,id++){
    if(hash(Math.floor(s),1,120)<.52)continue;
    const l=-(13.5+hash(Math.floor(s),1,121)*22);
    const r=.42+hash(Math.floor(s),1,123)*.82;
    const base=point(s+hash(Math.floor(s),1,122)*4,l,altura(s,l)-r*.22);
    const c=rockChunk(Math.floor(s/rockSize)),slot=c.count++;
    if(slot>=rockCapacity)continue;
    rockPosV.copy(base);
    rockQ.setFromAxisAngle(rockAxis,hash(Math.floor(s),1,124)*Math.PI);
    rockScale.set(r*(1.15+hash(id,2)*.35),r*.72,r*(.9+hash(id,3)*.32));
    rockM.compose(rockPosV,rockQ,rockScale);
    c.mesh.setMatrixAt(slot,rockM);
    c.mesh.setColorAt(slot,new THREE.Color([0x50585a,0x5d615c,0x464e52][Math.floor(hash(id,4)*3)]));
    c.mesh.count=c.count;
  }
  for(const c of rocks.values()){c.mesh.instanceMatrix.needsUpdate=true;if(c.mesh.instanceColor)c.mesh.instanceColor.needsUpdate=true;}

  // Pórtico oficial de CHEGADA em s = comprimento
  {
    const gCanvas=document.createElement('canvas');gCanvas.width=512;gCanvas.height=128;
    const gCtx=gCanvas.getContext('2d');
    for(let row=0;row<4;row++)for(let col=0;col<16;col++){
      gCtx.fillStyle=(row+col)%2?'#111820':'#f6f8f5';
      gCtx.fillRect(col*32,row*32,32,32);
    }
    gCtx.fillStyle='#ffce22';gCtx.fillRect(148,26,216,76);
    gCtx.fillStyle='#0d1926';gCtx.font='900 44px Arial';gCtx.textAlign='center';gCtx.textBaseline='middle';
    gCtx.fillText('CHEGADA',256,65);
    const bannerTex=new THREE.CanvasTexture(gCanvas);bannerTex.encoding=THREE.sRGBEncoding;
    const bannerMat=new THREE.MeshBasicMaterial({map:bannerTex,side:THREE.DoubleSide});
    bannerMat.userData.corDireta=true;
    const pillarMat=new THREE.MeshStandardMaterial({color:0x2b3642,roughness:.5,metalness:.6});
    const fL=point(comprimento,-7.6,0),fR=point(comprimento,7.6,0),fC=point(comprimento,0,0),fA=point(comprimento+1,0,0);
    const yaw=Math.atan2(fA.x-fC.x,fA.z-fC.z);
    const pGeo=new THREE.BoxGeometry(.42,7.2,.42);
    const pL=new THREE.Mesh(pGeo,pillarMat);pL.position.set(fL.x,fL.y+3.6,fL.z);pL.rotation.y=yaw;
    const pR=new THREE.Mesh(pGeo,pillarMat);pR.position.set(fR.x,fR.y+3.6,fR.z);pR.rotation.y=yaw;
    const bGeo=new THREE.BoxGeometry(15.6,1.65,.35);
    const banner=new THREE.Mesh(bGeo,bannerMat);banner.position.set(fC.x,fC.y+6.5,fC.z);banner.rotation.y=yaw;
    // Faixa quadriculada no asfalto
    const lineCanvas=document.createElement('canvas');lineCanvas.width=512;lineCanvas.height=64;
    const lCtx=lineCanvas.getContext('2d');
    for(let row=0;row<2;row++)for(let col=0;col<16;col++){
      lCtx.fillStyle=(row+col)%2?'#14181e':'#f5f7f2';
      lCtx.fillRect(col*32,row*32,32,32);
    }
    const lineTex=new THREE.CanvasTexture(lineCanvas);lineTex.encoding=THREE.sRGBEncoding;
    const lineMesh=new THREE.Mesh(new THREE.PlaneGeometry(14,1.8),new THREE.MeshBasicMaterial({map:lineTex,polygonOffset:true,polygonOffsetFactor:-3}));
    lineMesh.position.set(fC.x,fC.y+.075,fC.z);lineMesh.rotation.order='YXZ';lineMesh.rotation.set(-Math.PI/2,yaw,0);
    scene.add(pL,pR,banner,lineMesh);
  }

  // Um campo contínuo em metros para mata, pedra e faixa de areia da baía.
  const pintarSerra=etapas.etapa18?criarCoresDaSerra(THREE,hash):null;

  // A seção transversal fecha abaixo da água em ambos os lados da crista.
  function mountain(side,scale,salt,shade,sunlit){
    const rows=Math.ceil((comprimento+2500)/9),cols=38;
    const p=[],colors=[],idx=[],sign=Math.sign(side);
    const low=new THREE.Color(shade),high=new THREE.Color(sunlit);
    const haze=new THREE.Color(clima?.fogTint??0x437796),color=new THREE.Color();
    for(let r=0;r<=rows;r++){
      const s=r*9-1250;
      for(let j=0;j<=cols;j++){
        const t=j/cols, u=s+86*t+salt*71;
        const ridge=.58+.23*Math.sin(u*.013)+.105*Math.sin(u*.036)+.046*Math.sin(u*.079)+.055*noise(u,8*j,salt);
        const section=Math.pow(Math.sin(Math.PI*t),1.28);
        
        let crista=ridge;
        if(etapas.etapa16){
          const vale=s+140*t+55*noise(s*.34,j*1.3,salt);
          crista+=.26*(noise(vale*.62,j*1.9,salt+3)-.5)
                 +.16*(noise(vale*1.45,j*3.1,salt+7)-.5)
                 +.08*(hash(r,j,salt+8)-.5);
        }
        const h=scale*section*crista*smooth(0,40,Math.min(r,rows-r))-4;
        const x=side+sign*(t*390+36*Math.sin(s*.009+salt)+14*Math.sin(s*.023));
        p.push(x,h,-s);
        const light=.46+.24*Math.cos(u*.036)+.18*Math.cos(u*.079)+.13*(hash(r,j,salt)-.5);
        color.copy(low).lerp(high,clamp(light,0,1)).lerp(haze,.13+.28*(1-smooth(0,65,h)));
        if(etapas.etapa16){
          const anterior=r>0?p[p.length-2-3*(cols+1)]:h;
          const declive=(h-anterior)/9;
          const mato=noise(s*1.3,j*5,salt+23);
          color.copy(low).lerp(high,clamp(.36+declive*.68+mato*.36,0,1));
          color.multiplyScalar(.51+.5*mato+.27*hash(r,j,465));
          color.lerp(haze,.065+.18*(1-smooth(0,45,h)));
        }
        colors.push(color.r,color.g,color.b);
        if(r<rows && j<cols){
          const a=r*(cols+1)+j,b=a+cols+1;
          idx.push(a,b,a+1,b,b+1,a+1);
        }
      }
    }
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
    geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
    geo.setIndex(idx);
    const mat=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide,fog:false});
    if(pintarSerra)pintarSerra(mat);
    mat.userData.serraDistante=true;
    const mesh=new THREE.Mesh(geo,mat);
    mesh.name='serra-costeira-'+salt;
    scene.add(mesh);
  }
  mountain(etapas.etapa16?340:510,etapas.etapa16?148:106,31,0x092337,0x295b3c);
  mountain(760,etapas.etapa16?306:218,53,0x152f50,0x396280);
  mountain(-540,174,47,0x214a69,0x538874);

  const florir=etapas.etapa16?floresCosteiras(THREE,scene,comprimento,point,altura,hash):null;
  return {terrain,road,sea,update(time,s=0){if(florir)florir(s);waterTime.value=time;trees.update(s);for(const c of grassChunks.values()){const start=c.index*grassChunkSize;c.mesh.visible=start+grassChunkSize>=s-90&&start<=s+220;}for(const c of rocks.values()){const start=c.index*rockSize;c.mesh.visible=start+rockSize>=s-90&&start<=s+220;}}};
}

function instalarSinalizacao(T,scene,L,point,altura){
  const canvas=document.createElement('canvas');canvas.width=192;canvas.height=128;
  const c=canvas.getContext('2d');
  c.fillStyle='#162135';c.fillRect(0,0,192,128);
  c.fillStyle='#ffce23';c.fillRect(5,5,182,118);
  c.lineWidth=23;c.strokeStyle='#172037';
  for(const x of [81,153]){c.beginPath();c.moveTo(x,17);c.lineTo(x-39,64);c.lineTo(x,111);c.stroke();}
  const tex=new T.CanvasTexture(canvas);tex.encoding=T.sRGBEncoding;
  const mat=new T.MeshBasicMaterial({map:tex,side:T.DoubleSide}),steel=new T.MeshStandardMaterial({color:0x8897a5});
  mat.userData.corDireta=true;
  const board=new T.BoxGeometry(1.56,1.04,.055),pole=new T.BoxGeometry(.08,1.8,.08);
  for(let s=48;s<L;s+=36){
    const a=point(s-22,0),b=point(s,0),d=point(s+22,0);
    const turn=d.x-2*b.x+a.x;
    if(Math.abs(turn)<1.18)continue;
    const side=turn<0?1:-1,l=side*8.51;
    const base=point(s,l,altura(s,l)),sign=new T.Mesh(board,mat),post=new T.Mesh(pole,steel);
    sign.position.copy(base);sign.position.y+=1.63;
    sign.rotation.y=Math.atan2(a.x-base.x,a.z-base.z);
    sign.scale.x=side;
    post.position.copy(base);post.position.y+=.83;
    scene.add(sign,post);
  }
}

function floresCosteiras(T,scene,L,point,altura,hash){
  const chunks=[],matrix=new T.Matrix4(),q=new T.Quaternion(),scale=new T.Vector3(),axis=new T.Vector3(0,1,0);
  const p=[],uv=[],idx=[],rgb=[];
  function vert(x,y,z,color){
    p.push(x,y,z);uv.push(.5,Math.min(1,y));rgb.push(...color);
  }
  for(let j=0;j<10;j++){
    const x=hash(j,0,22)-.5,z=hash(j,0,31)-.5,h=.65+.44*hash(j,0,23),o=p.length/3;
    for(const [dx,y] of [[-.008,0],[.008,0],[.004,h],[-.004,h]])vert(x+dx,y,z,[.06,.31,.018]);
    idx.push(o,o+1,o+2,o,o+2,o+3);
    for(let k=0;k<7;k++){
      const a=k*2*Math.PI/7,i=p.length/3;
      for(const [r,t] of [[0,0],[.046,-.024],[.082,0],[.046,.024]]){
        const zz=Math.sin(a)*r+Math.cos(a)*t;
        vert(x+Math.cos(a)*r-Math.sin(a)*t,h+.03*r-zz*.7,z+zz,r?[1.4,1.3,1.3]:[1,.46,.02]);
      }
      idx.push(i,i+1,i+2,i,i+2,i+3);
    }
  }
  const g=new T.BufferGeometry();
  for(const [name,data,n] of [['position',p,3],['uv',uv,2],['color',rgb,3]])g.setAttribute(name,new T.Float32BufferAttribute(data,n));
  g.setIndex(idx);g.computeVertexNormals();
  const material=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
  material.userData.vento='capim';material.userData.corDireta=true;
  for(let start=-100;start<L+100;start+=100){
    const mesh=new T.InstancedMesh(g,material,144);mesh.count=0;mesh.frustumCulled=false;
    for(let k=0;k<12;k++){
      const s=start+k*8+hash(start,k,15)*5;
      const lado=hash(start,k,32)>.78?1:-1;
      const cor=new T.Color([0xffca17,0xe1b1ff,0xfffbec][Math.floor(hash(start,k,22)*3)]);
      for(let j=0;j<12;j++){
        const d=s+hash(start+k,j,71)*5,l=lado*(7.86+hash(start+k,j,13)*2.2);
        const pos=point(d,l,altura(d,l)-.03);
        q.setFromAxisAngle(axis,hash(start+k,j,77)*1.5-.75);
        scale.setScalar(.69+hash(start+k,j,72)*.54);
        matrix.compose(pos,q,scale);mesh.setMatrixAt(mesh.count,matrix);mesh.setColorAt(mesh.count++,cor);
      }
    }
    mesh.name='flores-'+start;scene.add(mesh);chunks.push({mesh,start});
  }
  return s=>{for(const {mesh,start} of chunks)mesh.visible=start<s+125&&start+100>s-20;};
}

function criarCoresDaSerra(T,hash){
  const n=256,dados=new Uint8Array(n*n);
  for(let i=0;i<dados.length;i++)dados[i]=Math.floor(256*hash(i%n,Math.floor(i/n),827));
  const campo=new T.DataTexture(dados,n,n,T.RedFormat);
  campo.wrapS=campo.wrapT=T.RepeatWrapping;
  campo.magFilter=T.LinearFilter;
  campo.minFilter=T.LinearMipmapLinearFilter;
  campo.generateMipmaps=true;
  campo.needsUpdate=true;
  return mat=>{
    mat.customProgramCacheKey=()=>'serra18';
    mat.onBeforeCompile=shader=>{
      shader.uniforms.campo18={value:campo};
      shader.vertexShader='varying vec3 serra18;\n'+shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\n serra18=position;');
      shader.fragmentShader=`
        varying vec3 serra18;
        uniform sampler2D campo18;
        float mata18(vec2 v){return texture2D(campo18,(v+.5)/256.).r;}
      `+shader.fragmentShader.replace('#include <output_fragment>',`
        vec3 p=serra18;
        vec2 loc=p.xz+vec2(.27,-.49)*p.y;
        float longe=smoothstep(340.,1210.,distance(p,cameraPosition));
        float vale=mata18(loc*.026);
        vec2 faixa=loc+vec2(8.,13.)*(vale-.5);
        float bosque=.45*vale+.31*mata18(faixa*.104)+.24*mata18(faixa*.33);
        float dossel=mata18(faixa*.67);
        float sombra=smoothstep(.25,.72,bosque+.25*(dossel-.5));
        vec3 normalSerra=normalize(cross(dFdx(p),dFdy(p)));
        float luz=clamp(.5+.5*dot(normalSerra,normalize(vec3(.38,.75,.54))),0.,1.);
        float rocha=smoothstep(.55,.98,1.-abs(normalSerra.y)+.55*(bosque-.4)+.002*p.y);
        vec3 verde=mix(vec3(.009,.047,.052),vec3(.17,.31,.061),sombra*sombra);
        vec3 pedra=mix(vec3(.046,.074,.122),vec3(.29,.35,.34),sombra);
        vec3 encosta=mix(verde,pedra,rocha)*(.38+.73*luz)*(.67+.65*dossel);
        vec3 praia=vec3(.53,.51,.31)*(.65+.6*bosque);
        encosta=mix(praia,encosta,smoothstep(.25,1.3+bosque*3.,p.y));
        vec3 neblina=mix(vec3(.046,.142,.252),vec3(.19,.395,.59),longe);
        float bruma=.18+.58*longe+.13*(1.-smoothstep(0.,44.,p.y));
        outgoingLight=mix(encosta*.87+outgoingLight*.13,neblina,bruma);
        #include <output_fragment>`);
    };
  };
}
