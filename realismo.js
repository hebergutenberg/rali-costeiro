/* Carro de rali original, modelado em metros para a pista. */
function criarCarroRali(THREE, cor, placaJogador, prepararMaterial) {
  const carro = new THREE.Group();
  carro.userData.rodas = [];
  const materiais = {
    pintura: new THREE.MeshBasicMaterial({color:cor,side:THREE.DoubleSide}),
    vidro: new THREE.MeshBasicMaterial({color:0x263e4b,side:THREE.DoubleSide}),
    borracha: new THREE.MeshBasicMaterial({color:0x171d21,side:THREE.DoubleSide}),
    metal: new THREE.MeshBasicMaterial({color:0x87949a,side:THREE.DoubleSide}),
    aro: new THREE.MeshBasicMaterial({color:0x313c43,side:THREE.DoubleSide}),
    branco: new THREE.MeshBasicMaterial({color:0xe7ece8,side:THREE.DoubleSide}),
    preto: new THREE.MeshBasicMaterial({color:0x202b30,side:THREE.DoubleSide}),
    lanterna: new THREE.MeshBasicMaterial({color:0xc72025,side:THREE.DoubleSide}),
    farol: new THREE.MeshBasicMaterial({color:0xffefd1,side:THREE.DoubleSide})
  };
  prepararMaterial(materiais);
  function caixa(material,x,y,z,w,h,l){
    const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,l),material);
    mesh.position.set(x,y,z);carro.add(mesh);return mesh;
  }
  // Seções longitudinais chanfradas da carroceria e da cabine.
  function casco(secoes, material){
    const vertices=[], indices=[];
    for(const [z,y0,y1,largura,chamfer] of secoes){
      for(const [x,y] of [[-largura+chamfer,y0],[largura-chamfer,y0],[largura,y0+chamfer],[largura,y1-chamfer],[largura-chamfer,y1],[-largura+chamfer,y1],[-largura,y1-chamfer],[-largura,y0+chamfer]]) vertices.push(x,y,z);
    }
    for(let i=0;i<secoes.length-1;i++)for(let j=0;j<8;j++){const a=i*8+j,b=i*8+(j+1)%8,c=(i+1)*8+j,d=(i+1)*8+(j+1)%8;indices.push(a,b,c,b,d,c);}
    for(let j=1;j<7;j++){indices.push(0,j+1,j);const k=(secoes.length-1)*8;indices.push(k,k+j,k+j+1);}
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));geo.setIndex(indices);geo.computeVertexNormals();
    const mesh=new THREE.Mesh(geo,material);carro.add(mesh);return mesh;
  }
  casco([[-2.30,.40,.91,.85,.16],[-2.10,.35,1.05,1.03,.16],[-1.30,.34,1.12,1.06,.13],[.85,.34,1.16,1.08,.13],[1.80,.37,1.08,1.04,.14],[2.15,.42,.98,.94,.15]],materiais.pintura);
  casco([[-1.12,1.03,1.15,.93,.06],[-.53,1.08,1.72,.83,.08],[.68,1.08,1.72,.82,.08],[1.38,1.04,1.15,.95,.07]],materiais.pintura);
  function painel(pontos,material){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pontos.flat(),3));g.setIndex([0,1,2,0,2,3]);g.computeVertexNormals();const m=new THREE.Mesh(g,material);carro.add(m);}
  painel([[-.78,1.14,-1.10],[.78,1.14,-1.10],[.72,1.65,-.53],[-.72,1.65,-.53]],materiais.vidro);
  painel([[.76,1.14,1.36],[-.76,1.14,1.36],[-.72,1.64,.69],[.72,1.64,.69]],materiais.vidro);
  for(const side of [-1,1]){
    const x=side*.845;
    painel([[x,1.15,-.98],[x,1.15,.06],[x,1.65,.04],[x,1.65,-.48]],materiais.vidro);
    painel([[x,1.15,.14],[x,1.15,1.25],[x,1.62,.68],[x,1.65,.14]],materiais.vidro);
    caixa(materiais.preto,side*1.045,.52,0,.04,.12,1.7);
    caixa(materiais.branco,side*1.056,.89,.12,.02,.12,1.35);
    caixa(materiais.preto,side*1.071,1.03,.38,.05,.035,.23);
    caixa(materiais.preto,side*1.01,1.26,-.65,.24,.15,.29);
    for(const z of [-1.39,1.35]){
      const roda=new THREE.Group();roda.position.set(side*1.04,.46,z);
      const tire=new THREE.Mesh(new THREE.CylinderGeometry(.45,.45,.32,24),materiais.borracha);tire.rotation.z=Math.PI/2;roda.add(tire);
      const rim=new THREE.Mesh(new THREE.CylinderGeometry(.26,.26,.335,20),materiais.metal);rim.rotation.z=Math.PI/2;roda.add(rim);
      const hub=new THREE.Mesh(new THREE.CylinderGeometry(.095,.095,.35,12),materiais.aro);hub.rotation.z=Math.PI/2;roda.add(hub);
      for(let k=0;k<5;k++){
        const a=k*Math.PI*2/5;
        const spoke=new THREE.Mesh(new THREE.BoxGeometry(.025,.06,.20),materiais.aro);
        spoke.position.set(side*.18,Math.sin(a)*.13,Math.cos(a)*.13);spoke.rotation.x=a;roda.add(spoke);
      }
      carro.add(roda);carro.userData.rodas.push(roda);
      const arch=caixa(materiais.preto,side*1.075,.80,z,.11,.09,.90);arch.rotation.z=side*.10;
    }
    caixa(materiais.lanterna,side*.73,.84,2.16,.37,.20,.06);
    caixa(materiais.farol,side*.74,.83,-2.29,.35,.16,.06);
  }
  caixa(materiais.preto,0,.48,2.19,1.76,.18,.13);
  caixa(materiais.preto,0,.49,-2.33,1.70,.17,.12);
  caixa(materiais.aro,0,.69,-2.33,.74,.16,.04);
  caixa(materiais.preto,0,1.12,1.98,1.95,.08,.38);
  caixa(materiais.preto,-.73,1.23,1.92,.08,.22,.08);
  caixa(materiais.preto,.73,1.23,1.92,.08,.22,.08);
  caixa(materiais.preto,0,1.73,.04,.65,.08,.45);
  caixa(materiais.branco,0,1.15,2.165,.65,.05,.03);
  for(const x of [-.51,-.17,.17,.51]){
    const lamp=new THREE.Mesh(new THREE.CylinderGeometry(.15,.15,.08,20),materiais.farol);
    lamp.rotation.x=Math.PI/2;lamp.position.set(x,.96,-2.29);carro.add(lamp);
  }
  if(placaJogador){
    const canvas=document.createElement('canvas');canvas.width=256;canvas.height=64;
    const ctx=canvas.getContext('2d');ctx.fillStyle='#ebece6';ctx.fillRect(0,0,256,64);ctx.fillStyle='#1e2b30';ctx.font='bold 42px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('RALI 01',128,34);
    const texture=new THREE.CanvasTexture(canvas);texture.minFilter=THREE.LinearFilter;
    const p=new THREE.Mesh(new THREE.PlaneGeometry(.75,.19),new THREE.MeshBasicMaterial({map:texture,side:THREE.DoubleSide}));p.position.set(0,.73,2.205);carro.add(p);
  }
  return carro;
}
/* Cordilheira procedural com rocha PBR e neve acumulada nas faces altas. */
function criarMontanhaRali(THREE,scene,point,s,side,altura,seed,materiaisRali=null,cinematica=false) {
  const segmentos=cinematica?72:48,niveis=cinematica?18:14,centro=point(s,side,0);
  const rockPos=[],rockColor=[],rockUv=[],snowPos=[],snowColor=[],snowUv=[];
  const neve=new THREE.Color(0xe7efed),sombra=new THREE.Color(0x73868c),rocha=new THREE.Color(0x89979a);
  function ruído(i,j,k=0){const n=Math.sin((i*91.7+j*37.1+k*17.3+seed*.001)*12.9898)*43758.5453;return n-Math.floor(n);}
  function ponto(n,i){
    const t=n/niveis,ang=i*Math.PI*2/segmentos;
    const ridge=.86+.075*Math.sin(ang*3+seed*.01)+.045*Math.sin(ang*7-seed*.004)+.025*Math.sin(ang*13+seed*.003)+(cinematica?.035*Math.sin(ang*19+seed*.017):0);
    const shoulder=1+.075*Math.sin(ang*3+seed*.01)+.045*Math.sin(ang*7-seed*.004)+(cinematica?.025*Math.sin(ang*11-seed*.009):0);
    const taper=Math.pow(1-t,cinematica?.70:.78);
    const rx=61*taper*ridge*shoulder,rz=78*taper*(.78+ridge*.22)*shoulder;
    const rough=(Math.sin(i*1.73+n*1.9+seed*.001)+.5*Math.sin(i*.45-n*2.1)+(cinematica?.35*(ruído(i,n,13)-.5):0))*altura*(cinematica?.032:.025)*(1-t);
    return [centro.x+Math.cos(ang)*rx,centro.y+altura*t+rough,centro.z+Math.sin(ang)*rz];
  }
  function face(a,b,c,n,i){
    const ab=new THREE.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
    const ac=new THREE.Vector3(c[0]-a[0],c[1]-a[1],c[2]-a[2]);
    const normal=new THREE.Vector3().crossVectors(ab,ac).normalize();
    const up=(a[1]+b[1]+c[1])/3-centro.y;
    const snowFace=up>altura*(cinematica?.48:.56);
    const tint=(snowFace?neve:normal.y<-.12?sombra:rocha).clone();
    tint.multiplyScalar(.91+ruído(i,n,4)*.15);
    const dest=snowFace?[snowPos,snowColor,snowUv]:[rockPos,rockColor,rockUv];
    for(const p of [a,b,c]){dest[0].push(...p);dest[1].push(tint.r,tint.g,tint.b);dest[2].push(p[0]/5,p[2]/5);}
  }
  for(let n=0;n<niveis;n++)for(let i=0;i<segmentos;i++){
    const a=ponto(n,i),b=ponto(n,(i+1)%segmentos),c=ponto(n+1,i),d=ponto(n+1,(i+1)%segmentos);
    face(a,c,b,n,i);face(b,c,d,n,i+2);
  }
  function addSurface(pos,color,uv,material,name,fallback){
    if(!pos.length)return;
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    geo.setAttribute('color',new THREE.Float32BufferAttribute(color,3));
    geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    geo.computeVertexNormals();
    const mesh=new THREE.Mesh(geo,material||new THREE.MeshStandardMaterial({color:fallback,vertexColors:true,roughness:.9,side:THREE.DoubleSide}));
    mesh.name=name;scene.add(mesh);
  }
  addSurface(rockPos,rockColor,rockUv,materiaisRali&&materiaisRali.rocha,'montanha-rocha',0x849397);
  addSurface(snowPos,snowColor,snowUv,materiaisRali&&materiaisRali.neveMontanha,'montanha-neve',0xe7efed);
}
