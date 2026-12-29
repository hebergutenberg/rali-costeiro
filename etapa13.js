/* Etapa 13: paisagem alpina em camadas e identificação de competição original. */
function criarEtapa13(THREE) {
  const canvasCache = new Map();

  function materialAdesivo(cor, numero) {
    const chave = `${cor}:${numero}`;
    if (canvasCache.has(chave)) return canvasCache.get(chave);
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 192;
    const ctx = canvas.getContext('2d');
    const acento = `#${new THREE.Color(cor).getHexString()}`;
    ctx.fillStyle = 'rgba(244,247,244,.96)';
    ctx.fillRect(4, 4, 504, 184);
    ctx.fillStyle = acento;
    ctx.fillRect(4, 4, 22, 184);
    ctx.fillRect(26, 4, 482, 10);
    ctx.fillStyle = '#142b35';
    ctx.font = '900 104px Arial, sans-serif';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(numero).padStart(2, '0'), 492, 101);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#203b43';
    ctx.font = '700 28px Arial, sans-serif';
    ctx.fillText('COSTA AZUL', 48, 75);
    ctx.font = '700 18px Arial, sans-serif';
    ctx.fillStyle = '#53666c';
    ctx.fillText('COAST · RALLY STAGE', 50, 111);
    ctx.fillStyle = acento;
    ctx.fillRect(48, 137, 270, 6);
    const texture = new THREE.CanvasTexture(canvas);
    texture.encoding = THREE.sRGBEncoding;
    texture.anisotropy = 4;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.magFilter = THREE.LinearFilter;
    const material = new THREE.MeshBasicMaterial({
      map: texture,
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1
    });
    material.userData.surfaceType = 4;
    canvasCache.set(chave, material);
    return material;
  }

  function criarAsa(THREE, carro, bounds) {
    const size = bounds.getSize(new THREE.Vector3());
    if (size.x < 1 || size.z < 2) return;
    const escuro = new THREE.MeshStandardMaterial({ color: 0x172229, roughness: .52, metalness: .22 });
    const largura = size.x * .69;
    const traseira = bounds.max.z - size.z * .10;
    const altura = bounds.min.y + size.y * .76;
    const suporteGeo = new THREE.BoxGeometry(.045, .19, .07);
    for (const lado of [-1, 1]) {
      const suporte = new THREE.Mesh(suporteGeo, escuro);
      suporte.position.set(lado * largura * .31, altura - .10, traseira);
      carro.add(suporte);
      const ponta = new THREE.Mesh(new THREE.BoxGeometry(.035, .16, .20), escuro);
      ponta.position.set(lado * largura * .53, altura + .055, traseira);
      carro.add(ponta);
    }
    const plano = new THREE.Mesh(new THREE.BoxGeometry(largura, .055, .24), escuro);
    plano.position.set(0, altura, traseira);
    carro.add(plano);
  }


  // Medidas locais em metros do Group B. O aerofólio ultrapassa o para-choque.
  function montarPainel(carro) {
    const acabamento = (color, roughness, metalness, emissive=0) => {
      const m=new THREE.MeshStandardMaterial({color,roughness,metalness,emissive});
      m.userData.surfaceType=4;
      return m;
    };
    const grafite=acabamento(0x242831,.39,.32), fundo=acabamento(0x08090c,.85,0);
    const aro=acabamento(0x808991,.32,.65), rubi=acabamento(0x930614,.23,.12,0x550004);
    const led=acabamento(0xff2016,.25,.05,0xff1004), prisma=acabamento(0xffb755,.3,.12,0x8a3301);
    const branco=acabamento(0xf1f6ff,.21,.32);
    function peca(nome,geo,mat,x,y,z){
      const mesh=new THREE.Mesh(geo,mat);
      mesh.name=nome;
      mesh.position.set(x,y,z);
      carro.add(mesh);
      return mesh;
    }
    function painel(nome,w,h,r,d,mat,x,y,z){
      const shape=new THREE.Shape();
      const a=w/2,b=h/2;
      shape.moveTo(-a+r,-b);
      shape.lineTo(a-r,-b); shape.quadraticCurveTo(a,-b,a,-b+r);
      shape.lineTo(a,b-r); shape.quadraticCurveTo(a,b,a-r,b);
      shape.lineTo(-a+r,b); shape.quadraticCurveTo(-a,b,-a,b-r);
      shape.lineTo(-a,-b+r); shape.quadraticCurveTo(-a,-b,-a+r,-b);
      const geo=new THREE.ExtrudeGeometry(shape,{depth:d,bevelThickness:.004,bevelSize:.004,bevelSegments:2,curveSegments:5});
      return peca(nome,geo,mat,x,y,z-d);
    }
    painel('painel traseiro',1.57,.245,.085,.12,grafite,0,.835,1.893);
    painel('grade central',.64,.174,.03,.014,fundo,0,.835,1.905);
    for(let i=-2;i<=2;i++) peca('veneziana',new THREE.BoxGeometry(.59,.012,.018),grafite,0,.835+i*.029,1.915);
    painel('terceira luz',.32,.018,.008,.012,led,0,1.083,1.89);
    const placa=carro.getObjectByName('placa-traseira');
    if(placa){
      placa.scale.set(.76,.81,1);
      placa.position.set(0,.60,-1.965);
      painel('moldura da placa',.579,.167,.018,.036,grafite,0,.60,1.955);
    }
    painel('saia do para-choque',1.51,.139,.058,.245,grafite,0,.427,1.895);
    painel('difusor',1.24,.123,.052,.26,fundo,0,.397,1.91);
    for(const x of [-.305,-.105,.105,.305])
      peca('aleta',new THREE.BoxGeometry(.018,.134,.29),grafite,x,.39,1.79).rotation.x=-.12;
    for(const side of [-1,1]){
      painel('alojamento ótico',.435,.203,.083,.03,fundo,side*.548,.835,1.906);
      for(const x of [.448,.645]){
        const cx=x*side;
        peca('aro da lente',new THREE.TorusGeometry(.078,.007,8,36),aro,cx,.835,1.917);
        peca('lente de policarbonato',new THREE.SphereGeometry(.074,32,16),rubi,cx,.835,1.916).scale.z=.28;
        peca('lanterna circular',new THREE.TorusGeometry(.058,.012,10,40),led,cx,.835,1.933);
        peca('miolo da lente',new THREE.CircleGeometry(.027,24),x>.5?prisma:branco,cx,.835,1.939);
      }
      painel('refletor',.143,.024,.011,.024,rubi,side*.642,.487,1.916);
      const x=side*.487;
      peca('escape',new THREE.CylinderGeometry(.062,.058,.235,32,1,true),aro,x,.403,1.851).rotation.x=Math.PI/2;
      peca('borda de escape',new THREE.TorusGeometry(.056,.006,8,32),aro,x,.403,1.968);
      peca('interior de escape',new THREE.CircleGeometry(.056,32),fundo,x,.403,1.961);
    }
  }

  function aplicarCarro(carro, numero, cor) {
    if (carro.userData.etapa13) return;
    carro.updateMatrixWorld(true);
    const bounds = new THREE.Box3().setFromObject(carro);
    const size = bounds.getSize(new THREE.Vector3());
    const geometry = new THREE.PlaneGeometry(Math.max(.52, Math.min(1.05, size.z * .28)), Math.max(.22, Math.min(.40, size.y * .29)));
    const partes = carro.userData.partesRali;
    const portas = partes ? [partes.get('door_L_body'), partes.get('door_R_body')].filter(Boolean) : [];
    if (portas.length) {
      for (const porta of portas) {
        const box = new THREE.Box3().setFromObject(porta);
        const centro = box.getCenter(new THREE.Vector3());
        const lado = centro.x < 0 ? -1 : 1;
        const adesivo = new THREE.Mesh(geometry, materialAdesivo(cor, numero));
        adesivo.name = `placa-de-competicao-${String(numero).padStart(2, '0')}`;
        adesivo.position.set(lado > 0 ? box.max.x + .008 : box.min.x - .008, centro.y, centro.z);
        adesivo.rotation.y = lado * Math.PI / 2;
        carro.add(adesivo);
      }
    }
    if (partes?.has("Body")) montarPainel(carro);
    else criarAsa(THREE, carro, bounds);
    carro.userData.etapa13 = true;
  }

  return { aplicarCarro };
}
