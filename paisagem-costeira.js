/* Paisagens estruturais exclusivas para os 6 mundos: coastal, sakura-dusk, aurora-night, alpine-snow, storm-cliff e sky-viaduct. */
function criarPaisagemCosteiraEtapa13(THREE,scene,point,comprimento,seed,marcarArvore,recursos,clima=null){
  const isMobilePC=Boolean(window.RALI_MOBILE);
  const layout=clima?.layout||'coastal';
  const isSky=layout==='sky-viaduct';
  const isSnow=layout==='alpine-snow';
  const isStorm=layout==='storm-cliff';
  const isNight=layout==='aurora-night';
  const isSakura=layout==='sakura-dusk';
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
  const hash=(a,b=0,c=0)=>{let n=(Math.imul(a|0,374761393)+Math.imul(b|0,668265263)+seed+Math.imul(c|0,1442695041))|0;n=Math.imul(n^(n>>>13),1274126177);return((n^(n>>>16))>>>0)/4294967295;};
  const noise=(s,l,salt=0)=>{const x=s/19,y=l/13,ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy,u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy);const a=hash(ix,iy,salt),b=hash(ix+1,iy,salt),c=hash(ix,iy+1,salt),d=hash(ix+1,iy+1,salt);return (a+(b-a)*u)*(1-v)+(c+(d-c)*u)*v;};
  const nivelMar=0,shoreline=45;
  function altura(s,l){
    const d=Math.abs(l);
    if(d<=7.16)return .015*Math.sin(s*.14+l*.35);
    if(l>8.75){
      const bank=smooth(8.75,shoreline,l),ridge=1.35+Math.sin(s*.006+l*.08)*.35,roadY=point(s,0,0).y;
      return ridge*(1-bank)-roadY*bank;
    }
    if(l>7.16)return isSnow?.35+(l-7.16)*.45:.14+(l-7.16)*.16;
    const rise=smooth(7.1,isStorm?13:19,d);
    const broad=Math.sin(s*.008+l*.024)*2.5+Math.sin(s*.021-l*.015)*1.1+Math.max(0,Math.sin(s*.003+l*.006))*6;
    const cliffBoost=isStorm?smooth(7.5,24,d)*8.5:0;
    const snowBank=isSnow?smooth(7.15,8.6,d)*(1-smooth(9.8,13.5,d))*.95:0;
    return rise*(.10*(d-7)+broad+Math.max(0,d-28)*.11)+cliffBoost+snowBank;
  }
  function attrGeometry(pos,uv,road,surface,ao,index,color){
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    g.setAttribute('roadCoordEtapa2',new THREE.Float32BufferAttribute(road,2));
    g.setAttribute('surfaceEtapa3',new THREE.Float32BufferAttribute(surface,1));
    g.setAttribute('aoEtapa4',new THREE.Float32BufferAttribute(ao,1));
    g.setAttribute('roadEtapa4',g.getAttribute('roadCoordEtapa2'));
    if(color)g.setAttribute('color',new THREE.Float32BufferAttribute(color,3));
    g.setIndex(index);
    g.computeVertexNormals();
    g.computeBoundingSphere();
    return g;
  }
  function addSurfaceAttributes(geometry,surface=7){
    const count=geometry.getAttribute('position').count;
    geometry.setAttribute('roadCoordEtapa2',new THREE.Float32BufferAttribute(new Float32Array(count*2),2));
    geometry.setAttribute('roadEtapa4',geometry.getAttribute('roadCoordEtapa2'));
    geometry.setAttribute('surfaceEtapa3',new THREE.Float32BufferAttribute(new Float32Array(count).fill(surface),1));
    geometry.setAttribute('aoEtapa4',new THREE.Float32BufferAttribute(new Float32Array(count),1));
  }
  function strip(from,to,left,right,y,material,name,step=3,surface=9){
    const p=[],uv=[],rc=[],sf=[],ao=[],idx=[],n=Math.ceil((to-from)/step);
    for(let i=0;i<=n;i++){
      const s=from+i*step;
      for(const l of [left,right]){
        const q=point(s,l,typeof y==='function'?y(s,l):y);
        p.push(q.x,q.y,q.z);uv.push(s/4,l/4);rc.push(s+1,l);sf.push(surface);ao.push(0);
      }
    }
    for(let i=0;i<n;i++){const a=i*2;idx.push(a,a+1,a+2,a+1,a+3,a+2);}
    const g=attrGeometry(p,uv,rc,sf,ao,idx,null);
    const m=new THREE.Mesh(g,material);m.name=name;scene.add(m);return m;
  }

  // --- ASFALTO PRÓPRIO ---
  const roadSides=[-7.16,-5.1,-2.55,0,2.55,5.1,7.16],roadPos=[],roadUv=[],roadCoord=[],roadSurface=[],roadAo=[],roadIndex=[],roadRows=Math.ceil((comprimento+360)/2.5);
  for(let r=0;r<=roadRows;r++){
    const s=-180+r*2.5;
    for(const l of roadSides){
      const p=point(s,l,.025+Math.sin(s*.13+l*.7)*.012);
      roadPos.push(p.x,p.y,p.z);roadUv.push(s/4.2,l/4.2);roadCoord.push(s+1,l);roadSurface.push(9);roadAo.push(0);
    }
  }
  for(let r=0;r<roadRows;r++)for(let j=0;j<roadSides.length-1;j++){
    const a=r*roadSides.length+j,b=a+roadSides.length,c=a+1,d=b+1;
    roadIndex.push(a,c,b,b,c,d);
  }
  const roadGeo=attrGeometry(roadPos,roadUv,roadCoord,roadSurface,roadAo,roadIndex,null);
  roadGeo.setAttribute('geloE7',roadGeo.getAttribute('surfaceEtapa3'));
  roadGeo.setAttribute('estradaE7',roadGeo.getAttribute('roadCoordEtapa2'));
  recursos.costeira.asfalto.userData.surfaceType=9;
  if(isSky)recursos.costeira.asfalto.color.setHex(0x6e7874);
  const road=new THREE.Mesh(roadGeo,recursos.costeira.asfalto);
  road.name='asfalto-molhado-pbr-reflexo';
  road.frustumCulled=false;
  scene.add(road);

  // Faixas da estrada exclusivas por mundo!
  const lineMode=clima?.centerLine||'yellow';
  const edgeColor=isSky?0x26f2ff:(isNight?0xdce8f8:0xe6e8d9);
  const edgeMat=isSky
    ? new THREE.MeshBasicMaterial({color:0x26f2ff,toneMapped:false})
    : new THREE.MeshPhysicalMaterial({color:edgeColor,roughness:.42,metalness:.01,clearcoat:.22});
  if(isSky)edgeMat.userData.corDireta=true;
  strip(-180,comprimento+180,isSky?-6.95:-6.9,isSky?-6.66:-6.78,.066,edgeMat,'faixa-lateral-esquerda');
  strip(-180,comprimento+180,isSky?6.66:6.78,isSky?6.95:6.9,.066,edgeMat,'faixa-lateral-direita');

  if(lineMode==='double-white'){
    const wMat=new THREE.MeshPhysicalMaterial({color:0xf6f6f2,roughness:.32,metalness:.01,clearcoat:.3});
    strip(-170,comprimento+170,-.22,-.07,.068,wMat,'linha-branca-esq',2.5);
    strip(-170,comprimento+170,.07,.22,.068,wMat,'linha-branca-dir',2.5);
  }else if(lineMode==='orange'){
    const oMat=new THREE.MeshBasicMaterial({color:0xff9d1c,toneMapped:false});
    oMat.userData.corDireta=true;
    for(let s=-170;s<comprimento+170;s+=16)strip(s,s+7.5,-.10,.10,.068,oMat,`linha-laranja-${s}`,2.5);
  }else if(lineMode==='cyan-none'){
    const segMat=new THREE.MeshBasicMaterial({color:0x769aa0,transparent:true,opacity:.35});
    segMat.userData.corDireta=true;
    for(let s=-170;s<comprimento+170;s+=14)strip(s,s+1.2,-.06,.06,.066,segMat,`linha-celeste-${s}`,1.2);
  }else{
    const centerMat=new THREE.MeshPhysicalMaterial({color:0xffbb14,roughness:.34,metalness:.01,clearcoat:.28});
    centerMat.emissive.setHex(0x926100);
    strip(-170,comprimento+170,-.102,.102,.066,centerMat,'linha-amarela-continua',2);
  }

  // Pórtico oficial de CHEGADA em s = comprimento
  function criarPorticoChegada(){
    const gCanvas=document.createElement('canvas');gCanvas.width=512;gCanvas.height=128;
    const gCtx=gCanvas.getContext('2d');
    for(let row=0;row<4;row++)for(let col=0;col<16;col++){
      gCtx.fillStyle=(row+col)%2?'#111820':'#f6f8f5';
      gCtx.fillRect(col*32,row*32,32,32);
    }
    gCtx.fillStyle=isSky?'#26f2ff':'#ffce22';gCtx.fillRect(148,26,216,76);
    gCtx.fillStyle='#0d1926';gCtx.font='900 44px Arial';gCtx.textAlign='center';gCtx.textBaseline='middle';
    gCtx.fillText('CHEGADA',256,65);
    const bannerTex=new THREE.CanvasTexture(gCanvas);bannerTex.encoding=THREE.sRGBEncoding;
    const bannerMat=new THREE.MeshBasicMaterial({map:bannerTex,side:THREE.DoubleSide});
    bannerMat.userData.corDireta=true;
    const pillarMat=new THREE.MeshStandardMaterial({color:isSky?0x223842:0x2b3642,roughness:.5,metalness:.6});
    const fL=point(comprimento,-7.6,0),fR=point(comprimento,7.6,0),fC=point(comprimento,0,0),fA=point(comprimento+1,0,0);
    const yaw=Math.atan2(fA.x-fC.x,fA.z-fC.z);
    const pGeo=new THREE.BoxGeometry(.42,7.2,.42);
    const pL=new THREE.Mesh(pGeo,pillarMat);pL.position.set(fL.x,fL.y+3.6,fL.z);pL.rotation.y=yaw;
    const pR=new THREE.Mesh(pGeo,pillarMat);pR.position.set(fR.x,fR.y+3.6,fR.z);pR.rotation.y=yaw;
    const bGeo=new THREE.BoxGeometry(15.6,1.65,.35);
    const banner=new THREE.Mesh(bGeo,bannerMat);banner.position.set(fC.x,fC.y+6.5,fC.z);banner.rotation.y=yaw;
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

  // =========================================================================
  // LAYOUT EXCLUSIVO 1: SKY VIADUCT (Circuito Celeste acima das nuvens!)
  // =========================================================================
  if(isSky){
    const deckMat=new THREE.MeshStandardMaterial({color:0x424d4a,roughness:.76,metalness:.22,side:THREE.DoubleSide});
    deckMat.userData.surfaceType=7;
    const wallMat=new THREE.MeshStandardMaterial({color:0x33403f,roughness:.68,metalness:.34,side:THREE.DoubleSide});
    wallMat.userData.surfaceType=7;
    const vineMat=new THREE.MeshStandardMaterial({color:0x3f612a,roughness:.9,side:THREE.DoubleSide});
    vineMat.userData.surfaceType=7;

    // Face inferior estrutural + muretas laterais curvas dos dois lados
    strip(-180,comprimento+180,-7.9,7.9,-.48,deckMat,'viaduto-base',5,7);
    for(const side of [-1,1]){
      const wallVerts=[],wallFaces=[];
      const prof=side<0?[[-7.18,.04],[-7.28,.95],[-7.72,1.12],[-8.1,.0],[-8.1,-.48]]:[[7.18,.04],[7.28,.95],[7.72,1.12],[8.1,.0],[8.1,-.48]];
      for(let s=-180;s<=comprimento+180;s+=4){
        const st=wallVerts.length/3;
        for(const [l,h] of prof){
          const v=point(s,l,h);
          wallVerts.push(v.x,v.y,v.z);
        }
        if(st)for(let j=1;j<prof.length;j++){
          const a=st+j,b=a-prof.length;
          wallFaces.push(a-1,b-1,a,a,b-1,b);
        }
      }
      const wg=new THREE.BufferGeometry();
      wg.setAttribute('position',new THREE.Float32BufferAttribute(wallVerts,3));
      wg.setIndex(wallFaces);wg.computeVertexNormals();addSurfaceAttributes(wg);
      const wm=new THREE.Mesh(wg,wallMat);wm.name=`viaduto-barreira-${side>0?'dir':'esq'}`;scene.add(wm);
    }

    // Pilares de concreto descendo para o mar de nuvens (InstancedMesh)
    const pCount=Math.ceil((comprimento+240)/42);
    const pGeo=new THREE.BoxGeometry(2.6,64,2.6);addSurfaceAttributes(pGeo);
    const pMesh=new THREE.InstancedMesh(pGeo,wallMat,pCount*2);
    pMesh.name='viaduto-pilares-inst';pMesh.frustumCulled=false;
    const pm=new THREE.Matrix4(),pq=new THREE.Quaternion(),ps=new THREE.Vector3(1,1,1),pp=new THREE.Vector3();
    let pi=0;
    for(let s=-100;s<comprimento+140;s+=42){
      for(const side of [-5.2,5.2]){
        const v=point(s,side,-32.4);
        pp.copy(v);pm.compose(pp,pq,ps);pMesh.setMatrixAt(pi++,pm);
      }
    }
    pMesh.count=pi;pMesh.instanceMatrix.needsUpdate=true;scene.add(pMesh);

    // Tufo de vinhas verdes ao longo das barreiras do viaduto (InstancedMesh)
    const vGeo=new THREE.BoxGeometry(1.1,.55,2.4);addSurfaceAttributes(vGeo);
    const vMesh=new THREE.InstancedMesh(vGeo,vineMat,Math.ceil((comprimento+180)/14)*2);
    vMesh.name='viaduto-vinhas-inst';vMesh.frustumCulled=false;
    let vi=0;
    for(let s=-80;s<comprimento+100;s+=14){
      if(hash(s,2,901)<0.35)continue;
      const side=hash(s,3,902)>0.5?1:-1;
      const p=point(s,side*7.55,1.02);
      const a=point(s+1,side*7.55,1.02);
      pq.setFromAxisAngle(new THREE.Vector3(0,1,0),Math.atan2(a.x-p.x,a.z-p.z));
      ps.set(.6+hash(s,4,903)*.7,.7+hash(s,5,904)*.8,.7+hash(s,6,905)*.9);
      pp.copy(p);pm.compose(pp,pq,ps);vMesh.setMatrixAt(vi++,pm);
    }
    vMesh.count=vi;vMesh.instanceMatrix.needsUpdate=true;scene.add(vMesh);

    // Mar de Nuvens Douradas em 2 camadas deslizando sob o viaduto!
    const cc=document.createElement('canvas');cc.width=cc.height=256;
    const cctx=cc.getContext('2d');
    cctx.fillStyle='#c9be84';cctx.fillRect(0,0,256,256);
    for(let i=0;i<160;i++){
      const x=hash(i,1,711)*256,y=hash(i,2,711)*256,r=18+hash(i,3,711)*42;
      const g=cctx.createRadialGradient(x,y,2,x,y,r);
      g.addColorStop(0,'rgba(255,248,208,0.85)');
      g.addColorStop(0.55,'rgba(232,224,162,0.45)');
      g.addColorStop(1,'rgba(201,190,132,0)');
      cctx.fillStyle=g;cctx.beginPath();cctx.arc(x,y,r,0,Math.PI*2);cctx.fill();
    }
    const cloudTex=new THREE.CanvasTexture(cc);
    cloudTex.encoding=THREE.sRGBEncoding;cloudTex.wrapS=cloudTex.wrapT=THREE.RepeatWrapping;cloudTex.repeat.set(14,14);
    const cloudMat1=new THREE.MeshBasicMaterial({map:cloudTex,color:0xece4bd,transparent:true,opacity:.96,fog:true});
    cloudMat1.userData.corDireta=true;
    const cloudSea=new THREE.Mesh(new THREE.PlaneGeometry(2400,2400),cloudMat1);
    cloudSea.rotation.x=-Math.PI/2;cloudSea.position.y=-36;cloudSea.name='mar-de-nuvens-douradas';
    scene.add(cloudSea);

    const cloudTex2=cloudTex.clone();cloudTex2.needsUpdate=true;cloudTex2.repeat.set(9,9);
    const cloudMat2=new THREE.MeshBasicMaterial({map:cloudTex2,color:0xe4e8c4,transparent:true,opacity:.52,depthWrite:false,fog:true});
    cloudMat2.userData.corDireta=true;
    const cloudSea2=new THREE.Mesh(new THREE.PlaneGeometry(2200,2200),cloudMat2);
    cloudSea2.rotation.x=-Math.PI/2;cloudSea2.position.y=-20;cloudSea2.name='nuvens-camada-alta';
    scene.add(cloudSea2);

    criarPorticoChegada();
    return {
      terrain:road,
      road,
      sea:null,
      update(time,s=0){
        const c=point(s+80,0,0);
        cloudSea.position.x=c.x;cloudSea.position.z=c.z;
        cloudSea2.position.x=c.x;cloudSea2.position.z=c.z;
        cloudTex.offset.set(time*0.008,-time*0.012);
        cloudTex2.offset.set(-time*0.014,time*0.009);
      }
    };
  }

  // =========================================================================
  // LAYOUTS TERRESTRES (coastal, sakura-dusk, aurora-night, alpine-snow, storm-cliff)
  // =========================================================================
  const sideRows=[-150,-115,-86,-62,-44,-32,-23,-16,-11,-8,-7.16,-6.85,6.85,7.16,8,8.75,9,10,11.5,13.2,17,22,28,35,shoreline];
  const terrainPos=[],terrainUv=[],terrainRoad=[],terrainSurface=[],terrainAo=[],terrainColor=[],terrainIndex=[],rowStep=4,rowCount=Math.ceil((comprimento+360)/rowStep),terrainTint=new THREE.Color();
  const groundRightHex=clima?.groundRight??0x849497,groundLeftHex=clima?.groundLeft??0x8db562,groundEdgeHex=clima?.groundEdge??(isSnow?0xeef4fa:0xc3d99a);
  for(let r=0;r<=rowCount;r++){
    const s=-180+r*rowStep;
    for(const l of sideRows){
      const p=point(s,l,altura(s,l));
      terrainPos.push(p.x,p.y,p.z);
      terrainUv.push(s/(isSnow?4.5:2.6),l/(isSnow?4.5:2.6));
      terrainRoad.push(s+1,l);
      terrainSurface.push(l>=8.8?8:7);
      terrainAo.push(0);
      const n=noise(s,l,11),soil=smooth(28,86,Math.abs(l));
      terrainTint.setHex(l>=8.8?groundRightHex:l<0?groundLeftHex:groundEdgeHex);
      const f=isSnow?(.92+n*.10):(.82+n*.34)*(1-soil*.12);
      terrainColor.push(terrainTint.r*f,terrainTint.g*f,terrainTint.b*f);
    }
  }
  for(let r=0;r<rowCount;r++)for(let j=0;j<sideRows.length-1;j++){
    const a=r*sideRows.length+j,b=a+sideRows.length,c=a+1,d=b+1;
    if(sideRows[j]>=-7.17&&sideRows[j+1]<=7.17)continue;
    terrainIndex.push(a,c,b,b,c,d);
  }
  const terrainGeo=attrGeometry(terrainPos,terrainUv,terrainRoad,terrainSurface,terrainAo,terrainIndex,terrainColor);
  let terrainMat=recursos.costeira.grama;
  if(isSnow&&recursos.neve){
    terrainMat=recursos.neve.clone();
    terrainMat.vertexColors=true;
    terrainMat.color.setHex(0xffffff);
  }else if(isStorm&&recursos.rocha){
    terrainMat=recursos.rocha.clone();
    terrainMat.vertexColors=true;
    terrainMat.roughness=0.62;
    terrainMat.color.setHex(0x8a959e);
  }else if(isNight){
    terrainMat=recursos.costeira.grama.clone();
    terrainMat.color.setHex(0x706a80);
    terrainMat.emissive.setHex(0x09040e);
    terrainMat.emissiveIntensity=0.08;
  }
  const terrain=new THREE.Mesh(terrainGeo,terrainMat);
  terrain.name=isSnow?'encosta-neve-pbr':isStorm?'paredao-basalto-pbr':'encosta-costeira-pbr';
  terrain.frustumCulled=false;
  scene.add(terrain);

  // Muro de concreto / Barreira New Jersey esquerda exclusiva para sakura-dusk e storm-cliff
  if(isStorm||isSakura){
    const wallMat=new THREE.MeshStandardMaterial({color:isStorm?0x6e747a:0x8c8780,roughness:.88,metalness:.05,side:THREE.DoubleSide});
    wallMat.userData.surfaceType=7;
    const prof=isStorm?[[-7.18,.0],[-7.28,.96],[-7.68,1.02],[-7.88,.0]]:[[-7.35,.0],[-7.38,1.18],[-7.85,1.18],[-7.88,.0]];
    const wv=[],wf=[];
    for(let s=-150;s<=comprimento+150;s+=4){
      const base=altura(s,-7.55),st=wv.length/3;
      for(const [l,h] of prof){const v=point(s,l,base+h);wv.push(v.x,v.y,v.z);}
      if(st)for(let j=1;j<prof.length;j++){const a=st+j,b=a-prof.length;wf.push(a-1,b-1,a,a,b-1,b);}
    }
    const wg=new THREE.BufferGeometry();wg.setAttribute('position',new THREE.Float32BufferAttribute(wv,3));wg.setIndex(wf);wg.computeVertexNormals();addSurfaceAttributes(wg);
    const wm=new THREE.Mesh(wg,wallMat);wm.name=isStorm?'barreira-new-jersey':'muro-concreto-sakura';scene.add(wm);
  }

  // Guarda-corpo direito (substituído por balizadores de neve em alpine-snow!)
  if(!isSnow){
    const railMaterial=new THREE.MeshStandardMaterial({name:'aço galvanizado do guarda-corpo',color:isNight?0x7e8a98:0x9db8b8,roughness:.38,metalness:.54,side:THREE.DoubleSide});
    railMaterial.userData.surfaceType=7;
    const perfil=[[7.78,.48],[7.69,.54],[7.69,.58],[7.765,.65],[7.69,.72],[7.69,.76],[7.78,.82]];
    const trilho=[],faces=[];
    for(let s=-150;s<=comprimento+150;s+=2){
      const base=altura(s,7.83),start=trilho.length/3;
      for(const [l,h] of perfil){const v=point(s,l,base+h);trilho.push(v.x,v.y,v.z);}
      if(start)for(let j=1;j<perfil.length;j++){const a=start+j,b=a-perfil.length;faces.push(a-1,b-1,a,a,b-1,b);}
    }
    const geoTrilho=new THREE.BufferGeometry();geoTrilho.setAttribute('position',new THREE.Float32BufferAttribute(trilho,3));geoTrilho.setIndex(faces);geoTrilho.computeVertexNormals();addSurfaceAttributes(geoTrilho);
    const defensa=new THREE.Mesh(geoTrilho,railMaterial);defensa.name='defensa-metalica-costeira';scene.add(defensa);
    const postGeometry=new THREE.BoxGeometry(.09,.86,.12);addSurfaceAttributes(postGeometry);
    const postMesh=new THREE.InstancedMesh(postGeometry,railMaterial,Math.ceil((comprimento+300)/6));postMesh.name='montantes-do-guarda-corpo-costeiro';postMesh.frustumCulled=false;
    const postPosition=new THREE.Vector3(),postScale=new THREE.Vector3(1,1,1),postMatrix=new THREE.Matrix4(),postQuaternion=new THREE.Quaternion();let postCount=0;
    for(let s=-150;s<comprimento+150;s+=6){const l=7.83,base=point(s,l,altura(s,l)+.43);postPosition.copy(base);postMatrix.compose(postPosition,postQuaternion,postScale);postMesh.setMatrixAt(postCount++,postMatrix);}
    postMesh.count=postCount;postMesh.instanceMatrix.needsUpdate=true;scene.add(postMesh);
  }else{
    // Balizadores de neve vermelho/branco nas duas bordas
    const postGeo=new THREE.BoxGeometry(.12,1.15,.12);addSurfaceAttributes(postGeo);
    const capGeo=new THREE.BoxGeometry(.14,.28,.14);addSurfaceAttributes(capGeo);
    const whitePost=new THREE.MeshStandardMaterial({color:0xf2f4f7,roughness:.6});whitePost.userData.surfaceType=7;
    const redCap=new THREE.MeshBasicMaterial({color:0xff3c28,toneMapped:false});redCap.userData.corDireta=true;
    const total=Math.ceil((comprimento+260)/22)*2;
    const pMesh=new THREE.InstancedMesh(postGeo,whitePost,total);pMesh.frustumCulled=false;
    const cMesh=new THREE.InstancedMesh(capGeo,redCap,total);cMesh.frustumCulled=false;
    const m=new THREE.Matrix4(),q=new THREE.Quaternion(),sc=new THREE.Vector3(1,1,1),v=new THREE.Vector3();
    let idx=0;
    for(let s=-110;s<comprimento+140;s+=22){
      for(const l of [-7.55,7.55]){
        const b=point(s,l,altura(s,l));
        v.set(b.x,b.y+.57,b.z);m.compose(v,q,sc);pMesh.setMatrixAt(idx,m);
        v.set(b.x,b.y+.98,b.z);m.compose(v,q,sc);cMesh.setMatrixAt(idx,m);
        idx++;
      }
    }
    pMesh.count=cMesh.count=idx;pMesh.instanceMatrix.needsUpdate=true;cMesh.instanceMatrix.needsUpdate=true;
    pMesh.name='balizadores-neve-postes';cMesh.name='balizadores-neve-faixas';
    scene.add(pMesh,cMesh);
  }

  // Postes de energia de madeira (exceto aurora-night, que tem postes modernos de rodovia com braço duplo acesos!)
  if(!isNight){
    const poleMaterial=new THREE.MeshStandardMaterial({name:'madeira escura dos postes costeiros',color:isSnow?0x4c4842:0x594c3d,roughness:.9,metalness:0});poleMaterial.userData.surfaceType=7;
    const poleGeometry=new THREE.BoxGeometry(.18,8.5,.18);addSurfaceAttributes(poleGeometry);
    const poleMesh=new THREE.InstancedMesh(poleGeometry,poleMaterial,Math.ceil((comprimento+192)/48));poleMesh.name='postes-de-energia-costeiros';poleMesh.frustumCulled=false;
    const crossGeometry=new THREE.BoxGeometry(2.5,.14,.16);addSurfaceAttributes(crossGeometry);
    const crossMesh=new THREE.InstancedMesh(crossGeometry,poleMaterial,poleMesh.instanceMatrix.count);crossMesh.name='travessas-dos-postes-costeiros';crossMesh.frustumCulled=false;
    const poleUp=new THREE.Vector3(0,1,0),polePosition=new THREE.Vector3(),poleScale=new THREE.Vector3(1,1,1),poleMatrix=new THREE.Matrix4(),crossQuaternion=new THREE.Quaternion();let poleCount=0;
    const bandGeo=new THREE.BoxGeometry(.22,.85,.22);addSurfaceAttributes(bandGeo);
    const bandMat=new THREE.MeshBasicMaterial({color:0xffcc1a});bandMat.userData.corDireta=true;
    const bandMesh=isSnow?new THREE.InstancedMesh(bandGeo,bandMat,poleMesh.instanceMatrix.count):null;
    for(let s=-96;s<comprimento+96;s+=48){
      const l=11.65,ground=point(s,l,altura(s,l)),ahead=point(s+1,l,altura(s+1,l)),angle=Math.atan2(-(ahead.x-ground.x),-(ahead.z-ground.z));
      polePosition.set(ground.x,ground.y+4.25,ground.z);poleMatrix.compose(polePosition,new THREE.Quaternion(),poleScale);poleMesh.setMatrixAt(poleCount,poleMatrix);
      if(bandMesh){polePosition.set(ground.x,ground.y+1.8,ground.z);poleMatrix.compose(polePosition,new THREE.Quaternion(),poleScale);bandMesh.setMatrixAt(poleCount,poleMatrix);}
      crossQuaternion.setFromAxisAngle(poleUp,angle);polePosition.y=ground.y+8.38;poleMatrix.compose(polePosition,crossQuaternion,poleScale);crossMesh.setMatrixAt(poleCount,poleMatrix);
      poleCount++;
    }
    poleMesh.count=crossMesh.count=poleCount;poleMesh.instanceMatrix.needsUpdate=true;crossMesh.instanceMatrix.needsUpdate=true;
    scene.add(poleMesh,crossMesh);
    if(bandMesh){bandMesh.count=poleCount;bandMesh.instanceMatrix.needsUpdate=true;scene.add(bandMesh);}
    const cableMaterial=new THREE.MeshStandardMaterial({name:'cabos aéreos costeiros',color:0x252b30,roughness:.66,metalness:.22});cableMaterial.userData.surfaceType=7;
    for(const lateral of [10.82,11.65,12.48]){
      const wirePoints=[];for(let s=-120;s<=comprimento+120;s+=12){const q=point(s,lateral,altura(s,lateral)+8.62);wirePoints.push(q);}
      const cable=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(wirePoints),wirePoints.length*2,.018,5,false),cableMaterial);
      cable.name=`cabo-aereo-${lateral}`;addSurfaceAttributes(cable.geometry);cable.frustumCulled=false;scene.add(cable);
    }
  }

  if(etapas.etapa16&&!isSky)instalarSinalizacao(THREE,scene,comprimento,point,altura);

  // Mar / Lago alpino
  const seaSides=[shoreline,58,76,100,132,172,220,280,355,445,550,680,820,980],seaPos=[],seaUv=[],seaRoad=[],seaSurface=[],seaAo=[],seaColor=[],seaIndex=[],seaStep=8,seaRows=Math.ceil((comprimento+400)/seaStep),seaTint=new THREE.Color(),shallowSea=new THREE.Color(clima?.waterShallow??0x4ebeb3),deepSea=new THREE.Color(clima?.waterDeep??0x095179);
  for(let r=0;r<=seaRows;r++){
    const s=-200+r*seaStep;
    for(const l of seaSides){
      const p=point(s,l,altura(s,l));seaPos.push(p.x,p.y,p.z);seaUv.push(s/36,l/48);seaRoad.push(s+1,l);seaSurface.push(2);seaAo.push(0);
      seaTint.copy(shallowSea).lerp(deepSea,smooth(58,220,l));
      const variation=(hash(Math.floor(s/12),Math.floor(l/14),37)-.5)*.08;
      seaColor.push(seaTint.r*(1+variation),seaTint.g*(1+variation),seaTint.b*(1+variation));
    }
  }
  for(let r=0;r<seaRows;r++)for(let j=0;j<seaSides.length-1;j++){const a=r*seaSides.length+j,b=a+seaSides.length,c=a+1,d=b+1;seaIndex.push(a,c,b,b,c,d);}
  const waterGeo=attrGeometry(seaPos,seaUv,seaRoad,seaSurface,seaAo,seaIndex,seaColor);
  const waterMat=new THREE.MeshPhysicalMaterial({name:'mar/lago temático',color:0xffffff,vertexColors:true,roughness:isNight?.25:.39,metalness:isNight?.15:.025,clearcoat:.35,clearcoatRoughness:.25,side:THREE.DoubleSide});
  waterMat.userData.surfaceType=2;
  const waterTime={value:0},waterPrev=waterMat.onBeforeCompile,waterKey=waterMat.customProgramCacheKey();
  waterMat.onBeforeCompile=shader=>{
    if(waterPrev)waterPrev(shader);
    shader.uniforms.tempoMarE13=waterTime;
    shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nuniform float tempoMarE13; varying vec3 mundoMarE13;').replace('#include <begin_vertex>',`#include <begin_vertex>\nvec4 posMarE13=modelMatrix*vec4(transformed,1.);mundoMarE13=posMarE13.xyz;transformed.y+=sin(mundoMarE13.x*.026+tempoMarE13*.46)*${isStorm?'.26':'.12'}+sin(mundoMarE13.z*.036-tempoMarE13*.34)*${isStorm?'.14':'.065'};`).replace('#include <color_fragment>',`#include <color_fragment>\nfloat ondaMarE13=sin(mundoMarE13.z*.28+sin(mundoMarE13.x*.02)*1.2+tempoMarE13*.36);float ripleMarE13=sin(mundoMarE13.z*.74+mundoMarE13.x*.08-tempoMarE13*.27)*.2;float cristaMarE13=smoothstep(-.20,.68,ondaMarE13+ripleMarE13);diffuseColor.rgb*=mix(.78,1.18,cristaMarE13);`).replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>\nnormal=normalize(normal+vec3(cos(mundoMarE13.x*.026+tempoMarE13*.46)*.045,0.,cos(mundoMarE13.z*.036-tempoMarE13*.34)*.045));`);
  };
  waterMat.customProgramCacheKey=()=>waterKey+`|mar-${layout}`;
  waterMat.needsUpdate=true;
  const sea=new THREE.Mesh(waterGeo,waterMat);sea.name='mar-costeiro-azul';sea.frustumCulled=false;scene.add(sea);

  if(!isNight){
    const foamMat=new THREE.MeshBasicMaterial({color:isStorm?0xdceaf2:0xc3eee7,transparent:true,opacity:isStorm?.52:.38,depthWrite:false,side:THREE.DoubleSide});
    for(let k=0;k<3;k++){
      const p=[],idx=[],step=4.2,n=Math.ceil((comprimento+300)/step);
      for(let i=0;i<=n;i++){
        const s=-150+i*step,w=Math.sin(s*.032+k*2.1)*.9+Math.sin(s*.071+k*3.7)*.28;
        for(let e=0;e<2;e++){const l=shoreline+.08+k*.85+w+(e?.46:0),q=point(s,l,altura(s,l)+.06+k*.014);p.push(q.x,q.y,q.z);}
      }
      for(let i=0;i<n;i++){const a=i*2;idx.push(a,a+2,a+1,a+1,a+2,a+3);}
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(idx);g.computeVertexNormals();
      const f=new THREE.Mesh(g,foamMat);f.name=`espuma-em-faixa-${k}`;scene.add(f);
    }
  }

  // Árvores folhosas (em alpine-snow usamos pinheiros nevados 100% em cenarios-trafego.js!)
  let trees=null;
  if(!isSnow){
    trees=criarLotesArvoresCosteiras(THREE,scene,recursos,clima);
    let treeId=0;
    const densityFactor=isStorm?0.42:1.0;
    function addTree(s,l){
      const h=7+hash(treeId,2,44)*(isStorm?8.5:11);
      const base=point(s,l,altura(s,l)-.32);
      const variant=Math.floor(hash(treeId,4,44)*3);
      trees.add(base,h,variant,hash(treeId,5,44)*Math.PI*2,s,l);
      if(marcarArvore)marcarArvore(s,l);
      treeId++;
    }
    for(let s=-70;s<comprimento+100;s+=7)for(let row=0;row<5;row++){
      if(isStorm && row<1 && hash(s,row,41)<0.72)continue;
      if(row===0){if(hash(s,row,25)>.53)addTree(s+hash(s,row,26)*6,-10.6-6*hash(s,row,27));continue;}
      if(hash(Math.floor(s*2),row,81)<(.36+(.64*(1-densityFactor))))continue;
      addTree(s+hash(Math.floor(s*2),row,82)*6,-(11+row*9.5+hash(Math.floor(s*2),row,83)*5));
    }
    for(let s=-100;s<comprimento+150;s+=14)for(let row=0;row<4;row++){
      if(hash(Math.floor(s),row,84)<.26)continue;
      addTree(s+hash(Math.floor(s),row,85)*12,-(59+row*15+hash(Math.floor(s),row,86)*13));
    }
    for(let s=-80;s<comprimento+110;s+=3){
      if(noise(s,1,905)<(isStorm?.62:.36))continue;
      const l=-9.4-hash(s,1,907)*4.2;
      trees.add(point(s,l,altura(s,l)-.23),1.1+hash(s,1,908)*1.9,0,hash(s,1,909)*6.28,s);
    }
    trees.finish();
  }

  // Capim (seco de inverno em alpine-snow, esparso em storm-cliff, escuro em aurora-night)
  recursos.costeira.folha.userData.vento='capim';
  function grassGeometry(){
    const p=[],uv=[],ix=[],col=[],bladeCount=isMobilePC?10:24;
    for(let b=0;b<bladeCount;b++){
      const a=b*2.39996, radius=.77*Math.sqrt((b+.5)/bladeCount);
      const x=Math.cos(a)*radius,z=Math.sin(a)*radius;
      const dir=a+hash(b,2,96)*3.8, dx=Math.cos(dir), dz=Math.sin(dir);
      const width=.035+hash(b,3,96)*.043, h=.42+hash(b,4,96)*.65;
      const lean=.13+hash(b,5,96)*.33, o=p.length/3;
      for(const [level,edge] of [[0,-1],[0,1],[.57,.6],[.57,-.6],[1,0]]){
        const bend=lean*level*level;
        p.push(x+dx*bend-dz*width*edge,h*level-.096,z+dz*bend+dx*width*edge);
        uv.push(edge*.5+.5,level);
        const light=.52+.48*hash(b,6,96);
        if(isSnow)col.push(light*(.48+.42*level),light*(.40+.34*level),light*(.22+.18*level));
        else col.push(light*(.21+.89*level),light*(.29+.81*level),light*(.13+.38*level));
      }
      ix.push(o,o+1,o+2,o,o+2,o+3,o+2,o+4,o+3);
    }
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
    geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    geo.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
    geo.setIndex(ix);geo.computeVertexNormals();geo.computeBoundingSphere();
    return geo;
  }
  const grassGeo=grassGeometry(),grassChunks=new Map(),grassMaterial=recursos.costeira.folha;
  const grassChunkSize=140,grassCapacity=isMobilePC?2000:4800,grassQ=new THREE.Quaternion(),grassScale=new THREE.Vector3(),grassPos=new THREE.Vector3(),grassMatrix=new THREE.Matrix4(),grassAxis=new THREE.Vector3(0,1,0);
  const grassColors=isSnow?[0xbba46e,0x9e8c5c,0xcaa96a,0x8c7b52]:isNight?[0x3d2238,0x4e1e2e,0x2f1c33,0x352538]:isStorm?[0x3c4d3a,0x465242,0x2e3b30,0x40493e]:[0x668b3c,0x86a343,0xb1a647,0x537a3b];
  function grassChunk(index){let c=grassChunks.get(index);if(c)return c;const mesh=new THREE.InstancedMesh(grassGeo,grassMaterial,grassCapacity);mesh.name=`capim-em-bloco-${index}`;mesh.count=0;mesh.frustumCulled=false;mesh.userData.surfaceType=7;scene.add(mesh);c={index,mesh,count:0};grassChunks.set(index,c);return c;}
  function addGrass(s,l,id){const c=grassChunk(Math.floor(s/grassChunkSize)),slot=c.count++;if(slot>=grassCapacity)return;const h=.45+hash(id,7,92)*.53,base=point(s,l,altura(s,l)+.03);grassPos.copy(base);grassQ.setFromAxisAngle(grassAxis,hash(id,8,92)*Math.PI*2);grassScale.set(.70+hash(id,9,92)*.36,h,.70+hash(id,10,92)*.36);grassMatrix.compose(grassPos,grassQ,grassScale);c.mesh.setMatrixAt(slot,grassMatrix);c.mesh.setColorAt(slot,new THREE.Color(grassColors[Math.floor(hash(id,11,92)*4)]));c.mesh.count=c.count;}
  const grassStep=isSnow?3.6:(isStorm?2.1:(isMobilePC?1.35:.75));
  const grassRowMax=isSnow?6:(isStorm?10:(isMobilePC?14:25));
  let grassId=0;
  for(let s=-150;s<comprimento+160;s+=grassStep){
    for(let row=0;row<grassRowMax;row++){
      const id=grassId++;
      if(isSnow&&hash(Math.floor(s*3),row,91)<0.68)continue;
      if(hash(Math.floor(s*3),row,91)<(row<8?.035:.19))continue;
      addGrass(s+hash(Math.floor(s*3),row,93)*.65,-(7.94+row*.75+Math.max(0,row-8)*.72+hash(Math.floor(s*3),row,94)*.74),id);
    }
    if(hash(Math.floor(s*2),4,95)>.34){const id=grassId++;addGrass(s+hash(Math.floor(s),4,96)*3,8.9+hash(Math.floor(s),4,97)*3,id);}
    if(!isMobilePC&&!isSnow&&!isStorm&&hash(Math.floor(s*2),12,98)>.48){const id=grassId++;addGrass(s+hash(Math.floor(s),12,99)*3,16+hash(Math.floor(s),12,100)*19,id);}
  }
  for(const c of grassChunks.values()){c.mesh.instanceMatrix.needsUpdate=true;if(c.mesh.instanceColor)c.mesh.instanceColor.needsUpdate=true;}

  criarPorticoChegada();

  // Serras distantes temáticas por bioma!
  const pintarSerra=etapas.etapa18?criarCoresDaSerra(THREE,hash,clima):null;
  function mountain(side,scale,salt,shade,sunlit){
    const mStep=isMobilePC?16:9,rows=Math.ceil((comprimento+2500)/mStep),cols=isMobilePC?22:38;
    const p=[],colors=[],idx=[],sign=Math.sign(side);
    const low=new THREE.Color(shade),high=new THREE.Color(sunlit);
    const haze=new THREE.Color(clima?.fogTint??0x437796),color=new THREE.Color();
    for(let r=0;r<=rows;r++){
      const s=r*mStep-1250;
      for(let j=0;j<=cols;j++){
        const t=j/cols, u=s+86*t+salt*71;
        const ridge=.58+.23*Math.sin(u*.013)+.105*Math.sin(u*.036)+.046*Math.sin(u*.079)+.055*noise(u,8*j,salt);
        const section=Math.pow(Math.sin(Math.PI*t),1.28);
        let crista=ridge;
        if(etapas.etapa16){
          const vale=s+140*t+55*noise(s*.34,j*1.3,salt);
          crista+=.26*(noise(vale*.62,j*1.9,salt+3)-.5)+.16*(noise(vale*1.45,j*3.1,salt+7)-.5)+.08*(hash(r,j,salt+8)-.5);
        }
        const h=scale*section*crista*smooth(0,40,Math.min(r,rows-r))-4;
        const x=side+sign*(t*390+36*Math.sin(s*.009+salt)+14*Math.sin(s*.023));
        p.push(x,h,-s);
        const light=.46+.24*Math.cos(u*.036)+.18*Math.cos(u*.079)+.13*(hash(r,j,salt)-.5);
        color.copy(low).lerp(high,clamp(light,0,1)).lerp(haze,.13+.28*(1-smooth(0,65,h)));
        colors.push(color.r,color.g,color.b);
        if(r<rows && j<cols){const a=r*(cols+1)+j,b=a+cols+1;idx.push(a,b,a+1,b,b+1,a+1);}
      }
    }
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(p,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geo.setIndex(idx);
    const mat=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide,fog:false});
    if(pintarSerra)pintarSerra(mat);
    mat.userData.serraDistante=true;
    const mesh=new THREE.Mesh(geo,mat);mesh.name='serra-costeira-'+salt;scene.add(mesh);
  }
  const mc=clima?.mountainColors;
  const mLow=mc?.low??0x092337,mHigh=mc?.high??0x295b3c;
  const cityRight=isSakura||isNight;
  mountain(cityRight?560:340,isSnow?185:(cityRight?185:148),31,mLow,mHigh);
  mountain(cityRight?940:760,isSnow?320:(cityRight?345:306),53,mLow,mHigh);
  mountain(-540,174,47,mLow,mHigh);

  const florir=(etapas.etapa16&&!isSnow&&!isStorm&&!isNight)?floresCosteiras(THREE,scene,comprimento,point,altura,hash,clima):null;
  const grassBack=isMobilePC?45:90,grassAhead=isMobilePC?135:220;
  return {
    terrain,road,sea,
    update(time,s=0){
      if(florir)florir(s);
      waterTime.value=time;
      if(trees)trees.update(s);
      for(const c of grassChunks.values()){
        const start=c.index*grassChunkSize;
        c.mesh.visible=start+grassChunkSize>=s-grassBack&&start<=s+grassAhead;
      }
    }
  };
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

function floresCosteiras(T,scene,L,point,altura,hash,clima=null){
  const chunks=[],matrix=new T.Matrix4(),q=new T.Quaternion(),scale=new T.Vector3(),axis=new T.Vector3(0,1,0);
  const p=[],uv=[],idx=[],rgb=[];
  function vert(x,y,z,color){p.push(x,y,z);uv.push(.5,Math.min(1,y));rgb.push(...color);}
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
  const palette=clima?.layout==='sakura-dusk'?[0xffca17,0xff9cc8,0xffe49a]:[0x9a88ff,0xe1b1ff,0x7daeff];
  for(let start=-100;start<L+100;start+=100){
    const mesh=new T.InstancedMesh(g,material,144);mesh.count=0;mesh.frustumCulled=false;
    for(let k=0;k<12;k++){
      const s=start+k*8+hash(start,k,15)*5;
      const lado=hash(start,k,32)>.78?1:-1;
      const cor=new T.Color(palette[Math.floor(hash(start,k,22)*palette.length)]);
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

function criarCoresDaSerra(T,hash,clima=null){
  const n=256,dados=new Uint8Array(n*n);
  for(let i=0;i<dados.length;i++)dados[i]=Math.floor(256*hash(i%n,Math.floor(i/n),827));
  const campo=new T.DataTexture(dados,n,n,T.RedFormat);
  campo.wrapS=campo.wrapT=T.RepeatWrapping;
  campo.magFilter=T.LinearFilter;
  campo.minFilter=T.LinearMipmapLinearFilter;
  campo.generateMipmaps=true;
  campo.needsUpdate=true;
  const mc=clima?.mountainColors||{};
  const v3=hex=>{const c=new T.Color(hex);return `vec3(${c.r.toFixed(3)},${c.g.toFixed(3)},${c.b.toFixed(3)})`;};
  const isSnow=Boolean(mc.snowCaps);
  const forestA=v3(mc.forestA??0x092337),forestB=v3(mc.forestB??0x2d5c32);
  const rockA=v3(mc.rockA??0x142233),rockB=v3(mc.rockB??0x546468);
  const fogA=v3(mc.fogA??clima?.fogTint??0x2f6084),fogB=v3(mc.fogB??clima?.fogTint??0x6da1bf);
  const beachC=v3(mc.beach??0x8c8754);
  const keyTag=`serra18-${clima?.layout||'coastal'}`;
  return mat=>{
    mat.customProgramCacheKey=()=>keyTag;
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
        float luz=clamp(.32+.68*dot(normalSerra,normalize(vec3(.42,.72,.56))),0.,1.);
        luz=pow(luz,1.25);
        float estrato=.88+.12*sin(p.y*.16+bosque*6.);
        float rocha=smoothstep(.52,.95,1.-abs(normalSerra.y)+.55*(bosque-.4)+.002*p.y);
        vec3 verde=mix(${forestA},${forestB},sombra*sombra);
        vec3 pedra=mix(${rockA},${rockB},sombra)*estrato;
        vec3 encosta=mix(verde,pedra,rocha)*(.36+.86*luz)*(.72+.52*dossel);
        ${isSnow?`float neveCap=smoothstep(18.,58.,p.y+(normalSerra.y-.45)*40.+bosque*18.);encosta=mix(encosta,vec3(.88,.94,1.0)*(.76+.34*luz),neveCap);`:`encosta=mix(${beachC},encosta,smoothstep(.25,1.3+bosque*3.,p.y));`}
        vec3 neblina=mix(${fogA},${fogB},longe);
        float bruma=${isSnow?'clamp(.10+.38*longe,0.,.48)':'clamp(.12+.36*longe+.10*(1.-smoothstep(0.,38.,p.y)),0.,.46)'};
        outgoingLight=mix(encosta*.90+outgoingLight*.10,neblina,bruma);
        #include <output_fragment>`);
    };
  };
}
