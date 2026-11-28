
# ⚽ Football Career Simulator

> Um simulador de carreira de futebolista onde cada decisão conta. Cria o teu jogador, desenvolve as tuas capacidades, conquista o teu lugar no futebol profissional e constrói uma carreira de sucesso dentro e fora dos relvados.

## 📖 Sobre o Projeto

O objetivo deste projeto é desenvolver um jogo de futebol para Web focado na experiência individual de um jogador profissional.

Ao contrário dos jogos tradicionais de futebol, o foco não estará em controlar uma equipa inteira durante 90 minutos, mas sim em viver a carreira de um único futebolista.

O jogador terá de gerir a sua evolução, treinos, condição física, desempenho nos jogos, relações com clubes, contratos, agente, patrocínios e vida pessoal.

Cada decisão poderá influenciar o futuro da carreira.

---

## 🎮 Funcionalidades Principais

### 1. 👤 Criação do Jogador

O jogador começa a sua carreira criando a sua própria personagem.

#### Personalização visual
- Formato e características da cara.
- Cor e formato dos olhos.
- Sobrancelhas.
- Diferentes estilos de cabelo.
- Barba e estilos de pelo facial.
- Possibilidade de adicionar mais opções de personalização no futuro.

#### Características iniciais
- Overall inicial: **50 OVR**.
- Atributos individuais distribuídos de acordo com a posição.
- Possibilidade de escolher a posição em campo.
- Idade inicial e nacionalidade.

#### Sistema de Overall

O overall representa o nível geral do jogador.

Referências aproximadas para o sistema:

| Overall | Descrição |
|:---:|---|
| 50 | Jogador em início de carreira |
| 60 | Jogador profissional em desenvolvimento |
| 70 | Bom jogador de uma liga competitiva |
| 80 | Jogador de alto nível |
| 90 | Jogador de classe mundial |
| 95-99 | Jogadores históricos ou no auge absoluto |

As classificações dos jogadores reais servem apenas como referência de balanceamento e serão definidas posteriormente.

---

### 2. 🏋️ Sistema de Treinos e Evolução

A evolução do jogador será feita através de treinos realizados nos dias anteriores aos jogos.

#### Tipos de treino
- Velocidade.
- Aceleração.
- Finalização.
- Passe.
- Visão de jogo.
- Drible.
- Controlo de bola.
- Defesa.
- Cabeceamento.
- Força física.
- Resistência.
- Agilidade.

#### Gestão de energia e cansaço

O sistema de treinos terá de ser equilibrado.

Treinar demasiado poderá provocar:
- Acumulação de cansaço.
- Diminuição da condição física.
- Pior desempenho nos jogos.
- Maior probabilidade de lesões.

Treinar pouco poderá provocar:
- Evolução mais lenta.
- Perda de ritmo competitivo.
- Dificuldade em manter ou melhorar o overall.

O objetivo será obrigar o jogador a encontrar um equilíbrio entre evolução e recuperação.

#### Recuperação
- Dias de descanso.
- Recuperação física.
- Possibilidade de contratar profissionais ou adquirir equipamentos que melhorem a recuperação.

---

### 3. ⚽ Sistema de Jogos

Os jogos não serão simulados através de um sistema tradicional de controlo de uma equipa inteira.

Em vez disso, cada partida terá aproximadamente **2 a 3 momentos decisivos**, nos quais o jogador poderá influenciar diretamente o resultado.

A quantidade de momentos poderá variar de acordo com:
- Qualidade da própria equipa.
- Qualidade da equipa adversária.
- Posição do jogador.
- Desempenho individual.
- Contexto e importância do jogo.

#### Momentos de ataque

Quando surgir uma oportunidade ofensiva, o jogador poderá:

- **Rematar:** clicar numa zona da baliza para escolher onde colocar a bola.
- **Passe simples:** opção mais segura, com menor risco.
- **Passe arriscado:** maior possibilidade de criar uma oportunidade, mas também de perder a bola.
- Outras ações ofensivas poderão ser adicionadas futuramente.

O guarda-redes adversário terá um sistema próprio de defesa, considerando atributos, posicionamento e capacidade de reação.

#### Momentos defensivos

Quando estiver a defender, o jogador poderá:

- Tentar um carrinho.
- Manter a posição.
- Fazer marcação.
- Intercetar um passe.
- Tentar um desarme.

As probabilidades de sucesso dependerão dos atributos, da situação de jogo e das capacidades do adversário.

#### Sistema de resultados

As decisões tomadas durante os momentos decisivos terão consequências reais:
- Golos.
- Assistências.
- Oportunidades desperdiçadas.
- Erros defensivos.
- Classificação individual.
- Influência no resultado final.

O desempenho nos jogos será um dos fatores mais importantes para a evolução da carreira.

---

### 4. 🔄 Transferências e Mudanças de Clube

O sistema de transferências pretende ser realista e baseado no desempenho do jogador.

Não será possível passar diretamente de um clube pequeno, como o Farense, para um gigante europeu como o Manchester City sem construir uma reputação que justifique essa transferência.

#### Sistema de reputação

A reputação será construída através de:
- Golos.
- Assistências.
- Cabeceamentos bem-sucedidos.
- Desempenho defensivo.
- Classificações nos jogos.
- Regularidade ao longo da época.
- Competições disputadas.
- Importância dos jogos.
- Overall e evolução do jogador.

Os critérios terão em conta a posição do jogador.

Por exemplo:

| Posição | Critérios principais |
|---|---|
| Avançados | Golos, assistências e eficácia ofensiva |
| Médios | Passes decisivos, assistências, controlo do jogo e consistência |
| Defesas | Desarmes, interceções, duelos ganhos e cabeceamentos |
| Guarda-redes | Defesas, jogos sem sofrer golos e desempenho geral |

#### Progressão entre clubes

O mercado de transferências será dividido em duas janelas:
- Janeiro — Janela de inverno.
- Verão — Janela de verão.

Exemplo de progressão:

1. O jogador começa num clube de menor dimensão.
2. Apresenta boas exibições ao longo da primeira metade da época.
3. Um clube superior da mesma liga demonstra interesse.
4. O jogador pode receber uma proposta na janela de inverno.
5. Se continuar a destacar-se, poderá atrair clubes de maior dimensão no verão.
6. Uma transferência para um clube de topo será possível quando o desempenho e a reputação justificarem essa oportunidade.

O objetivo é criar uma progressão natural e satisfatória.

---

### 5. 🤝 Sistema de Agente

O jogador poderá contratar um agente para gerir a sua carreira profissional.

O agente terá uma comissão sobre os contratos negociados.

#### Sistema de comissão

O jogador poderá escolher entre diferentes agentes, com diferentes percentagens de comissão.

Uma comissão mais elevada poderá significar:
- Acesso a clubes de maior dimensão.
- Melhores oportunidades de transferência.
- Melhores negociações contratuais.
- Acesso a patrocínios de maior valor.

Uma comissão mais baixa poderá significar:
- Menos oportunidades.
- Menor capacidade de negociação.
- Menos influência no mercado.

#### Decisão estratégica

O jogador terá de decidir se prefere:
- Poupar dinheiro e ter um agente menos influente.
- Pagar uma comissão superior para ter acesso a melhores oportunidades.

O sistema deverá ser equilibrado para que nenhuma opção seja sempre superior às restantes.

---

### 6. 📝 Sistema de Contratos

Existirão dois tipos principais de contratos:

#### Contratos com clubes

Os contratos terão diferentes condições:
- Salário.
- Duração.
- Comissão do agente.
- Bónus por desempenho.
- Bónus por objetivos.
- Tempo de jogo esperado.
- Papel dentro da equipa.

#### Tempo de jogo

O tempo de jogo será uma das características mais importantes do contrato.

O treinador (IA) poderá alterar o papel do jogador durante a época, dependendo de:
- Desempenho.
- Overall.
- Forma física.
- Concorrência na posição.
- Resultados da equipa.
- Tática utilizada.

Por exemplo, um jogador contratado para ser titular poderá começar a perder espaço se apresentar más exibições.

No entanto, o treinador deverá conversar com o jogador antes de realizar alterações importantes no seu papel dentro da equipa.

Isto permitirá criar situações como:
- Perda de titularidade.
- Insatisfação com o tempo de jogo.
- Pedido de transferência.
- Conversas sobre o futuro no clube.
- Renegociação de contrato.

#### Patrocínios

Para além dos contratos desportivos, existirão contratos comerciais.

Os patrocínios poderão ter diferentes modelos de pagamento:

- Pagamento semanal.
- Pagamento mensal.
- Pagamento anual.
- Pagamento inicial + pagamentos periódicos.

Os valores dependerão da reputação, popularidade, desempenho e imagem pública do jogador.

---

### 7. 🏠 Bens Materiais e Vida Pessoal

O jogador poderá utilizar o dinheiro que ganha para comprar bens materiais que influenciam a sua carreira.

A ideia não é apenas comprar objetos por estética, mas sim criar vantagens e decisões estratégicas.

#### Casa e instalações

Exemplos:
- Ginásio privado.
- Equipamento de recuperação.
- Instalações de treino.
- Outros equipamentos para melhorar a preparação física.

**Ginásio privado:**
- Bónus de eficiência nos treinos.
- Possibilidade de melhorar determinados atributos mais rapidamente.
- Maior flexibilidade nos dias de treino.

#### Veículos

O jogador poderá comprar diferentes carros.

Os veículos poderão influenciar:
- Estilo de vida.
- Imagem pública.
- Popularidade.
- Atração de patrocinadores.

Um carro de maior prestígio poderá aumentar as oportunidades de receber propostas comerciais.

#### Outros bens futuros

- Casas de maior dimensão.
- Relógios.
- Roupa de marca.
- Equipamentos tecnológicos.
- Investimentos.
- Outros bens de luxo.

Cada compra deverá ter um custo e uma utilidade, evitando que o dinheiro se torne irrelevante ao longo da carreira.

---

## 💡 Sugestões para Futuras Funcionalidades

As seguintes funcionalidades poderão tornar a experiência ainda mais completa.

### 8. 📈 Sistema de Moral e Confiança

O estado psicológico do jogador poderá influenciar o seu desempenho.

Fatores que influenciam a moral:
- Tempo de jogo.
- Resultados da equipa.
- Relação com o treinador.
- Salário.
- Desempenho individual.
- Lesões.
- Interesse de outros clubes.

Um jogador insatisfeito poderá ter menor rendimento e começar a procurar novas oportunidades.

### 9. 🩹 Sistema de Lesões

As lesões poderão acontecer devido a:
- Excesso de treino.
- Fadiga acumulada.
- Duelos físicos.
- Carrinhos.
- Acidentes durante os jogos.

Cada lesão terá uma duração e poderá impedir o jogador de treinar ou competir durante determinado período.

### 10. 🌍 Sistema de Seleções Nacionais

Quando atingir determinado nível de reputação, o jogador poderá ser convocado para a sua seleção nacional.

Possibilidades futuras:
- Jogos amigáveis.
- Qualificações.
- Campeonatos europeus.
- Campeonatos do mundo.

As convocatórias dependerão da posição, desempenho, reputação e concorrência.

### 11. 🏆 Histórico e Conquistas

Um sistema de estatísticas para acompanhar toda a carreira.

Exemplos:
- Jogos disputados.
- Golos.
- Assistências.
- Clubes representados.
- Troféus conquistados.
- Prémios individuais.
- Melhor época.
- Maior transferência.
- Salário mais elevado.
- Histórico de overall.

### 12. 📱 Redes Sociais e Popularidade

A popularidade poderá aumentar através de:
- Boas exibições.
- Golos importantes.
- Troféus.
- Transferências.
- Patrocínios.
- Entrevistas.

A popularidade poderá desbloquear oportunidades comerciais e aumentar os valores dos patrocínios.

---

## ⚖️ Filosofia de Desenvolvimento

O jogo deverá seguir alguns princípios fundamentais:

1. **Realismo:** a carreira deve evoluir de forma natural e credível.
2. **Progressão:** cada melhoria deverá ser conquistada através de decisões e desempenho.
3. **Consequências:** as decisões devem ter vantagens e desvantagens.
4. **Equilíbrio:** nenhuma estratégia deverá ser claramente superior às restantes.
5. **Imersão:** o jogador deverá sentir que está realmente a viver uma carreira profissional.
6. **Liberdade:** deverão existir diferentes caminhos para alcançar o sucesso.

---

## 🛠️ Tecnologias

*Stack tecnológica a definir.*

Possíveis tecnologias:
- Frontend: React / Next.js.
- Linguagem: TypeScript.
- Backend: Node.js.
- Base de dados: PostgreSQL.
- Autenticação: a definir.
- Hosting: a definir.

---

## 🚀 Roadmap

O desenvolvimento será dividido em várias fases para garantir que as mecânicas principais funcionam antes de adicionar sistemas mais complexos.

### Fase 1 — Fundação
- [ ] Estrutura inicial do projeto.
- [ ] Sistema de criação de jogador.
- [ ] Personalização visual.
- [ ] Sistema de atributos e overall.

### Fase 2 — Evolução
- [ ] Sistema de calendário.
- [ ] Sistema de treinos.
- [ ] Sistema de cansaço.
- [ ] Sistema de recuperação.
- [ ] Evolução de atributos.

### Fase 3 — Futebol
- [ ] Simulação de partidas.
- [ ] Momentos decisivos.
- [ ] Sistema de remates.
- [ ] Sistema de passes.
- [ ] Sistema defensivo.
- [ ] Estatísticas individuais.

### Fase 4 — Carreira
- [ ] Sistema de reputação.
- [ ] Inteligência artificial dos clubes.
- [ ] Mercado de transferências.
- [ ] Sistema de contratos.
- [ ] Sistema de treinador.

### Fase 5 — Gestão
- [ ] Sistema de agentes.
- [ ] Sistema de patrocínios.
- [ ] Gestão financeira.
- [ ] Compra de bens materiais.

### Fase 6 — Expansão
- [ ] Moral e confiança.
- [ ] Sistema de lesões.
- [ ] Seleções nacionais.
- [ ] Conquistas e histórico.
- [ ] Popularidade e redes sociais.

---

## 🎯 Objetivo Final

Criar um simulador de carreira de futebolista profundo, realista e viciante, onde o sucesso não depende apenas do overall, mas também das decisões tomadas ao longo da carreira.

Desde começar como um jogador desconhecido até chegar aos maiores clubes do mundo, conquistar títulos, assinar grandes contratos e construir uma vida de sucesso dentro e fora do futebol.

**A tua carreira. As tuas decisões. O teu legado.**
