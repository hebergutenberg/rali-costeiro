# Continuidade

Base autorizada para edição local em [spray e serra](_continuity/2026-12-29-spray-serra.md). WARNING por desempenho em hardware físico ainda não medido.

## Registro anterior

Status `WARNING`: os arquivos JS passaram em `node --check` (25 scripts do jogo), o teste de direção/curva na pista costeira passou e uma captura em WebGL 2/SwiftShader não registrou erros. O servidor local também passou no fluxo de sala com quatro pilotos, limite de capacidade, posições compartilhadas e autoridade do anfitrião. A traseira agora separa lentes, barras de freio, seta, ré, refletores, para-choque e difusor. A pista principal tem descidas e mar em nível fixo com reflexo planar. A interface multiplayer em dois navegadores, GPU física e celular ainda não foram validados nesta etapa. Baseline preservada: `../../work/rali-na-neve-baseline-etapa12.zip`.

Abrir: `npm start`, depois `http://127.0.0.1:4173`. Cinco pistas e salas locais até quatro pilotos continuam disponíveis; a lógica de sala no servidor foi validada, mas falta o fluxo visual em dois navegadores. `?etapa13=0` volta à neve; `?realismo=0` compara os modelos simples; `?close=1` aproxima a câmera.
