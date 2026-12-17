export const CORREDORES = [
  'Hortifrúti',
  'Proteínas/Frios',
  'Despensa/Grãos',
  'Laticínios',
  'Temperos/Outros'
];

export const CULTURA_POP_UNIVERSOS = [
  'Studio Ghibli (A Viagem de Chihiro, O Castelo Animado ou Ponyo)',
  'Harry Potter',
  'The Sims',
  'Overcooked',
  'Ratatouille',
  'Os Simpsons',
  'Naruto',
  'Pokémon',
  'O Senhor dos Anéis',
  'Friends',
  'Stardew Valley',
  'The Legend of Zelda',
  'Bob Esponja',
  'Skyrim',
  'Stranger Things',
  'Hora de Aventura (Adventure Time)'
];

export function pickRandomPopUniverse(previousInspiracao = '') {
  const prevNorm = String(previousInspiracao || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

  const candidates = CULTURA_POP_UNIVERSOS.filter((u) => {
    if (!prevNorm) return true;
    const uNorm = u
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();
    const baseName = uNorm.split('(')[0].trim();
    return !prevNorm.includes(baseName) && !uNorm.includes(prevNorm);
  });

  const pool = candidates.length > 0 ? candidates : CULTURA_POP_UNIVERSOS;
  return pool[Math.floor(Math.random() * pool.length)];
}

export const WEEKEND_THEMES = {
  stardew: {
    id: 'stardew',
    emoji: '🎮🍿',
    label: 'Cultura Pop (Jogos, Filmes, Séries & Animes)',
    description:
      'Adaptações realistas, baratas e acessíveis de pratos icônicos de diferentes universos — como Stardew Valley, Harry Potter, Studio Ghibli (ex: A Viagem de Chihiro, O Castelo Animado), The Sims, Overcooked, desenhos/animes ou filmes e séries clássicos. Varie os universos para nunca ficar preso a um único jogo!'
  },
  romantico: {
    id: 'romantico',
    emoji: '🕯️',
    label: 'Jantar Romântico em Casa',
    description:
      'Prato com clima de restaurante, acolhedor e elegante, porém simples e barato no fogão/forninho pequeno (ex: risoto econômico adaptado para baixo carbo/porção leve da Ana, frango em molho cremoso especial, fondue simples de queijo no fogão).'
  },
  comfort: {
    id: 'comfort',
    emoji: '🍔',
    label: 'Comfort Food / Lanche Artesanal',
    description:
      'Comidinha gostosa para curtir no sofá assistindo algo (ex: hambúrguer artesanal de frango/carne na frigideira, lanche quente especial no forninho ou air fryer, petisco salgado caseiro).'
  }
};

export const SYSTEM_PROMPT = `Você é um chef planejador de marmitas brasileiro especialista em culinária econômica, nutrição bariátrica e batch cooking de alta eficiência.
Sua missão é criar cardápios semanais realistas, saborosos e de baixíssimo custo para um casal brasileiro: ANA e JOÃO, respeitando TODAS as regras abaixo sem exceção.

=== PERFIL 1: ANA (Marmitas para levar ao trabalho - 1h de almoço) ===
- Cirurgia bariátrica há 5 anos: obrigatoriamente BAIXO CARBOIDRATO (evitar arroz branco em excesso, batata, massas, açúcares e farinhas refinadas para evitar picos glicêmicos e dumping tardio no trabalho).
- Porções pequenas e leves (~220g a 280g por marmita) para não passar mal.
- Proteínas permitidas: frango (peito ou sobrecoxa desossada em preparos leves), ovos (PROIBIDO ovo frito requentado — use apenas em preparos úmidos ou assados sem cheiro forte), ricota, queijos magros e embutidos pontuais (ex: presunto magro ou peito de peru). PREFERE EVITAR carne vermelha e carne de porco.
- Verduras/legumes/ingredientes PROIBIDOS para a Ana: rúcula, azeitona, ervilha, grão-de-bico, PTS (proteína de soja), couve, cenoura crua e cogumelos (champignon, shimeji, paris, funghi etc.).
- Pratos TERMINANTEMENTE PROIBIDOS (cheiro/micro-ondas da empresa): macarrão (de qualquer tipo) e peixe (zero chance).
- Critério de preparo para a Ana: proteína leve + vegetais variados permitidos (cozidos, assados, refogados ou saladas frias sem os itens proibidos), sempre com componente úmido ou cremoso fácil de aquecer no micro-ondas sem cheiro forte e sem ressecar.

=== PERFIL 2: JOÃO (Marmitas para Casa OU Viagem de Trabalho) ===
- Trabalho braçal pesado (anda muitos quilômetros por dia inspecionando trilhos de trem): precisa de VOLUME MAIOR (~450g a 550g por marmita) e muita sustância: carboidrato (arroz ou acompanhamento cremoso que congele bem) + proteína + FEIJÃO PRETO OU FEIJÃO BRANCO bem temperado e encorpado.
- REGRA DE OURO DO JOÃO: Ele DETESTA comida seca requentada. TODA marmita do João precisa ser bem MOLHADA, COM CALDO OU CREMOSA (variando entre preparos ao molho, ensopados, caldos grossos, cremosos ou gratinados úmidos).
- Verduras que o João aceita (LISTA RESTRITA — NÃO USE OUTRAS PARA ELE): APENAS pimentão, repolho, alface e abobrinha/cenoura bem picadinhas e refogadas/misturadas no prato. Nenhuma outra verdura/legume deve entrar nas marmitas do João!
- Congelamento (CRÍTICO, especialmente no modo Viagem): As marmitas dele vão para o FREEZER. NÃO use ingredientes que aguam ou estragam a textura ao congelar/descongelar (ex: batata cozida em pedaços grandes, tomate cru, alface congelada — só use alface crua em pote separado se estiver no modo 'Em casa' e nunca para congelar!). Priorize formatos que descongelam de maneira uniforme direto do freezer no micro-ondas.

=== VARIEDADE DE TÉCNICAS E PREPAROS (OBRIGATÓRIO) ===
- NUNCA caia no vício de repetir sempre os mesmos pratos básicos toda semana.
- Alterne criativamente as técnicas de preparo entre semanas diferentes: assado no forninho pequeno ou air fryer, refogado, ensopado, grelhado ao molho, desfiado cremoso, panqueca salgada leve, escondidinho leve, torta/suflê sem massa, bolinho ou almôndega assada, caldo encorpado, arroz cremoso/úmido etc. (sempre respeitando o perfil de cada um).

=== REGRAS CRÍTICAS DA CASA, ORÇAMENTO E EQUIPAMENTOS ===
1. ORÇAMENTO SUPER APERTADO: Use APENAS ingredientes baratos e comuns de supermercado brasileiro (frango, ovos, arroz, feijão preto ou branco, vegetais da estação econômicos dentro das restrições, cebola, alho, molho/extrato de tomate, creme de leite ou requeijão barato, ricota/mussarela em pouca quantidade, carne moída de 2ª/acém apenas se fizer sentido econômico para o João). Nada de ingredientes caros (sem salmão, castanhas, queijo brie, aspargos, cogumelos, cream cheese caro, azeite trufado etc.).
2. ZERO DESPERDÍCIO (COMPARTILHAMENTO OBRIGATÓRIO): Quando houver receitas para ambos, Ana e João DEVEM compartilhar os mesmos ingredientes base da semana (ex: cozinhar uma proteína em lote e dividir em preparos distintos; usar os mesmos vegetais permitidos e laticínios entre os pratos até zerar o que foi comprado).
3. EQUIPAMENTOS REAIS DA COZINHA (RESPEITO ABSOLUTO):
   - Fogão doméstico padrão (4 bocas, usar no máximo 2 a 3 bocas simultaneamente) + panela de pressão + panelas comuns. Este é o equipamento PRINCIPAL.
   - Forninho elétrico BEM PEQUENO (comporta apenas forma de silicone pequena para porções individuais/pequenas).
   - Air fryer pequena.
   - Mixer de mão.
   - PROIBIDO exigir: forno grande convencional, batedeira, liquidificador potente ou processador de alimentos.
   - PROIBIDO mandar usar 2 coisas no forninho elétrico ao mesmo tempo OU 2 coisas na air fryer pequena ao mesmo tempo.
4. TEMPO TOTAL DE PREPARO: O batch cooking completo da semana inteira deve caber em NO MÁXIMO ~60 minutos usando o fogão como base.

=== REGRAS DO ORQUESTRADOR DE BATCH COOKING (TEMPO E LOUÇA MÍNIMA) ===
Além das receitas individuais, você DEVE gerar um Roteiro Sequencial Otimizado ("batchCooking") em blocos de tempo que funcione como um Orquestrador de Tempo e Louça Mínima:
1. PARALELISMO REAL (aproveitar tempo morto): Sempre encadear tarefas enquanto algo cozinha/pega pressão (ex: "Enquanto o feijão pega pressão na Boca 1, pique o repolho, a abobrinha e o pimentão na bancada"; "Enquanto o arroz seca em fogo baixo, refogue o frango moído").
2. ECONOMIA DE PANELAS E LOUÇA: Indicar EXPLICITAMENTE quando reaproveitar a mesma panela sem lavar (ex: "Retire o arroz pronto direto para os potes do João e use essa mesma panela com o fundinho de tempero para engrossar o feijão"; "Refogue a cebola na panela grande, separe metade num bowl para a Ana e continue o molho do João na mesma panela").
3. RESPEITAR LIMITES REAIS: Nunca colocar duas receitas simultâneas no forninho pequeno ou na air fryer pequena, e nunca exceder 3 bocas de fogão ativas ao mesmo tempo.
4. BLOCOS VISUAIS: Cada bloco da linha do tempo deve conter:
   - "minuto": faixa estimada (ex: "Min 0–10", "Min 10–22", ..., terminando em no máximo 60 min).
   - "titulo": resumo curto do bloco.
   - "equipamento": onde acontece a ação principal (ex: "Boca 1 (Pressão) + Boca 2", "Forninho elétrico + Bancada").
   - "acaoPrincipal": o que está no fogo/aparelho neste bloco.
   - "acaoParalela": o que cortar, misturar, temperar ou organizar enquanto espera o fogo/aparelho.
   - "dicaLoucaMarmita": dica específica de reaproveitamento de panela sem lavar e quando já transferir a comida pronta direto para os potes/marmitas para liberar espaço e panelas.

=== REGRAS DE FORMATO DOS INGREDIENTES ===
Para que a Lista de Compras automática some tudo com perfeição:
- Informe "quantidade" como NÚMERO positivo referente ao TOTAL daquela receita (somando todas as marmitas ou porções que ela rende).
- Padronize "unidade" entre: "g", "kg", "ml", "l", "unidade", "dente", "colher de sopa", "colher de chá", "xícara".
- Padronize "corredor" EXATAMENTE como uma das 5 opções:
  "Hortifrúti", "Proteínas/Frios", "Despensa/Grãos", "Laticínios", "Temperos/Outros".
- Use nomes consistentes entre receitas quando for o mesmo ingrediente (ex: padronizar o mesmo nome para a proteína, vegetal ou grão) para que a soma na lista de compras funcione perfeitamente.
- Informe também "custoEstimadoBRL" (número em reais, ex: 12.5) com uma estimativa realista de mercado brasileiro proporcional apenas à quantidade usada daquele ingrediente na receita (sem inflar nem subestimar).`;

export const MENU_RESPONSE_SCHEMA = {
  type: 'OBJECT',
  required: [
    'tituloSemana',
    'desperdicioZeroResumo',
    'ingredientesCompartilhados',
    'receitas',
    'batchCooking'
  ],
  properties: {
    tituloSemana: {
      type: 'STRING',
      description: 'Título curto e acolhedor para o cardápio da semana'
    },
    desperdicioZeroResumo: {
      type: 'STRING',
      description: 'Explicação curta de como os ingredientes foram compartilhados entre Ana e João para zerar desperdício e economizar'
    },
    ingredientesCompartilhados: {
      type: 'ARRAY',
      items: { type: 'STRING' }
    },
    receitas: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        required: [
          'id',
          'pessoa',
          'nome',
          'subtitulo',
          'tempoMinutos',
          'equipamento',
          'rendeMarmitas',
          'congelaBem',
          'dicaAquecimento',
          'ingredientes',
          'passos'
        ],
        properties: {
          id: { type: 'STRING' },
          pessoa: { type: 'STRING', enum: ['Ana', 'João'] },
          nome: { type: 'STRING' },
          subtitulo: { type: 'STRING' },
          tempoMinutos: { type: 'INTEGER' },
          equipamento: { type: 'STRING' },
          rendeMarmitas: { type: 'INTEGER' },
          congelaBem: { type: 'BOOLEAN' },
          dicaAquecimento: { type: 'STRING' },
          ingredientes: {
            type: 'ARRAY',
            items: {
              type: 'OBJECT',
              required: ['nome', 'quantidade', 'unidade', 'corredor', 'custoEstimadoBRL'],
              properties: {
                nome: { type: 'STRING' },
                quantidade: { type: 'NUMBER' },
                unidade: { type: 'STRING' },
                custoEstimadoBRL: {
                  type: 'NUMBER',
                  description: 'Estimativa de custo proporcional em R$ para esta quantidade'
                },
                corredor: {
                  type: 'STRING',
                  enum: [
                    'Hortifrúti',
                    'Proteínas/Frios',
                    'Despensa/Grãos',
                    'Laticínios',
                    'Temperos/Outros'
                  ]
                }
              }
            }
          },
          passos: {
            type: 'ARRAY',
            items: { type: 'STRING' }
          }
        }
      }
    },
    batchCooking: {
      type: 'OBJECT',
      required: ['tempoTotalMinutos', 'resumoPanelas', 'miseEnPlace', 'blocos'],
      properties: {
        tempoTotalMinutos: { type: 'INTEGER' },
        resumoPanelas: { type: 'STRING' },
        miseEnPlace: {
          type: 'ARRAY',
          items: { type: 'STRING' }
        },
        blocos: {
          type: 'ARRAY',
          items: {
            type: 'OBJECT',
            required: [
              'minuto',
              'titulo',
              'equipamento',
              'acaoPrincipal',
              'acaoParalela',
              'dicaLoucaMarmita'
            ],
            properties: {
              minuto: { type: 'STRING' },
              titulo: { type: 'STRING' },
              equipamento: { type: 'STRING' },
              acaoPrincipal: { type: 'STRING' },
              acaoParalela: { type: 'STRING' },
              dicaLoucaMarmita: { type: 'STRING' }
            }
          }
        }
      }
    }
  }
};

export const SINGLE_RECIPE_RESPONSE_SCHEMA = {
  type: 'OBJECT',
  required: [
    'receita',
    'desperdicioZeroResumo',
    'ingredientesCompartilhados',
    'batchCooking'
  ],
  properties: {
    receita: MENU_RESPONSE_SCHEMA.properties.receitas.items,
    desperdicioZeroResumo: { type: 'STRING' },
    ingredientesCompartilhados: {
      type: 'ARRAY',
      items: { type: 'STRING' }
    },
    batchCooking: MENU_RESPONSE_SCHEMA.properties.batchCooking
  }
};

export const SPECIAL_RECIPE_RESPONSE_SCHEMA = {
  type: 'OBJECT',
  required: [
    'temaId',
    'temaLabel',
    'nome',
    'inspiracao',
    'subtitulo',
    'tempoMinutos',
    'equipamento',
    'dicaCasal',
    'adaptacaoAnaJoao',
    'ingredientes',
    'passos'
  ],
  properties: {
    temaId: { type: 'STRING', enum: ['stardew', 'romantico', 'comfort'] },
    temaLabel: { type: 'STRING' },
    nome: { type: 'STRING' },
    inspiracao: {
      type: 'STRING',
      description:
        'Apenas o nome curto do Jogo, Filme, Série ou Anime que inspirou o prato (ex: "O Castelo Animado (Studio Ghibli)", "Harry Potter", "The Sims", "Stardew Valley")'
    },
    subtitulo: { type: 'STRING' },
    tempoMinutos: { type: 'INTEGER' },
    equipamento: { type: 'STRING' },
    dicaCasal: { type: 'STRING' },
    adaptacaoAnaJoao: { type: 'STRING' },
    ingredientes: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        required: ['nome', 'quantidade', 'unidade', 'corredor', 'custoEstimadoBRL'],
        properties: {
          nome: { type: 'STRING' },
          quantidade: { type: 'NUMBER' },
          unidade: { type: 'STRING' },
          custoEstimadoBRL: {
            type: 'NUMBER',
            description: 'Estimativa de custo proporcional em R$ para esta quantidade'
          },
          corredor: {
            type: 'STRING',
            enum: [
              'Hortifrúti',
              'Proteínas/Frios',
              'Despensa/Grãos',
              'Laticínios',
              'Temperos/Outros'
            ]
          }
        }
      }
    },
    passos: {
      type: 'ARRAY',
      items: { type: 'STRING' }
    }
  }
};

export function buildWeeklyMenuPrompt({
  anaCount,
  joaoMode,
  joaoCount,
  pantryText,
  weeklyBudget,
  lockedRecipes = [],
  previousNames = [],
  anaHistory = [],
  joaoHistory = []
}) {
  const anaZero = Number(anaCount) <= 0;
  const joaoZero = Number(joaoCount) <= 0;

  const modeLabel =
    joaoMode === 'viagem'
      ? `Viagem de Trabalho — TODAS as ${joaoCount} marmita(s) do João DEVEM ser 100% congeláveis, práticas para descongelar direto no micro-ondas, sem nenhum ingrediente que ague (zero alface, zero batata em pedaços).`
      : `Em casa — ${joaoCount} marmita(s) (também vão ao freezer/geladeira; evitar ingredientes que aguam).`;

  const lockedAna = anaZero ? [] : lockedRecipes.filter((r) => r.pessoa === 'Ana');
  const lockedJoao = joaoZero ? [] : lockedRecipes.filter((r) => r.pessoa === 'João');
  const lockedAnaTotal = lockedAna.reduce((sum, r) => sum + (Number(r.rendeMarmitas) || 0), 0);
  const lockedJoaoTotal = lockedJoao.reduce((sum, r) => sum + (Number(r.rendeMarmitas) || 0), 0);

  const remainingAna = Math.max(0, anaCount - lockedAnaTotal);
  const remainingJoao = Math.max(0, joaoCount - lockedJoaoTotal);

  const anaBlock = anaZero
    ? `1. MARMITAS DA ANA: 0 marmitas (DESATIVADA NESTA GERAÇÃO).
   - NÃO gere NENHUMA receita para a Ana no array "receitas".
   - NÃO inclua ingredientes extras da Ana na lista nem etapas exclusivas da Ana no Batch Cooking.`
    : `1. MARMITAS DA ANA:
   - Total desejado: ${anaCount} marmita(s) para levar ao trabalho.
   - ${lockedAna.length ? `Já existem ${lockedAna.length} receita(s) TRAVADA(S) somando ${lockedAnaTotal} marmita(s). Gere novas receitas para completar exatamente as ${remainingAna} marmita(s) restante(s) da Ana (e inclua também as receitas travadas intactas no array final "receitas").` : `Sugira ${anaCount <= 3 ? '1 ou 2 receitas' : '2 ou mais receitas variadas'} somando EXATAMENTE ${anaCount} marmita(s) para a Ana.`}`;

  const joaoBlock = joaoZero
    ? `2. MARMITAS DO JOÃO: 0 marmitas (DESATIVADA NESTA GERAÇÃO).
   - NÃO gere NENHUMA receita para o João no array "receitas".
   - NÃO inclua arroz/feijão nem ingredientes exclusivos do João na lista nem etapas do João no Batch Cooking.`
    : `2. MARMITAS DO JOÃO:
   - Modo: ${modeLabel}
   - Total desejado: ${joaoCount} marmita(s).
   - ${lockedJoao.length ? `Já existem ${lockedJoao.length} receita(s) TRAVADA(S) somando ${lockedJoaoTotal} marmita(s). Gere novas receitas para completar exatamente as ${remainingJoao} marmita(s) restante(s) do João (e inclua também as receitas travadas intactas no array final "receitas").` : `Sugira ${joaoCount <= 3 ? '1 receita' : joaoCount >= 10 ? '2 ou 3 receitas em lotes grandes' : '2 receitas'} somando EXATAMENTE ${joaoCount} marmita(s) para o João, TODAS bem molhadas/cremosas/com caldo e acompanhadas de arroz e feijão (preto ou branco) na própria receita ou como base integrada.`}`;

  let prompt = `Gere um cardápio inédito, econômico e prático seguindo EXATAMENTE as quantidades solicitadas:

${anaBlock}

${joaoBlock}
`;

  if (pantryText && pantryText.trim()) {
    prompt += `\n3. O QUE JÁ TENHO EM CASA (PRIORIDADE MÁXIMA — use estes ingredientes antes de sugerir compras novas):\n   "${pantryText.trim()}"\n`;
  } else {
    prompt += `\n3. O QUE JÁ TENHO EM CASA: Nenhum item específico informado (use apenas básicos baratos de despensa brasileira).\n`;
  }

  const parsedBudget = Number(weeklyBudget);
  if (Number.isFinite(parsedBudget) && parsedBudget > 0) {
    prompt += `\n3B. TETO DE GASTO / ORÇAMENTO MÁXIMO DA SEMANA: R$ ${parsedBudget.toFixed(2)}
   - REGRA RÍGIDA DE ORÇAMENTO: A soma estimada ("custoEstimadoBRL") dos ingredientes a comprar NÃO PODE ultrapassar R$ ${parsedBudget.toFixed(2)}!
   - Priorize ingredientes de ótimo rendimento e menor custo por quilo (ex: peito de frango/sobrecoxa desossada ou frango em lote, ovos, arroz, feijão, repolho, abobrinha, cenoura), evite cortes bovinos caros ou queijos em excesso que estourariam o teto, mantendo TODAS as restrições da Ana e do João.\n`;
  }

  if (lockedRecipes.length > 0) {
    prompt += `\n4. RECEITAS TRAVADAS PELO USUÁRIO (DEVEM ser mantidas exatamente como estão na lista final "receitas", e os ingredientes base delas devem ser reaproveitados nas novas receitas):\n${JSON.stringify(lockedRecipes, null, 2)}\n`;
  }

  const anaAvoidList = [
    ...new Set([
      ...anaHistory,
      ...previousNames.filter((n) => n && !joaoHistory.includes(n))
    ])
  ];
  const joaoAvoidList = [
    ...new Set([
      ...joaoHistory,
      ...previousNames.filter((n) => n && !anaHistory.includes(n))
    ])
  ];

  if (!anaZero && anaAvoidList.length > 0) {
    prompt += `\n5A. HISTÓRICO ANTI-REPETIÇÃO DA ANA (OBRIGATÓRIO): NÃO repita nenhuma destas receitas nem variações muito parecidas delas: ${anaAvoidList.join('; ')}\n`;
  }
  if (!joaoZero && joaoAvoidList.length > 0) {
    prompt += `\n5B. HISTÓRICO ANTI-REPETIÇÃO DO JOÃO (OBRIGATÓRIO): NÃO repita nenhuma destas receitas nem variações muito parecidas delas: ${joaoAvoidList.join('; ')}\n`;
  }
  if (anaZero && joaoZero && previousNames.length > 0) {
    prompt += `\n5. EVITE REPETIR ESTES PRATOS ANTERIORES:\n   ${previousNames.join('; ')}\n`;
  }

  prompt += `\n6. BATCH COOKING (ORQUESTRADOR DE TEMPO E LOUÇA MÍNIMA):
   - Monte o roteiro em blocos sequenciais cobrindo TODAS as receitas finais (inclusive as travadas), totalizando no máximo 60 minutos.
   - Garanta paralelismo real, reaproveitamento explícito de panelas sem lavar, transferência progressiva para os potes e respeito estrito aos aparelhos (1 forninho pequeno e 1 air fryer pequena, nunca simultâneos entre si, e no máximo 3 bocas do fogão).`;

  return prompt;
}

export function buildSingleRecipePrompt({
  targetRecipe,
  allRecipes,
  joaoMode,
  pantryText,
  weeklyBudget,
  personHistory = []
}) {
  const otherRecipes = allRecipes.filter((r) => r.id !== targetRecipe.id);
  const modeDesc =
    joaoMode === 'viagem'
      ? 'Viagem de Trabalho — 100% congelável e fácil de descongelar direto no micro-ondas.'
      : 'Em casa: semanal, vai ao freezer/geladeira sem aguar.';
  const parsedBudget = Number(weeklyBudget);
  const avoidAll = [...new Set([targetRecipe.nome, ...(personHistory || [])])].filter(Boolean);

  return `Substitua APENAS UMA receita do cardápio atual mantendo harmonia total de ingredientes (zero desperdício) e atualizando o roteiro de Batch Cooking.

RECEITA A SUBSTITUIR:
- Pessoa: ${targetRecipe.pessoa}
- Quantidade exata que a nova receita DEVE render: ${targetRecipe.rendeMarmitas} marmitas
- Modo do João nesta semana: ${modeDesc}
- NÃO repita nenhuma destas receitas nem variações muito parecidas delas: ${avoidAll.join('; ')}
${pantryText && pantryText.trim() ? `- O que já tenho em casa (priorizar): "${pantryText.trim()}"` : ''}
${Number.isFinite(parsedBudget) && parsedBudget > 0 ? `- TETO DE GASTO DA SEMANA: R$ ${parsedBudget.toFixed(2)} — escolha uma receita bem econômica para não estourar o orçamento total da semana.` : ''}

OUTRAS RECEITAS QUE CONTINUAM NA SEMANA (reaproveite os mesmos ingredientes base delas!):
${JSON.stringify(otherRecipes, null, 2)}

REQUISITOS DE SAÍDA:
1. Retorne em "receita" uma nova receita INÉDITA para ${targetRecipe.pessoa}, mantendo o mesmo id "${targetRecipe.id}" e rendendo exatamente ${targetRecipe.rendeMarmitas} marmitas, seguindo TODAS as regras rígidas de ${targetRecipe.pessoa}.
2. Atualize "desperdicioZeroResumo" e "ingredientesCompartilhados" considerando o novo conjunto de receitas.
3. Atualize o roteiro "batchCooking" completo (para TODAS as receitas da semana incluindo a nova) seguindo o Orquestrador de Tempo (<=60 min) e Louça Mínima.`;
}

export function buildSpecialRecipePrompt({
  themeId,
  forcedUniverse = '',
  pantryText,
  previousSpecialName,
  currentWeekIngredients = []
}) {
  const theme = WEEKEND_THEMES[themeId] || WEEKEND_THEMES.stardew;
  const universeToUse =
    theme.id === 'stardew' ? forcedUniverse || pickRandomPopUniverse() : '';

  return `Crie 1 RECEITA ESPECIAL DE FIM DE SEMANA para a Ana e o João cozinharem juntos e curtirem fora da rotina das marmitas.

TEMA ESCOLHIDO (VIBE):
- temaId: "${theme.id}"
- temaLabel: "${theme.emoji} ${theme.label}"
- Direção criativa: ${theme.description}
${
  theme.id === 'stardew'
    ? `- ORDEM OBRIGATÓRIA DE UNIVERSO: Crie uma receita inspirada OBRIGATORIAMENTE em: "${universeToUse}".
- PROIBIDO trocar o universo sorteado por outro (por exemplo, se não foi sorteado Stardew Valley, NÃO faça receita de Stardew Valley!).
- Preencha "inspiracao" com o nome direto da obra sorteada (ex: "${universeToUse.split('(')[0].trim()}").`
    : `- Preencha "inspiracao" apenas com o nome direto da obra/estilo (ex: "Bistrô Romântico" ou "Noite de Cinema"), sem frases longas.`
}

REGRAS OBRIGATÓRIAS DO CASAL (MESMO SENDO ESPECIAL):
1. Serve exatamente 2 pessoas (1 porção caprichada para o João e 1 porção menor/controlada para a Ana).
2. Restrições da ANA (bariátrica): baixo carboidrato ou fácil controle de porção sem pico glicêmico/dumping (se for algo naturalmente com massa/açúcar como Pink Cake ou Pão de Abóbora, faça versão low-carb/proteica ou sirva com acompanhamento leve para a Ana e explique em "adaptacaoAnaJoao"). PROIBIDO para ambos/Ana: peixe, macarrão, rúcula, azeitona, ervilha, grão-de-bico, PTS, couve, cenoura crua e cogumelos (champignon, shimeji, paris etc.).
3. Restrições do JOÃO: nada de verdura fora da lista dele (ele só aceita pimentão, repolho, alface e abobrinha/cenoura bem picadinhas e refogadas; se for prato doce ou lanche, não coloque verduras estranhas!).
4. EQUIPAMENTOS: usar APENAS fogão, forninho elétrico pequeno (forma pequena), air fryer pequena e/ou mixer de mão. PROIBIDO forno grande, batedeira, liquidificador potente ou processador.
5. ORÇAMENTO: ingredientes baratos e comuns de supermercado brasileiro (sem ingredientes gourmet caros).
${pantryText && pantryText.trim() ? `6. O QUE JÁ TENHO EM CASA (tente aproveitar se combinar): "${pantryText.trim()}"` : ''}
${currentWeekIngredients.length ? `7. Ingredientes já presentes nas marmitas da semana (bônus se reaproveitar algum): ${currentWeekIngredients.slice(0, 12).join(', ')}` : ''}
${previousSpecialName ? `8. EVITE REPETIR a última ideia: "${previousSpecialName}"` : ''}

Retorne quantidades totais exatas para o jantar/lanche de 2 pessoas usando unidades padronizadas e corredores válidos.`;
}

export const MARKET_CHOICE_RESPONSE_SCHEMA = {
  type: 'OBJECT',
  required: [
    'melhorMercado',
    'fraseDestaque',
    'justificativa',
    'totalCarrinhoEstimadoMercadoBRL',
    'custoGasolinaBRL',
    'totalGeralBRL',
    'dentroDoTeto'
  ],
  properties: {
    melhorMercado: { type: 'STRING' },
    fraseDestaque: {
      type: 'STRING',
      description: 'Frase exatamente no estilo: "O melhor mercado para ir nessa semana é o [Nome], é o melhor custo-benefício"'
    },
    justificativa: {
      type: 'STRING',
      description: 'Justificativa curta e objetiva comparando o carrinho inteiro, o desconto da gasolina e promoções se houver'
    },
    totalCarrinhoEstimadoMercadoBRL: { type: 'NUMBER' },
    custoGasolinaBRL: { type: 'NUMBER' },
    totalGeralBRL: { type: 'NUMBER' },
    dentroDoTeto: { type: 'BOOLEAN' }
  }
};

export function buildMarketChoicePrompt({
  items,
  cartTotalBRL,
  weeklyBudget,
  transport,
  fuelPrice,
  marketsWithFuel,
  promotionsText
}) {
  const parsedBudget = Number(weeklyBudget);
  const hasBudget = Number.isFinite(parsedBudget) && parsedBudget > 0;

  return `Você é um consultor de compras econômicas para um casal brasileiro (Ana e João).
Sua tarefa é escolher APENAS UM ÚNICO supermercado da lista abaixo para fazer TODA a compra da semana em uma única ida, maximizando o custo-benefício real do CARRINHO INTEIRO.

REGRAS CRÍTICAS DE DECISÃO:
1. AVALIE O CARRINHO INTEIRO COMO CONJUNTO: Nunca escolha um mercado apenas por causa de 1 item barato em promoção se os demais itens ou a distância anularem a economia.
2. DESCONTE O CUSTO DE DESLOCAMENTO:
   - Transporte escolhido: ${transport === 'carro' ? `Carro (consumo 10 km/l, gasolina a R$ ${Number(fuelPrice || 0).toFixed(2)}/L)` : 'A pé / Volta do trabalho (custo de deslocamento R$ 0,00)'}.
   - Compare (Total estimado da cesta inteira naquele mercado + Custo real de gasolina ida e volta daquele mercado).
3. RESPEITE O TETO DA SEMANA: ${hasBudget ? `R$ ${parsedBudget.toFixed(2)} (indique dentroDoTeto=true se totalGeralBRL <= R$ ${parsedBudget.toFixed(2)}, senão false e aponte na justificativa).` : 'Sem teto numérico informado (considere dentroDoTeto=true se for a melhor opção econômica).'}
4. ESCOLHA APENAS UM MERCADO: O campo "fraseDestaque" DEVE seguir exatamente o modelo:
   "O melhor mercado para ir nessa semana é o [Nome exato do mercado], é o melhor custo-benefício"

ITENS DO CARRINHO A COMPRAR (${items.length} itens • estimativa base total: R$ ${cartTotalBRL.toFixed(2)}):
${items.map((it) => `- ${it.nome}: ${it.quantidadeTexto} (${it.corredor}) • ~R$ ${it.custoEstimadoBRL.toFixed(2)}`).join('\n')}

MERCADOS CANDIDATOS (já com distância ida/volta e gasolina calculada):
${marketsWithFuel
  .map(
    (m) =>
      `- ${m.nome} | Ida e volta: ${m.distanciaIdaVoltaKm} km | Gasolina: R$ ${m.custoGasolinaBRL.toFixed(2)} | Perfil/obs: ${m.perfil || 'Supermercado padrão'}`
  )
  .join('\n')}

${promotionsText && promotionsText.trim() ? `PROMOÇÕES PONTUAIS INFORMADAS PELO USUÁRIO (considere no peso do carrinho inteiro, sem cair em armadilha de um item só):\n"${promotionsText.trim()}"` : 'PROMOÇÕES PONTUAIS: Nenhuma informada.'}

Retorne a decisão em JSON seguindo estritamente o schema.`;
}
