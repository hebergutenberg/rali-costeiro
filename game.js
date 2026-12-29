// Todas as distâncias e velocidades internas usam metros e segundos.
const PISTAS_RALI={
  'costa-pos-chuva':{nome:'Costa após a chuva',regiao:'COSTA AZUL',tipo:'costeira',comprimento:2400,seed:0x527a1,curva:{a:36,p:205,b:18,q:82,c:.62,r:185,d:.42,t:69},elevacao:[[0,24],[220,20],[520,5],[920,3],[1250,10],[1560,5],[1860,16],[2140,7],[2400,11]]},
  'serra-do-mar':{nome:'Serra do mar',regiao:'FALÉSIAS DO NORTE',tipo:'costeira',comprimento:3100,seed:0x8ac31,curva:{a:48,p:172,b:19,q:63,c:1.1,r:148,d:.38,t:51},elevacao:[[0,34],[330,25],[680,6],[1080,4],[1420,15],[1780,6],[2100,19],[2450,6],[2800,13],[3100,8]]},
  'porto-azul':{nome:'Porto azul',regiao:'ENSEADA DO PORTO',tipo:'costeira',comprimento:2650,seed:0x3e91b,curva:{a:20,p:238,b:13,q:97,c:.3,r:205,d:.22,t:79},elevacao:[[0,19],[300,14],[680,4],[1040,9],[1380,3],[1740,16],[2080,6],[2350,3],[2650,8]]},
  'falésias-do-norte':{nome:'Falésias do norte',regiao:'COSTA DE PEDRA',tipo:'costeira',comprimento:2800,seed:0x427bd,curva:{a:34,p:164,b:22,q:58,c:.9,r:137,d:.62,t:53},elevacao:[[0,29],[330,18],[720,5],[1030,12],[1400,4],[1760,18],[2100,7],[2470,16],[2800,6]]},
  'baia-verde':{nome:'Baía verde',regiao:'ENSEADA ESMERALDA',tipo:'costeira',comprimento:2250,seed:0x6bd52,curva:{a:27,p:194,b:12,q:74,c:.8,r:132,d:.42,t:47},elevacao:[[0,22],[280,15],[620,3],[980,6],[1340,14],[1680,4],[1980,12],[2250,5]]}
};
const parametros = new URLSearchParams(location.search);
const pistaId=PISTAS_RALI[parametros.get('track')]?parametros.get('track'):'costa-pos-chuva';
const pista=PISTAS_RALI[pistaId];
const etapas = { etapa01:true, etapa02:true, etapa03:true, etapa04:true, etapa05:true, etapa06:true, etapa07:true, etapa08:true, etapa09:true, etapa10:true, etapa11:true, etapa12:true, etapa13:pista.tipo==='costeira', etapa14:true, etapa15:true, etapa16:true, etapa17:true, etapa18:true, etapa19:true, realismo:true };
for (const chave of Object.keys(etapas)) {
  if (parametros.get(chave) === '0') etapas[chave] = false;
  if (parametros.get(chave) === '1') etapas[chave] = true;
}
window.etapas = etapas;
window.pistaAtual={id:pistaId,...pista};
document.querySelector('.brand strong').textContent='RALI';
document.querySelector('.brand small').textContent=`${pista.nome.toLocaleUpperCase('pt-BR')} / ${pista.regiao}`;
document.querySelector('.mark').textContent=etapas.etapa13?'≈':'❄';
document.body.classList.toggle('coastal-stage',etapas.etapa13);
document.title=`${pista.nome} — Rali`; 
document.querySelector('#game').setAttribute('aria-label',etapas.etapa13?'Pista de rali costeira':'Pista de rali na neve');
const perto = parametros.get('close') === '1';
(() => {
  const canvas=document.querySelector('#game');
  const gl=canvas.getContext('webgl2',{antialias:true,alpha:false});
  if(!gl){document.querySelector('#error').hidden=false;return;}
  const renderer=new THREE.WebGLRenderer({canvas,context:gl,antialias:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
  const scene=new THREE.Scene(); scene.background=new THREE.Color(0xc3e1ea);
  const camera=new THREE.PerspectiveCamera(57,1,.1,1200);
  const ceu = etapas.etapa05 ? criarEtapa5(THREE,renderer,scene,etapas.etapa06,camera,etapas.etapa13) : null;
  if (ceu || etapas.etapa12) renderer.outputEncoding = THREE.sRGBEncoding;
  const materiaisRali=(etapas.realismo||etapas.etapa13)?criarMateriaisRali(THREE):null;
  if(etapas.etapa13&&materiaisRali?.costeira){materiaisRali.costeira.grama.userData.coastalFoliage=true;materiaisRali.costeira.folha.userData.coastalFoliage=true;}
  const visual13=etapas.etapa13?criarEtapa13(THREE):null;
  const grade=etapas.etapa12?criarEtapa12(THREE,renderer,etapas.etapa13):null;
  const motion=etapas.etapa11&&!etapas.etapa13?criarEtapa11(THREE,renderer,scene,camera,Boolean(ceu),grade):null;
  const volume=etapas.etapa10&&!etapas.etapa13?criarEtapa10(THREE,renderer,camera,ceu?ceu.particulas:null):null;
  const oclusao=(etapas.etapa04||volume||motion||grade)?criarEtapa4(THREE,renderer,scene,camera,Boolean(ceu),etapas.etapa04,volume,motion,grade):null;
  if (ceu) {
    const aviso = document.querySelector('#hdr-status');
    let pedidoHdr = 0, limparAviso;
    canvas.addEventListener('dragover',e=>{if(e.dataTransfer.types.includes('Files'))e.preventDefault();});
    canvas.addEventListener('drop',async e=>{
      e.preventDefault();
      const arquivo = e.dataTransfer.files[0];
      if (!arquivo || !/\.hdr$/i.test(arquivo.name)) return;
      const pedido = ++pedidoHdr;
      try {
        const buffer = await arquivo.arrayBuffer();
        if (pedido !== pedidoHdr) return;
        ceu.carregarHdr(buffer);
        aviso.textContent = 'Céu HDR carregado.';
      } catch (error) {
        if (pedido !== pedidoHdr) return;
        aviso.textContent = error.message;
      }
      aviso.hidden = false;
      clearTimeout(limparAviso);
      limparAviso = setTimeout(()=>{aviso.hidden = true;},4500);
    });
  }
  const mat=c=>etapas.realismo?new THREE.MeshStandardMaterial({color:c,roughness:.84,metalness:0,side:THREE.DoubleSide}):new THREE.MeshBasicMaterial({color:c,side:THREE.DoubleSide});
  const snow=materiaisRali?materiaisRali.neve:mat(0xeaf2ec), snow2=materiaisRali?materiaisRali.neve.clone():mat(0xddebe6), road=materiaisRali?materiaisRali.neve.clone():mat(0xc5d8d6), edge=mat(0xf7f9ee), lake=mat(0xa8d3df), pine=mat(0x3f7770), pine2=mat(0x548d7f), trunk=mat(0x6c7360), stone=materiaisRali?materiaisRali.rocha:mat(0xa4b7b1), mountain=materiaisRali?materiaisRali.rocha:mat(0xa7c7c9), mountain2=materiaisRali?materiaisRali.neveMontanha:mat(0x91b7bd);
  const detalhe=etapas.etapa02?criarEtapa2(THREE,Boolean(ceu)):null;
  if(detalhe)for(const m of [snow,snow2,road,lake,stone])detalhe.apply(m,0);
  const reflexo=etapas.etapa03?criarEtapa3(THREE,Boolean(ceu),materiaisRali?materiaisRali.neveSujaCor:null,materiaisRali?materiaisRali.neveSujaRough:null,etapas.etapa13,materiaisRali?.costeira?.asfalto.roughnessMap||null):null;
  if(reflexo){for(const m of [snow,snow2,road,edge])reflexo.apply(m,1);reflexo.apply(lake,2);reflexo.apply(stone,3);for(const m of [pine,pine2,trunk,mountain,mountain2])reflexo.apply(m,7);}
  const L=pista.comprimento, half=7, seed=pista.seed; let rngState=seed;
  function rand(){rngState=(Math.imul(rngState,1664525)+1013904223)>>>0;return rngState/4294967296;}
  const elevationKnots=pista.elevacao||[[0,0],[L,0]],elevationSlopes=elevationKnots.slice(0,-1).map((p,i)=>(elevationKnots[i+1][1]-p[1])/(elevationKnots[i+1][0]-p[0])),elevationTangents=elevationKnots.map((_,i)=>{if(i===0)return elevationSlopes[0];if(i===elevationKnots.length-1)return elevationSlopes[elevationSlopes.length-1];const a=elevationSlopes[i-1],b=elevationSlopes[i];return a*b<=0?0:2*a*b/(a+b);});
  function elevationAt(s){const x=Math.max(elevationKnots[0][0],Math.min(elevationKnots[elevationKnots.length-1][0],s));let i=0;while(i<elevationKnots.length-2&&x>elevationKnots[i+1][0])i++;const a=elevationKnots[i],b=elevationKnots[i+1],h=b[0]-a[0],t=(x-a[0])/h,t2=t*t,t3=t2*t;return(2*t3-3*t2+1)*a[1]+(t3-2*t2+t)*h*elevationTangents[i]+(-2*t3+3*t2)*b[1]+(t3-t2)*h*elevationTangents[i+1];}
  function descida(s){
    const fim=pista.elevacao[2][0];
    return etapas.etapa16 ? .108*fim*Math.pow(Math.max(0,1-s/fim),1.55) : 0;
  }
  function center(s){const c=pista.curva,x=c.a*Math.sin(s/c.p)+c.b*Math.sin(s/c.q),original=c.c*Math.sin(s/c.r)+c.d*Math.sin(s/c.t);if(etapas.etapa13)return{x,z:-s,y:elevationAt(s)+descida(s)+original*.35};const lake=c.c*Math.sin(900/c.r)+c.d*Math.sin(900/c.t),blend=etapas.etapa07?Math.max(0,Math.min(1,(s-730)/30,(1080-s)/30)):0;return{x,z:-s,y:original+(lake-original)*blend};}
  function point(s,side,height=0){const c=center(s),a=center(s+.1),dx=a.x-c.x,dz=a.z-c.z,len=Math.hypot(dx,dz);return new THREE.Vector3(c.x-dz/len*side,c.y+height,c.z+dx/len*side);}
  function mesh(g,m){const o=new THREE.Mesh(g,m);scene.add(o);return o;}
  function strip(from,to,step,left,right,material,height){let verts=[],idx=[],coords=[],uv=[];for(let s=from;s<=to+.01;s+=step){for(const side of [left,right]){const p=point(s,side,typeof height==='function'?height(s,side):height);verts.push(p.x,p.y,p.z);coords.push(s+1,side);uv.push(p.x/2,p.z/2);}}for(let i=0;i<verts.length/3-2;i+=2)idx.push(i,i+1,i+2,i+1,i+3,i+2);const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setAttribute('roadCoordEtapa2',new THREE.Float32BufferAttribute(coords,2));g.setAttribute('roadEtapa4',g.getAttribute('roadCoordEtapa2'));g.setIndex(idx);g.computeVertexNormals();mesh(g,material);}
  const coneGeo=new THREE.ConeGeometry(1,1,5), boxGeo=new THREE.BoxGeometry(1,1,1), rockGeo=new THREE.IcosahedronGeometry(1,0);
  function objectAt(geo,material,s,side,y,sx,sy,sz){const o=mesh(geo,material),p=point(s,side,y);o.position.copy(p);o.scale.set(sx,sy,sz);return o;}
  const pinheiros=etapas.etapa01&&etapas.realismo&&!etapas.etapa13?criarPinheirosInstanciadosRali(THREE,scene,materiaisRali):null;
  let paisagemCosteira=null;
  if (etapas.etapa01) {
    const terreno=etapas.etapa13?((paisagemCosteira=criarPaisagemCosteiraEtapa13(THREE,scene,point,L,seed,oclusao?oclusao.marcarArvore:null,materiaisRali)),paisagemCosteira.terrain):criarPaisagemEtapa1(THREE,scene,point,L,half,seed,oclusao?oclusao.marcarArvore:null,materiaisRali,pinheiros);
    if(detalhe)detalhe.apply(terreno.material,0);
    if(detalhe&&paisagemCosteira)detalhe.apply(paisagemCosteira.road.material,0);
    if(reflexo)reflexo.apply(terreno.material,0);
    if(!etapas.etapa13){
      // Avança o sorteio original para preservar a mesma cordilheira nas duas versões.
      for(const side of [-1,1]) for(let s=0;s<L;s+=40){if(s>=720&&s<1090)continue;rand();rand();rand();}
      for(let s=15;s<L;s+=9)for(const sign of [-1,1]){if(s>740&&s<1070)continue;rand();if(rand()<.78){rand();rand();}else rand();}
    }
  } else {
  // O lago acompanha o referencial da estrada entre 760 e 1050 metros.
  strip(-80,L,10,-110,110,snow,-.35);
  strip(760,1050,10,-105,105,lake,-.23);
  strip(-80,L,5,-half,half,road,.02);
  strip(-80,L,5,-half,-half+.28,edge,.04); strip(-80,L,5,half-.28,half,edge,.04);
  for(let s=-72;s<L;s+=18) strip(s,s+6,2,-.11,.11,edge,.06);
  // Taludes triangulares com alturas fixadas pela semente.
  for(const side of [-1,1]) for(let s=0;s<L;s+=40){if(s>=720&&s<1090)continue;const h=5+rand()*8;let vs=[];for(const [ss,offset,y] of [[s,side*17,0],[s+40,side*17,0],[s+20,side*(35+rand()*15),h],[s,side*95,0],[s+40,side*95,0]]){let p=point(ss,offset,y);vs.push(p.x,p.y,p.z)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(vs,3));g.setIndex([0,1,2,0,2,3,2,4,3,1,4,2]);mesh(g,rand()>.5?snow:snow2);}
  for(let s=15;s<L;s+=9){for(const sign of [-1,1]){if(s>740&&s<1070)continue;const lateral=sign*(17+rand()*65);if(rand()<.78){if(oclusao)oclusao.marcarArvore(s,lateral);let height=5+rand()*8;objectAt(boxGeo,trunk,s,lateral,height*.14,.65,height*.28,.65);objectAt(coneGeo,rand()<.5?pine:pine2,s,lateral,height*.57,height*.25,height*.85,height*.25);objectAt(coneGeo,snow,s,lateral,height*.88,height*.13,height*.25,height*.13);}else{let size=1+rand()*2.5;objectAt(rockGeo,stone,s,lateral,size*.4,size,size*.65,size);}}}
  }
  // Uma cordilheira simples acompanha a pista, sem texturas ou iluminação.
  if(!etapas.etapa13)for(let s=-50;s<L+200;s+=100)for(const side of [-1,1]){
    const h=35+rand()*32;
    const distancia=side*(125+rand()*35);
    const materialMontanha=rand()<.5?mountain:mountain2;
    if(etapas.realismo)criarMontanhaRali(THREE,scene,point,s,distancia,h,s*3+side,materiaisRali,etapas.etapa13);
    else {objectAt(coneGeo,materialMontanha,s,distancia,h*.48,55,h,55);objectAt(coneGeo,snow2,s,side*145,h*.85,16,h*.3,16);}
  }

  function car(color,comPlaca=false,numero=1){
    if(etapas.realismo){
      const veiculo=criarCarroRaliModelo(THREE,color,comPlaca,materiaisRali,(material,nome)=>{if(reflexo){const tipo=nome.includes('glass')?5:nome.includes('tire')||nome.includes('flap')?6:nome.includes('paint')||nome.includes('livery')?4:nome.includes('chrome')||nome.includes('rim')||nome.includes('reflector')?2:7;reflexo.apply(material,tipo);}});
      if(visual13)visual13.aplicarCarro(veiculo,numero,color);
      scene.add(veiculo);
      return veiculo;
    }
let group=new THREE.Group();function part(m,x,y,z,sx,sy,sz){const o=new THREE.Mesh(boxGeo,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);group.add(o);}const paint=mat(color),glass=mat(0x99c8d0),dark=mat(0x344b4b),light=mat(0xffe9bc);if(detalhe)detalhe.apply(paint,1);if(reflexo){reflexo.apply(paint,4);reflexo.apply(glass,5);reflexo.apply(dark,6);}part(paint,0,.65,0,2.5,.8,4.5);part(paint,0,1.25,.05,2.15,.55,2.4);part(glass,0,1.35,-1.05,1.8,.42,.06);part(glass,0,1.35,1.16,1.8,.4,.06);for(const x of [-1.2,1.2])for(const z of [-1.4,1.4])part(dark,x,.4,z,.48,.7,.9);for(const x of [-.8,.8])part(light,x,.74,-2.27,.5,.22,.05);if(comPlaca){
    const placa=document.createElement('canvas');placa.width=256;placa.height=64;
    const pincel=placa.getContext('2d');pincel.fillStyle='#f3f0dd';pincel.fillRect(0,0,256,64);
    pincel.fillStyle='#183a42';pincel.font='bold 42px Arial';pincel.textAlign='center';pincel.textBaseline='middle';pincel.fillText('RALI 01',128,34);
    const textura=new THREE.CanvasTexture(placa);textura.minFilter=THREE.LinearFilter;
    const face=new THREE.Mesh(new THREE.PlaneGeometry(1.05,.28),new THREE.MeshBasicMaterial({map:textura,side:THREE.DoubleSide}));
    face.position.set(0,.68,2.29);group.add(face);
  }if(visual13)visual13.aplicarCarro(group,numero,color);scene.add(group);return group;}
  const player=car(0xea6349,true,1);const rivals=[{s:28,side:-3,speed:23.4,car:car(0xe3b74b,false,2),active:true},{s:55,side:2.7,speed:24.1,car:car(0x5e9fa5,false,3),active:true},{s:84,side:0,speed:24.7,car:car(0xd68675,false,4),active:true}];
  if (oclusao) oclusao.finalizarArvores();
  if (ceu || oclusao) {
    const materiais = new Set();
    scene.traverse(objeto => {
      if (!objeto.isMesh) return;
      for (const material of [].concat(objeto.material)) {
        if (material.userData.corDireta || material.userData.serraDistante || materiais.has(material)) continue;
        materiais.add(material);
        if (reflexo && !material.userData.etapa3) reflexo.apply(material,material.userData.surfaceType===undefined?7:material.userData.surfaceType);
        if (ceu) ceu.aplicar(material);
        if (oclusao && etapas.etapa04) oclusao.aplicar(material);
      }
    });
  }
  // Sombra suave de contato para ancorar os quatro carros no asfalto.
  const sombraCanvas=document.createElement('canvas');sombraCanvas.width=128;sombraCanvas.height=192;
  const sombraCtx=sombraCanvas.getContext('2d');
  sombraCtx.scale(1,1.5);
  const gradienteSombra=sombraCtx.createRadialGradient(64,64,22,64,64,63);
  gradienteSombra.addColorStop(0,'rgba(3,6,10,.94)');gradienteSombra.addColorStop(.42,'rgba(4,9,14,.67)');gradienteSombra.addColorStop(1,'rgba(4,10,14,0)');
  sombraCtx.fillStyle=gradienteSombra;sombraCtx.fillRect(0,0,128,192);
  const sombraTexture=new THREE.CanvasTexture(sombraCanvas);sombraTexture.encoding=THREE.sRGBEncoding;sombraTexture.minFilter=THREE.LinearFilter;sombraTexture.magFilter=THREE.LinearFilter;
  const sombraMaterial=new THREE.MeshBasicMaterial({name:'sombra suave de contato dos carros',map:sombraTexture,transparent:true,depthWrite:false,side:THREE.DoubleSide,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-2});
  const sombraGeometry=new THREE.PlaneGeometry(3.5,4.65);
  for(const carro of [player,...rivals.map(r=>r.car)]){const sombraCarro=new THREE.Mesh(sombraGeometry,sombraMaterial);sombraCarro.name='sombra-de-contato-do-carro';sombraCarro.rotation.x=-Math.PI/2;sombraCarro.position.set(0,etapas.etapa13&&etapas.realismo?-.088:.005,0);sombraCarro.renderOrder=1;carro.add(sombraCarro);}
  const reflexoPlanar=etapas.etapa07?criarEtapa7(THREE,renderer,scene,camera,etapas.etapa13?0:center(900).y-.24,etapas.etapa13):null;
  const espelhoRua=paisagemCosteira && etapas.etapa15 ? criarEtapa7(THREE,renderer,scene,camera,0,true,true) : null;
  if(espelhoRua)espelhoRua.aplicar(paisagemCosteira.road.material,false);
  if(reflexoPlanar){
    if(etapas.etapa13&&paisagemCosteira){const waterGeometry=paisagemCosteira.sea.geometry;waterGeometry.setAttribute('geloE7',waterGeometry.getAttribute('surfaceEtapa3'));waterGeometry.setAttribute('estradaE7',waterGeometry.getAttribute('roadCoordEtapa2'));reflexoPlanar.aplicar(paisagemCosteira.sea.material,false,true);}
    else if(etapas.etapa01){const terreno=scene.children.find(o=>o.isMesh && o.geometry.getAttribute('surfaceEtapa3'));terreno.geometry.setAttribute('geloE7',terreno.geometry.getAttribute('surfaceEtapa3'));terreno.geometry.setAttribute('estradaE7',terreno.geometry.getAttribute('roadCoordEtapa2'));reflexoPlanar.aplicar(terreno.material,true);}
    else reflexoPlanar.aplicar(lake,false);
  }
  if(etapas.etapa08&&!etapas.etapa13){
    if(etapas.etapa01){
      const terreno=scene.children.find(o=>o.isMesh && o.geometry.getAttribute('surfaceEtapa3'));
      terreno.geometry.setAttribute('neveTipoE8',terreno.geometry.getAttribute('surfaceEtapa3'));
      terreno.geometry.setAttribute('neveEstradaE8',terreno.geometry.getAttribute('roadCoordEtapa2'));
      aplicarEtapa8(terreno.material,camera,true);
    } else {
      for(const material of [snow,snow2,road,edge]) aplicarEtapa8(material,camera,false);
    }
  }
  const neveRodas=etapas.etapa09?criarEtapa9(THREE,scene,ceu?ceu.particulas:null,etapas.etapa13):null;
  let tempoParticulas=0;
  const vento=paisagemCosteira && etapas.etapa14 ? criarVentoCosteiro(THREE,scene) : null;
  const state={s:0,side:0,speed:0,finished:false};const keys={left:false,right:false};let pointer=null,last=null;
  function alturaAsfalto(s,side){return etapas.etapa13 ? .025+Math.sin(s*.13+side*.7)*.012 : .02;}
  function place(o,s,side){const ajusteRoda=etapas.etapa13&&etapas.realismo ? .12 : 0,p=point(s,side,alturaAsfalto(s,side)+ajusteRoda),q=point(s+1,side,alturaAsfalto(s+1,side)+ajusteRoda),dx=q.x-p.x,dz=q.z-p.z,pitch=Math.atan2(q.y-p.y,Math.hypot(dx,dz));o.position.copy(p);o.rotation.order='YXZ';o.rotation.set(pitch,Math.atan2(-dx,-dz),0);if(o.userData.rodas)for(const roda of o.userData.rodas)roda.rotation.x=-s/(o.userData.tamanhoRoda||.45);if(o.userData.direcionais){const angulo=((keys.right?1:0)-(keys.left?1:0))*.28;for(const roda of o.userData.direcionais)roda.rotation.y=angulo;}}
  state.online=parametros.has('room');state.waiting=state.online;state.seat=0;
  state.menu=etapas.etapa13&&!state.online&&!parametros.has('close')&&parametros.get('jogar')!=='1';
  document.body.classList.toggle('menu',state.menu);
  let tour=0;
  const tinta={value:new THREE.Color()},personalizar={value:0};
  player.traverse(obj=>{
    const m=obj.material;
    if(!m?.userData.coastalRallyCar || m.userData.garagem)return;
    m.userData.garagem=true;
    const prev=m.onBeforeCompile,cache=m.customProgramCacheKey();
    m.customProgramCacheKey=()=>cache+'|garagem';
    m.onBeforeCompile=function(shader,renderer){
      prev.call(this,shader,renderer);
      shader.uniforms.tinta=tinta;shader.uniforms.personalizar=personalizar;
      shader.fragmentShader='uniform vec3 tinta; uniform float personalizar;\n'+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
        float tintaMask=smoothstep(.025,.14,diffuseColor.r-max(diffuseColor.g,diffuseColor.b));
        diffuseColor.rgb=mix(diffuseColor.rgb,tinta*diffuseColor.r,tintaMask*personalizar);`);
    };
  });
  const laneForSeat=seat=>(Math.max(0,Math.min(3,Number(seat)||0))-1.5)*2.15;
  function tagPiloto(rival,name,seat){if(rival.playerName===name&&rival.nameTag)return;rival.playerName=name;const canvasTag=document.createElement('canvas');canvasTag.width=512;canvasTag.height=128;const ctxTag=canvasTag.getContext('2d');ctxTag.fillStyle='#102d44e8';ctxTag.fillRect(8,8,496,112);ctxTag.fillStyle=['#f1c94a','#67c6de','#e78067','#95d48a'][seat%4];ctxTag.fillRect(8,8,14,112);ctxTag.fillStyle='#f8fbf5';ctxTag.font='800 58px Arial';ctxTag.textAlign='center';ctxTag.textBaseline='middle';ctxTag.fillText(String(name).slice(0,20),264,65);const texture=new THREE.CanvasTexture(canvasTag);texture.encoding=THREE.sRGBEncoding;const tag=new THREE.Sprite(new THREE.SpriteMaterial({map:texture,transparent:true,depthTest:false,depthWrite:false,toneMapped:false}));tag.scale.set(2.25,.56,1);tag.position.set(0,2.25,0);rival.car.add(tag);rival.nameTag=tag;}
  window.raliGame={track:{id:pistaId,name:pista.nome,length:L},state,rivals,player,
    pintar(hex){tinta.value.set(hex);personalizar.value=hex==='#e53531'?0:1;},
    correr(){state.menu=false;if(state.treino){rivals.forEach(r=>r.active=false);document.body.classList.add('treino');}document.body.classList.remove('menu');reset();},
    enterRoom(seat=0){state.treino=false;document.body.classList.remove('treino');state.menu=false;document.body.classList.remove('menu');state.online=true;state.waiting=true;state.seat=seat;state.s=0;state.side=laneForSeat(seat);state.speed=0;state.finished=false;last=null;document.querySelector('#finish').hidden=true;rivals.forEach(r=>{r.active=false;r.car.visible=false;});},
    startRoom(seat=state.seat){state.online=true;state.waiting=false;state.seat=seat;state.s=0;state.side=laneForSeat(seat);state.speed=0;state.finished=false;last=null;document.querySelector('#finish').hidden=true;},
    leaveRoom(){state.online=false;state.waiting=false;state.seat=0;state.s=0;state.side=0;state.speed=0;state.finished=false;last=null;rivals.forEach((r,i)=>{r.active=true;r.car.visible=true;r.s=[28,55,84][i];});},
    setRemotePlayers(players,myId){const others=players.filter(p=>p.id!==myId).sort((a,b)=>a.seat-b.seat);rivals.forEach((r,i)=>{const p=others[i];r.active=!!p;r.car.visible=!!p;if(p){r.s=p.state.s;r.side=p.state.side;r.speed=p.state.speed;tagPiloto(r,p.name,p.seat);}});},
    getState(){return{s:state.s,side:state.side,speed:state.speed,finished:state.finished};}
  };
  function reset(){if(motion)motion.reset();tempoParticulas=0;if(neveRodas)neveRodas.reset();if(detalhe)detalhe.reset();state.s=0;state.side=0;state.speed=0;state.finished=false;[28,55,84].forEach((s,i)=>rivals[i].s=s);document.querySelector('#finish').hidden=true;last=null;}
  document.querySelector('#restart').addEventListener('click',reset);
  function key(e,on){if(state.menu||e.target.tagName==='INPUT')return;if(['ArrowLeft','ArrowRight','a','d','A','D'].includes(e.key)){e.preventDefault();if(e.key==='ArrowLeft'||e.key.toLowerCase()==='a')keys.left=on;else keys.right=on;}}
  addEventListener('keydown',e=>key(e,true));addEventListener('keyup',e=>key(e,false));addEventListener('blur',()=>{keys.left=false;keys.right=false;pointer=null;});
  canvas.addEventListener('pointerdown',e=>{pointer=e.pointerId;canvas.setPointerCapture(pointer);keys.left=e.clientX<innerWidth/2;keys.right=!keys.left;});canvas.addEventListener('pointermove',e=>{if(e.pointerId===pointer){keys.left=e.clientX<innerWidth/2;keys.right=!keys.left;}});function release(e){if(e.pointerId===pointer){pointer=null;keys.left=false;keys.right=false;}}canvas.addEventListener('pointerup',release);canvas.addEventListener('pointercancel',release);
  function resize(){renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.fov=innerWidth<innerHeight?68:etapas.etapa13?56:57;camera.updateProjectionMatrix();if(oclusao)oclusao.resize();if(volume)volume.resize();if(motion)motion.resize();if(grade)grade.resize();if(reflexoPlanar)reflexoPlanar.resize();if(espelhoRua)espelhoRua.resize();}addEventListener('resize',resize);resize();
  let sombraTrecho=-1,sombraLateral=999;
  function update(now){const dt=last===null?0:Math.max(0,Math.min((now-last)/1000,.05));last=now;if(state.menu){
      if(!state.garagem)tour+=dt;
      state.s=46+(tour*9)%(L-60);
      state.speed=0;state.side=1.15;
    }else if(!state.finished&&!state.waiting){const previousS=state.s,previousSide=state.side,previousRivals=rivals.map(r=>({s:r.s,side:r.side+Math.sin(r.s/80)*.5}));const off=Math.abs(state.side)>half-1;const target=off?16:30;state.speed+=(target-state.speed)*Math.min(1,dt*(off?1.8:.32));state.side+=((keys.right?1:0)-(keys.left?1:0))*dt*9;state.side=Math.max(-15,Math.min(15,state.side));state.s=Math.min(L,state.s+state.speed*dt);if(!state.online)for(const r of rivals)r.s=Math.min(L,r.s+r.speed*dt);if(detalhe){detalhe.record(previousS,previousSide,state.s,state.side);rivals.forEach((r,i)=>detalhe.record(previousRivals[i].s,previousRivals[i].side,r.s,r.side+Math.sin(r.s/80)*.5));detalhe.flush();}if(state.s>=L){state.finished=true;document.querySelector('#result').textContent=state.treino?'Treino concluído.':`Você terminou em ${1+rivals.filter(r=>r.active&&r.s>=state.s).length}º lugar.`;document.querySelector('#finish').hidden=false;}}
    if(motion){const base=innerWidth<innerHeight?68:etapas.etapa13?56:57;const alvo=base+Math.min(7,state.speed/30*7);camera.fov+=(alvo-camera.fov)*(1-Math.exp(-dt*2));camera.updateProjectionMatrix();}
    place(player,state.s,state.side);for(const r of rivals){r.car.visible=!state.treino&&!state.menu&&(!state.online||r.active);if(r.car.visible)place(r.car,r.s,r.side+Math.sin(r.s/80)*.5);}if(pinheiros)pinheiros.atualizar(state.s);
    if(neveRodas){
      tempoParticulas+=dt;
      const pose=(car,s,side,speed)=>({
        x:car.position.x,y:car.position.y,z:car.position.z,
        s,side,yaw:car.rotation.y,pitch:car.rotation.x,
        speed:car.visible&&!state.finished&&!state.waiting&&s<L?speed:0
      });
      const demo=state.menu&&!state.garagem;
      neveRodas.atualizar(tempoParticulas,[
        pose(player,state.s,state.side,demo?9:state.speed),
        ...rivals.map(r=>pose(r.car,r.s,r.side+Math.sin(r.s/80)*.5,r.speed))
      ]);
      neveRodas.mesh.visible=false;
    }
    if(paisagemCosteira)paisagemCosteira.update(now*.001,state.s);
    if(vento && vento(now*.001))sombraTrecho=-1;
    const cp=perto?point(state.s-5,state.side-3,1.15):point(state.s-(etapas.etapa13?7.5:9),state.side-(etapas.etapa13?1.4:.8),etapas.etapa13?3.0:3.2),look=perto?point(state.s+8,state.side,0.6):point(state.s+(etapas.etapa13?19:15),state.side*.3,etapas.etapa13?1.45:1);if(state.menu){
      const wide=innerWidth>innerHeight,garage=state.garagem;
      cp.copy(point(state.s-(garage?(wide?4.5:6.5):wide?6.2:7.8),garage?-2.25:-.6,garage?1.24:wide?2.17:2.8));
      look.copy(point(state.s+(garage?0:9),garage?(wide?2.45:1.55):wide?-2.7:3.65,garage?(wide?.79:-1.2):wide?.78:-2.55));
      if(!state.inicioCamera||camera.position.distanceTo(cp)>50){camera.position.copy(cp);state.inicioCamera=true;}
    }
    if(!state.menu && camera.position.distanceTo(cp)>12)camera.position.copy(cp);camera.position.lerp(cp,1-Math.exp(-dt*(etapas.etapa13?10:4)));camera.lookAt(look);
    const total=state.online?1+rivals.filter(r=>r.active).length:4;document.querySelector('#position').innerHTML=`${1+rivals.filter(r=>r.active&&r.s>=state.s).length}<em> / ${total}</em>`;document.querySelector('#speed').innerHTML=`${Math.round(state.speed*3.6)} <em>km/h</em>`;document.querySelector('#distance').textContent=`${Math.floor(state.s).toLocaleString('pt-BR')} / ${L.toLocaleString('pt-BR')} m`;document.querySelector('#progress-bar').style.width=`${state.s/L*100}%`;if(ceu){const trecho=Math.floor((state.s+17)/3),lateral=Math.floor(state.side/1.5),refazer=ceu.precisaAtualizarSombra&&ceu.precisaAtualizarSombra();if(!etapas.etapa13||trecho!==sombraTrecho||lateral!==sombraLateral||refazer){ceu.atualizarSombra(point(state.s+17,0));sombraTrecho=trecho;sombraLateral=lateral;}}
    if(espelhoRua){
      const s=state.s;
      espelhoRua.alinhar(point(s-4,0,.025),point(s+4,0,.025),point(s-4,1,.025));
      espelhoRua.render(s);
    }
    if(reflexoPlanar){reflexoPlanar.setLevel(etapas.etapa13?0:center(state.s+12).y-.24);reflexoPlanar.render(state.s);}if(neveRodas)neveRodas.mesh.visible=true;if(oclusao){oclusao.atualizarCarros([{s:state.s,side:state.side},...rivals.map(r=>({s:r.s,side:r.side+Math.sin(r.s/80)*.5}))]);if(etapas.etapa13)oclusao.renderSimple();else oclusao.render(player,rivals,neveRodas?neveRodas.mesh:null);}else renderer.render(scene,camera);}
  const initial=perto?point(-5,-3,1.15):point(etapas.etapa13?-5.8:-9,-.8,etapas.etapa13?2.05:3.2);camera.position.copy(initial);renderer.setAnimationLoop(update);
})();

