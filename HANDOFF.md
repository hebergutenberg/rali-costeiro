# Continuidade

Status `PASS`: Pacote AAA definitivo (6 biomas únicos, velocidade 202–256 km/h, 6 marchas, Motion Blur radial, aberração cromática, bloom HDR, tráfego contrário, barricadas, câmera de para-brisa limpa, sem bolas brancas, cache-busting `?v=20261229a`) verificado e publicado.

## Entregas desta rodada

- **6 biomas visualmente distintos** (`game.js`, `etapa5.js`, `modelos-costa.js`, `paisagem-costeira.js`, `cenarios-trafego.js`):
  1. `costa-pos-chuva` (4,8 km) — Verão azul fresco pós-chuva.
  2. `serra-do-mar` (6,4 km) — **Outono dourado** (céu âmbar, árvores laranja/douradas, muros de pedra e mirantes de madeira).
  3. `porto-azul` (5,4 km) — **Porto marítimo** (contêineres coloridos, faróis listrados com luz piscante e veleiros na baía).
  4. `falésias-do-norte` (6,0 km) — **Tempestade** (céu escuro, chuva 3D suave, alertas âmbar e limpador de para-brisa animado).
  5. `baia-verde` (5,0 km) — **Praia tropical** (palmeiras, areia dourada, guarda-sóis coloridos e mar esmeralda).
  6. `rota-panoramica` (7,5 km) — **Pôr do sol Sakura & Torii** (árvores rosa, pétalas suaves caindo e portais Torii vermelhos cruzando a estrada).
- **Tráfego contrário e barricadas (`cenarios-trafego.js`)**:
  - 8 veículos estilizados (sedãs e vans com janelas/faróis/lanternas) vindo na contramão + barricadas listradas com cones e luz âmbar (faixa livre garantida).
  - Colisão real com trauma, faíscas e som; bônus **`QUASE! +10 N₂O`** ao tirar fino acima de ~75 km/h; toggle **`#traffic-btn`** no menu de pausa.
- **Velocidade real Grupo B & Motion Blur (`controls.js`, `etapa12.js`, `audio.js`)**:
  - Velocidade máxima normal **`56 m/s` (~202 km/h)**, Nitro **`71 m/s` (~256 km/h)**, **6 marchas**, rivais competitivos (`171–212 km/h`).
  - Motion Blur radial direcional nas bordas + aberração cromática sutil + bloom HDR mais vivo + FOV dinâmico visceral.
- **Correções visuais definitivas**:
  - Removidas totalmente as pedras/bolas brancas (`pedras-deformadas-*`).
  - Removido o capô procedural quadrado na Câmera 1 — substituído por perspectiva limpa de para-brisa/capô (`#windshield-fx`) com limpador animado na tempestade.
  - **Cache-busting `?v=20261229a`** em `index.html` e `boot.js`.

## Evidências

- `node --check`: PASS em todos os 9 scripts alterados.
- `node --test tests/server.test.cjs`: **4/4 PASS**.
- `node tests/capture-biomes.cjs`: **3/3 BIOME_PASS** com `0` erros de console (`bioma-sakura-torii.png` a 209 km/h, `bioma-baia-palmeiras.png` a 209 km/h, `bioma-tempestade.png` a 221 km/h / 6ª marcha).
- Capturas inspecionadas visualmente via `read_file`.

## URLs

- Jogo (GitHub Pages): https://hebergutenberg.github.io/rali-costeiro/
- API Multiplayer (Cloudflare Workers): https://rali-costeiro-mp.cloudproject-cg.workers.dev/api/health
- Repositório: https://github.com/hebergutenberg/rali-costeiro
