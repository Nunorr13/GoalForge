# Carreira de Futebolista

Jogo web de carreira: cria o teu jogador (17 anos, overall 50) e leva-o de uma equipa da Liga 2 até ao topo.

## Como abrir

O jogo usa módulos JavaScript, por isso precisa de um servidor local (abrir o `index.html` com duplo clique não funciona):

```
python -m http.server 8765
```

Depois abre http://localhost:8765 no browser. O progresso grava automaticamente no browser (e pode ser exportado/importado em ⚙️).

## Estrutura

- `js/data/` — ligas e clubes reais, agentes, marcas, loja, posições
- `js/player.js` — atributos, overall, treino, cansaço, lesões, idade
- `js/match.js` — motor de jogo e momentos decisivos
- `js/career.js` — reputação, contratos, transferências, agente, patrocínios, treinador, eventos, fim de época
- `js/season.js` — calendários, simulação das ligas, subidas/descidas
- `js/ui/` — ecrãs (criação, semana, jogo, separadores)

Escala de força: 99 = Messi/Ronaldo no auge, ~88 = melhores equipas do mundo, Liga 2 ≈ 52–59.
