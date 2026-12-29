# Continuidade

Status `PASS`: Upgrade AAA completo aplicado, testado e publicado no GitHub Pages + Cloudflare Workers.

## Entregas desta rodada

- **Árvores corrigidas (`modelos-costa.js`)**: galhos contidos estritamente dentro do volume da copa (sem espetos secos para fora), 42 clusters de folhagem densa com gradiente vertical e `folhasDeVerao()` enriquecido.
- **Pedras costeiras & pórtico (`paisagem-costeira.js`)**: rochas brancas low-poly flutuantes no guarda-corpo substituídas por granito/basalto escuro (`IcosahedronGeometry(1,2)`, sem `emissive`) ancorado na encosta esquerda; pórtico oficial de **`CHEGADA`** quadriculado adicionado em `s = comprimento`.
- **Câmera do capô (`game.js`)**: capô esportivo contornado (entrada de ar em carbono + listras + pinos de rali) exclusivo da câmera do capô, eliminando o teto quadrado esticado do GLB.
- **Áudio realista Grupo B + ambiente costeiro (`audio.js`)**: saturação `WaveShaperNode`, filtros formantes paralelos (escapamento + admissão), ruído de combustão, *backfire*/válvula *blow-off* (`playShiftPop`), *turbo spool*, ondas do mar em estéreo (LFO ~7,7 s), vento costeiro, gaivotas distantes e efeito Doppler na passagem dos aviões (`playFlyby`).
- **Mundo vivo e efeitos ultra realistas (`mundo-vivo.js`, `modelos-rali-core.js`, `hud.js`, `style.css`)**: 3 bandos de gaivotas articuladas, 2 aviões costeiros com hélice e rastro, pintura *clearcoat* polida, chamas de escapamento (Nitro + *backfire*), luzes de freio dinâmicas, faíscas metálicas no guarda-corpo e gotículas de spray na lente (`#lens-spray-fx`).
- **IA competitiva & gameplay profundo (`game.js`, `controls.js`)**: removido o desvio automático que fazia rivais fugirem ao ultrapassar; dificuldade selecionável (`NORMAL` / `DIFÍCIL` / `PRO`, `#diff-btn`); Nitro próprio dos rivais; rivais continuam após `L` até `L + 160` (não estacionam na pista); **vácuo (*slipstream*)**, **aquaplanagem** em poças rápidas e **bônus de ultrapassagem (`+15 N₂O`)**.

## Evidências

- `node --check` em todos os 8 scripts alterados: PASS.
- `node --test tests/server.test.cjs`: **4/4 PASS**.
- `node tests/e2e-rally.cjs`: **MENU_PASS + RACE_PASS + MULTIPLAYER_PASS** (`mundo-vivo.js` carregado, `#diff-btn` ok, `0` erros de console).
- Capturas inspecionadas: `outputs/aaa-final-corrida.png` e `outputs/aaa-final-capo.png`.

## URLs

- Jogo (GitHub Pages): https://hebergutenberg.github.io/rali-costeiro/
- API Multiplayer (Cloudflare Workers): https://rali-costeiro-mp.cloudproject-cg.workers.dev/api/health
- Repositório: https://github.com/hebergutenberg/rali-costeiro
