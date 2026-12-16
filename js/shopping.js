import { CORREDORES } from './prompts.js';

function stripAccents(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function singularizeToken(word) {
  if (word.length <= 3) return word;
  if (word.endsWith('oes')) return word.slice(0, -3) + 'ao';
  if (word.endsWith('aes')) return word.slice(0, -3) + 'ao';
  if (word.endsWith('is') && word.length > 4) return word.slice(0, -2) + 'il';
  if (word.endsWith('s') && !word.endsWith('ss')) return word.slice(0, -1);
  return word;
}

function normalizeIngredientKey(name) {
  const cleaned = stripAccents(name).replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
  const tokens = cleaned.split(' ').map(singularizeToken);
  return tokens.join(' ');
}

function normalizeCorridor(corredor) {
  const norm = stripAccents(corredor);
  if (norm.includes('horti') || norm.includes('legume') || norm.includes('verdura')) {
    return 'Hortifrúti';
  }
  if (norm.includes('prote') || norm.includes('frio') || norm.includes('carne') || norm.includes('ovo')) {
    return 'Proteínas/Frios';
  }
  if (norm.includes('despensa') || norm.includes('grao') || norm.includes('mercearia')) {
    return 'Despensa/Grãos';
  }
  if (norm.includes('latic') || norm.includes('queijo') || norm.includes('leite')) {
    return 'Laticínios';
  }
  if (CORREDORES.includes(corredor)) return corredor;
  return 'Temperos/Outros';
}

function normalizeUnit(unit) {
  const u = stripAccents(unit).replace(/\./g, '').trim();
  if (!u || u === 'un' || u === 'unid' || u === 'unidade' || u === 'unidades') {
    return { family: 'unit', canonical: 'unidade', factor: 1 };
  }
  if (u === 'g' || u === 'gr' || u === 'grama' || u === 'gramas') {
    return { family: 'mass', canonical: 'g', factor: 1 };
  }
  if (u === 'kg' || u === 'kilo' || u === 'kilos' || u === 'quilograma' || u === 'quilogramas') {
    return { family: 'mass', canonical: 'g', factor: 1000 };
  }
  if (u === 'ml' || u === 'mililitro' || u === 'mililitros') {
    return { family: 'vol', canonical: 'ml', factor: 1 };
  }
  if (u === 'l' || u === 'litro' || u === 'litros') {
    return { family: 'vol', canonical: 'ml', factor: 1000 };
  }
  if (u === 'dente' || u === 'dentes') {
    return { family: 'dente', canonical: 'dente', factor: 1 };
  }
  if (u.includes('colher de sopa') || u === 'col sopa' || u === 'cs') {
    return { family: 'col_sopa', canonical: 'colher de sopa', factor: 1 };
  }
  if (u.includes('colher de cha') || u === 'col cha' || u === 'cc') {
    return { family: 'col_cha', canonical: 'colher de chá', factor: 1 };
  }
  if (u.includes('xicara')) {
    return { family: 'xicara', canonical: 'xícara', factor: 1 };
  }
  return { family: `raw:${u}`, canonical: unit.trim(), factor: 1 };
}

function formatNumberPt(num) {
  const rounded = Math.round(num * 100) / 100;
  if (Number.isInteger(rounded)) return String(rounded);
  return rounded.toLocaleString('pt-BR', { maximumFractionDigits: 2 });
}

function formatQuantityBucket(family, amount, canonical) {
  if (family === 'mass') {
    if (amount >= 1000) {
      return `${formatNumberPt(amount / 1000)} kg`;
    }
    return `${formatNumberPt(amount)} g`;
  }
  if (family === 'vol') {
    if (amount >= 1000) {
      return `${formatNumberPt(amount / 1000)} l`;
    }
    return `${formatNumberPt(amount)} ml`;
  }
  if (canonical === 'unidade') {
    return `${formatNumberPt(amount)} ${amount === 1 ? 'unid.' : 'unid.'}`;
  }
  if (canonical === 'dente') {
    return `${formatNumberPt(amount)} ${amount === 1 ? 'dente' : 'dentes'}`;
  }
  if (canonical === 'colher de sopa') {
    return `${formatNumberPt(amount)} ${amount === 1 ? 'col. sopa' : 'col. sopa'}`;
  }
  if (canonical === 'colher de chá') {
    return `${formatNumberPt(amount)} ${amount === 1 ? 'col. chá' : 'col. chá'}`;
  }
  if (canonical === 'xícara') {
    return `${formatNumberPt(amount)} ${amount === 1 ? 'xícara' : 'xícaras'}`;
  }
  return `${formatNumberPt(amount)} ${canonical}`.trim();
}

function extractPantryTokens(pantryText) {
  if (!pantryText || !pantryText.trim()) return [];
  return stripAccents(pantryText)
    .split(/[,;\n+/]+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 3);
}

export function buildShoppingList({
  menu,
  specialRecipe,
  includeSpecial,
  joaoMode,
  pantryText,
  customItems = []
}) {
  const pantryTokens = extractPantryTokens(pantryText);
  const itemsMap = new Map();

  const addIngredient = (ing, sourceLabel) => {
    if (!ing || !ing.nome) return;
    const corridor = normalizeCorridor(ing.corredor);
    const normName = normalizeIngredientKey(ing.nome);
    const key = `${corridor}::${normName}`;
    const qty = Number(ing.quantidade);
    const validQty = Number.isFinite(qty) && qty > 0 ? qty : 1;
    const unitInfo = normalizeUnit(ing.unidade || 'unidade');

    if (!itemsMap.has(key)) {
      itemsMap.set(key, {
        key,
        nome: ing.nome.trim(),
        corredor: corridor,
        buckets: new Map(),
        sources: new Set(),
        isCustom: false
      });
    }

    const entry = itemsMap.get(key);
    if (ing.nome.trim().length > entry.nome.length && !entry.nome.includes(',')) {
      // mantém nome legível capitalizado
    }
    entry.sources.add(sourceLabel);

    const existingBucket = entry.buckets.get(unitInfo.family);
    if (existingBucket) {
      existingBucket.amount += validQty * unitInfo.factor;
    } else {
      entry.buckets.set(unitInfo.family, {
        amount: validQty * unitInfo.factor,
        canonical: unitInfo.canonical
      });
    }
  };

  for (const recipe of menu?.receitas || []) {
    const label = `${recipe.pessoa}: ${recipe.nome}`;
    for (const ing of recipe.ingredientes || []) {
      addIngredient(ing, label);
    }
  }

  if (joaoMode === 'casa' && includeSpecial && specialRecipe?.ingredientes) {
    const label = `Especial: ${specialRecipe.nome}`;
    for (const ing of specialRecipe.ingredientes) {
      addIngredient(ing, label);
    }
  }

  const aggregated = [];
  for (const entry of itemsMap.values()) {
    const parts = [];
    for (const [family, bucket] of entry.buckets.entries()) {
      parts.push(formatQuantityBucket(family, bucket.amount, bucket.canonical));
    }
    const normName = stripAccents(entry.nome);
    const inPantryHint = pantryTokens.some(
      (tok) => normName.includes(tok) || tok.includes(normName)
    );

    aggregated.push({
      key: entry.key,
      nome: entry.nome,
      corredor: entry.corredor,
      quantidadeTexto: parts.join(' + '),
      sources: Array.from(entry.sources),
      inPantryHint,
      isCustom: false
    });
  }

  for (const custom of customItems) {
    if (!custom || !custom.nome) continue;
    aggregated.push({
      key: `custom::${custom.id}`,
      customId: custom.id,
      nome: custom.nome.trim(),
      corredor: normalizeCorridor(custom.corredor),
      quantidadeTexto: (custom.quantidadeTexto || '').trim() || '1 unid.',
      sources: ['Item avulso'],
      inPantryHint: false,
      isCustom: true
    });
  }

  // Ordenar por corredor oficial e nome alfabético
  aggregated.sort((a, b) => {
    const idxA = CORREDORES.indexOf(a.corredor);
    const idxB = CORREDORES.indexOf(b.corredor);
    if (idxA !== idxB) return idxA - idxB;
    return a.nome.localeCompare(b.nome, 'pt-BR');
  });

  return aggregated;
}

export function groupByCorridor(items) {
  const groups = new Map();
  for (const c of CORREDORES) {
    groups.set(c, []);
  }
  for (const item of items) {
    const list = groups.get(item.corredor) || groups.get('Temperos/Outros');
    list.push(item);
  }
  return Array.from(groups.entries()).filter(([, list]) => list.length > 0);
}

export function formatShoppingListForWhatsApp(items, checkedMap, menuTitle) {
  const pending = items.filter((it) => !checkedMap[it.key]);
  if (pending.length === 0) {
    return '✅ Todos os itens da lista de compras já foram marcados!';
  }

  const corridorEmojis = {
    'Hortifrúti': '🥬',
    'Proteínas/Frios': '🍗',
    'Despensa/Grãos': '🌾',
    'Laticínios': '🧀',
    'Temperos/Outros': '🧂'
  };

  const groups = groupByCorridor(pending);
  const lines = [`🛒 *Lista de Compras — ${menuTitle || 'Marmitas da Semana'}*`, ''];

  for (const [corridor, list] of groups) {
    lines.push(`${corridorEmojis[corridor] || '•'} *${corridor}*`);
    for (const item of list) {
      lines.push(`- ${item.nome} (${item.quantidadeTexto})`);
    }
    lines.push('');
  }

  return lines.join('\n').trim();
}
