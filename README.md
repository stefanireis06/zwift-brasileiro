# Rolê de Casa

Simulador pessoal de corrida e bike indoor com cenários brasileiros em 3D, feito para abrir no Safari do iPhone e adicionar à Tela de Início.

- Sem build: HTML, CSS e módulos JS estáticos, com Three.js em `vendor/`.
- Teste local: `python3 -m http.server` e abra `http://localhost:8000`.
- `?stats` mostra fps; `?fast=20` acelera o tempo (só para testes).
- `?nopx` desliga o visual 16-bit (para comparar); `?px=3` fixa o tamanho do pixel.

## Estrutura
- `js/main.js`: telas, laço principal e câmera
- `js/workout.js`: treino por trechos, + e −, meta de distância
- `js/runner.js`: personagem e animação de corrida
- `js/scenes/`: cenários (10 rotas + Niterói ao pôr do sol, `niteroi.js`); traçados reais em `tracados.js` e `niteroi-mapa.js`
- `js/stage.js`: abertura em etapas (céu e chão primeiro, o resto aos poucos)
- `js/pixel.js`: visual 16-bit (imagem pequena ampliada, paleta, traço perto, placas nítidas por cima)
- `js/wakelock.js`: mantém a tela ligada
- `sw.js`: cache para abrir offline

## Créditos

Os traçados e a posição dos marcos de Niterói, Centro de SP, Ibirapuera, Ipanema, Salvador, Lagoa, Aterro, Paineiras, Graciosa e Ciclovia do Rio Pinheiros vêm do [OpenStreetMap](https://www.openstreetmap.org/copyright), © colaboradores do OpenStreetMap (ODbL). O relevo de Niterói vem do [Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) (SRTM).
