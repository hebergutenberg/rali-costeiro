/* Plátanos costeiros CC0: LODs locais, textura PBR e instâncias por trecho. */
function criarLotesArvoresCosteirasInstanciadas(THREE,scene){
  const sources=[MODELO_PLATANO_COSTEIRO_LOD1,MODELO_PLATANO_COSTEIRO_LOD2,MODELO_PLATANO_COSTEIRO_LOD3];
  const models=sources.map(source=>{
    const data=decodificarGlbRali(THREE,source),parts=[];
    for(const node of data.json.nodes||[]){
      if(node.mesh===undefined)continue;
      const type=(node.name||'').toLowerCase().includes('leaves')?'leaf':'bark';
      for(const primitive of data.json.meshes[node.mesh].primitives){
        const geometry=geometriaPrimitivaRali(THREE,data,primitive);
        geometry.applyMatrix4(matrizNoGlbRali(THREE,node));
        if(type==='leaf'&&geometry.getAttribute('color')){const colors=geometry.getAttribute('color');for(let i=0;i<colors.count;i++){const r=colors.getX(i),g=colors.getY(i),b=colors.getZ(i);colors.setXYZ(i,.28+Math.pow(r,.72)*.72,.34+Math.pow(g,.72)*.66,.23+Math.pow(b,.72)*.60);}colors.needsUpdate=true;}
        const count=geometry.getAttribute('position').count;
        geometry.setAttribute('roadCoordEtapa2',new THREE.Float32BufferAttribute(new Float32Array(count*2),2));
        geometry.setAttribute('surfaceEtapa3',new THREE.Float32BufferAttribute(new Float32Array(count).fill(7),1));
        geometry.setAttribute('aoEtapa4',new THREE.Float32BufferAttribute(new Float32Array(count),1));
        geometry.setAttribute('roadEtapa4',geometry.getAttribute('roadCoordEtapa2'));
        geometry.computeBoundingSphere();parts.push({geometry,type});
      }
    }
    return parts;
  });
  // O LOD1 de galhos tem triângulos longos que viram uma lâmina no horizonte.
  // Mantemos suas folhas detalhadas e usamos os galhos/tronco estáveis do LOD2.
  const heroParts=[...models[1].filter(part=>part.type==='bark'),...models[0].filter(part=>part.type==='leaf').map(part=>({...part,heroLeaves:true}))];
  const loader=new THREE.TextureLoader();
  function texture(file,linear=false){const map=loader.load(`assets/${file}`);map.flipY=false;map.encoding=linear?THREE.LinearEncoding:THREE.sRGBEncoding;map.anisotropy=8;return map;}
  const materials={
    leaf:new THREE.MeshStandardMaterial({name:'folhas PBR de plátano',color:0xffffff,emissive:0x15290a,emissiveIntensity:.24,map:texture('coast-plane-leaves-color.png'),normalMap:texture('coast-plane-leaves-normal.png',true),normalScale:new THREE.Vector2(.24,.24),vertexColors:true,alphaTest:.5,roughness:.94,metalness:0,side:THREE.DoubleSide}),
    bark:new THREE.MeshStandardMaterial({name:'galhos e casca PBR de plátano',color:0xd8c29b,map:texture('coast-plane-bark-color.png'),normalMap:texture('coast-plane-bark-normal.png',true),normalScale:new THREE.Vector2(.38,.38),vertexColors:true,roughness:.92,metalness:0,side:THREE.DoubleSide}),
    heroLeaf:new THREE.MeshStandardMaterial({name:'folhas PBR de plátano LOD1',color:0xffffff,emissive:0x15290a,emissiveIntensity:.24,map:texture('coast-plane-leaves-color-lod1.png'),normalMap:texture('coast-plane-leaves-normal-lod1.png',true),normalScale:new THREE.Vector2(.30,.30),vertexColors:true,alphaTest:.5,roughness:.94,metalness:0,side:THREE.DoubleSide})
  };
  materials.leaf.userData.coastalFoliage=true;materials.heroLeaf.userData.coastalFoliage=true;
  const chunkSize=140,capacity=190,up=new THREE.Vector3(0,1,0),quat=new THREE.Quaternion(),scale=new THREE.Vector3(),matrix=new THREE.Matrix4(),chunks=new Map();
  function makeMeshes(parts,index,lod){return parts.map((part,i)=>{const mesh=new THREE.InstancedMesh(part.geometry,materials[part.type],capacity);mesh.name=`platano-lod${lod}-${part.type}-${index}-${i}`;mesh.count=0;mesh.frustumCulled=false;mesh.visible=false;mesh.userData.surfaceType=7;scene.add(mesh);return mesh;});}
  function heroTree(base,size,angle,parts){const group=new THREE.Group();group.name='plátano-costeiro-detalhe-lod1';group.position.copy(base);group.rotation.y=angle;group.scale.set(size*.88,size,size*.88);for(const part of parts){const material=part.heroLeaves?materials.heroLeaf:materials.bark,mesh=new THREE.Mesh(part.geometry,material);mesh.userData.surfaceType=7;group.add(mesh);}scene.add(group);return group;}
  function chunk(index){let c=chunks.get(index);if(c)return c;c={start:index*chunkSize,hero:[],high:makeMeshes(models[1],index,2),low:makeMeshes(models[2],index,3),highCount:0,lowCount:0};chunks.set(index,c);return c;}
  return {
    add(base,height,variant,angle,s,l){
      const c=chunk(Math.floor(s/chunkSize)),high=Math.abs(l)<25,roll=Math.sin(s*12.9898+l*78.233)*43758.5453,hero=high&&roll-Math.floor(roll)>.92;
      const size=height/22.46*[.92,1,1.08][variant%3];
      if(hero){c.hero.push(heroTree(base,size,angle,heroParts));return;}
      const slot=high?c.highCount++:c.lowCount++;
      if(slot>=capacity)throw new Error(`Limite de plátanos costeiros excedido no trecho ${c.start} m.`);
      const tint=.96+((variant*37+c.start)%9)/100;
      quat.setFromAxisAngle(up,angle);scale.set(size*.88,size,size*.88);matrix.compose(base,quat,scale);
      for(const mesh of high?c.high:c.low){mesh.setMatrixAt(slot,matrix);mesh.setColorAt(slot,new THREE.Color(tint,tint*.97,tint*.91));mesh.count=slot+1;}
    },
    finish(){for(const c of chunks.values())for(const mesh of [...c.high,...c.low]){mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;}},
    update(s){for(const c of chunks.values()){const near=c.start+chunkSize>=s-35&&c.start<=s+70,far=c.start+chunkSize>=s-100&&c.start<=s+240;for(const group of c.hero)group.visible=near;for(const mesh of c.high)mesh.visible=near&&c.highCount>0;for(const mesh of c.low)mesh.visible=far&&c.lowCount>0;}}
  };
}



