# Continuidade

Status `PASS`: melhorias completas aplicadas e verificadas em cima da baseline `de289d8`.

## O que foi entregue e verificado

- **Pistas maiores (4,8 a 7,5 km)** com clima próprio por pista: `costa-pos-chuva` (4.800 m), `serra-do-mar` (6.400 m), `porto-azul` (5.400 m), `falésias-do-norte` (6.000 m), `baia-verde` (5.000 m) e nova `rota-panoramica` (7.500 m).
- **Correções de bugs**:
  - `etapa2.js` e `etapa4.js` ampliados de 2.400 m para **8.192 m** (texturas 1024×1024 e 4096×1024).
  - `game.js`: rodas dianteiras independentes por carro (fim do bug dos rivais copiando o teclado do jogador).
  - `controls.js`: colisão real com guarda-corpo (`side <= 6.55`), encosta esquerda (`side >= -8.8`) e carros rivais.
  - `index.html` / `style.css`: posição oculta no Treino Livre e contraste glassmorphism no HUD (`.stats` e `.brand`).
- **Performance e carregamento**:
  - `modelos-rali.js` (5,91 MB) separado em `modelos-rali-core.js` (18 KB) + dados de neve em `modelos-rali.js`.
  - `boot.js` carrega somente os assets do modo ativo (economia >15 MB no boot costeiro padrão com `cumulos.js`).
  - `server.cjs`: compressão `gzip`, `ETag` (`304 Not Modified`) e `Cache-Control` para assets imutáveis.
  - `etapa7.js`: cache das malhas ocultáveis no reflexo (sem `scene.traverse()` por frame), vetores reutilizados, `setQuality()` e reflexo do asfalto refinado.
- **Controles, física e game feel**:
  - `controls.js`: `W`/`S`/`A`/`D` + setas, `Espaço` drift (recarrega nitro), `Shift` nitro, `C` câmeras (`chase`/`hood`/`bumper`), `R` reposicionar, `P`/`Esc` pausa, `M` mudo, Gamepad API e botões touch.
  - `audio.js`: áudio procedural Web Audio API (motor 5 marchas, turbo, spray, drift, beeps, impacto e chegada).
  - Contagem regressiva `3-2-1-VAI!`, cronômetro `MM:SS.cc`, setores (25/50/75%), recordes em `localStorage`, notas de co-piloto e IA competitiva com redução em curvas e rubber-banding.
- **Multiplayer suave**:
  - `server.cjs`: sincroniza `steer`, `drift`, `time`, registra `finishTime`/`finishOrder` e adiciona `POST /api/rooms/:code/reset` (revanche pelo anfitrião).
  - `multiplayer.js` / `game.js`: interpolação exponencial + *dead reckoning*, indicador `OFFLINE`, placar final e botão de revanche.

## Evidências

- `node --check` passou em todos os arquivos `.js`/`.cjs` (0 falhas).
- `node --test tests/server.test.cjs`: **4/4 PASS** (gzip, ETag/304, cache, 6 pistas, ciclo multiplayer + revanche).
- `node tests/e2e-rally.cjs`: **MENU_PASS + RACE_PASS (7.500 m, drift, nitro, guarda-corpo, rodas independentes, câmera, pausa) + MULTIPLAYER_PASS (interpolação + revanche)**, 0 erros de console/página.
- Capturas inspecionadas: `outputs/melhoria-menu.png` e `outputs/melhoria-corrida.png`.

## Limitações conhecidas

- Desempenho em GPU física dedicada e celular real ainda não foi medido (validação visual feita em Chrome/SwiftShader).
- Áudio Web Audio API não pôde ser ouvido em headless (inicialização lazy protegida sem erros).
- Modo neve (`?etapa13=0`) não recebeu captura dedicada nesta rodada.

Abrir: `npm start` e acessar `http://127.0.0.1:4173`.
