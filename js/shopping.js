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

export function formatBRL(value) {
  const num = Number(value) || 0;
  return num.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  });
}

function estimateFallbackItemCostBRL(nome, quantidade, unidade, corredor) {
  const n = stripAccents(nome);
  const qty = Math.max(0.1, Number(quantidade) || 1);
  const u = stripAccents(unidade);

  let kg = 0;
  if (u === 'kg' || u === 'kilo') kg = qty;
  else if (u === 'g' || u === 'gr' || u === 'grama' || u === 'gramas') kg = qty / 1000;
  else if (u === 'l' || u === 'litro') kg = qty;
  else if (u === 'ml') kg = qty / 1000;

  if (n.includes('frango')) return kg > 0 ? Math.max(1.5, kg * 22) : qty * 6;
  if (n.includes('carne') || n.includes('acem') || n.includes('patinho') || n.includes('musculo')) {
    return kg > 0 ? Math.max(2.5, kg * 34) : qty * 8;
  }
  if (n.includes('ovo')) return qty * 0.9;
  if (n.includes('ricota') || n.includes('mussarela') || n.includes('queijo')) {
    return kg > 0 ? Math.max(1.8, kg * 48) : qty * 4;
  }
  if (n.includes('requeijao')) return kg > 0 ? kg * 38 : qty * 1.2;
  if (n.includes('creme de leite')) return kg > 0 ? kg * 18 : qty * 3.5;
  if (n.includes('arroz')) return kg > 0 ? Math.max(0.8, kg * 7) : qty * 3;
  if (n.includes('feijao')) return kg > 0 ? Math.max(0.8, kg * 9) : qty * 3.5;
  if (n.includes('extrato') || n.includes('molho de tomate')) return kg > 0 ? kg * 14 : qty * 0.6;
  if (n.includes('alho')) return u.includes('dente') ? qty * 0.3 : Math.max(0.8, kg * 28);
  if (n.includes('cebola') || n.includes('cenoura') || n.includes('abobrinha') || n.includes('repolho') || n.includes('pimentao')) {
    return kg > 0 ? Math.max(0.8, kg * 7.5) : qty * 1.5;
  }
  if (corredor === 'Proteínas/Frios') return Math.max(2, kg > 0 ? kg * 24 : qty * 4);
  if (corredor === 'Laticínios') return Math.max(1.5, kg > 0 ? kg * 30 : qty * 3);
  if (corredor === 'Hortifrúti') return Math.max(0.8, kg > 0 ? kg * 8 : qty * 1.5);
  if (corredor === 'Despensa/Grãos') return Math.max(1, kg > 0 ? kg * 10 : qty * 2.5);
  return 1.5;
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
        custoEstimadoBRL: 0,
        isCustom: false
      });
    }

    const entry = itemsMap.get(key);
    entry.sources.add(sourceLabel);

    const rawCost = Number(ing.custoEstimadoBRL);
    const itemCost =
      Number.isFinite(rawCost) && rawCost > 0
        ? rawCost
        : estimateFallbackItemCostBRL(ing.nome, validQty, ing.unidade, corridor);
    entry.custoEstimadoBRL += itemCost;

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
      custoEstimadoBRL: Math.round(entry.custoEstimadoBRL * 100) / 100,
      sources: Array.from(entry.sources),
      inPantryHint,
      isCustom: false
    });
  }

  for (const custom of customItems) {
    if (!custom || !custom.nome) continue;
    const corridor = normalizeCorridor(custom.corredor);
    const rawCustomCost = Number(custom.custoEstimadoBRL);
    const customCost =
      Number.isFinite(rawCustomCost) && rawCustomCost >= 0
        ? rawCustomCost
        : estimateFallbackItemCostBRL(custom.nome, 1, custom.quantidadeTexto || 'unid', corridor);
    aggregated.push({
      key: `custom::${custom.id}`,
      customId: custom.id,
      nome: custom.nome.trim(),
      corredor,
      quantidadeTexto: (custom.quantidadeTexto || '').trim() || '1 unid.',
      custoEstimadoBRL: Math.round(customCost * 100) / 100,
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

export function calculateShoppingTotals(items, checkedMap = {}) {
  let totalAllBRL = 0;
  let totalPendingBRL = 0;
  for (const item of items) {
    const cost = Number(item.custoEstimadoBRL) || 0;
    totalAllBRL += cost;
    if (!checkedMap[item.key]) {
      totalPendingBRL += cost;
    }
  }
  return {
    totalAllBRL: Math.round(totalAllBRL * 100) / 100,
    totalPendingBRL: Math.round(totalPendingBRL * 100) / 100
  };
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
