# Rali Costeiro e Rali na Neve

## Abrir

Use Node.js 20 ou mais recente e um navegador com WebGL 2. Não há pacote npm para instalar: o Three.js e os assets ficam no projeto.

1. Na pasta do projeto, execute `npm start`.
2. Abra `http://127.0.0.1:4173`.

O carro acelera sozinho; use setas, A/D ou mantenha pressionada uma lateral da tela. Fora da estrada, perde velocidade.

## Pistas e multiplayer

O menu oferece cinco etapas costeiras, cada uma com semente, curvas, perfil de elevação e extensão próprios. As pistas incluem descidas de serra, encostas arborizadas, guarda-corpo e mar no nível da costa. O protótipo multiplayer cria salas de até quatro pilotos, compartilha posições e inicia a corrida pelo anfitrião. Para isso, mantenha o servidor local ativo. As salas e seus jogadores ficam apenas na memória do processo e a atualização usa polling HTTP a cada 150 ms; não há servidor público nem persistência entre reinícios.

A apresentação costeira inspirada na referência visual começa ligada. O jogo continua sendo de carros; a referência orienta o tratamento de céu, vegetação, água, estrada molhada, luz e materiais. Use `?etapa13=0` para voltar à pista de neve; a etapa 13 troca o cenário e os carros recebem pintura e placas de competição.

As etapas 1 a 5 começam ligadas. Para comparar o céu, acrescente `?etapa05=0` ao endereço e recarregue. Use `?close=1` para a câmera baixa. Combine parâmetros com `&`, por exemplo `index.html?close=1&etapa05=0`.

A etapa 1 gera a paisagem a partir de uma semente fixa. A etapa 2 calcula detalhe fino e normais no shader, com intensidade decrescente ao longe. O registro dos rastros é temporário, em memória, e limpo ao reiniciar: posições de todos os carros são amostradas ao longo da estrada, com resolução longitudinal de um metro e lateral de 25 cm. O registro cobre laterais entre -16 e 16 m. O padrão do pneu é visual e aproximado; não há acumulação de profundidade física.

A etapa 3 usa rugosidade procedural: neve fofa em torno de 0,93, sulcos em torno de 0,62 quando a etapa 2 está ligada, gelo entre 0,10 e 0,17, borracha em torno de 0,95, vidro liso e pintura com uma camada de brilho. O shader aproxima o espalhamento das reflexões; não é um modelo PBR fisicamente calibrado.

A etapa 4 calcula um mapa de oclusão junto aos troncos durante a montagem, escurece o interior dos galhos e acrescenta contato móvel sob os carros. Um passe adicional calcula oclusão em tela com raio padrão de 2 metros e desfoque guiado pela profundidade, com uma contribuição ambiente aproximada separada. Oclusão em tela depende apenas do que está visível e custa renderizações adicionais. O desempenho em dispositivos reais ainda precisa ser medido.

A etapa 5 usa um panorama equiretangular HDR costeiro de 1536 × 768 pixels, com sol baixo, nuvens, serras e baía. O mesmo panorama aparece no fundo e alimenta o PMREM da luz ambiente e dos reflexos. O pixel mais claro determina a direção e a cor da luz direta. A névoa usa a cor do horizonte na direção de cada ponto da cena. As sombras próximas recebem preenchimento mais frio.

Para usar seu próprio panorama, arraste um arquivo `.hdr` Radiance RGBE sobre a pista com a etapa 5 ligada. Use proporção 2:1, orientação `-Y +X` e largura de até 8.192 pixels. O jogo atualiza o fundo, o PMREM, o sol e a névoa. A escolha vale até recarregar a página.

O objeto `etapas` em `game.js` mantém as doze chaves de efeitos e acrescenta `etapa13` para a cena costeira. Use `?etapa01=0` a `?etapa12=0` para desligar uma etapa; `?etapa07=0` desliga o reflexo do mar. Use `?etapa15=0` para desligar o espelho da estrada e voltar à orientação anterior do céu padrão.

Dependência incluída: Three.js 0.149.0, `three.min.js`, licença MIT em `THREE-LICENSE.txt`.

A etapa 9 cria flocos e pó de neve nas rodas dos quatro carros. A emissão e as trajetórias são calculadas na GPU e a intensidade varia com a velocidade. Para comparar, abra a página com `?etapa09=0`.

A etapa 10 acrescenta luz volumétrica de baixa intensidade ao sol e aos dois faróis. O passe usa meia resolução e acompanha os mapas de sombra. Para comparar, acrescente `?etapa10=0` ao endereço.

A etapa 11 aplica desfoque de movimento ao cenário e aos rivais, preservando o carro do jogador. O campo de visão aumenta com a velocidade. Para comparar, use `?etapa11=0`.

A etapa 12 aplica brilho HDR, curva ACES aproximada e correção de cor antes da interface. Para comparar, abra a página com `?etapa12=0`.

## Modelos e materiais realistas

A opção `realismo`, ligada por padrão, usa o modelo CC0 Group B Rally Car com pintura e mapas PBR embutidos, quatro rodas separadas que giram e eixos dianteiros que acompanham a direção. Os carros usam a mesma carroceria de competição; a placa do jogador continua identificada na câmera. Os pinheiros nevados usam duas LODs instanciadas: malha de 36,9 mil triângulos perto da câmera e versão de 1,2 mil triângulos nos trechos distantes. Altura, rotação e quantidade de neve variam pela semente fixa. As serras da baía usam malhas 3D com cores por vértice.

Na costa, o céu equiretangular HDR original do projeto aparece no fundo e ilumina a cena via PMREM; **Kloppenheim 05 (Pure Sky)** permanece como fallback. As árvores costeiras usam copas procedurais instanciadas. Cada carro também recebe uma sombra suave de contato e é posicionado para os pneus assentarem junto ao asfalto. O mar usa coordenadas do mundo ao lado da estrada para evitar deformações nas curvas. A etapa 7 projeta o reflexo planar na água costeira; a etapa 15 projeta o reflexo das árvores, carros e céu no asfalto de acordo com a inclinação local. A etapa 12 corrige a cor depois da renderização.

O Group B usa o aerofólio original, quatro lanternas circulares estáticas, grade, difusor e escapamentos duplos. A placa identifica o jogador.

Neve, rocha, casca, agulhas e neve dos galhos usam mapas locais de cor, normal e rugosidade quando disponíveis. A escala da textura acompanha coordenadas do mundo; nenhum mapa ou modelo precisa de internet em tempo de execução. O Three.js está incluído no projeto e o servidor multiplayer usa apenas APIs internas do Node.js.

Use `index.html?realismo=0` para comparar com os carros e a paisagem anteriores. As doze etapas continuam controláveis por `?etapa01=0` a `?etapa12=0`; `realismo` é a chave adicional para modelos e materiais realistas. As fontes e licenças dos arquivos estão em [ASSET_CREDITS.md](ASSET_CREDITS.md).

O resultado ainda está abaixo da referência e não é fotorrealista: a cena costeira, as árvores e os carros continuam com detalhes e iluminação simplificados. A verificação foi feita em Chrome com WebGL 2/SwiftShader; o desempenho e a aparência em GPU dedicada, celular físico e partidas pela internet ainda precisam ser medidos. O multiplayer local não foi repetido nesta etapa.

## Vento costeiro

A etapa 14 anima o capim, os galhos e as copas com rajadas mesmo com o carro parado. Para comparar, abra a pista com `?etapa14=0`. O vento funciona com as partículas desligadas.

## Menu e descida de verão

A tela inicial exibe uma demonstração em 3D. Selecione uma das cinco pistas e clique em **Correr** para largar do zero. A troca de pista recarrega a cena. O treino livre usa o mesmo percurso, sem rivais. A garagem salva a cor das faixas no navegador. Em **Jogar com amigos**, crie uma sala ou entre com o código do anfitrião.

A etapa 16 controla a descida inicial mais acentuada, as manchas secas, as árvores de verão, as flores, os arbustos, o relevo das serras e a sinalização de curva. Use `?etapa16=0` para comparar ou `?jogar=1` para pular o menu. A câmera baixa com `?close=1` também abre direto na corrida.

## Água nas rodas e serras

A etapa 17 usa o mapa de poças e a velocidade para controlar o spray nos quatro carros. Compare com ?etapa17=0. A etapa 9 habilita as partículas. A etapa 18 detalha a mata, as rochas, a praia distante e a casca das árvores. Compare com ?etapa18=0.
