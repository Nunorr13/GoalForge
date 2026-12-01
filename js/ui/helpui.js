// Separador FAQ: perguntas e respostas curtas (clicar para abrir). Algumas listas são geradas dos dados.
import { TRAININGS, INTENSITIES } from '../data/content.js';
import { RENT_RATE } from '../data/shop.js';
import { CAREER_PHASES } from '../player.js';
import { PLAY_STYLES } from '../playstyle.js';
import { LEAGUES } from '../data/leagues.js';

const SHORT = {
  descanso: 'Recupera mais energia, não evolui nada.',
  recuperacao: 'Recupera menos, dá um pouco de Físico e pode encurtar lesões.',
  finalizacao: 'Remate e cabeceamento.',
  passe: 'Passes curtos e de rutura.',
  drible: 'Um contra um.',
  velocidade: 'Arranque e velocidade.',
  fisico: 'Força e duelos.',
  defesa: 'Desarme e posicionamento.',
  aereo: 'Jogo aéreo.',
  resistencia: 'Aguentas mais minutos e os treinos cansam menos.',
};

const q = (title, body, open = false) => `<details class="faq" ${open ? 'open' : ''}><summary>${title}</summary><div class="faq-a">${body}</div></details>`;

export function helpTab() {
  const trainings = Object.entries(TRAININGS).map(([id, t]) => `<li>${t.icon} <b>${t.name}</b> — ${SHORT[id] || ''}</li>`).join('');
  const ints = Object.values(INTENSITIES).map((it) => `<b>${it.name}</b> (×${it.xp} evolução)`).join(' · ');
  const phases = CAREER_PHASES.map((ph, i) => `${ph.icon} ${ph.name} (${i === 0 ? 'até ' : ''}${i > 0 ? `${CAREER_PHASES[i - 1].max + 1}-` : ''}${ph.max < 99 ? ph.max : '+'})`).join(' · ');
  return `<div class="help faq-page">
  <div class="card">
    <h2>❓ FAQ</h2>
    <p class="small muted">Respostas rápidas. Clica numa pergunta para a abrir.</p>

    <h3 class="faq-sec">🏋️ Treino</h3>
    ${q('Como funciona o treino?', `<p>5 dias de treino por semana, depois o jogo. Treinar faz evoluir mas cansa; com menos de 45% de energia arriscas lesões. Até 65 num atributo evoluis depressa; depois fica cada vez mais difícil.</p><ul>${trainings}</ul><p>Intensidades: ${ints}. O treino <b>intenso</b> só conta se a semana tiver um dia de Descanso ou Recuperação.</p>`, true)}
    ${q('O que são os presets?', '<p>Monta a semana e guarda-a num dos 3 presets (ex.: finalização, geral, recuperação). Depois aplicas com um clique.</p>')}

    <h3 class="faq-sec">⚽ Jogos</h3>
    ${q('Quantos momentos decisivos tenho por jogo?', '<p>Entre <b>3 e 7</b> (máximo 4 se entrares do banco). Avançados têm quase só lances de golo; extremos atacam e cruzam; defesas e laterais defendem, com poucos lances ofensivos (os centrais sobem nos cantos). Os momentos extra são <b>lances disputados</b>: mais difíceis de finalizar e o remate pode ser bloqueado.</p>')}
    ${q('Que tipos de momento existem?', '<p><b>Remate/cabeceamento:</b> clica na baliza; a bola cai sempre dentro do círculo amarelo (mais perto do centro). <b>Remate de longe:</b> raro e muito mais difícil. <b>Drible</b> e <b>desmarcação</b>: se acertares, ficas na cara do golo. <b>Passe</b>, <b>cruzamento</b> (escolhe a zona livre) e <b>carrinho</b> (acerta na zona verde).</p>')}
    ${q('Prolongamento e penáltis?', '<p>Nas eliminatórias, se o jogo (ou o agregado das duas mãos) acabar empatado há <b>prolongamento</b> e depois <b>penáltis</b> como na vida real: 5 para cada lado e morte súbita. Se estiveres em campo bates o teu (clicas na baliza) e vês os penáltis dos colegas e dos adversários um a um.</p>')}
    ${q('E se for expulso?', '<p>Sais do jogo na hora (sem mais momentos) e a equipa joga com 10. O castigo depende da gravidade: <b>1 jogo</b> (2.º amarelo ou travar uma ocasião), até <b>5 jogos</b> por agressão.</p>')}
    ${q('O que muda nos dérbis?', '<p>Contam mais para a reputação e a dobrar para os adeptos. Se fores decisivo num dérbi ganho, o treinador ou o presidente dão-te os parabéns.</p>')}

    <h3 class="faq-sec">📈 Carreira</h3>
    ${q('Como evolui o meu jogador?', `<p>Fases: ${phases}. Evoluis com treino e minutos; grandes exibições aumentam o teu potencial. Chegar aos 90+ exige talento e uma grande carreira.</p>`)}
    ${q('Altura, estrutura e visual?', '<p>Na criação escolhes a <b>altura</b> e a <b>estrutura</b>: mais alto = mais cabeceamento e força, mas mais lento; leve = rápido e ágil; robusto = forte nos duelos. Durante a carreira podes mudar cabelo, barba, sobrancelhas e boca (separador Jogador → <b>Mudar visual</b>); a pele, os olhos e o tipo de cara ficam para sempre.</p>')}
    ${q('Conquistas?', "<p>Há mais de 40 conquistas (poker, 1000 golos, Bola d'Ouro, campeão do mundo...). Aparecem num pop-up quando as desbloqueias e estão todas no separador Jogador.</p>")}
    ${q('Como funciona o papel na equipa?', '<p>Define a probabilidade de seres titular. O treinador revê-o de 6 em 6 jornadas; antes de te baixar, avisa primeiro.</p>')}
    ${q('Como chego a capitão?', '<p>Overall no máximo 3 abaixo da força do clube, titular, 21+ anos, 20+ jogos no clube, relação com o treinador 70+ e adeptos 65+. O capitão dá mais entrevistas e ganha mais reputação.</p>')}
    ${q('Entrevistas e eventos aleatórios?', '<p>Há entrevistas a cada 5-10 jogos (mais nos jogos grandes) e eventos do dia a dia (confusões no balneário, redes sociais, convites...). As tuas respostas mexem na reputação, nos adeptos, no treinador e na confiança para o jogo seguinte.</p>')}
    ${q('Estilos de jogador — como se desbloqueiam?', `<ul>${PLAY_STYLES.map((x) => `<li>${x.icon} <b>${x.name}:</b> ${x.req}</li>`).join('')}</ul>`)}
    ${q('Existem recordes?', '<p>Sim, cada liga tem recordes ocultos de golos e assistências numa época (baseados na vida real). Se os bateres, ficas a saber!</p>')}
    ${q('Como me retiro?', '<p>Na <b>Carreira</b> (clica na tua foto) há o botão <b>Retirar-me</b>, com duas confirmações. Vês depois o resumo completo da carreira.</p>')}

    <h3 class="faq-sec">🔁 Transferências e dinheiro</h3>
    ${q('Como funcionam as transferências?', '<p>Há janela no inverno e no verão. O salto máximo depende da reputação, do teu nível e da época. Clubes nos rumores têm mais hipóteses de avançar. Se recusares tudo, pede novas propostas ao agente. Renovações nunca baixam o teu papel.</p>')}
    ${q('E os agentes?', '<p>São eles que te procuram: primeiro chega a mensagem "Um agente está de olho em ti", depois a proposta. Agentes melhores cobram mais, mas trazem mais e melhores propostas.</p>')}
    ${q('Patrocínios e bens?', `<p>Máximo 5 patrocinadores, uma marca por categoria. Marcas polémicas pagam mais mas afastam adeptos e clubes de topo. As marcas de chuteiras mais exclusivas podem trazer uma surpresa — só sabes quando assinas. O carisma (carros, casa, luxo, staff) aumenta os patrocínios. Na loja podes comprar ou alugar (${Math.round(RENT_RATE * 100)}% do preço por semana); a nota em cada item diz se é um upgrade para ti. A casa limita equipamentos e carros.</p>`)}
    ${q('E se ficar sem dinheiro?', '<p>Falência: o banco apreende os bens e cria uma dívida. Falhar prestações leva a tribunal e, se fores condenado, à prisão.</p>')}

    <h3 class="faq-sec">🏆 Competições</h3>
    ${q('Que ligas existem?', `<p><b>${LEAGUES.length} ligas</b> de ${new Set(LEAGUES.map((l) => l.country)).size} países, com subidas e descidas onde há 2.ª divisão, taças e supertaças (campeão x vencedor da taça).</p>`)}
    ${q('Competições continentais?', '<p>Formato atual. <b>Europa:</b> 3 competições com fase de liga de 36 equipas (1.º-8.º oitavos, 9.º-24.º play-off); as vagas que faltam saem das <b>pré-eliminatórias</b> de verão (caminho dos campeões e das ligas; quem perde desce para a prova seguinte). <b>América do Sul:</b> Libertadores (fases prévias + 8 grupos) e Sul-Americana (8 grupos; o 1.º vai aos oitavos e o 2.º joga um play-off contra um 3.º da Libertadores). <b>América do Norte:</b> 16 equipas. As eliminatórias (exceto a final) são a duas mãos. A liga russa não tem vagas (suspensa pela UEFA).</p>')}
    ${q('Mundial de Clubes?', '<p>De 4 em 4 anos (2029, 2033...), no verão: 32 clubes de todos os continentes (campeões continentais e os melhores de cada região, no máximo 2 por país). Se o teu clube for apurado, jogas no separador Semana antes da nova época.</p>')}
    ${q('E a seleção?', '<p>Como na vida real: Liga das Seleções nas épocas que começam em ano par (Final Four no verão seguinte), qualificação nas outras, <b>Europeu</b> em 2028, 2032... e <b>Mundial</b> em 2030, 2034... O Mundial é um evento especial (tudo fica dourado).</p>')}
    ${q('Prémios individuais?', "<p>Bola d'Ouro (com gala se ficares no top 3), Chuteira d'Ouro, Jovem d'Ouro, Garçom d'Ouro e Mega Bola d'Ouro de 10 em 10 anos. O botão ℹ️ em cada tabela mostra o top 3 de todas as épocas.</p>")}

    <h3 class="faq-sec">⚠️ Riscos</h3>
    ${q('Lesões?', '<p>De uma pancada sem paragem a uma rotura de ligamentos (meses). Recuperação e fisioterapeuta ajudam a voltar mais cedo.</p>')}
    ${q('Manipulação de resultados e doping?', '<p>Aceitar dinheiro para perder: 5-20% de ser apanhado (12 jogos de castigo). Doping (Vendedor de substâncias): +3 overall e +50% evolução por 4 semanas, mas 7% por semana de controlo positivo — 6 meses a 2 anos de suspensão.</p>')}

    <h3 class="faq-sec">⚙️ Opções</h3>
    ${q('O jogo está grande/pequeno demais no meu ecrã?', '<p>Opções → <b>Tamanho do HUD</b>: 3 para ecrãs 1440p, 2 para 1080p (normal) e 1 para 720p.</p>')}
    ${q('Posso ter logótipos e troféus reais?', '<p>Sim, com um patch de imagens teu: Opções → Imagens → <b>Carregar pasta de imagens</b>, com as pastas <b>clubes/</b>, <b>trofeus/</b> e <b>premios/</b> e o id de cada um como nome do ficheiro (ex.: clubes/benfica.png). A lista de ids está no botão <b>Lista de ids</b> e em imagens/LEIA-ME.txt.</p>')}
    ${q('Posso usar nomes reais?', '<p>Sim: Opções → Carregar nomes personalizados, e escolhe <b>nomes/nomes-reais.json</b> (clubes, ligas, competições e órgãos de comunicação). Podes repor os originais a qualquer momento.</p>')}
  </div>
  </div>`;
}
