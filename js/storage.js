import { DEFAULT_MENU, DEFAULT_SPECIAL_BY_THEME } from './defaultMenu.js';

const KEYS = {
  STATE: 'marmitas_app_state_v1',
  API: 'marmitas_app_api_v1',
  THEME: 'marmitas_app_theme_v1',
  RECIPE_HISTORY: 'marmitas_recipe_history_v1'
};

const MAX_RECIPE_HISTORY = 20;

function pushFifoTitles(existingList, newTitles) {
  const queue = Array.isArray(existingList) ? [...existingList] : [];
  for (const rawTitle of newTitles) {
    const title = String(rawTitle || '').trim();
    if (!title) continue;
    const norm = title.toLowerCase();
    const prevIdx = queue.findIndex((t) => String(t).toLowerCase() === norm);
    if (prevIdx !== -1) {
      queue.splice(prevIdx, 1);
    }
    queue.push(title);
  }
  return queue.slice(-MAX_RECIPE_HISTORY);
}

export function loadRecipeHistory() {
  try {
    const raw = localStorage.getItem(KEYS.RECIPE_HISTORY);
    if (!raw) return { ana: [], joao: [] };
    const parsed = JSON.parse(raw);
    return {
      ana: Array.isArray(parsed?.ana) ? parsed.ana.slice(-MAX_RECIPE_HISTORY) : [],
      joao: Array.isArray(parsed?.joao) ? parsed.joao.slice(-MAX_RECIPE_HISTORY) : []
    };
  } catch {
    return { ana: [], joao: [] };
  }
}

export function appendRecipeHistory(receitas = []) {
  const current = loadRecipeHistory();
  const anaTitles = receitas.filter((r) => r?.pessoa === 'Ana').map((r) => r.nome);
  const joaoTitles = receitas.filter((r) => r?.pessoa === 'João').map((r) => r.nome);

  const updated = {
    ana: pushFifoTitles(current.ana, anaTitles),
    joao: pushFifoTitles(current.joao, joaoTitles)
  };
  try {
    localStorage.setItem(KEYS.RECIPE_HISTORY, JSON.stringify(updated));
  } catch {
    // ignora
  }
  return updated;
}

export function loadTheme() {
  try {
    const saved = localStorage.getItem(KEYS.THEME);
    return saved === 'militar' ? 'militar' : 'claro';
  } catch {
    return 'claro';
  }
}

export function saveTheme(theme) {
  try {
    localStorage.setItem(KEYS.THEME, theme === 'militar' ? 'militar' : 'claro');
  } catch {
    // ignora
  }
}

export function createInitialState() {
  return {
    menu: structuredClone(DEFAULT_MENU),
    isExampleMenu: true,
    specialRecipe: structuredClone(DEFAULT_SPECIAL_BY_THEME.stardew),
    isExampleSpecial: true,
    specialTheme: 'stardew',
    includeSpecialInShopping: false,
    controls: {
      anaCount: 5,
      joaoMode: 'casa', // 'casa' | 'viagem'
      joaoCasaCount: 5,
      joaoViagemCount: 15,
      pantryText: '',
      weeklyBudget: ''
    },
    marketConfig: {
      transport: 'carro', // 'carro' | 'ape'
      fuelPrice: '6.10',
      addressQuery: '',
      userCoords: null,
      markets: [],
      promotionsText: '',
      recommendation: null
    },
    lockedIds: [],
    shoppingChecked: {},
    customShoppingItems: [],
    batchChecked: {
      mise: {},
      blocks: {}
    },
    activeTab: 'semana',
    lastUpdatedAt: new Date().toISOString()
  };
}

export function loadAppState() {
  const base = createInitialState();
  try {
    const raw = localStorage.getItem(KEYS.STATE);
    if (!raw) {
      saveAppState(base);
      return base;
    }
    const parsed = JSON.parse(raw);
    return {
      ...base,
      ...parsed,
      controls: { ...base.controls, ...(parsed.controls || {}) },
      marketConfig: {
        ...base.marketConfig,
        ...(parsed.marketConfig || {}),
        markets: Array.isArray(parsed?.marketConfig?.markets)
          ? parsed.marketConfig.markets
          : base.marketConfig.markets
      },
      batchChecked: {
        mise: parsed?.batchChecked?.mise || {},
        blocks: parsed?.batchChecked?.blocks || {}
      },
      lockedIds: Array.isArray(parsed.lockedIds) ? parsed.lockedIds : [],
      shoppingChecked: parsed.shoppingChecked || {},
      customShoppingItems: Array.isArray(parsed.customShoppingItems)
        ? parsed.customShoppingItems
        : []
    };
  } catch {
    saveAppState(base);
    return base;
  }
}

export function saveAppState(state) {
  try {
    localStorage.setItem(KEYS.STATE, JSON.stringify(state));
  } catch (err) {
    console.warn('Não foi possível salvar estado no localStorage:', err);
  }
}

const DEFAULT_MODEL = 'gemini-3.5-flash-lite';
const LEGACY_MODELS = new Set(['gemini-2.5-flash', 'gemini-2.5-flash-lite', 'gemini-2.0-flash']);

export function loadApiConfig() {
  try {
    const raw = localStorage.getItem(KEYS.API);
    if (!raw) {
      return { apiKey: '', model: DEFAULT_MODEL };
    }
    const parsed = JSON.parse(raw);
    const rawModel = typeof parsed.model === 'string' && parsed.model ? parsed.model : DEFAULT_MODEL;
    const migratedModel = LEGACY_MODELS.has(rawModel) ? DEFAULT_MODEL : rawModel;
    const config = {
      apiKey: typeof parsed.apiKey === 'string' ? parsed.apiKey : '',
      model: migratedModel
    };
    if (migratedModel !== rawModel) {
      saveApiConfig(config);
    }
    return config;
  } catch {
    return { apiKey: '', model: DEFAULT_MODEL };
  }
}

export function saveApiConfig(config) {
  try {
    localStorage.setItem(
      KEYS.API,
      JSON.stringify({
        apiKey: (config.apiKey || '').trim(),
        model: config.model || DEFAULT_MODEL
      })
    );
  } catch (err) {
    console.warn('Não foi possível salvar API config:', err);
  }
}

export function buildExportPayload(state) {
  return {
    app: 'Marmitas Ana & João',
    version: 1,
    exportedAt: new Date().toISOString(),
    data: {
      menu: state.menu,
      isExampleMenu: state.isExampleMenu,
      specialRecipe: state.specialRecipe,
      isExampleSpecial: state.isExampleSpecial,
      specialTheme: state.specialTheme,
      includeSpecialInShopping: state.includeSpecialInShopping,
      controls: state.controls,
      marketConfig: state.marketConfig,
      lockedIds: state.lockedIds,
      shoppingChecked: state.shoppingChecked,
      customShoppingItems: state.customShoppingItems,
      batchChecked: state.batchChecked
    }
  };
}

export function parseImportPayload(jsonText) {
  const parsed = JSON.parse(jsonText);
  const payload = parsed?.data ? parsed.data : parsed;
  if (!payload?.menu || !Array.isArray(payload.menu.receitas) || !payload.menu.batchCooking) {
    throw new Error('Arquivo JSON inválido: não contém um cardápio válido do app.');
  }
  const base = createInitialState();
  return {
    ...base,
    ...payload,
    controls: { ...base.controls, ...(payload.controls || {}) },
    marketConfig: {
      ...base.marketConfig,
      ...(payload.marketConfig || {}),
      markets: Array.isArray(payload?.marketConfig?.markets)
        ? payload.marketConfig.markets
        : base.marketConfig.markets
    },
    batchChecked: {
      mise: payload?.batchChecked?.mise || {},
      blocks: payload?.batchChecked?.blocks || {}
    },
    lockedIds: Array.isArray(payload.lockedIds) ? payload.lockedIds : [],
    shoppingChecked: payload.shoppingChecked || {},
    customShoppingItems: Array.isArray(payload.customShoppingItems)
      ? payload.customShoppingItems
      : []
  };
}
