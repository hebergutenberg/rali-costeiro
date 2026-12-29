// Funcoes PBR e loader GLB compartilhados (modo costeiro e neve)
function criarMateriaisRali(THREE) {
  const loader = new THREE.TextureLoader();
  function mapa(nome, cor = false, repeticao = 1) {
    const textura = loader.load(`assets/${nome}`);
    // As superfícies do cenário usam UVs projetadas em metros; repetir evita
    // que a primeira texel da borda cubra quilômetros de terreno.
    textura.wrapS = textura.wrapT = THREE.RepeatWrapping;
    textura.repeat.set(repeticao, repeticao);
    textura.encoding = cor ? THREE.sRGBEncoding : THREE.LinearEncoding;
    textura.anisotropy=window.RALI_MOBILE?2:4;
    return textura;
  }
  const neveCor = mapa('snow01-color.jpg', true, 1);
  const neveNormal = mapa('snow01-normal.jpg', false, 1);
  const neveRough = mapa('snow01-roughness.jpg', false, 1);
  const neveSujaCor = mapa('snow03-color.jpg', true, 1);
  const neveSujaNormal = mapa('snow03-normal.jpg', false, 1);
  const neveSujaRough = mapa('snow03-roughness.jpg', false, 1);
  const rochaCor = mapa('rock01-color.jpg', true, 1);
  const rochaNormal = mapa('rock01-normal.jpg', false, 1);
  const rochaRough = mapa('rock01-roughness.jpg', false, 1);
  const cascaCor = mapa('pine-spruce-bark-color.png', true);
  const cascaNormal = mapa('pine-spruce-bark-normal.png');
  const agulhaCor = mapa('pine-spruce-needles-color.png', true);
  const agulhaNormal = mapa('pine-spruce-needles-normal.png');
  const nevePinhoCor = mapa('pine-spruce-snow-color.png', true);
  const nevePinhoNormal = mapa('pine-spruce-snow-normal.png');
  const pneuNormal = mapa('car-tire_normal.png');
  const carroceriaAO = mapa('car-body_ao.png');
  const coastAsphaltColor=mapa('coast-asphalt-color.jpg',true),coastAsphaltNormal=mapa('coast-asphalt-normal.jpg'),coastAsphaltRough=mapa('coast-asphalt-rough.jpg');
  const coastGrassColor=mapa('coast-ground-leafy-grass-color.jpg',true),coastGrassNormal=mapa('coast-ground-leafy-grass-normal.jpg'),coastGrassRough=mapa('coast-ground-leafy-grass-roughness.jpg');
  const neve = new THREE.MeshPhysicalMaterial({color:0xffffff,map:neveCor,normalMap:neveNormal,roughnessMap:neveRough,roughness:.94,metalness:0,clearcoat:0,clearcoatRoughness:1,normalScale:new THREE.Vector2(.42,.42),vertexColors:false,side:THREE.DoubleSide})
  const terreno = neve.clone();terreno.vertexColors=true;
  const neveMontanha = neve.clone();neveMontanha.vertexColors=true;
  const rocha = new THREE.MeshStandardMaterial({color:0xffffff,map:rochaCor,normalMap:rochaNormal,roughnessMap:rochaRough,roughness:.91,metalness:0,normalScale:new THREE.Vector2(.75,.75),vertexColors:true,side:THREE.DoubleSide});
  const pinhoCasca = new THREE.MeshStandardMaterial({color:0xffffff,map:cascaCor,normalMap:cascaNormal,roughness:.88,metalness:0,normalScale:new THREE.Vector2(.7,.7),vertexColors:true,side:THREE.DoubleSide});
  const pinhoAgulhas = new THREE.MeshStandardMaterial({color:0xffffff,map:agulhaCor,normalMap:agulhaNormal,roughness:.84,metalness:0,normalScale:new THREE.Vector2(.55,.55),vertexColors:true,alphaTest:.35,side:THREE.DoubleSide});
  const pinhoNeve = new THREE.MeshStandardMaterial({color:0xffffff,map:nevePinhoCor,normalMap:nevePinhoNormal,roughness:.86,metalness:0,normalScale:new THREE.Vector2(.48,.48),vertexColors:true,side:THREE.DoubleSide});
  function texturaCapimCosteiro(){const size=512,canvas=document.createElement('canvas');canvas.width=canvas.height=size;const ctx=canvas.getContext('2d'),pixels=ctx.createImageData(size,size);function hash(x,y,s=0){let n=(Math.imul(x|0,374761393)^Math.imul(y|0,668265263)^Math.imul(s|0,1442695041))|0;n=Math.imul(n^(n>>>13),1274126177);return((n^(n>>>16))>>>0)/4294967295;}for(let y=0;y<size;y++)for(let x=0;x<size;x++){const n=hash(x>>4,y>>4,1)*.55+hash(x>>2,y>>2,2)*.3+hash(x,y,3)*.15,k=(y*size+x)*4;pixels.data[k]=22+n*31;pixels.data[k+1]=62+n*50;pixels.data[k+2]=24+n*27;pixels.data[k+3]=255;}ctx.putImageData(pixels,0,0);const colors=['#315e34','#477a3d','#5c8b43','#729b4b','#88a953','#9eb763','#b1b967','#355c31','#416b36'];for(let i=0;i<23000;i++){const x=hash(i,1,31)*size,y=hash(i,2,31)*size,len=3+hash(i,3,31)*16,wide=.5+hash(i,4,31)*1.4,lean=(hash(i,5,31)-.5)*9;ctx.strokeStyle=colors[Math.floor(hash(i,6,31)*colors.length)];ctx.lineWidth=wide;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+lean-2,y-len*.55,x+lean,y-len);ctx.stroke();}const texture=new THREE.CanvasTexture(canvas);texture.encoding=THREE.sRGBEncoding;texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.anisotropy=window.RALI_MOBILE?2:8;texture.needsUpdate=true;return texture;}
  const costeira={
    asfalto:new THREE.MeshPhysicalMaterial({name:'Asfalto costeiro molhado PBR',map:coastAsphaltColor,normalMap:coastAsphaltNormal,roughnessMap:coastAsphaltRough,roughness:.68,metalness:.02,clearcoat:.18,clearcoatRoughness:.34,normalScale:new THREE.Vector2(.65,.65),side:THREE.DoubleSide}),
    grama:new THREE.MeshStandardMaterial({name:'Encosta costeira de grama e folhas PBR CC0',color:0xf2ffe4,emissive:0x071b04,emissiveIntensity:.15,map:coastGrassColor,normalMap:coastGrassNormal,roughnessMap:coastGrassRough,roughness:.92,metalness:0,normalScale:new THREE.Vector2(.62,.62),vertexColors:true,side:THREE.DoubleSide}),
    folha:new THREE.MeshStandardMaterial({name:'Folhas individuais de capim',color:0xffffff,emissive:0x092006,emissiveIntensity:.17,vertexColors:true,roughness:.95,metalness:0,side:THREE.DoubleSide})
  };
  return {neve,terreno,neveMontanha,rocha,pinhoCasca,pinhoAgulhas,pinhoNeve,neveSujaCor,neveSujaNormal,neveSujaRough,pneuNormal,carroceriaAO,costeira};
}

let cacheGlbCarroRali = null, cacheGlbPinheiroRali = null, cacheGlbPinheiroDetalheRali = null;
function decodificarGlbRali(THREE, base64) {
  const texto = atob(base64), bytes = new Uint8Array(texto.length);
  for (let i=0;i<texto.length;i++) bytes[i]=texto.charCodeAt(i);
  const view=new DataView(bytes.buffer), jsonLength=view.getUint32(12,true);
  const json=JSON.parse(new TextDecoder().decode(bytes.subarray(20,20+jsonLength)));
  let cursor=20+jsonLength, bin=null;
  while(cursor+8<=bytes.length){const length=view.getUint32(cursor,true),type=view.getUint32(cursor+4,true);if(type===0x004e4942)bin=bytes.subarray(cursor+8,cursor+8+length);cursor+=8+length;}
  if(!bin)throw new Error('GLB sem bloco bin?rio.');
  return {json,bin};
}
function dadosModeloRali(THREE, tipo) {
  if(tipo==='carro'){if(!cacheGlbCarroRali)cacheGlbCarroRali=decodificarGlbRali(THREE,typeof MODELO_CARRO_RALI_REALISTA!=='undefined'?MODELO_CARRO_RALI_REALISTA:MODELO_CARRO_RALI);return cacheGlbCarroRali;}
  if(tipo==='pinheiro-detalhe'){if(!cacheGlbPinheiroDetalheRali)cacheGlbPinheiroDetalheRali=decodificarGlbRali(THREE,MODELO_PINHEIRO_RALI_DETALHE);return cacheGlbPinheiroDetalheRali;}
  if(!cacheGlbPinheiroRali)cacheGlbPinheiroRali=decodificarGlbRali(THREE,MODELO_PINHEIRO_RALI);
  return cacheGlbPinheiroRali;
}
function componentesGlbRali(tipo) { return {SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT2:4,MAT3:9,MAT4:16}[tipo]||1; }
function lerAcessorRali(THREE, dado, index, floats=true) {
  const a=dado.json.accessors[index], b=dado.json.bufferViews[a.bufferView], n=componentesGlbRali(a.type), stride=b.byteStride||n*({5120:1,5121:1,5122:2,5123:2,5125:4,5126:4}[a.componentType]), start=(b.byteOffset||0)+(a.byteOffset||0), dv=new DataView(dado.bin.buffer,dado.bin.byteOffset,dado.bin.byteLength);
  if(!floats){const size={5121:1,5123:2,5125:4}[a.componentType]||2,out=new Uint32Array(a.count*n);for(let i=0;i<a.count;i++)for(let c=0;c<n;c++){const at=start+i*stride+c*size;out[i*n+c]=size===1?dv.getUint8(at):size===2?dv.getUint16(at,true):dv.getUint32(at,true);}return {array:out,itemSize:n,count:a.count};}
  const out=new Float32Array(a.count*n),size={5120:1,5121:1,5122:2,5123:2,5125:4,5126:4}[a.componentType];
  for(let i=0;i<a.count;i++)for(let c=0;c<n;c++){const at=start+i*stride+c*size;let v=a.componentType===5126?dv.getFloat32(at,true):a.componentType===5120?dv.getInt8(at):a.componentType===5121?dv.getUint8(at):a.componentType===5122?dv.getInt16(at,true):a.componentType===5123?dv.getUint16(at,true):dv.getUint32(at,true);if(a.normalized){if(a.componentType===5120)v=Math.max(-1,v/127);else if(a.componentType===5121)v/=255;else if(a.componentType===5122)v=Math.max(-1,v/32767);else if(a.componentType===5123)v/=65535;else if(a.componentType===5125)v/=4294967295;}out[i*n+c]=v;}
  return {array:out,itemSize:n,count:a.count};
}
function geometriaPrimitivaRali(THREE,dado,p){
  const g=new THREE.BufferGeometry(),attrs=p.attributes;
  for(const [semantic,name] of Object.entries(attrs)){const alvo=semantic==='_KEEP_UV'?'uv':semantic==='COLOR_0'?'color':semantic==='POSITION'?'position':semantic==='NORMAL'?'normal':semantic==='TEXCOORD_0'?'uv':null;if(!alvo)continue;const data=lerAcessorRali(THREE,dado,name,true);g.setAttribute(alvo,new THREE.BufferAttribute(data.array,data.itemSize));if(alvo==='uv')g.setAttribute('uv2',new THREE.BufferAttribute(data.array.slice(),2));}
  if(p.indices!==undefined)g.setIndex(new THREE.BufferAttribute(lerAcessorRali(THREE,dado,p.indices,false).array,1));
  if(!g.getAttribute('position'))throw new Error('Mesh sem atributo POSITION.');g.computeBoundingSphere();return g;
}
function matrizNoGlbRali(THREE,node){const m=new THREE.Matrix4();if(node.matrix)m.fromArray(node.matrix);else{const p=node.translation||[0,0,0],s=node.scale||[1,1,1],r=node.rotation||[0,0,0,1];m.compose(new THREE.Vector3(p[0],p[1],p[2]),new THREE.Quaternion(r[0],r[1],r[2],r[3]),new THREE.Vector3(s[0],s[1],s[2]));}return m;}
const cacheTexturasGlbCarroRali=new Map();
function texturaGlbCarroRali(THREE,dado,textureIndex,colorTexture){
  if(textureIndex===undefined)return null;
  const key=`${textureIndex}:${colorTexture?1:0}`;if(cacheTexturasGlbCarroRali.has(key))return cacheTexturasGlbCarroRali.get(key);
  const def=dado.json.textures?.[textureIndex],image=def&&dado.json.images?.[def.source];if(!image)return null;
  let url=image.uri;
  if(!url&&image.bufferView!==undefined){const view=dado.json.bufferViews[image.bufferView],bytes=dado.bin.subarray(view.byteOffset||0,(view.byteOffset||0)+view.byteLength);let binary='';for(let i=0;i<bytes.length;i+=32768)binary+=String.fromCharCode(...bytes.subarray(i,Math.min(i+32768,bytes.length)));url=`data:${image.mimeType||'application/octet-stream'};base64,${btoa(binary)}`;}
  if(!url)return null;
  const texture=new THREE.TextureLoader().load(url);texture.flipY=false;texture.encoding=colorTexture?THREE.sRGBEncoding:THREE.LinearEncoding;texture.anisotropy=window.RALI_MOBILE?2:8;cacheTexturasGlbCarroRali.set(key,texture);return texture;
}
function criarMateriaisCarroRali(THREE,dado,cor,recursos,prepararMaterial){
  return (dado.json.materials||[]).map((def,i)=>{
    const p=def.pbrMetallicRoughness||{}, f=p.baseColorFactor||[1,1,1,1], nome=`${def.name||`material-${i}`}${p.baseColorTexture?' paint_body':''}`.toLowerCase();
    const mat=new THREE.MeshPhysicalMaterial({name:def.name||`material-${i}`,color:new THREE.Color(f[0],f[1],f[2]),metalness:p.metallicFactor===undefined?0:p.metallicFactor,roughness:p.roughnessFactor===undefined?1:p.roughnessFactor,side:THREE.DoubleSide});
    const texturaCor=texturaGlbCarroRali(THREE,dado,p.baseColorTexture?.index,true),texturaMetalRough=texturaGlbCarroRali(THREE,dado,p.metallicRoughnessTexture?.index,false),texturaNormal=texturaGlbCarroRali(THREE,dado,def.normalTexture?.index,false);
    mat.userData.coastalRallyCar=Boolean(texturaCor);
    if(texturaCor)mat.map=texturaCor;if(texturaMetalRough){mat.roughnessMap=texturaMetalRough;mat.metalnessMap=texturaMetalRough;}if(texturaNormal){mat.normalMap=texturaNormal;const scale=def.normalTexture?.scale===undefined?1:def.normalTexture.scale;mat.normalScale.set(scale,scale);}
    if(def.alphaMode==='BLEND'){mat.transparent=true;mat.depthWrite=false;}if(def.alphaMode==='MASK')mat.alphaTest=def.alphaCutoff===undefined ? .5 : def.alphaCutoff;if(def.doubleSided===false)mat.side=THREE.FrontSide;
    if((nome.includes('paint_body')||nome.includes('livery_blue'))&&!texturaCor)mat.color.setHex(cor);
    if(nome.includes('paint')){mat.clearcoat=.72;mat.clearcoatRoughness=.18;mat.roughness=.24;mat.metalness=.12;if(recursos.carroceriaAO){mat.aoMap=recursos.carroceriaAO;mat.aoMapIntensity=.28;}}
    if(nome.includes('tire')){mat.roughness=.95;mat.normalMap=recursos.pneuNormal;mat.normalScale.set(.65,.65);}
    if(nome.includes('glass')){mat.roughness=.08;mat.metalness=.02;mat.clearcoat=.45;mat.clearcoatRoughness=.06;}
    if(nome.includes('chrome')||nome.includes('rim_')){mat.metalness=.72;mat.roughness=.24;}
    if(nome.includes('light_front')){mat.emissive.setHex(0xffe7bb);mat.emissiveIntensity=.3;}
    const coat=def.extensions?.KHR_materials_clearcoat;if(coat){mat.clearcoat=coat.clearcoatFactor===undefined?1:coat.clearcoatFactor;mat.clearcoatRoughness=coat.clearcoatRoughnessFactor||.1;}
    if(nome.includes('paint')){mat.clearcoat=.92;mat.clearcoatRoughness=.10;mat.roughness=texturaCor ? .28 : .24;mat.metalness=.14;mat.envMapIntensity=.95;}
    if(def.extensions?.KHR_materials_transmission)mat.transmission=def.extensions.KHR_materials_transmission.transmissionFactor||0;
    if(def.emissiveFactor)mat.emissive.setRGB(def.emissiveFactor[0],def.emissiveFactor[1],def.emissiveFactor[2]);
    if(prepararMaterial)prepararMaterial(mat,nome);
    return mat;
  });
}
function criarCarroRaliModelo(THREE,cor,placaJogador,recursos,prepararMaterial){
  const dado=dadosModeloRali(THREE,'carro'),json=dado.json, materiais=criarMateriaisCarroRali(THREE,dado,cor,recursos,prepararMaterial), cacheGeometrias=new Map(), raizes=new Map(), modelo=new THREE.Group();
  function construirNo(i){const def=json.nodes[i],no=new THREE.Group();no.name=def.name||`node-${i}`;matrizNoGlbRali(THREE,def).decompose(no.position,no.quaternion,no.scale);if(def.mesh!==undefined){const malha=json.meshes[def.mesh];for(const primitive of malha.primitives){const key=JSON.stringify(primitive.attributes)+'|'+primitive.indices;if(!cacheGeometrias.has(key))cacheGeometrias.set(key,geometriaPrimitivaRali(THREE,dado,primitive));const material=primitive.material===undefined?materiais[0]:materiais[primitive.material];no.add(new THREE.Mesh(cacheGeometrias.get(key),material));}}for(const child of def.children||[])no.add(construirNo(child));raizes.set(no.name,no);return no;}
  const sceneDef=json.scenes[json.scene||0];for(const i of sceneDef.nodes||[])modelo.add(construirNo(i));
  const orientado=new THREE.Group();orientado.rotation.y=Math.PI;orientado.add(modelo);const carro=new THREE.Group();carro.add(orientado);carro.userData.partesRali=raizes;carro.userData.rodas=['wheel_FL','wheel_FR','wheel_RL','wheel_RR','FrontLeftWheel','FrontRightWheel','RearLeftWheel','RearRightWheel'].map(n=>raizes.get(n)).filter(Boolean);carro.userData.direcionais=['steer_FL','steer_FR','FrontLeftSteer','FrontRightSteer'].map(n=>raizes.get(n)).filter(Boolean);
  if(placaJogador){const canvas=document.createElement('canvas');canvas.width=384;canvas.height=96;const ctx=canvas.getContext('2d');ctx.fillStyle='#f5f6f3';ctx.fillRect(0,0,384,96);ctx.fillStyle='#132b32';ctx.font='bold 64px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('RALI 01',192,50);const tex=new THREE.CanvasTexture(canvas);tex.encoding=THREE.sRGBEncoding;tex.anisotropy=window.RALI_MOBILE?2:4;const plate=new THREE.Mesh(new THREE.PlaneGeometry(.72,.18),new THREE.MeshStandardMaterial({map:tex,roughness:.65,metalness:0,side:THREE.DoubleSide}));plate.name='placa-traseira';plate.position.set(0,.60,-1.97);plate.rotation.y=Math.PI;modelo.add(plate);}
  carro.userData.tamanhoRoda=.35;return carro;
}
function criarPinheirosInstanciadosRali(THREE,scene,recursos,capacidade=600){
  const dado=dadosModeloRali(THREE,'pinheiro'),dadoDetalhe=dadosModeloRali(THREE,'pinheiro-detalhe');
  function lerPartes(modelo,detalhe){const partes=[];for(const def of modelo.json.nodes){if(def.mesh===undefined)continue;const nome=(def.name||'').toLowerCase();for(const primitive of modelo.json.meshes[def.mesh].primitives){const geo=geometriaPrimitivaRali(THREE,modelo,primitive);geo.applyMatrix4(matrizNoGlbRali(THREE,def));geo.computeBoundingSphere();partes.push({geo,needles:nome.includes('needles'),snow:nome.includes('snow'),name:def.name,detalhe});}}return partes;}
  const partesBaixas=lerPartes(dado,false),partesDetalhadas=lerPartes(dadoDetalhe,true);
  const escalaVariante=[.88,1,1.12],q=new THREE.Quaternion(),m=new THREE.Matrix4(),v=new THREE.Vector3(),faixas=new Map(),lote=120;
  function criarMeshes(partes,index){return partes.map(parte=>{const material=parte.snow?recursos.pinhoNeve:parte.needles?recursos.pinhoAgulhas:recursos.pinhoCasca,mesh=new THREE.InstancedMesh(parte.geo,material,capacidade);mesh.name=`pinheiro:${parte.name}:${parte.detalhe?'detalhe':'lod'}:faixa-${index}`;mesh.count=0;mesh.userData.surfaceType=7;mesh.frustumCulled=false;mesh.visible=false;scene.add(mesh);return {mesh,needles:parte.needles,snow:parte.snow};});}
  function criarFaixa(index){const faixa={inicio:index*lote,meshes:criarMeshes(partesBaixas,index),detalhes:criarMeshes(partesDetalhadas,index),count:0};faixas.set(index,faixa);return faixa;}
  function colorir(item,slot,neve){if(item.snow)v.set(.78+neve*.22,.83+neve*.17,.88+neve*.12);else if(item.needles)v.set(1-neve*.025,1-neve*.015,1);else{const gelo=neve*.08;v.set(1-gelo*.08,1-gelo*.045,1);}item.mesh.setColorAt(slot,v);}
  return {
    adicionar(base,h,variant,ang,neve){
      const index=Math.floor((base.roadS||0)/lote),faixa=faixas.get(index)||criarFaixa(index),slot=faixa.count,escala=h/10.48*escalaVariante[variant%3];
      if(slot>=capacidade)throw new Error(`Faixa de pinheiros excedeu a capacidade em ${index*lote} m.`);
      q.setFromAxisAngle(new THREE.Vector3(0,1,0),ang);m.compose(new THREE.Vector3(base.x,base.y,base.z),q,new THREE.Vector3(escala,escala,escala));
      for(const item of [...faixa.meshes,...faixa.detalhes]){item.mesh.setMatrixAt(slot,m);colorir(item,slot,neve);}
      faixa.count++;
    },
    finalizar(){for(const faixa of faixas.values())for(const item of [...faixa.meshes,...faixa.detalhes]){item.mesh.count=faixa.count;item.mesh.instanceMatrix.needsUpdate=true;if(item.mesh.instanceColor)item.mesh.instanceColor.needsUpdate=true;}},
    atualizar(s){for(const faixa of faixas.values()){const fim=faixa.inicio+lote,detalhePerto=fim>=s-60&&faixa.inicio<=s+120;const lodVisivel=!detalhePerto&&fim>=s-120&&faixa.inicio<=s+480;for(const item of faixa.meshes)item.mesh.visible=lodVisivel;for(const item of faixa.detalhes)item.mesh.visible=detalhePerto;}}
  };
}




