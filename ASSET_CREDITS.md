# Créditos de modelos e materiais

## Modelos 3D

- **Group B Rally Car**, Mint — [modelo e licença CC0 1.0](https://mint.gg/free-3d-models/group-b-rally-car). O GLB inclui carroceria, mapas PBR, quatro rodas e nós de direção; o jogo aplica giro das rodas e esterçamento por código. Arquivo original em `assets/rally-car-groupb-drivable.glb` e dados locais embutidos em `modelos-carro-rali-realista-data.js`.
- **Rally Car**, Tevy — [página e licença CC0 1.0](https://tevy.dev/models/rally-car). O modelo está empacotado em `modelos-rali.js`; as rodas mantêm os nós separados para animação.
- **Snowy Norway Spruce**, Tevy, versão v1 — [página e licença CC0 1.0](https://tevy.dev/models/snowy-spruce). O jogo usa LOD0 perto da câmera e LOD2 nos trechos distantes. Os arquivos foram convertidos para o parser local do projeto; não há download em tempo de jogo.
- **Plane Tree**, Tevy — [página e licença CC0 1.0](https://tevy.dev/models/plane-tree). Árvores costeiras instanciadas usam folhas LOD1 e galhos/casca LOD2 em alguns exemplares próximos; o lote usa LOD2 de perto e LOD3 mais longe. Os galhos LOD1 foram descartados porque seus triângulos longos apareciam como uma lâmina no horizonte.

## Materiais PBR

- **Snow 01**, **Snow 03** e **Rock 01**, Poly Haven — [Snow 01](https://polyhaven.com/a/snow_01), [Snow 03](https://polyhaven.com/a/snow_03), [Rock 01](https://polyhaven.com/a/rock_01). Licença CC0. Os mapas ficam em `assets/`.
- **Leafy Grass**, Poly Haven — [página e licença CC0](https://polyhaven.com/a/leafy_grass). Mapas de cor, normal e rugosidade locais usados no terreno costeiro: `coast-ground-leafy-grass-color.jpg`, `coast-ground-leafy-grass-normal.jpg` e `coast-ground-leafy-grass-roughness.jpg`.
- Os mapas de casca, agulhas, neve e AO dos modelos Tevy também estão em `assets/`. A imagem alfa das agulhas usa um recorte derivado do fundo uniforme do atlas para o recorte de folhagem funcionar no Three.js 0.149.0.

## Céu HDR

- **Kloppenheim 05 (Pure Sky)**, Poly Haven — [página e licença CC0](https://polyhaven.com/a/kloppenheim_05_puresky). HDRI de céu puro incluído localmente em `assets/kloppenheim_05_puresky_1k.hdr` e embutido em `sky-costeiro-data.js`; o jogo não precisa baixar o panorama durante a execução.
- **Panorama costeiro com sol baixo**, imagem original gerada para este projeto com ImageGen e convertida para WebP e Radiance RGBE 1536 × 768. Arquivos ativos: `assets/rali-coastal-panorama-source.png`, `assets/rali-coastal-sunrise.webp`, `assets/rali-coastal-sunrise-1536.hdr` e `sky-rali-data.js`. A versão anterior foi preservada em `assets/rali-coastal-panorama-dusk-v1.png`.

## Runtime

- **Three.js 0.149.0**, incluído em `three.min.js`, licença MIT. Texto da licença em `THREE-LICENSE.txt`.
