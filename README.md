# Rali Costeiro e Rali na Neve

## Abrir

Use Node.js 20 ou mais recente e um navegador com WebGL 2. Não há pacote npm para instalar: Three.js, assets e áudio procedural estão incluídos no projeto.

1. Na pasta do projeto, execute `npm start`.
2. Abra `http://127.0.0.1:4173`.

O servidor aplica compressão gzip, `ETag` (`304 Not Modified`) e cache para assets pesados. O `boot.js` carrega sob demanda apenas os scripts do modo ativo — no modo costeiro padrão (com `cumulos.js`), evita baixar mais de 15 MB de assets não usados (como `modelos-rali.js`, `sky-rali-data.js`, `sky-costeiro-data.js` e `modelos-arvores-costeiras-data.js`).

## Controles e Física (`controls.js`)

- **`W` / `↑`**: Acelerar (ou ative **Auto-acelerar** no menu de pausa; ativo automaticamente no celular e em `?close=1`)
- **`S` / `↓`**: Frear / desacelerar
- **`A` / `D` ou `←` / `→`**: Esterçar progressivo (sensível à velocidade)
- **`Espaço`**: Freio de mão / **Drift** (derrapagem controlada que carrega o **Nitro**)
- **`Shift`**: **Nitro / Turbo** (pico de velocidade até ~148 km/h com FOV dinâmico e assobio de turbo)
- **`C`**: Alternar câmera (**Perseguição** → **Capô** → **Para-choque**)
- **`R`**: Reposicionar carro no centro da pista
- **`P` / `Esc`**: Pausar / retomar (inclui seletor de qualidade `ALTO`/`MÉDIO`/`BAIXO`, auto-acelerar e som)
- **`M`**: Ligar / desligar som
- **Gamepad API**: analógico esquerdo, gatilhos RT/LT, A/B drift, X/RB nitro, Y câmera, Start pausa
- **Mobile**: botões virtuais dedicados (`◀`, `▶`, `FREIO`, `DRIFT`, `NITRO`)

A física inclui inércia lateral, aderência variável (asfalto seco, poça d'água e fora da pista), 5 marchas virtuais, inclinação de carroceria (*body roll* e *pitch*), e colisões com o guarda-corpo direito, encosta esquerda e carros rivais.

## Pistas (4,8 a 7,5 km) e Atmosfera

Seis etapas costeiras com sementes, curvas, elevações e clima (`tint`, exposição, saturação, cor da água e névoa) próprios:

1. **Costa após a chuva** — 4.800 m (`Costa azul`)
2. **Serra do mar** — 6.400 m (`Falésias do norte`)
3. **Porto azul** — 5.400 m (`Enseada do porto`)
4. **Falésias do norte** — 6.000 m (`Costa de pedra`)
5. **Baía verde** — 5.000 m (`Enseada esmeralda`)
6. **Rota panorâmica** — 7.500 m (`Maratona ao pôr do sol`)

Durante a corrida há contagem regressiva (`3-2-1-VAI!`), cronômetro `MM:SS.cc`, 3 setores/parciais, recorde salvo por pista no `localStorage`, notas de co-piloto para curvas à frente e IA competitiva com desvio e redução em curvas.

Os mapas de rastros (`etapa2.js`) e oclusão de raízes (`etapa4.js`) agora suportam pistas de até **8.192 m** (sem corte em 2.400 m).

## Áudio Procedural (`audio.js`)

Sintetizado via Web Audio API sem arquivos externos: motor com 2 osciladores seguindo RPM e 5 marchas, assobio de turbo no Nitro, ruído filtrado de spray na água/terra, chiado sutil de drift e SFX de contagem regressiva, setores, colisão e chegada.

## Multiplayer Online e Local (`cloudflare-worker/`, `server.cjs`, `multiplayer.js`)

- **Online (GitHub Pages)**: conectado automaticamente ao **Cloudflare Workers + Durable Objects** (`https://rali-costeiro-mp.cloudproject-cg.workers.dev`), código-fonte em `cloudflare-worker/worker.js` e `cloudflare-worker/wrangler.jsonc`.
- **Local**: ao abrir por `http://127.0.0.1:4173` (`npm start`), usa o `server.cjs` local automaticamente (também aceita `?api=<url>` para apontar para outro backend).
- Salas de até 4 pilotos com polling HTTP a cada 150 ms sincronizando `s`, `side`, `speed`, `steer`, `drift`, `time` e `finished`.
- Interpolação exponencial + *dead reckoning* para movimentação suave dos carros remotos a 60 FPS.
- Registro oficial de `finishTime` e `finishOrder` no servidor, placar final na tela de chegada, indicador `OFFLINE` para desconectados e botão **Revanche na sala** (`POST /api/rooms/:code/reset`, exclusivo do anfitrião).

## Testes

- `node --test tests/server.test.cjs` — testa gzip, ETag/304, cache headers, 6 pistas e ciclo completo multiplayer + revanche.
- `node tests/e2e-rally.cjs` — testa lazy loading, corrida em `rota-panoramica` (7.500 m), controles manuais (`W`, `→`, `Space`, `Shift`, `C`, `P`), colisão no guarda-corpo, rodas independentes dos rivais e multiplayer com interpolação + revanche.

## Parâmetros úteis

- `?track=<id>` — abre diretamente uma pista (`costa-pos-chuva`, `serra-do-mar`, `porto-azul`, `falésias-do-norte`, `baia-verde`, `rota-panoramica`)
- `?jogar=1` — pula o menu principal
- `?close=1` — câmera baixa, pula menu/contagem e liga auto-aceleração (compatível com scripts legados)
- `?etapa13=0` — modo neve clássico (carrega `modelos-rali.js` e `sky-rali-data.js` sob demanda)
- `?etapa01=0` a `?etapa19=0` — compara cada etapa visual individualmente
- `?auto=0` / `?auto=1` — força auto-aceleração desligada/ligada
- `?touch=1` — exibe controles virtuais de celular
