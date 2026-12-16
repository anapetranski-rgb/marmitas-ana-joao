export const DEFAULT_MENU = {
  tituloSemana: 'Semana Econômica Zero Desperdício',
  desperdicioZeroResumo:
    'Uma única panelada de peito de frango alimenta as 4 receitas da semana. Repolho, abobrinha, cebola, alho e creme de leite/requeijão são divididos entre os pratos da Ana e do João para não sobrar nada na geladeira. Arroz e feijão preto são cozidos em lote único para o João.',
  ingredientesCompartilhados: [
    'Peito de frango',
    'Repolho',
    'Abobrinha',
    'Cenoura',
    'Cebola e Alho',
    'Extrato de tomate',
    'Creme de leite / Requeijão'
  ],
  receitas: [
    {
      id: 'ana-1',
      pessoa: 'Ana',
      nome: 'Frango Desfiado Cremoso com Abobrinha e Repolho',
      subtitulo: 'Porção leve (~240g) • baixo carbo • aquece sem ressecar',
      tempoMinutos: 20,
      equipamento: 'Panela de pressão + Panela grande (fogão)',
      rendeMarmitas: 3,
      congelaBem: true,
      dicaAquecimento: 'Micro-ondas por 1min30 a 2min com tampa entreaberta; fica bem úmido e sem cheiro forte.',
      ingredientes: [
        { nome: 'Peito de frango', quantidade: 400, unidade: 'g', corredor: 'Proteínas/Frios', custoEstimadoBRL: 8.8 },
        { nome: 'Abobrinha', quantidade: 1, unidade: 'unidade', corredor: 'Hortifrúti', custoEstimadoBRL: 2.5 },
        { nome: 'Repolho', quantidade: 200, unidade: 'g', corredor: 'Hortifrúti', custoEstimadoBRL: 1.4 },
        { nome: 'Cebola', quantidade: 1, unidade: 'unidade', corredor: 'Hortifrúti', custoEstimadoBRL: 1.0 },
        { nome: 'Alho', quantidade: 2, unidade: 'dente', corredor: 'Hortifrúti', custoEstimadoBRL: 0.6 },
        { nome: 'Requeijão cremoso', quantidade: 3, unidade: 'colher de sopa', corredor: 'Laticínios', custoEstimadoBRL: 3.6 },
        { nome: 'Azeite ou óleo', quantidade: 1, unidade: 'colher de sopa', corredor: 'Temperos/Outros', custoEstimadoBRL: 0.4 }
      ],
      passos: [
        'Separe 400g do peito de frango já cozido e desfiado na pressão.',
        'Na panela grande, refogue cebola e alho no óleo, junte o repolho fatiado fino e a abobrinha em cubinhos até murcharem sem soltar muita água.',
        'Misture o frango desfiado, acerte sal e páprica doce e finalize com o requeijão fora do fogo para dar cremosidade leve.',
        'Divida em 3 potes pequenos da Ana (aprox. 240g cada).'
      ]
    },
    {
      id: 'ana-2',
      pessoa: 'Ana',
      nome: 'Quiche Sem Massa de Frango, Ricota e Abobrinha',
      subtitulo: 'Porção leve (~220g) • proteína macia no forninho pequeno',
      tempoMinutos: 22,
      equipamento: 'Forninho elétrico pequeno (forma de silicone)',
      rendeMarmitas: 2,
      congelaBem: true,
      dicaAquecimento: 'Micro-ondas por 1min15 tampado; textura macia e zero cheiro de ovo frito.',
      ingredientes: [
        { nome: 'Peito de frango', quantidade: 250, unidade: 'g', corredor: 'Proteínas/Frios', custoEstimadoBRL: 5.5 },
        { nome: 'Ovo', quantidade: 3, unidade: 'unidade', corredor: 'Proteínas/Frios', custoEstimadoBRL: 2.7 },
        { nome: 'Ricota fresca', quantidade: 150, unidade: 'g', corredor: 'Laticínios', custoEstimadoBRL: 5.5 },
        { nome: 'Abobrinha', quantidade: 1, unidade: 'unidade', corredor: 'Hortifrúti', custoEstimadoBRL: 2.5 },
        { nome: 'Requeijão cremoso', quantidade: 2, unidade: 'colher de sopa', corredor: 'Laticínios', custoEstimadoBRL: 2.4 },
        { nome: 'Queijo mussarela ralado', quantidade: 40, unidade: 'g', corredor: 'Laticínios', custoEstimadoBRL: 2.4 }
      ],
      passos: [
        'Em uma tigela, amasse a ricota com o garfo e misture os ovos, o requeijão, sal e orégano (pode usar o mixer de mão por 5 segundos se preferir mais liso).',
        'Incorpore o frango desfiado e a abobrinha ralada e bem espremida na mão.',
        'Despeje em forminhas de silicone que cabem no forninho elétrico pequeno e polvilhe a mussarela.',
        'Asse a 180°C por ~18 minutos até firmar e dourar levemente. Rende 2 marmitas leves.'
      ]
    },
    {
      id: 'joao-1',
      pessoa: 'João',
      nome: 'Strogonoff Econômico de Frango com Arroz e Feijão Preto Caldoso',
      subtitulo: 'Porção reforçada (~500g) • bem cremoso • 100% congelável',
      tempoMinutos: 25,
      equipamento: 'Panela de pressão + Panela grande (fogão)',
      rendeMarmitas: 3,
      congelaBem: true,
      dicaAquecimento: 'Se estiver congelado, leve ao micro-ondas por 4–5 min (mexendo na metade) para o molho ficar uniforme.',
      ingredientes: [
        { nome: 'Peito de frango', quantidade: 550, unidade: 'g', corredor: 'Proteínas/Frios', custoEstimadoBRL: 12.1 },
        { nome: 'Arroz branco', quantidade: 300, unidade: 'g', corredor: 'Despensa/Grãos', custoEstimadoBRL: 2.1 },
        { nome: 'Feijão preto', quantidade: 250, unidade: 'g', corredor: 'Despensa/Grãos', custoEstimadoBRL: 2.3 },
        { nome: 'Extrato de tomate', quantidade: 4, unidade: 'colher de sopa', corredor: 'Despensa/Grãos', custoEstimadoBRL: 2.2 },
        { nome: 'Creme de leite', quantidade: 200, unidade: 'g', corredor: 'Laticínios', custoEstimadoBRL: 3.5 },
        { nome: 'Cebola', quantidade: 1, unidade: 'unidade', corredor: 'Hortifrúti', custoEstimadoBRL: 1.0 },
        { nome: 'Alho', quantidade: 3, unidade: 'dente', corredor: 'Hortifrúti', custoEstimadoBRL: 0.9 },
        { nome: 'Azeite ou óleo', quantidade: 2, unidade: 'colher de sopa', corredor: 'Temperos/Outros', custoEstimadoBRL: 0.7 }
      ],
      passos: [
        'Cozinhe o feijão preto na pressão e tempere com alho e cebola para ficar com caldo grosso (sem ralar demais).',
        'Faça o arroz soltinho para acompanhar todas as marmitas do João.',
        'Na mesma panela do frango ou do arroz já esvaziada, refogue cebola e alho, adicione os cubos de peito de frango, o extrato de tomate e 1/2 xícara de água para formar molho encorpado.',
        'Desligue o fogo e misture o creme de leite (assim não talha ao congelar). Monte 3 marmitas bem molhadas com arroz + feijão + strogonoff.'
      ]
    },
    {
      id: 'joao-2',
      pessoa: 'João',
      nome: 'Frango Ensopado com Pimentão, Cenoura e Repolho + Arroz e Feijão',
      subtitulo: 'Porção reforçada (~500g) • molho farto • legumes picadinhos aceitos',
      tempoMinutos: 20,
      equipamento: 'Panela grande (fogão)',
      rendeMarmitas: 2,
      congelaBem: true,
      dicaAquecimento: 'Micro-ondas direto do freezer por 4–5 min com tampa solta; misture o caldo no arroz antes de comer.',
      ingredientes: [
        { nome: 'Peito de frango', quantidade: 350, unidade: 'g', corredor: 'Proteínas/Frios', custoEstimadoBRL: 7.7 },
        { nome: 'Arroz branco', quantidade: 200, unidade: 'g', corredor: 'Despensa/Grãos', custoEstimadoBRL: 1.4 },
        { nome: 'Feijão preto', quantidade: 170, unidade: 'g', corredor: 'Despensa/Grãos', custoEstimadoBRL: 1.6 },
        { nome: 'Pimentão verde', quantidade: 1, unidade: 'unidade', corredor: 'Hortifrúti', custoEstimadoBRL: 2.0 },
        { nome: 'Cenoura', quantidade: 1, unidade: 'unidade', corredor: 'Hortifrúti', custoEstimadoBRL: 1.2 },
        { nome: 'Repolho', quantidade: 150, unidade: 'g', corredor: 'Hortifrúti', custoEstimadoBRL: 1.0 },
        { nome: 'Extrato de tomate', quantidade: 3, unidade: 'colher de sopa', corredor: 'Despensa/Grãos', custoEstimadoBRL: 1.7 },
        { nome: 'Cebola', quantidade: 1, unidade: 'unidade', corredor: 'Hortifrúti', custoEstimadoBRL: 1.0 },
        { nome: 'Alho', quantidade: 2, unidade: 'dente', corredor: 'Hortifrúti', custoEstimadoBRL: 0.6 }
      ],
      passos: [
        'Use o restante do peito de frango em cubinhos ou desfiado grosso.',
        'Refogue cebola, alho, pimentão, cenoura bem picadinha e repolho fatiado até ficarem macios.',
        'Adicione o extrato de tomate e 150ml de água ou caldo do cozimento do frango para criar um ensopado bem molhado.',
        'Monte 2 marmitas caprichadas com arroz, feijão preto caldoso e bastante molho do frango.'
      ]
    }
  ],
  batchCooking: {
    tempoTotalMinutos: 55,
    resumoPanelas:
      'Louça mínima: 1 panela de pressão (feijão primeiro, depois frango sem lavar), 1 panela média/grande (arroz primeiro, depois refogados), 1 tigela e forma de silicone do forninho.',
    miseEnPlace: [
      '1,55 kg de peito de frango dividido em: ~1 kg para desfiar/picar (Ana + Ensopado) e ~550 g em cubos (Strogonoff)',
      '420 g de feijão preto lavado e 500 g de arroz branco separado',
      '3 cebolas, 7 dentes de alho, 2 abobrinhas, 1 cenoura, 1 pimentão verde e 350 g de repolho na bancada',
      '3 ovos, 150 g de ricota, 5 col. de requeijão, 1 caixinha de creme de leite (200 g), 40 g mussarela e extrato de tomate'
    ],
    blocos: [
      {
        minuto: 'Min 0–15',
        titulo: 'Feijão na pressão + corte de todos os legumes',
        equipamento: 'Boca 1 (Pressão) + Boca 2 (Arroz) + Bancada',
        acaoPrincipal:
          'Coloque o feijão preto com água na panela de pressão (Boca 1) para pegar pressão. Na Boca 2, refogue parte do alho e inicie o arroz branco para as 5 marmitas do João.',
        acaoParalela:
          'Enquanto o feijão pega pressão e o arroz seca em fogo baixo, pique de uma vez só as 3 cebolas, o alho, as 2 abobrinhas, a cenoura, o pimentão e fatie o repolho.',
        dicaLoucaMarmita:
          'Use uma única tábua e faca para todos os legumes (comece pelos mais claros para não precisar lavar entre cortes). Já deixe as 10 marmitas abertas na bancada.'
      },
      {
        minuto: 'Min 15–28',
        titulo: 'Frango na pressão (reaproveitando) + massa da Quiche da Ana',
        equipamento: 'Boca 1 (Pressão) + Tigela + Forninho elétrico',
        acaoPrincipal:
          'Desligue o feijão (reserve em uma tigela ou escorredor com tampa). Sem lavar a panela de pressão, coloque 1 kg de peito de frango com água e sal na Boca 1 por 10 min de pressão.',
        acaoParalela:
          'Enquanto o frango cozinha, misture numa tigela os ovos, ricota, requeijão e metade da abobrinha ralada para a quiche da Ana. Transfira o arroz pronto da Boca 2 direto para as 5 marmitas do João.',
        dicaLoucaMarmita:
          'NÃO lave a panela do arroz (Boca 2)! Ela está quente e com fundinho de alho — vai virar a panela de refogar o feijão e os legumes logo em seguida.'
      },
      {
        minuto: 'Min 28–40',
        titulo: 'Temperar feijão na panela do arroz + assar Quiche no forninho',
        equipamento: 'Boca 2 (Panela do arroz) + Forninho elétrico pequeno',
        acaoPrincipal:
          'Na panela onde estava o arroz (sem lavar), refogue alho e cebola, volte o feijão cozido com caldo e deixe engrossar por 5 min. Coloque o frango cozido já desfiado (chacoalhe a pressão fechada sem caldo!) na tigela e acrescente metade dele na forma da quiche.',
        acaoParalela:
          'Asse as forminhas de Quiche da Ana no forninho elétrico (18 min a 180°C). Já despeje o feijão engrossado direto nas 5 marmitas do João.',
        dicaLoucaMarmita:
          'Assim que despejar o feijão nos potes do João, passe apenas um papel toalha na mesma panela da Boca 2 (sem lavar na pia!) para começar os pratos da Ana e do João.'
      },
      {
        minuto: 'Min 40–50',
        titulo: 'Refogado da Ana + Strogonoff e Ensopado do João em sequência',
        equipamento: 'Boca 2 + Boca 3',
        acaoPrincipal:
          'Na panela grande (Boca 2), refogue cebola, abobrinha e repolho para as 3 marmitas da Ana, junte o frango desfiado, finalize com requeijão e já coloque direto nos 3 potes da Ana.',
        acaoParalela:
          'Enquanto isso, na panela de pressão aberta (Boca 3), refogue os 550 g de frango em cubos com cebola e extrato de tomate para o Strogonoff do João. Na panela da Ana já vazia (Boca 2, sem lavar!), refogue pimentão, cenoura, repolho, o resto do frango e extrato para o Ensopado.',
        dicaLoucaMarmita:
          'Sempre transfira direto da panela para a marmita! Desligue o fogo do Strogonoff e misture o creme de leite só no final para não talhar.'
      },
      {
        minuto: 'Min 50–55',
        titulo: 'Montagem final, quiche no pote e fechamento',
        equipamento: 'Bancada',
        acaoPrincipal:
          'Retire as quiches do forninho pequeno e acomode nos 2 últimos potes da Ana. Finalize as 3 marmitas de Strogonoff e as 2 de Ensopado do João.',
        acaoParalela:
          'Deixe os potes destampados por ~10 min esfriando antes de tampar e levar à geladeira/freezer (etiquete os do João para o freezer).',
        dicaLoucaMarmita:
          'Total real de louça pesada para lavar: apenas 1 panela de pressão, 1 panela grande, 1 tigela, 1 tábua e a forma de silicone!'
      }
    ]
  }
};

export const DEFAULT_SPECIAL_BY_THEME = {
  stardew: {
    temaId: 'stardew',
    temaLabel: '🎮🍿 Cultura Pop (Jogos, Filmes, Séries & Animes)',
    nome: 'Sopa Aveludada de Abóbora do Caldeirão Furado com Frango e Queijo',
    inspiracao: 'Harry Potter (Caldeirão Furado)',
    subtitulo: 'Cremosa com mixer de mão • porção controlada para a Ana e caprichada para o João',
    tempoMinutos: 25,
    equipamento: 'Panela média (fogão) + Mixer de mão',
    dicaCasal: 'Sirvam quentinha em cumbucas com mussarela derretida por cima e orégano jogando algo no sofá.',
    adaptacaoAnaJoao:
      'Para a Ana: porção média baixa em carboidrato (abóbora cabotiá tem menos carbo que batata e vai com frango desfiado para segurar a glicemia). Para o João: porção bem cheia com pão francês tostado ou torradinha para chuchar no caldo grosso!',
    ingredientes: [
      { nome: 'Abóbora cabotiá em cubos', quantidade: 500, unidade: 'g', corredor: 'Hortifrúti', custoEstimadoBRL: 4.5 },
      { nome: 'Peito de frango', quantidade: 250, unidade: 'g', corredor: 'Proteínas/Frios', custoEstimadoBRL: 5.5 },
      { nome: 'Cebola', quantidade: 1, unidade: 'unidade', corredor: 'Hortifrúti', custoEstimadoBRL: 1.0 },
      { nome: 'Alho', quantidade: 2, unidade: 'dente', corredor: 'Hortifrúti', custoEstimadoBRL: 0.6 },
      { nome: 'Creme de leite', quantidade: 100, unidade: 'g', corredor: 'Laticínios', custoEstimadoBRL: 2.0 },
      { nome: 'Queijo mussarela ralado', quantidade: 60, unidade: 'g', corredor: 'Laticínios', custoEstimadoBRL: 3.4 }
    ],
    passos: [
      'Refogue cebola e alho na panela com um fio de óleo e adicione a abóbora cabotiá em cubos com água apenas até cobrir.',
      'Cozinhe por ~15 minutos até a abóbora ficar bem macia.',
      'Bata diretamente na panela com o mixer de mão até virar um creme liso e aveludado (economiza liquidificador!).',
      'Misture o creme de leite, acerte sal e noz-moscada/pimenta, junte o frango desfiado já cozido e finalize com a mussarela derretendo no prato.'
    ]
  },
  romantico: {
    temaId: 'romantico',
    temaLabel: '🕯️ Jantar Romântico em Casa',
    nome: 'Frango Cremoso ao Molho de Limão e Queijo com Abobrinha Salteada',
    inspiracao: 'Bistrô Clássico de Cinema',
    subtitulo: 'Molho brilhante e aromático • leve para a Ana, molhado e farto com arroz para o João',
    tempoMinutos: 25,
    equipamento: 'Panela larga ou frigideira funda (fogão)',
    dicaCasal: 'Apaguem a luz forte da cozinha, acendam uma velinha e sirvam direto na mesa sem correria.',
    adaptacaoAnaJoao:
      'Para a Ana: filé em iscas com bastante molho cremoso e abobrinha salteada (zero carbo simples). Para o João: o mesmo frango bem molhado servido com uma concha generosa sobre arroz quentinho!',
    ingredientes: [
      { nome: 'Peito de frango', quantidade: 400, unidade: 'g', corredor: 'Proteínas/Frios', custoEstimadoBRL: 8.8 },
      { nome: 'Abobrinha', quantidade: 1, unidade: 'unidade', corredor: 'Hortifrúti', custoEstimadoBRL: 2.5 },
      { nome: 'Limão', quantidade: 1, unidade: 'unidade', corredor: 'Hortifrúti', custoEstimadoBRL: 0.8 },
      { nome: 'Alho', quantidade: 2, unidade: 'dente', corredor: 'Hortifrúti', custoEstimadoBRL: 0.6 },
      { nome: 'Requeijão cremoso', quantidade: 3, unidade: 'colher de sopa', corredor: 'Laticínios', custoEstimadoBRL: 3.6 },
      { nome: 'Queijo mussarela ralado', quantidade: 50, unidade: 'g', corredor: 'Laticínios', custoEstimadoBRL: 2.8 }
    ],
    passos: [
      'Tempere o peito de frango em tiras com sal, pimenta-do-reino e metade do suco de limão.',
      'Doure o frango em fogo médio-alto com alho na panela larga e reserve num prato.',
      'Na mesma panela, salteie a abobrinha em meias-luas finas por 3 minutos e volte o frango.',
      'Baixe o fogo, junte 1/3 de xícara de água, o requeijão e a mussarela mexendo até formar um molho aveludado. Finalize com raspas de limão.'
    ]
  },
  comfort: {
    temaId: 'comfort',
    temaLabel: '🍔 Comfort Food / Lanche Artesanal',
    nome: 'Hambúrguer Caseiro Suculento de Frango na Air Fryer com Creme de Queijo',
    inspiracao: 'Maratona de Série no Sofá',
    subtitulo: 'Crocante por fora e macio por dentro • pão para o João, versão open/low-carb para a Ana',
    tempoMinutos: 20,
    equipamento: 'Air fryer pequena + Panela pequena (molho)',
    dicaCasal: 'Montem os lanches juntos na bancada enquanto a air fryer apita — perfeito pra assistir série.',
    adaptacaoAnaJoao:
      'Para a Ana: servido sem pão (ou com 1/2 pão integral tostado) envolto em folhas de alface americana crocante com creme de queijo e tomate em fatia. Para o João: no pão de hambúrguer macio com alface, bastante creme de queijo quente e molho cremoso!',
    ingredientes: [
      { nome: 'Peito de frango', quantidade: 350, unidade: 'g', corredor: 'Proteínas/Frios', custoEstimadoBRL: 7.7 },
      { nome: 'Ovo', quantidade: 1, unidade: 'unidade', corredor: 'Proteínas/Frios', custoEstimadoBRL: 0.9 },
      { nome: 'Queijo mussarela ralado', quantidade: 80, unidade: 'g', corredor: 'Laticínios', custoEstimadoBRL: 4.5 },
      { nome: 'Requeijão cremoso', quantidade: 2, unidade: 'colher de sopa', corredor: 'Laticínios', custoEstimadoBRL: 2.4 },
      { nome: 'Alface', quantidade: 1, unidade: 'unidade', corredor: 'Hortifrúti', custoEstimadoBRL: 3.5 },
      { nome: 'Pão de hambúrguer', quantidade: 2, unidade: 'unidade', corredor: 'Despensa/Grãos', custoEstimadoBRL: 3.2 }
    ],
    passos: [
      'Pique bem miudinho (ou pulse rápido com o mixer de mão aos poucos) o peito de frango com alho, sal, páprica e o ovo até dar liga; modele 2 hambúrgueres altos.',
      'Asse na air fryer pequena a 190°C por 12–14 minutos (virando na metade), colocando mussarela por cima nos últimos 2 minutos.',
      'Enquanto assa, derreta o requeijão com 2 colheres de leite/água na panelinha para fazer um molho quente de queijo.',
      'Monte o do João no pão aquecido com alface e molho extra, e o da Ana em formato wrap de alface bem recheado!'
    ]
  }
};
