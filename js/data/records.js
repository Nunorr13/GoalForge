// Recordes "ocultos" de cada liga (vida real): golos e assistências numa só época de campeonato.
// Não aparecem no jogo — só quando o jogador os bate. Valores das ligas principais são os recordes reais
// conhecidos (ex.: 50 golos na Liga Espanhola, 46 na Liga Lusa, 41 na Alemã, 36 na Inglesa e na Italiana);
// nas ligas mais pequenas e em quase todas as assistências (pouco documentadas) são aproximações realistas.
export const LEAGUE_RECORDS = {
  pt1: { goals: 46, assists: 20 }, pt2: { goals: 32, assists: 16 }, pt3: { goals: 28, assists: 15 },
  eng: { goals: 36, assists: 20 }, eng2: { goals: 31, assists: 20 },
  esp: { goals: 50, assists: 21 }, esp2: { goals: 31, assists: 17 },
  ita: { goals: 36, assists: 16 }, ita2: { goals: 30, assists: 16 },
  ger: { goals: 41, assists: 21 }, ger2: { goals: 30, assists: 17 },
  fra: { goals: 44, assists: 18 }, ned: { goals: 43, assists: 20 }, bel: { goals: 35, assists: 17 },
  bra: { goals: 34, assists: 16 }, bra2: { goals: 28, assists: 14 }, arg: { goals: 47, assists: 16 },
  sco: { goals: 35, assists: 20 }, sui: { goals: 33, assists: 17 }, cze: { goals: 30, assists: 16 },
  den: { goals: 30, assists: 15 }, pol: { goals: 32, assists: 16 }, irl: { goals: 26, assists: 14 },
  usa: { goals: 34, assists: 20 }, tur: { goals: 39, assists: 17 }, gre: { goals: 35, assists: 16 },
  nor: { goals: 30, assists: 16 }, swe: { goals: 31, assists: 16 }, mex: { goals: 30, assists: 15 },
  col: { goals: 30, assists: 15 }, can: { goals: 20, assists: 12 }, cro: { goals: 34, assists: 16 },
  chi: { goals: 35, assists: 15 }, ecu: { goals: 30, assists: 15 }, aut: { goals: 41, assists: 18 },
  cyp: { goals: 30, assists: 15 },
};
