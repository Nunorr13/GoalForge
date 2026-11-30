// Separador Ajuda: explica treinos e sistemas do jogo (gerado a partir dos dados, para estar sempre certo)
import { TRAININGS, INTENSITIES, ATTRS } from '../data/content.js';
import { RENT_RATE } from '../data/shop.js';
import { CAREER_PHASES } from '../player.js';
import { PLAY_STYLES } from '../playstyle.js';

const TRAINING_TEXT = {
  descanso: 'Dia de folga total. É o que mais energia devolve, mas não fazes evoluir nada. Ideal antes de um jogo grande ou depois de uma semana pesada.',
  recuperacao: 'Sessão leve com fisioterapia, gelo e alongamentos. Recupera menos energia que o descanso, mas mantém o ritmo físico (pequeno ganho de Físico). Se estiveres lesionado, cada sessão tem hipótese de encurtar a lesão numa semana — o descanso não.',
  finalizacao: 'Remates à baliza e cabeceamentos na área. Melhora a precisão nos momentos de remate (o círculo amarelo fica mais pequeno).',
  passe: 'Passes curtos, longos e de rutura. Aumenta as hipóteses de sucesso nos momentos de passe.',
  drible: 'Condução de bola e fintas. Melhora o um contra um.',
  velocidade: 'Sprints e arranques. A velocidade ajuda no drible, nos desarmes e conta muito para extremos e laterais.',
  fisico: 'Força e resistência. Gastas menos energia nos jogos e ganhas duelos.',
  defesa: 'Posicionamento, marcação e desarme. Ajuda nos carrinhos (a zona verde fica maior) e em manter a posição.',
  aereo: 'Saltos e cabeceamentos. Útil para cortar cruzamentos e marcar de cabeça.',
  resistencia: 'Corrida contínua e intervalada. Não conta para o overall, mas com mais Resistência os treinos cansam menos (com 99 aguentas 3 treinos intensos) e jogas mais minutos antes de o treinador te substituir (com 50 sais por volta dos 60-70 minutos).',
};

function attrsOf(t) {
  const list = Object.entries(t.attrs || {}).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${ATTRS[k].name}${v < 0.5 ? ' (pouco)' : ''}`);
  return list.length ? list.join(', ') : '—';
}

export function helpTab() {
  const rows = Object.entries(TRAININGS).map(([id, t]) => {
    const energy = t.rest ? `+${t.energy + 5}` : `${INTENSITIES.leve.energy + 5} a ${INTENSITIES.intensa.energy + 5}`;
    return `<tr><td>${t.icon} <b>${t.name}</b></td><td>${attrsOf(t)}</td><td class="num">${energy}</td><td class="small">${TRAINING_TEXT[id] || ''}</td></tr>`;
  }).join('');
  const ints = Object.entries(INTENSITIES).map(([, it]) => `<tr><td><b>${it.name}</b></td><td class="num">${it.energy + 5}</td><td class="num">×${it.xp}</td><td>${it.injury === 0 ? 'Nenhum' : it.injury < 1 ? 'Baixo (só com pouca energia)' : 'Alto com pouca energia'}</td></tr>`).join('');

  return `<div class="help">
  <div class="card">
    <h2>🏋️ Treinos</h2>
    <p class="small muted"><b>Presets:</b> monta a semana e guarda-a num dos 3 presets (ex.: finalização, geral, recuperação) para a aplicares depois com um clique.</p>
    <p class="small muted">Cada semana tem 5 dias de treino antes do jogo de sábado. Os valores de energia já incluem a recuperação natural de cada dia (+5), sem contar bónus de casa, staff e ginásio.</p>
    <div style="overflow:auto"><table>
      <thead><tr><th>Treino</th><th>Melhora</th><th class="num">Energia/dia</th><th>O que faz</th></tr></thead>
      <tbody>${rows}</tbody>
    </table></div>
    <div class="callout">
      <b>Descanso ou Recuperação?</b>
      <p class="small">O <b>Descanso</b> devolve mais energia (+${TRAININGS.descanso.energy + 5}) e não faz mais nada. A <b>Recuperação</b> devolve menos (+${TRAININGS.recuperacao.energy + 5}), mas dá um pouco de Físico e, se estiveres lesionado, pode encurtar a lesão. Usa Descanso para chegar fresco ao jogo e Recuperação quando estás lesionado ou queres manter a forma sem te cansares.</p>
    </div>
    <h3 style="margin-top:14px">Intensidade</h3>
    <table><thead><tr><th>Intensidade</th><th class="num">Energia/dia</th><th class="num">Evolução</th><th>Risco de lesão</th></tr></thead><tbody>${ints}</tbody></table>
    <p class="small" style="margin-top:8px">📈 <b>Evoluir fica cada vez mais difícil:</b> até cerca de 65 num atributo, cada treino rende o mesmo; a partir daí, cada ponto custa mais (exponencialmente), mas nunca deixa de ser possível.</p>
    <p class="small" style="margin-top:8px">⚠ <b>Intensidade máxima precisa de descanso:</b> se a semana não tiver pelo menos um dia de Descanso ou Recuperação, os treinos intensos contam como normais — mesmo com os melhores equipamentos.</p>
    <p class="small" style="margin-top:8px">Treinar com <b>menos de 45% de energia</b> pode causar lesões, e abaixo de 40% evoluis menos. No dia do jogo, a energia afeta o teu rendimento, a precisão do remate e a decisão do treinador de te pôr a titular.</p>
  </div>

  <div class="grid g2" style="margin-top:14px">
    <div class="card"><h2>⚽ Jogos e momentos decisivos</h2>
      <p class="small">Cada jogo tem entre <b>3 e 7 momentos decisivos</b>: mais contra equipas mais fortes e no auge da carreira, menos em formação (quem entra do banco tem no máximo 4). Os primeiros são sobretudo ocasiões de golo; os restantes são mais passes, cruzamentos e lances defensivos.</p>
      <ul class="small">
        <li><b>Remate e cabeceamento:</b> clica na baliza. O círculo amarelo é a tua margem de erro. O guarda-redes tenta adivinhar o lado: os cantos são difíceis de defender, mas é mais fácil falhar.</li>
        <li><b>Passe:</b> o simples é seguro, o de rutura cria grandes ocasiões mas falha mais.</li>
        <li><b>Desmarcação nas costas (avançados, extremos):</b> arranca no momento certo. Cedo demais é fora de jogo, tarde demais o defesa chega primeiro. Se acertares, ficas isolado frente ao guarda-redes e a tua nota sobe bastante.</li>
        <li><b>Carrinho:</b> se carregares com o marcador dentro da zona verde, o desarme sai quase sempre limpo. Fora do verde, quase sempre falhas ou fazes falta.</li>
        <li><b>Cruzamento (extremos e laterais):</b> escolhe a zona da área (1.º poste, penálti ou 2.º poste) conforme a marcação e acerta no tempo do cruzamento. Se o colega marcar, é assistência tua.</li>
        <li><b>Remates de longe</b> são muito mais difíceis de converter do que dentro da área.</li>
        <li><b>Defesa:</b> o carrinho depende do teu tempo de reação (zona verde) e pode dar falta, cartão ou penálti. Manter a posição é mais seguro.</li>
        <li><b>Dérbis 🔥:</b> contam mais para a reputação e a dobrar para os adeptos. Se fores decisivo num dérbi ganho (golo, assistência ou nota 7,5+), o treinador ou o presidente mandam-te os parabéns: +2 de reputação, +5 adeptos e melhor relação com o treinador.</li>
        <li><b>Overall:</b> depende da posição. Atributos acima de 80 nos pontos fortes da posição valem um bónus extra — um ponta de lança com Remate 93, Velocidade 83, Resistência 82 e Drible 79 anda pelos 85.</li>
      </ul>
    </div>
    <div class="card"><h2>📝 Carreira</h2>
      <ul class="small">
        <li><b>Fases da carreira:</b> ${CAREER_PHASES.map((ph, i) => `${ph.icon} ${ph.name} (${i === 0 ? 'até aos ' : ''}${i > 0 ? `${CAREER_PHASES[i - 1].max + 1}-` : ''}${ph.max < 99 ? ph.max : '+'} anos)`).join(' · ')}. Em formação há menos oportunidades e menos frieza à frente da baliza — nada de 30 golos logo no início. No auge (20-27) tens mais oportunidades e mais golos: é aí que podes tornar-te o melhor de sempre. Depois vem o declínio.</li>
        <li><b>Papel na equipa:</b> decide a probabilidade de seres titular. O treinador revê-o de 6 em 6 jornadas. Para subir basta uma boa fase; para descer, conta a forma dos últimos 8 jogos e o treinador <b>avisa primeiro</b> — só desce na revisão seguinte se não melhorares.</li>
        <li><b>Reputação:</b> é preciso tempo para a construir. Sobe com boas notas, golos, assistências e (nos defesas) jogos sem sofrer. Ligas maiores valem mais.</li>
        <li><b>Transferências:</b> há janela no inverno (a meio da época, sobretudo clubes do mesmo país) e no verão. O salto máximo depende da reputação, do teu nível e da tua época.</li>
        <li><b>Equipa B:</b> as equipas B não jogam as taças nacionais. O clube principal promove-te quando os teus números o justificam, conforme a posição: por exemplo, um ponta de lança com mais de 0,7 golos por jogo e nota acima de 7,0. Também podes ser chamado a alguns jogos da equipa principal: com 3 boas exibições lá, sobes.</li>
        <li><b>Falência:</b> se o saldo ficar muito negativo, o banco apreende os teus bens e cria uma dívida (quanto maior, mais tempo para pagar), descontada todas as semanas. Ao fim de 3 prestações em falta vais a tribunal: 4 perguntas, e precisas de 3 respostas convincentes. Se fores condenado, és preso (mais tempo com mais dívida) e o clube despede-te. Depois podes assinar por outro clube.</li>
        <li><b>Lesões:</b> vão de uma simples dor muscular (sem paragem) a uma rotura do ligamento cruzado (20 a 34 semanas). Sessões de Recuperação podem encurtar a paragem, sobretudo nas lesões longas.</li>
        <li><b>Manipulação de resultados:</b> podes ser abordado para perder um jogo a troco de dinheiro. Se aceitares, há 5 a 20% de hipótese de seres apanhado (12 jogos de castigo, multa e fim dos patrocínios). Denunciar melhora a tua imagem.</li>
        <li><b>Doping 💉:</b> o "Vendedor de substâncias" (staff da loja) vende doses que dão +3 de overall nos jogos e +50% de evolução durante 4 semanas. Cada semana sob efeito há 7% de hipótese de controlo positivo: <b>6 meses a 2 anos de suspensão</b>, patrocinadores perdidos e reputação, adeptos e treinador contra ti. Só de o teres contratado já arriscas: se ele for apanhado, levas multa — e, se já tiveres usado, também suspensão.</li>
        <li><b>Rumores 🗣️:</b> se um clube aparece nos rumores, tem mais hipóteses de fazer uma proposta na janela seguinte.</li>
        <li><b>Valor de mercado:</b> cresce exponencialmente com o overall e depende da idade, da reputação e da época (golos, assistências e nota média). Um avançado de 85 com uma época de 48 golos vale bem mais de 100 M€.</li>
        <li><b>Renovações:</b> o teu clube nunca te oferece menos tempo de jogo (nem menos salário) do que o contrato atual.</li>
        <li><b>Sem clube:</b> se recusares todas as propostas, pede ao agente novas propostas — nunca ficas preso no defeso.</li>
        <li><b>Capitão ©️:</b> com overall no mínimo 3 abaixo da força do clube (ex.: num clube de 90 precisas de 87), titular, com 21+ anos, 20+ jogos no clube, relação com o treinador 70+ e adeptos 65+, podes receber a braçadeira (+3 rep.). O capitão dá mais entrevistas, as suas palavras valem mais e a reputação cresce mais depressa. Perdes a braçadeira se a relação com o treinador ou os adeptos cair muito, se perderes a titularidade ou se mudares de clube.</li>
        <li><b>Entrevistas 🎙️:</b> 1 a cada 5-10 jogos — mais cedo em jogos grandes (dérbis, finais, Europa, seleção) e se fores capitão. Antes do jogo (antevisão) ou depois (flash interview). As respostas mexem na reputação, nos adeptos, na relação com o treinador e podem dar-te confiança (ou pressão) para o jogo seguinte.</li>
      </ul>
    </div>
    <div class="card"><h2>🏆 Competições e prémios</h2>
      <ul class="small">
        <li><b>34 ligas</b> em 27 países: Portugal (3 divisões), Inglaterra, Espanha, Itália, Alemanha e Brasil (2 divisões cada), França, Países Baixos, Bélgica, Escócia, Suíça, Chéquia, Dinamarca, Polónia, Irlanda, Turquia, Grécia, Noruega, Suécia, Croácia, Estados Unidos, México, Canadá, Argentina, Colômbia, Chile e Equador. As ligas pequenas jogam 3 a 5 voltas para terem uma época de tamanho normal.</li>
        <li><b>Competições continentais (formato real):</b> as 3 europeias têm <b>36 equipas numa fase de liga</b> (8 jogos contra adversários diferentes, tabela única): 1.º-8.º vão diretos aos oitavos, 9.º-24.º jogam um play-off, 25.º-36.º ficam de fora. A <b>Taça dos Libertadores</b> tem 32 equipas (Brasil, Argentina, Colômbia, Chile e Equador) em 8 grupos, e a <b>Taça dos Campeões da América do Norte</b> 16 (México, EUA e Canadá). Ligas mais fortes têm mais vagas. Play-off, oitavos, quartos e meias jogam-se <b>a duas mãos</b> (agregado; se empatar, penáltis); a final é um jogo só.</li>
        <li><b>Histórico ℹ️:</b> no canto de cada tabela, liga ou taça, o botão <b>i</b> mostra o top 3 (ou o pódio) de todas as épocas jogadas na tua carreira.</li>
        <li><b>Gala da Bola d'Ouro:</b> se ficares no top 3, assistes à cerimónia — e, se ganhares, recebes a bola em palco.</li>
        <li><b>Supertaças 🛡️:</b> são o primeiro jogo da época, entre o campeão e o vencedor da taça. Se for o mesmo clube, joga o finalista vencido da taça.</li>
        <li><b>Taças nacionais</b> a eliminar (empate = penáltis) e três <b>competições europeias</b> — Liga Elite Europeia, Taça da Europa e Troféu Continental — com fase de grupos e eliminatórias. O apuramento europeu sai da classificação da época anterior.</li>
        <li>Nas semanas com taça ou Europa jogas <b>dois jogos</b>: o cansaço acumula, por isso planeia mais descanso.</li>
        <li><b>Seleção:</b> se fores convocado, jogas a Liga das Seleções (ou amigáveis, fora da Europa) nas paragens internacionais e, no verão, o Campeonato Europeu (de 4 em 4 anos) ou a Final Four.</li>
        <li>Em cada competição há tabelas de melhores marcadores, assistências, jogos sem sofrer e <b>melhor média</b> (só conta quem jogou pelo menos 20% dos jogos).</li>
        <li><b>Prémios:</b> Bola d'Ouro (+8 rep.), Chuteira d'Ouro (+5), Jovem d'Ouro (+3), Garçom d'Ouro (+3) e, no fim de cada década, a Mega Bola d'Ouro (+12).</li>
      </ul>
    </div>
    <div class="card"><h2>🤝 Agente e patrocínios</h2>
      <ul class="small">
        <li><b>Os agentes vêm ter contigo:</b> há 9 agentes, do amigo da família à superagência, mas não sabes quem são até te contactarem. Quando a tua reputação chama a atenção de um agente melhor, recebes primeiro a mensagem <b>"Um agente está de olho em ti"</b> e, mais tarde, a proposta dele (comissão e duração). Podes aceitar, recusar ou dispensar o atual.</li>
        <li>Um agente melhor cobra mais comissão (do salário e dos patrocínios), mas traz mais propostas, clubes melhores e salários mais altos. Só podes negociar propostas com um agente.</li>
        <li><b>Patrocínios estranhos</b> (funerária, criptomoedas, app de encontros...) pagam mais, mas têm uma % de <b>controvérsia</b>: baixam a relação com os adeptos e tornam os clubes de topo mais desconfiados. Os patrocínios normais não têm efeito.</li>
        <li>No máximo <b>5 patrocinadores</b>, e só uma marca por categoria (sem conflitos de interesses). Os contratos duram 2 a 5 épocas.</li>
        <li>Patrocínios: semanal (seguro), mensal (+3%), anual (+12%, recebes no fim da época) ou entrada + mensal (35% já, total 8% menor). A marca rescinde se a tua reputação cair abaixo do mínimo.</li>
        <li>O <b>carisma</b> (carros, casa, luxo, gestor de imagem) aumenta as propostas e o valor dos patrocínios.</li>
      </ul>
    </div>
    <div class="card"><h2>🎭 Estilo de jogador</h2>
      <p class="small muted">Aparece na Carreira (clica na tua foto), por baixo do Carisma. O primeiro desta lista que desbloqueares é o teu estilo principal; os outros aparecem como medalhas.</p>
      <ul class="small">${PLAY_STYLES.map((x) => `<li>${x.icon} <b>${x.name}:</b> ${x.req}</li>`).join('')}</ul>
    </div>
    <div class="card"><h2>🏷️ Nomes personalizados</h2>
      <ul class="small">
        <li>Em <b>Opções → Carregar nomes personalizados</b> podes mudar os nomes dos clubes, ligas e competições com um ficheiro JSON.</li>
        <li>O jogo traz o ficheiro <b>nomes/nomes-reais.json</b>, com os nomes reais de todos os clubes, ligas e competições.</li>
        <li>Para criar o teu, usa <b>Descarregar modelo</b>, edita os nomes (sem mudar os ids) e carrega-o. Podes apagar o que não quiseres mudar.</li>
        <li><b>Repor nomes originais</b> volta aos nomes do jogo. A tua carreira não é afetada.</li>
      </ul>
    </div>
    <div class="card"><h2>🏠 Bens</h2>
      <ul class="small">
        <li><b>Espaço em casa:</b> a residência do clube e o T1 só têm lugar para 1 equipamento de treino e 1 carro; casas maiores têm mais (a mansão tem 5 + 5). Os bónus de recuperação e de treino têm um limite máximo.</li>
        <li>A <b>montra muda todos os meses</b> (4 jornadas) e no início da época, com promoções que aparecem nas Notícias.</li>
        <li><b>Comprar:</b> pagas tudo, depois só manutenção. Podes revender a 60% (40% se estiver avariado).</li>
        <li><b>Alugar:</b> pagas ${Math.round(RENT_RATE * 100)}% do preço por semana (~${Math.round(1 / RENT_RATE)} semanas = preço de compra). Ideal enquanto não tens poupanças, e as avarias são por conta da empresa.</li>
        <li><b>Avarias 🔧:</b> carros, iates e jatos comprados podem avariar. Enquanto não os reparares, não contam para o carisma.</li>
        <li>Só o melhor carro e a melhor casa contam para os efeitos principais. Cada carro extra dá +1 de carisma.</li>
        <li><b>Novidades:</b> casa de praia, chalé na montanha, apartamento em Nova Iorque, pick-up, descapotável dos anos 60, banheira de gelo, sala de vídeo, psicólogo desportivo, segurança pessoal, coleção de arte, cavalo de corrida, drone, simulador de corridas e cinema em casa.</li>
      </ul>
    </div>
  </div>
  </div>`;
}
