# Continuidade

Status `PASS`: HUD AAA (`game-ui-ux` + `game-feel`) implementado, verificado e pronto para GitHub Pages.

## Entregas desta rodada

- **HUD AAA orientado a eventos (`hud.js`, `index.html`, `style.css`)**:
  - Cluster SVG de telemetria no canto inferior direito (arco de RPM com *redline pulse*, arco externo de Nitro `N₂O`, LEDs de troca de marcha, velocímetro tabular itálico e caixa de marcha com *overshoot pop*).
  - Minimapa vetorial SVG ao vivo no canto superior esquerdo (rotacionado na direção do carro com marcadores dos rivais) + barra de progresso com 3 setores e botão compacto de pausa (`❚❚`).
  - Placa oficial WRC de co-piloto no topo-centro (`1`–`6` com seta vetorial e cores por severidade).
  - Classificação e cronômetro (`POS` + `TEMPO` + delta de setor `-0.00s` / `+0.00s`) no topo-direito com estética motorsport chanfrada (`skewX`).
  - Ações secundárias movidas para o menu de pausa (`#pause-overlay`), com foco acessível automático em `#resume-btn`, `:focus-visible` dourado, `env(safe-area-inset-*)`, dica de controles com auto-fade após 5 s e vinheta sutil no Nitro.
- ***Trauma-based camera shake* (`game.js`)**:
  - Substituído o shake aleatório por trauma decaindo em tempo real (`trauma²`) com toggle de acessibilidade **Reduzir tremor** (`#shake-btn`, salvo no `localStorage`).
- **Compatibilidade com GitHub Pages**:
  - `.nojekyll` adicionado na raiz para servir todos os assets estáticos sem processamento Jekyll.

## Evidências

- `node --check` em `hud.js` e `game.js`: PASS.
- `node --test tests/server.test.cjs`: **4/4 PASS**.
- `node tests/e2e-rally.cjs`: **MENU_PASS + RACE_PASS + MULTIPLAYER_PASS** (`hudCheck` 7/7 ok, `#resume-btn` focado ao pausar, `#shake-btn` ok, `outputs/aaa-hud-corrida.png` inspecionado).

## Multiplayer online (Cloudflare Workers + Durable Objects)

Worker `rali-costeiro-mp` publicado em `https://rali-costeiro-mp.cloudproject-cg.workers.dev` com binding Durable Object `ROOMS` (`RallyRoom`, SQLite). Código em `cloudflare-worker/worker.js` e `cloudflare-worker/wrangler.jsonc`.

`multiplayer.js` usa automaticamente o Worker quando rodando no GitHub Pages (`https://hebergutenberg.github.io/rali-costeiro/`) e mantém `server.cjs` em `localhost`/`127.0.0.1` (ou `?api=...`).

Verificado em produção: `GET /api/health` (`200`), `OPTIONS /api/rooms` (`204`, CORS `*`) e fluxo completo criar → entrar → iniciar → chegada (`finishOrder: 1`) → revanche (`/reset`) → sair.
