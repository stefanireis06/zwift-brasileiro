# Treino BR

Simulador pessoal de corrida e bike indoor com cenários brasileiros em 3D, feito para abrir no Safari do iPhone e adicionar à Tela de Início.

- Sem build: HTML, CSS e módulos JS estáticos, com Three.js em `vendor/`.
- Teste local: `python3 -m http.server` e abra `http://localhost:8000`.
- `?stats` mostra fps; `?fast=20` acelera o tempo (só para testes).

## Estrutura
- `js/main.js`: telas, laço principal e câmera
- `js/workout.js`: treino por trechos, + e −, meta de distância
- `js/runner.js`: personagem e animação de corrida
- `js/scenes/`: cenários (hoje, Ibirapuera)
- `js/wakelock.js`: mantém a tela ligada
- `sw.js`: cache para abrir offline
