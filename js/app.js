import {
  CORREDORES,
  WEEKEND_THEMES,
  pickRandomPopUniverse
} from './prompts.js';
import { DEFAULT_MENU, DEFAULT_SPECIAL_BY_THEME } from './defaultMenu.js';
import {
  loadAppState,
  saveAppState,
  loadApiConfig,
  saveApiConfig,
  loadTheme,
  saveTheme,
  loadRecipeHistory,
  appendRecipeHistory,
  buildExportPayload,
  parseImportPayload
} from './storage.js';
import {
  generateWeeklyMenu,
  regenerateSingleRecipe,
  generateSpecialWeekendRecipe,
  chooseBestMarket,
  testGeminiConnection
} from './gemini.js';
import {
  buildShoppingList,
  groupByCorridor,
  formatShoppingListForWhatsApp,
  formatBRL,
  calculateShoppingTotals
} from './shopping.js';
import {
  geocodeAddressOSM,
  getDeviceLocation,
  fetchNearbySupermarketsOSM,
  computeMarketsWithFuel,
  calculateFuelCostBRL,
  chooseBestMarketOffline
} from './markets.js';

let state = loadAppState();
let apiConfig = loadApiConfig();
let currentTheme = loadTheme();

// Estado efêmero de UI
const ui = {
  isGeneratingWeek: false,
  regeneratingRecipeId: null,
  isGeneratingSpecial: false,
  isSearchingMarkets: false,
  isChoosingMarket: false,
  promosOpen: false,
  expandedRecipeIds: new Set(),
  expandedSpecial: false,
  miseOpen: true,
  showApiKey: false,
  testingApi: false,
  apiTestStatus: null, // { ok: boolean, message: string } | null
  deferredInstallPrompt: null,
  wantWakeLock: true,
  wakeLockActive: false,
  wakeLockUnsupported: typeof navigator === 'undefined' || !('wakeLock' in navigator)
};

let wakeLockSentinel = null;

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getEquipmentIcon(equip) {
  const txt = String(equip || '').toLowerCase();
  const icons = [];
  if (txt.includes('fog') || txt.includes('panela') || txt.includes('boca') || txt.includes('frigideira')) {
    icons.push('🔥');
  }
  if (txt.includes('air fryer') || txt.includes('airfryer')) {
    icons.push('💨');
  }
  if (txt.includes('forninho') || txt.includes('forno')) {
    icons.push('♨️');
  }
  if (txt.includes('mixer')) {
    icons.push('🥣');
  }
  return icons.length ? icons.join('') : '🍳';
}

function getBatchMotivation(pct) {
  if (pct === 0) return 'Tudo organizado? Bora ligar o fogão! 🔥';
  if (pct < 35) return 'Ótimo começo! Aproveite os tempos paralelos ⚡';
  if (pct < 70) return 'Metade do caminho! Louça mínima sob controle 💪';
  if (pct < 100) return 'Reta final! Já dá pra ir fechando os potes ✨';
  return 'Semana garantida e cozinha quase limpa! 🎉';
}

function getCurrentJoaoCount() {
  return state.controls.joaoMode === 'viagem'
    ? state.controls.joaoViagemCount
    : state.controls.joaoCasaCount;
}

function showToast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const toast = document.createElement('div');
  toast.className = `toast ${type === 'error' ? 'toast-error' : type === 'success' ? 'toast-success' : ''}`;
  toast.textContent = message;
  container.appendChild(toast);
  setTimeout(() => {
    toast.remove();
  }, 4000);
}

// === Screen Wake Lock API ===
async function acquireWakeLock() {
  if (ui.wakeLockUnsupported || !ui.wantWakeLock || state.activeTab !== 'batch') return;
  if (document.visibilityState !== 'visible') return;
  try {
    if (wakeLockSentinel) return;
    wakeLockSentinel = await navigator.wakeLock.request('screen');
    ui.wakeLockActive = true;
    wakeLockSentinel.addEventListener('release', () => {
      wakeLockSentinel = null;
      ui.wakeLockActive = false;
      if (state.activeTab === 'batch') renderWakePillOnly();
    });
    if (state.activeTab === 'batch') renderWakePillOnly();
  } catch {
    ui.wakeLockActive = false;
    if (state.activeTab === 'batch') renderWakePillOnly();
  }
}

async function releaseWakeLock() {
  if (wakeLockSentinel) {
    try {
      await wakeLockSentinel.release();
    } catch {
      // ignora
    }
    wakeLockSentinel = null;
  }
  ui.wakeLockActive = false;
}

function renderWakePillOnly() {
  const pill = document.getElementById('wake-lock-pill');
  if (!pill) return;
  pill.className = `wake-pill ${ui.wakeLockActive ? 'active' : ''}`;
  if (ui.wakeLockUnsupported) {
    pill.textContent = '🌙 Wake Lock não suportado neste navegador';
  } else if (ui.wakeLockActive) {
    pill.textContent = '🔆 Tela mantida ativa';
  } else if (ui.wantWakeLock) {
    pill.textContent = '🔆 Toque para manter tela ativa';
  } else {
    pill.textContent = '🌙 Tela automática (toque para travar)';
  }
}

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && state.activeTab === 'batch' && ui.wantWakeLock) {
    acquireWakeLock();
  }
});

// === Persistência & Navegação ===
function commitState(rerender = true) {
  state.lastUpdatedAt = new Date().toISOString();
  saveAppState(state);
  updateShoppingBadge();
  updateHeaderBadges();
  if (rerender) renderActiveTab();
}

function switchTab(tab) {
  if (!['semana', 'compras', 'batch', 'config'].includes(tab)) return;
  state.activeTab = tab;
  saveAppState(state);

  document.querySelectorAll('.nav-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tab === tab);
  });

  if (tab === 'batch') {
    acquireWakeLock();
  } else {
    releaseWakeLock();
  }

  renderActiveTab();
  window.scrollTo({ top: 0, behavior: 'instant' });
}

function getShoppingItems() {
  const anaCount = Number(state.controls.anaCount) || 0;
  const joaoCount = Number(getCurrentJoaoCount()) || 0;
  const filteredMenu = state.menu
    ? {
        ...state.menu,
        receitas: (state.menu.receitas || []).filter((r) => {
          if (r.pessoa === 'Ana' && anaCount <= 0) return false;
          if (r.pessoa === 'João' && joaoCount <= 0) return false;
          return true;
        })
      }
    : state.menu;

  return buildShoppingList({
    menu: filteredMenu,
    specialRecipe: state.specialRecipe,
    includeSpecial: state.includeSpecialInShopping,
    joaoMode: state.controls.joaoMode,
    pantryText: state.controls.pantryText,
    customItems: state.customShoppingItems
  });
}

function updateShoppingBadge() {
  const badge = document.getElementById('nav-shopping-badge');
  if (!badge) return;
  const items = getShoppingItems();
  const pendingCount = items.filter((it) => !state.shoppingChecked[it.key]).length;
  if (pendingCount > 0) {
    badge.textContent = String(pendingCount);
    badge.classList.remove('hidden');
  } else {
    badge.classList.add('hidden');
  }
}

function applyTheme(theme) {
  currentTheme = theme === 'militar' ? 'militar' : 'claro';
  saveTheme(currentTheme);

  if (currentTheme === 'militar') {
    document.documentElement.setAttribute('data-theme', 'militar');
  } else {
    document.documentElement.removeAttribute('data-theme');
  }

  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute('content', currentTheme === 'militar' ? '#1E241C' : '#FAF7F2');
  }

  updateHeaderBadges();
  if (state.activeTab === 'config') {
    renderActiveTab();
  }
}

function updateHeaderBadges() {
  const container = document.getElementById('header-badges');
  if (!container) return;
  const hasKey = Boolean(apiConfig.apiKey && apiConfig.apiKey.trim());
  const parts = [];

  if (state.isExampleMenu) {
    parts.push('<span class="pill pill-warn">Cardápio Exemplo</span>');
  } else {
    parts.push('<span class="pill pill-ana">IA • Semana Ativa</span>');
  }

  if (!hasKey) {
    parts.push(
      '<button type="button" class="pill" data-action="go-config" title="Configurar Gemini API Key">🔑 Sem API Key</button>'
    );
  }

  parts.push(
    `<button type="button" class="pill theme-toggle-pill ${currentTheme === 'militar' ? 'is-militar' : ''}" data-action="toggle-theme" title="Alternar tema: Claro (Ana) / Escuro Verde Militar (João)">${currentTheme === 'militar' ? '🌿 João' : '☀️ Ana'}</button>`
  );

  container.innerHTML = parts.join('');
}

// === Ações da Semana ===
async function handleGenerateWeek() {
  if (ui.isGeneratingWeek) return;
  if (!apiConfig.apiKey.trim()) {
    showToast('Cole sua Gemini API Key gratuita na aba Config para gerar novos cardápios.', 'error');
    switchTab('config');
    return;
  }

  const anaCount = Math.max(0, Math.min(30, Number(state.controls.anaCount) || 0));
  const joaoMode = state.controls.joaoMode;
  const joaoCount = Math.max(0, Math.min(30, Number(getCurrentJoaoCount()) || 0));

  if (anaCount === 0 && joaoCount === 0) {
    showToast('Defina pelo menos 1 marmita para a Ana ou para o João antes de gerar.', 'error');
    return;
  }

  const lockedRecipes = (state.menu?.receitas || []).filter((r) => {
    if (!state.lockedIds.includes(r.id)) return false;
    if (r.pessoa === 'Ana' && anaCount === 0) return false;
    if (r.pessoa === 'João' && joaoCount === 0) return false;
    return true;
  });

  const lockedAnaTotal = lockedRecipes
    .filter((r) => r.pessoa === 'Ana')
    .reduce((sum, r) => sum + (Number(r.rendeMarmitas) || 0), 0);
  const lockedJoaoTotal = lockedRecipes
    .filter((r) => r.pessoa === 'João')
    .reduce((sum, r) => sum + (Number(r.rendeMarmitas) || 0), 0);

  if (lockedAnaTotal > anaCount) {
    showToast(
      `As receitas travadas da Ana já somam ${lockedAnaTotal} marmitas (maior que ${anaCount}). Destrave uma receita ou aumente a quantidade.`,
      'error'
    );
    return;
  }
  if (lockedJoaoTotal > joaoCount) {
    showToast(
      `As receitas travadas do João já somam ${lockedJoaoTotal} marmitas (maior que ${joaoCount}). Destrave uma receita ou aumente a quantidade.`,
      'error'
    );
    return;
  }

  ui.isGeneratingWeek = true;
  renderActiveTab();

  try {
    const previousNames = (state.menu?.receitas || []).map((r) => r.nome);
    const history = loadRecipeHistory();
    const generated = await generateWeeklyMenu({
      apiKey: apiConfig.apiKey,
      model: apiConfig.model,
      anaCount,
      joaoMode,
      joaoCount,
      pantryText: state.controls.pantryText,
      weeklyBudget: state.controls.weeklyBudget,
      lockedRecipes,
      previousNames,
      anaHistory: history.ana,
      joaoHistory: history.joao
    });

    const newIds = new Set(generated.receitas.map((r) => r.id));
    state.menu = generated;
    state.isExampleMenu = false;
    state.lockedIds = state.lockedIds.filter((id) => newIds.has(id));
    state.shoppingChecked = {};
    state.batchChecked = { mise: {}, blocks: {} };
    if (state.marketConfig) {
      state.marketConfig.recommendation = null;
    }
    ui.expandedRecipeIds.clear();

    appendRecipeHistory(
      generated.receitas.filter((r) => !state.lockedIds.includes(r.id))
    );

    commitState();
    showToast('Cardápio semanal e roteiro de Batch Cooking gerados com sucesso!', 'success');
  } catch (err) {
    showToast(err.message || 'Erro ao gerar cardápio.', 'error');
  } finally {
    ui.isGeneratingWeek = false;
    renderActiveTab();
  }
}

async function handleRegenerateSingle(recipeId) {
  if (ui.regeneratingRecipeId || ui.isGeneratingWeek) return;
  if (!apiConfig.apiKey.trim()) {
    showToast('Configure sua Gemini API Key na aba Config para trocar receitas individuais.', 'error');
    switchTab('config');
    return;
  }

  const target = (state.menu?.receitas || []).find((r) => r.id === recipeId);
  if (!target) return;

  ui.regeneratingRecipeId = recipeId;
  renderActiveTab();

  try {
    const history = loadRecipeHistory();
    const personHistory = target.pessoa === 'Ana' ? history.ana : history.joao;
    const res = await regenerateSingleRecipe({
      apiKey: apiConfig.apiKey,
      model: apiConfig.model,
      targetRecipe: target,
      allRecipes: state.menu.receitas,
      joaoMode: state.controls.joaoMode,
      pantryText: state.controls.pantryText,
      weeklyBudget: state.controls.weeklyBudget,
      personHistory
    });

    state.menu.receitas = state.menu.receitas.map((r) =>
      r.id === recipeId ? res.receita : r
    );
    state.menu.desperdicioZeroResumo = res.desperdicioZeroResumo;
    state.menu.ingredientesCompartilhados = res.ingredientesCompartilhados;
    state.menu.batchCooking = res.batchCooking;
    state.isExampleMenu = false;
    state.lockedIds = state.lockedIds.filter((id) => id !== recipeId);
    state.batchChecked = { mise: {}, blocks: {} };
    if (state.marketConfig) {
      state.marketConfig.recommendation = null;
    }

    appendRecipeHistory([res.receita]);

    commitState();
    showToast(`Receita "${res.receita.nome}" atualizada junto com o Batch Cooking!`, 'success');
  } catch (err) {
    showToast(err.message || 'Erro ao regenerar receita.', 'error');
  } finally {
    ui.regeneratingRecipeId = null;
    renderActiveTab();
  }
}

async function handleGenerateSpecial() {
  if (ui.isGeneratingSpecial) return;
  if (state.controls.joaoMode !== 'casa') return;

  const themeKeys = Object.keys(WEEKEND_THEMES);
  const chosenThemeId =
    state.specialTheme === 'surpresa'
      ? themeKeys[Math.floor(Math.random() * themeKeys.length)]
      : state.specialTheme;

  // Fallback instantâneo quando ainda não há API Key
  if (!apiConfig.apiKey.trim()) {
    const currentTheme = state.specialRecipe?.temaId;
    let fallbackTheme = chosenThemeId;
    if (state.specialTheme === 'surpresa' && fallbackTheme === currentTheme) {
      const others = themeKeys.filter((k) => k !== currentTheme);
      fallbackTheme = others[Math.floor(Math.random() * others.length)];
    }
    state.specialRecipe = structuredClone(DEFAULT_SPECIAL_BY_THEME[fallbackTheme]);
    state.isExampleSpecial = true;
    ui.expandedSpecial = true;
    commitState();
    showToast(
      `Ideia exemplo carregada (${WEEKEND_THEMES[fallbackTheme].label}). Adicione sua API Key em Config para ideias inéditas da IA!`,
      'info'
    );
    return;
  }

  ui.isGeneratingSpecial = true;
  renderActiveTab();

  try {
    const currentWeekIngredients = (state.menu?.receitas || [])
      .flatMap((r) => (r.ingredientes || []).map((i) => i.nome))
      .filter((v, idx, arr) => arr.indexOf(v) === idx);

    const forcedUniverse =
      chosenThemeId === 'stardew'
        ? pickRandomPopUniverse(state.specialRecipe?.inspiracao)
        : '';

    const special = await generateSpecialWeekendRecipe({
      apiKey: apiConfig.apiKey,
      model: apiConfig.model,
      themeId: chosenThemeId,
      forcedUniverse,
      pantryText: state.controls.pantryText,
      previousSpecialName: state.specialRecipe?.nome,
      currentWeekIngredients
    });

    state.specialRecipe = special;
    state.isExampleSpecial = false;
    ui.expandedSpecial = true;
    commitState();
    showToast(`Ideia especial sorteada: ${special.nome}!`, 'success');
  } catch (err) {
    showToast(err.message || 'Erro ao sortear ideia especial.', 'error');
  } finally {
    ui.isGeneratingSpecial = false;
    renderActiveTab();
  }
}

async function handleSearchMarkets(useGps = false) {
  if (ui.isSearchingMarkets) return;
  ui.isSearchingMarkets = true;
  renderActiveTab();

  try {
    const coords = useGps
      ? await getDeviceLocation()
      : await geocodeAddressOSM(state.marketConfig.addressQuery);
    const found = await fetchNearbySupermarketsOSM(coords.lat, coords.lon);

    state.marketConfig.userCoords = coords;
    if (found.length === 0) {
      showToast('Nenhum supermercado encontrado nesse raio no OpenStreetMap. Você pode adicionar manualmente abaixo.', 'info');
    } else {
      state.marketConfig.markets = found;
      state.marketConfig.recommendation = null;
      showToast(`${found.length} mercado(s) encontrado(s) próximos!`, 'success');
    }
    commitState();
  } catch (err) {
    showToast(err.message || 'Erro ao buscar mercados próximos.', 'error');
  } finally {
    ui.isSearchingMarkets = false;
    renderActiveTab();
  }
}

async function handleChooseBestMarket() {
  if (ui.isChoosingMarket) return;
  const mc = state.marketConfig;
  const items = getShoppingItems();
  const pending = items.filter((it) => !state.shoppingChecked[it.key]);
  const targetItems = pending.length > 0 ? pending : items;

  if (targetItems.length === 0) {
    showToast('Sua lista de compras está vazia.', 'info');
    return;
  }

  const marketsWithFuel = computeMarketsWithFuel(mc.markets, mc.transport, mc.fuelPrice);
  if (marketsWithFuel.length === 0) {
    showToast('Busque mercados pelo endereço/localização ou adicione ao menos 1 mercado próximo primeiro.', 'error');
    return;
  }

  const { totalPendingBRL, totalAllBRL } = calculateShoppingTotals(items, state.shoppingChecked);
  const cartTotalBRL = pending.length > 0 ? totalPendingBRL : totalAllBRL;

  if (!apiConfig.apiKey.trim()) {
    mc.recommendation = chooseBestMarketOffline({
      cartTotalBRL,
      weeklyBudget: state.controls.weeklyBudget,
      transport: mc.transport,
      marketsWithFuel,
      promotionsText: mc.promotionsText
    });
    commitState();
    showToast('Melhor mercado estimado no modo offline! Adicione sua API Key para análise completa da IA.', 'info');
    return;
  }

  ui.isChoosingMarket = true;
  renderActiveTab();

  try {
    const rec = await chooseBestMarket({
      apiKey: apiConfig.apiKey,
      model: apiConfig.model,
      items: targetItems,
      cartTotalBRL,
      weeklyBudget: state.controls.weeklyBudget,
      transport: mc.transport,
      fuelPrice: mc.fuelPrice,
      marketsWithFuel,
      promotionsText: mc.promotionsText
    });

    mc.recommendation = { ...rec, isOfflineEstimate: false };
    commitState();
    showToast(`Melhor mercado escolhido: ${rec.melhorMercado}!`, 'success');
  } catch (err) {
    showToast(err.message || 'Erro ao analisar melhor mercado.', 'error');
  } finally {
    ui.isChoosingMarket = false;
    renderActiveTab();
  }
}

// === Renderizadores de Abas ===
function renderSemanaTab() {
  const { anaCount, joaoMode, pantryText } = state.controls;
  const joaoCount = getCurrentJoaoCount();
  const receitas = state.menu?.receitas || [];
  const anaRecipes = receitas.filter((r) => r.pessoa === 'Ana');
  const joaoRecipes = receitas.filter((r) => r.pessoa === 'João');
  const anaSum = anaRecipes.reduce((s, r) => s + (Number(r.rendeMarmitas) || 0), 0);
  const joaoSum = joaoRecipes.reduce((s, r) => s + (Number(r.rendeMarmitas) || 0), 0);

  const renderRecipeCard = (recipe) => {
    const isAna = recipe.pessoa === 'Ana';
    const isLocked = state.lockedIds.includes(recipe.id);
    const isExpanded = ui.expandedRecipeIds.has(recipe.id);
    const isRegenerating = ui.regeneratingRecipeId === recipe.id;

    return `
      <article class="card recipe-card ${isAna ? 'is-ana' : 'is-joao'} ${isLocked ? 'is-locked' : ''}">
        <div class="recipe-meta">
          <span class="pill ${isAna ? 'pill-ana' : 'pill-joao'}">${isAna ? '🥗 Ana • Leve' : '🍲 João • Sustância'} • ${recipe.rendeMarmitas} marmita${recipe.rendeMarmitas > 1 ? 's' : ''}</span>
          <span class="pill">⏱️ ${recipe.tempoMinutos} min</span>
          ${recipe.congelaBem ? '<span class="pill pill-teal">❄️ Congela bem</span>' : '<span class="pill">🧊 Geladeira</span>'}
          ${isLocked ? '<span class="pill pill-warn">🔒 Travada</span>' : ''}
        </div>

        <div>
          <h3 class="recipe-title">${escapeHtml(recipe.nome)}</h3>
          <p class="recipe-subtitle">${escapeHtml(recipe.subtitulo)}</p>
        </div>

        <div class="info-box">
          <strong>${getEquipmentIcon(recipe.equipamento)} Equipamento:</strong> ${escapeHtml(recipe.equipamento)}<br />
          <strong>♨️ Reaquecer:</strong> ${escapeHtml(recipe.dicaAquecimento)}
        </div>

        <div class="recipe-actions">
          <button
            type="button"
            class="btn btn-sm ${isLocked ? 'btn-locked' : 'btn-ghost'}"
            data-action="toggle-lock"
            data-id="${escapeHtml(recipe.id)}"
          >
            ${isLocked ? '🔒 Travada' : '🔓 Travar'}
          </button>

          <button
            type="button"
            class="btn btn-sm btn-ghost"
            data-action="regen-recipe"
            data-id="${escapeHtml(recipe.id)}"
            ${isRegenerating || ui.isGeneratingWeek ? 'disabled' : ''}
          >
            ${isRegenerating ? '<span class="spinner"></span> Trocando...' : '🔄 Regenerar só esta'}
          </button>

          <button
            type="button"
            class="btn btn-sm btn-ghost"
            data-action="toggle-recipe-details"
            data-id="${escapeHtml(recipe.id)}"
          >
            ${isExpanded ? '▲ Ocultar receita' : `▼ Ver receita (${(recipe.ingredientes || []).length} itens)`}
          </button>
        </div>

        ${
          isExpanded
            ? `
          <div class="recipe-details">
            <div>
              <h4>Ingredientes (total para ${recipe.rendeMarmitas} marmita${recipe.rendeMarmitas > 1 ? 's' : ''})</h4>
              <ul class="ing-list">
                ${(recipe.ingredientes || [])
                  .map(
                    (ing) =>
                      `<li><strong>${escapeHtml(ing.quantidade)} ${escapeHtml(ing.unidade)}</strong> de ${escapeHtml(ing.nome)} <span class="control-hint">(${escapeHtml(ing.corredor)})</span></li>`
                  )
                  .join('')}
              </ul>
            </div>
            <div>
              <h4>Modo de preparo</h4>
              <ol class="step-list">
                ${(recipe.passos || []).map((step) => `<li>${escapeHtml(step)}</li>`).join('')}
              </ol>
            </div>
          </div>
        `
            : ''
        }
      </article>
    `;
  };

  const renderWeekendSpecial = () => {
    if (joaoMode !== 'casa') {
      return `
        <section class="card-soft">
          <div class="inline-flex-wrap" style="justify-content: space-between;">
            <div>
              <strong>✨ Modo Fim de Semana Especial</strong>
              <p class="control-hint" style="margin: 4px 0 0;">
                Disponível automaticamente quando o João estiver no modo <strong>Em casa</strong> (em modo Viagem os ingredientes ficam fora da lista).
              </p>
            </div>
            <span class="pill">Em pausa (Viagem)</span>
          </div>
        </section>
      `;
    }

    const sp = state.specialRecipe;
    const themes = [
      { id: 'surpresa', label: '🎲 Surpresa' },
      { id: 'stardew', label: '🎮🍿 Cultura Pop' },
      { id: 'romantico', label: '🕯️ Romântico' },
      { id: 'comfort', label: '🍔 Comfort Food' }
    ];

    return `
      <section class="card special-card">
        <div class="inline-flex-wrap" style="justify-content: space-between;">
          <div>
            <span class="pill pill-special">✨ Destaque de Fim de Semana</span>
            <h2 style="margin: 8px 0 2px; font-size: 1.08rem;">Receita Especial para Curtir Juntos</h2>
            <p class="control-hint" style="margin: 0;">Foge da rotina mantendo as regras da Ana, do João e nossos equipamentos reais.</p>
          </div>
          ${state.isExampleSpecial ? '<span class="pill">Exemplo offline</span>' : '<span class="pill pill-special">IA</span>'}
        </div>

        <div class="field-group">
          <span class="field-label">Escolha o clima (Vibe):</span>
          <div class="theme-pills">
            ${themes
              .map(
                (t) => `
              <button
                type="button"
                class="theme-pill ${state.specialTheme === t.id ? 'active' : ''}"
                data-action="select-special-theme"
                data-theme="${t.id}"
              >${t.label}</button>
            `
              )
              .join('')}
          </div>
        </div>

        <button
          type="button"
          class="btn btn-special btn-full"
          data-action="generate-special"
          ${ui.isGeneratingSpecial ? 'disabled' : ''}
        >
          ${ui.isGeneratingSpecial ? '<span class="spinner"></span> Sorteando ideia especial...' : '🎲 Sortear Ideia Especial'}
        </button>

        ${
          sp
            ? `
          <div class="special-inner">
            <div class="recipe-meta">
              <span class="pill pill-special">${escapeHtml(sp.temaLabel)}</span>
              ${sp.inspiracao ? `<span class="pill pill-inspire">✨ Inspirado em: ${escapeHtml(sp.inspiracao)}</span>` : ''}
              <span class="pill">⏱️ ${sp.tempoMinutos} min</span>
              <span class="pill">${getEquipmentIcon(sp.equipamento)} ${escapeHtml(sp.equipamento)}</span>
            </div>

            <div>
              <h3 class="recipe-title">${escapeHtml(sp.nome)}</h3>
              <p class="recipe-subtitle">${escapeHtml(sp.subtitulo)}</p>
            </div>

            <div class="info-box">
              <strong>💚 Adaptação Ana &amp; João:</strong> ${escapeHtml(sp.adaptacaoAnaJoao)}<br />
              <strong>🛋️ Dica do casal:</strong> ${escapeHtml(sp.dicaCasal)}
            </div>

            <label class="toggle-row" for="toggle-special-shopping">
              <div>
                <div style="font-weight: 600; font-size: 0.9rem;">Incluir na Lista de Compras da Semana</div>
                <div class="control-hint">
                  ${state.includeSpecialInShopping ? 'Ativado — ingredientes somados automaticamente nos corredores.' : 'Desativado — só olhando a ideia sem alterar seu orçamento.'}
                </div>
              </div>
              <span class="switch">
                <input
                  id="toggle-special-shopping"
                  type="checkbox"
                  data-action="toggle-special-shopping"
                  ${state.includeSpecialInShopping ? 'checked' : ''}
                />
                <span class="switch-slider"></span>
              </span>
            </label>

            <div>
              <button
                type="button"
                class="btn btn-sm btn-ghost"
                data-action="toggle-special-details"
              >
                ${ui.expandedSpecial ? '▲ Ocultar ingredientes e preparo' : `▼ Ver ingredientes (${(sp.ingredientes || []).length}) e preparo`}
              </button>
            </div>

            ${
              ui.expandedSpecial
                ? `
              <div class="recipe-details">
                <div>
                  <h4>Ingredientes (2 pessoas)</h4>
                  <ul class="ing-list">
                    ${(sp.ingredientes || [])
                      .map(
                        (ing) =>
                          `<li><strong>${escapeHtml(ing.quantidade)} ${escapeHtml(ing.unidade)}</strong> de ${escapeHtml(ing.nome)} <span class="control-hint">(${escapeHtml(ing.corredor)})</span></li>`
                      )
                      .join('')}
                  </ul>
                </div>
                <div>
                  <h4>Modo de preparo</h4>
                  <ol class="step-list">
                    ${(sp.passos || []).map((step) => `<li>${escapeHtml(step)}</li>`).join('')}
                  </ol>
                </div>
              </div>
            `
                : ''
            }
          </div>
        `
            : ''
        }
      </section>
    `;
  };

  return `
    <section class="card">
      <div class="controls-grid">
        <div style="display: flex; flex-direction: column; gap: 10px;">
          <div class="control-box">
            <div class="control-row">
              <div>
                <div class="control-label" style="color: var(--ana);">Marmitas da Ana</div>
                <div class="control-hint">${anaCount === 0 ? '0 marmitas (sem receitas da Ana)' : 'Leves • baixo carbo • trabalho'}</div>
              </div>
              <div class="stepper">
                <button type="button" data-action="ana-dec" aria-label="Diminuir marmitas da Ana">−</button>
                <input
                  id="ana-count-input"
                  type="number"
                  min="0"
                  max="30"
                  step="1"
                  inputmode="numeric"
                  class="stepper-input"
                  value="${anaCount}"
                  aria-label="Quantidade de marmitas da Ana"
                />
                <button type="button" data-action="ana-inc" aria-label="Aumentar marmitas da Ana">+</button>
              </div>
            </div>
            <div class="quick-chips-row">
              <button type="button" class="quick-chip-btn ${anaCount === 0 ? 'is-active' : ''}" data-action="ana-zero">Zerar</button>
              <button type="button" class="quick-chip-btn ${anaCount > 0 && joaoCount === 0 ? 'is-active' : ''}" data-action="only-ana">🥗 Só Ana</button>
            </div>
          </div>

          <div class="control-box">
            <div class="control-row">
              <div>
                <div class="control-label" style="color: var(--joao);">Modo do João</div>
                <div class="control-hint">${
                  joaoCount === 0
                    ? '0 marmitas (sem receitas do João)'
                    : joaoMode === 'viagem'
                    ? `${joaoCount} marmita${joaoCount === 1 ? '' : 's'} • 100% freezer`
                    : `${joaoCount} marmita${joaoCount === 1 ? '' : 's'} • semanal molhadinha`
                }</div>
              </div>
              <div class="stepper">
                <button type="button" data-action="joao-dec" aria-label="Diminuir marmitas do João">−</button>
                <input
                  id="joao-count-input"
                  type="number"
                  min="0"
                  max="30"
                  step="1"
                  inputmode="numeric"
                  class="stepper-input"
                  value="${joaoCount}"
                  aria-label="Quantidade de marmitas do João"
                />
                <button type="button" data-action="joao-inc" aria-label="Aumentar marmitas do João">+</button>
              </div>
            </div>
            <div class="segmented" role="group" aria-label="Modo do João">
              <button type="button" class="${joaoMode === 'casa' ? 'active' : ''}" data-action="joao-mode" data-mode="casa">
                🏠 Em casa
              </button>
              <button type="button" class="${joaoMode === 'viagem' ? 'active' : ''}" data-action="joao-mode" data-mode="viagem">
                🚆 Viagem (freezer)
              </button>
            </div>
            <div class="quick-chips-row">
              <button type="button" class="quick-chip-btn ${joaoCount === 0 ? 'is-active-joao' : ''}" data-action="joao-zero">Zerar</button>
              <button type="button" class="quick-chip-btn ${joaoCount > 0 && anaCount === 0 ? 'is-active-joao' : ''}" data-action="only-joao">🍲 Só João</button>
            </div>
          </div>
        </div>

        <div class="control-box" style="justify-content: space-between; gap: 12px;">
          <div class="field-group">
            <label class="field-label" for="pantry-input">O que já tenho em casa? (opcional)</label>
            <textarea
              id="pantry-input"
              class="textarea"
              placeholder="Ex: metade de um repolho, 4 ovos, sobra de feijão preto cozido, 1 abobrinha..."
            >${escapeHtml(pantryText)}</textarea>
            <span class="control-hint">A IA prioriza estes ingredientes para zerar compras e desperdício.</span>
          </div>

          <div class="field-group">
            <label class="field-label" for="budget-input">💰 Orçamento máximo da semana (R$) (opcional)</label>
            <input
              id="budget-input"
              type="number"
              min="10"
              step="5"
              inputmode="decimal"
              class="input"
              placeholder="Ex: 120 (em branco = sem limite)"
              value="${escapeHtml(state.controls.weeklyBudget || '')}"
            />
            <span class="control-hint">A IA adapta receitas e ingredientes para caber dentro desse teto.</span>
          </div>

          <button
            type="button"
            class="btn btn-primary btn-full"
            data-action="generate-week"
            ${ui.isGeneratingWeek ? 'disabled' : ''}
          >
            ${
              ui.isGeneratingWeek
                ? '<span class="spinner"></span> Montando cardápio + Batch Cooking...'
                : '✨ Gerar Cardápio da Semana com IA'
            }
          </button>
        </div>
      </div>
    </section>

    <section class="card waste-card">
      <div class="inline-flex-wrap" style="justify-content: space-between;">
        <strong style="color: var(--ana);">♻️ Economia &amp; Zero Desperdício — ${escapeHtml(state.menu?.tituloSemana || 'Semana Atual')}</strong>
        <span class="pill">Total: ${anaSum + joaoSum} marmitas</span>
      </div>
      <p style="margin: 8px 0 0; font-size: 0.9rem; color: var(--text-soft);">
        ${escapeHtml(state.menu?.desperdicioZeroResumo || '')}
      </p>
      ${
        state.menu?.ingredientesCompartilhados?.length
          ? `
        <div class="chip-list">
          ${state.menu.ingredientesCompartilhados.map((item) => `<span class="chip">🔗 ${escapeHtml(item)}</span>`).join('')}
        </div>
      `
          : ''
      }
    </section>

    ${renderWeekendSpecial()}

    ${
      anaCount > 0 && anaRecipes.length > 0
        ? `
      <div class="section-heading">
        <h2><span>🥗</span> Ana • Leve</h2>
        <span class="pill pill-ana">${anaSum} marmita${anaSum === 1 ? '' : 's'}</span>
      </div>
      <div class="recipes-grid">
        ${anaRecipes.map(renderRecipeCard).join('')}
      </div>
    `
        : anaCount === 0
        ? '<div class="muted-box">🥗 Ana definida com <strong>0 marmitas</strong> (sem receitas nem compras para ela).</div>'
        : ''
    }

    ${
      joaoCount > 0 && joaoRecipes.length > 0
        ? `
      <div class="section-heading">
        <h2><span>🍲</span> João • Sustância</h2>
        <span class="pill pill-joao">${joaoSum} marmita${joaoSum === 1 ? '' : 's'}</span>
      </div>
      <div class="recipes-grid">
        ${joaoRecipes.map(renderRecipeCard).join('')}
      </div>
    `
        : joaoCount === 0
        ? '<div class="muted-box">🍲 João definido com <strong>0 marmitas</strong> (sem receitas nem compras para ele).</div>'
        : ''
    }
  `;
}

function renderComprasTab() {
  const items = getShoppingItems();
  const pending = items.filter((it) => !state.shoppingChecked[it.key]);
  const done = items.filter((it) => state.shoppingChecked[it.key]);
  const groups = groupByCorridor(pending);
  const { totalAllBRL, totalPendingBRL } = calculateShoppingTotals(items, state.shoppingChecked);

  const weeklyBudget = Number(state.controls.weeklyBudget);
  const hasBudget = Number.isFinite(weeklyBudget) && weeklyBudget > 0;
  const overBudget = hasBudget && totalAllBRL > weeklyBudget;

  const mc = state.marketConfig;
  const marketsWithFuel = computeMarketsWithFuel(mc.markets, mc.transport, mc.fuelPrice);
  const rec = mc.recommendation;

  const corridorIcons = {
    'Hortifrúti': '🥬',
    'Proteínas/Frios': '🍗',
    'Despensa/Grãos': '🌾',
    'Laticínios': '🧀',
    'Temperos/Outros': '🧂'
  };

  const specialIncluded =
    state.controls.joaoMode === 'casa' &&
    state.includeSpecialInShopping &&
    state.specialRecipe;

  return `
    ${
      rec
        ? `
      <section class="card market-winner-card">
        <div class="inline-flex-wrap" style="justify-content: space-between;">
          <span class="pill pill-ana">🏆 Melhor Escolha da Semana</span>
          <div class="inline-flex-wrap">
            ${rec.isOfflineEstimate ? '<span class="pill">Estimativa offline</span>' : '<span class="pill pill-teal">IA • Carrinho completo</span>'}
            <button type="button" class="btn btn-sm btn-ghost" data-action="clear-market-rec" aria-label="Fechar recomendação">✕</button>
          </div>
        </div>
        <h2 style="margin: 8px 0 4px; font-size: 1.15rem;">${escapeHtml(rec.fraseDestaque)}</h2>
        <p style="margin: 0 0 10px; font-size: 0.9rem; color: var(--text-soft);">${escapeHtml(rec.justificativa)}</p>
        <div class="recipe-meta">
          <span class="pill">🛒 Carrinho: ~${formatBRL(rec.totalCarrinhoEstimadoMercadoBRL)}</span>
          <span class="pill pill-teal">${mc.transport === 'carro' ? `⛽ Gasolina: ${formatBRL(rec.custoGasolinaBRL)}` : '🚶‍♀️ A pé: R$ 0,00'}</span>
          <span class="pill pill-joao">💰 Total estimado: ${formatBRL(rec.totalGeralBRL)}</span>
          ${
            hasBudget
              ? `<span class="pill ${rec.totalGeralBRL <= weeklyBudget ? 'pill-ana' : 'pill-warn'}">${rec.totalGeralBRL <= weeklyBudget ? '✅ Cabe no teto' : '⚠️ Acima do teto'}</span>`
              : ''
          }
        </div>
      </section>
    `
        : ''
    }

    <section class="card">
      <div class="inline-flex-wrap" style="justify-content: space-between; margin-bottom: 10px;">
        <div>
          <h2 style="margin: 0; font-size: 1.1rem;">🛒 Lista de Compras Inteligente</h2>
          <p class="control-hint" style="margin: 2px 0 0;">
            ${pending.length} faltando • ${done.length} no carrinho
            ${specialIncluded ? ` • inclui Especial (${escapeHtml(state.specialRecipe.nome)})` : ''}
          </p>
        </div>
        <div class="inline-flex-wrap">
          ${
            done.length > 0
              ? '<button type="button" class="btn btn-sm btn-ghost" data-action="uncheck-all-shopping">Desmarcar tudo</button>'
              : ''
          }
          <button type="button" class="btn btn-sm btn-primary" data-action="copy-whatsapp">
            📋 Copiar Lista (WhatsApp)
          </button>
        </div>
      </div>

      <div class="budget-summary-box ${overBudget ? 'is-over' : ''}">
        <div class="inline-flex-wrap" style="justify-content: space-between;">
          <div>
            <strong style="font-size: 0.94rem;">💵 Estimativa da Lista: ~${formatBRL(totalAllBRL)}</strong>
            ${done.length > 0 ? `<span class="control-hint"> (faltam ~${formatBRL(totalPendingBRL)})</span>` : ''}
          </div>
          ${
            hasBudget
              ? `<span class="pill ${overBudget ? 'pill-warn' : 'pill-ana'}">${
                  overBudget
                    ? `⚠️ Passou ${formatBRL(totalAllBRL - weeklyBudget)} do teto (${formatBRL(weeklyBudget)})`
                    : `✅ Dentro do teto de ${formatBRL(weeklyBudget)}`
                }</span>`
              : '<span class="pill">Sem teto definido</span>'
          }
        </div>
        ${
          overBudget
            ? '<p class="control-hint" style="margin: 6px 0 0; color: var(--danger);">Dica: gere um novo cardápio na aba Semana ou remova a receita especial do carrinho para voltar ao teto.</p>'
            : ''
        }
      </div>

      <form class="custom-add-form" data-action="add-custom-item" style="margin-top: 12px;">
        <input
          type="text"
          class="input"
          name="nome"
          placeholder="Adicionar item avulso (ex: Café, Detergente...)"
          required
        />
        <input
          type="text"
          class="input"
          name="quantidadeTexto"
          placeholder="Qtd (ex: 500 g)"
        />
        <select class="select" name="corredor">
          ${CORREDORES.map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('')}
        </select>
        <button type="submit" class="btn btn-ghost">+ Adicionar</button>
      </form>
    </section>

    <section class="card market-panel">
      <div class="inline-flex-wrap" style="justify-content: space-between;">
        <div>
          <h3 style="margin: 0; font-size: 1.02rem;">🏪 Escolha de Mercado Único (Custo-Benefício)</h3>
          <p class="control-hint" style="margin: 2px 0 0;">Avalia o carrinho inteiro + combustível de ida e volta.</p>
        </div>
        <span class="pill pill-teal">${marketsWithFuel.length} mercado${marketsWithFuel.length === 1 ? '' : 's'}</span>
      </div>

      <div class="market-transport-grid">
        <div class="field-group">
          <span class="field-label">Como vamos ao mercado?</span>
          <div class="segmented" role="group" aria-label="Transporte para o mercado">
            <button type="button" class="${mc.transport === 'carro' ? 'active' : ''}" data-action="market-transport" data-transport="carro">
              🚗 Carro (10 km/l)
            </button>
            <button type="button" class="${mc.transport === 'ape' ? 'active' : ''}" data-action="market-transport" data-transport="ape">
              🚶‍♀️ A pé / Volta do trabalho
            </button>
          </div>
        </div>

        ${
          mc.transport === 'carro'
            ? `
          <div class="field-group">
            <label class="field-label" for="fuel-price-input">⛽ Preço da gasolina (R$/L)</label>
            <input
              id="fuel-price-input"
              type="number"
              min="1"
              step="0.05"
              inputmode="decimal"
              class="input"
              value="${escapeHtml(mc.fuelPrice || '6.10')}"
            />
          </div>
        `
            : `
          <div class="info-box" style="align-self: end;">
            🚶‍♀️ Deslocamento sem custo de combustível (R$ 0,00).
          </div>
        `
        }
      </div>

      <div class="field-group">
        <label class="field-label" for="market-address-input">📍 Buscar mercados próximos (OpenStreetMap)</label>
        <div class="market-search-row">
          <input
            id="market-address-input"
            type="text"
            class="input"
            placeholder="Ex: Centro, Londrina, PR ou seu bairro/CEP"
            value="${escapeHtml(mc.addressQuery || '')}"
          />
          <button type="button" class="btn btn-ghost btn-sm" data-action="search-markets-address" ${ui.isSearchingMarkets ? 'disabled' : ''}>
            ${ui.isSearchingMarkets ? '<span class="spinner"></span> Buscando...' : '🔍 Buscar'}
          </button>
          <button type="button" class="btn btn-ghost btn-sm" data-action="search-markets-gps" ${ui.isSearchingMarkets ? 'disabled' : ''}>
            📍 GPS
          </button>
        </div>
        ${mc.userCoords?.label ? `<span class="control-hint">Base: ${escapeHtml(mc.userCoords.label)}</span>` : ''}
      </div>

      ${
        marketsWithFuel.length > 0
          ? `
        <div class="markets-list">
          ${marketsWithFuel
            .map(
              (m, idx) => `
            <div class="market-item-row">
              <div class="market-item-main">
                <input
                  type="text"
                  class="input input-compact"
                  data-market-field="nome"
                  data-idx="${idx}"
                  value="${escapeHtml(m.nome)}"
                  aria-label="Nome do mercado"
                />
                <input
                  type="text"
                  class="input input-compact"
                  data-market-field="perfil"
                  data-idx="${idx}"
                  placeholder="Perfil (ex: Atacarejo, Bairro...)"
                  value="${escapeHtml(m.perfil || '')}"
                  aria-label="Perfil do mercado"
                />
              </div>
              <div class="market-item-side">
                <label class="km-input-wrap" title="Distância total ida e volta em km">
                  <input
                    type="number"
                    min="0"
                    step="0.2"
                    inputmode="decimal"
                    class="input input-compact"
                    data-market-field="distanciaIdaVoltaKm"
                    data-idx="${idx}"
                    value="${escapeHtml(m.distanciaIdaVoltaKm)}"
                  />
                  <span>km ida+volta</span>
                </label>
                <span class="pill ${mc.transport === 'carro' ? 'pill-joao' : 'pill-ana'}">
                  ${mc.transport === 'carro' ? `⛽ ${formatBRL(m.custoGasolinaBRL)}` : 'R$ 0,00'}
                </span>
                <button type="button" class="btn btn-sm btn-danger" data-action="delete-market" data-idx="${idx}" aria-label="Remover mercado">✕</button>
              </div>
            </div>
          `
            )
            .join('')}
        </div>
      `
          : `
        <div class="muted-box">
          Busque pelo seu endereço/GPS acima ou adicione manualmente os mercados perto de vocês abaixo.
        </div>
      `
      }

      <form class="market-add-form" data-action="add-manual-market">
        <input type="text" name="nome" class="input" placeholder="Adicionar mercado (ex: Atacadão, Muffato)" required />
        <input type="number" name="km" min="0" step="0.5" inputmode="decimal" class="input" placeholder="km ida+volta (ex: 6)" required />
        <input type="text" name="perfil" class="input" placeholder="Obs/perfil (opcional)" />
        <button type="submit" class="btn btn-ghost btn-sm">+ Mercado</button>
      </form>

      <div class="promo-collapse">
        <button type="button" class="btn btn-sm btn-ghost" data-action="toggle-promos">
          ${ui.promosOpen ? '▲ Ocultar promoções pontuais' : '🏷️ Promoções pontuais (opcional)'}
          ${mc.promotionsText && mc.promotionsText.trim() ? '<span class="pill pill-warn" style="margin-left: 4px;">Preenchido</span>' : ''}
        </button>
        ${
          ui.promosOpen
            ? `
          <div class="field-group" style="margin-top: 8px;">
            <textarea
              id="promotions-input"
              class="textarea"
              placeholder="Opcional: anote ofertas pontuais desta semana (ex: Frango R$ 14,90/kg no Atacadão; Creme de leite R$ 2,69 no Mercado X). Deixe em branco se não houver."
            >${escapeHtml(mc.promotionsText || '')}</textarea>
          </div>
        `
            : ''
        }
      </div>

      <button
        type="button"
        class="btn btn-primary btn-full"
        data-action="choose-best-market"
        ${ui.isChoosingMarket ? 'disabled' : ''}
      >
        ${ui.isChoosingMarket ? '<span class="spinner"></span> Analisando carrinho + gasolina...' : '🧠 Escolher Melhor Mercado (Custo-Benefício)'}
      </button>
    </section>

    ${
      pending.length === 0
        ? `
      <div class="card" style="text-align: center; padding: 28px 16px;">
        <div style="font-size: 2rem; margin-bottom: 6px;">🎉</div>
        <strong>Tudo no carrinho!</strong>
        <p class="control-hint" style="margin: 4px 0 0;">Todos os itens da semana foram riscados.</p>
      </div>
    `
        : `<div class="corridors-grid">${groups
            .map(
              ([corridor, list]) => `
        <section class="card corridor-card">
          <div class="corridor-header">
            <h3 class="corridor-title">${corridorIcons[corridor] || '•'} ${escapeHtml(corridor)}</h3>
            <span class="pill">${list.length}</span>
          </div>
          ${list
            .map(
              (item) => `
            <div
              class="check-row"
              role="checkbox"
              aria-checked="false"
              tabindex="0"
              data-action="toggle-shopping"
              data-key="${escapeHtml(item.key)}"
            >
              <span class="big-checkbox" aria-hidden="true"></span>
              <div class="check-body">
                <div class="check-title">
                  <span>${escapeHtml(item.nome)}</span>
                  ${item.inPantryHint ? '<span class="pill pill-warn" style="padding: 2px 7px; font-size: 0.7rem;">Talvez tenha em casa</span>' : ''}
                  ${item.isCustom ? '<span class="pill" style="padding: 2px 7px; font-size: 0.7rem;">Avulso</span>' : ''}
                </div>
                <div class="check-meta">${escapeHtml(item.sources.join(' • '))}</div>
              </div>
              <div class="check-right-meta">
                <span class="check-qty">${escapeHtml(item.quantidadeTexto)}</span>
                <span class="check-cost">~${formatBRL(item.custoEstimadoBRL)}</span>
              </div>
              ${
                item.isCustom
                  ? `<button type="button" class="btn btn-sm btn-danger" data-action="delete-custom" data-id="${escapeHtml(item.customId)}" aria-label="Remover item">✕</button>`
                  : ''
              }
            </div>
          `
            )
            .join('')}
        </section>
      `
            )
            .join('')}</div>`
    }

    ${
      done.length > 0
        ? `
      <section class="card corridor-card">
        <div class="corridor-header">
          <h3 class="corridor-title">✅ Já tenho / No carrinho</h3>
          <span class="pill pill-ana">${done.length}</span>
        </div>
        ${done
          .map(
            (item) => `
          <div
            class="check-row is-checked"
            role="checkbox"
            aria-checked="true"
            tabindex="0"
            data-action="toggle-shopping"
            data-key="${escapeHtml(item.key)}"
          >
            <span class="big-checkbox checked" aria-hidden="true">✓</span>
            <div class="check-body">
              <div class="check-title">${escapeHtml(item.nome)}</div>
              <div class="check-meta">${escapeHtml(item.corredor)}</div>
            </div>
            <div class="check-right-meta">
              <span class="check-qty">${escapeHtml(item.quantidadeTexto)}</span>
              <span class="check-cost">~${formatBRL(item.custoEstimadoBRL)}</span>
            </div>
          </div>
        `
          )
          .join('')}
      </section>
    `
        : ''
    }
  `;
}

function renderBatchTab() {
  const batch = state.menu?.batchCooking || DEFAULT_MENU.batchCooking;
  const mise = batch.miseEnPlace || [];
  const blocos = batch.blocos || [];

  const totalTasks = mise.length + blocos.length;
  const doneMise = mise.filter((_, idx) => state.batchChecked.mise[idx]).length;
  const doneBlocks = blocos.filter((_, idx) => state.batchChecked.blocks[idx]).length;
  const pct = totalTasks > 0 ? Math.round(((doneMise + doneBlocks) / totalTasks) * 100) : 0;

  return `
    <section class="card">
      <div class="inline-flex-wrap" style="justify-content: space-between; margin-bottom: 10px;">
        <div>
          <h2 style="margin: 0; font-size: 1.1rem;">⏱️ Orquestrador de Batch Cooking</h2>
          <p class="control-hint" style="margin: 2px 0 0;">
            Tempo estimado: <strong>~${batch.tempoTotalMinutos || 60} min</strong> • Paralelismo &amp; louça mínima
          </p>
        </div>

        <button
          type="button"
          id="wake-lock-pill"
          class="wake-pill ${ui.wakeLockActive ? 'active' : ''}"
          data-action="toggle-wake-lock"
        >
          ${
            ui.wakeLockUnsupported
              ? '🌙 Wake Lock não suportado'
              : ui.wakeLockActive
              ? '🔆 Tela mantida ativa'
              : '🌙 Ativar tela sempre ligada'
          }
        </button>
      </div>

      <div class="info-box" style="margin-bottom: 12px;">
        <strong>🧽 Estratégia de Panelas:</strong> ${escapeHtml(batch.resumoPanelas || '')}
      </div>

      <div class="inline-flex-wrap" style="justify-content: space-between; margin-bottom: 6px; font-size: 0.84rem;">
        <span>Progresso na cozinha: <strong>${doneBlocks}/${blocos.length} blocos</strong> (${pct}%)</span>
        ${
          doneMise + doneBlocks > 0
            ? '<button type="button" class="link-btn" data-action="reset-batch">Reiniciar checklist</button>'
            : ''
        }
      </div>
      <div class="progress-track">
        <div class="progress-fill" style="width: ${pct}%;"></div>
      </div>
      <div class="motivation-banner">
        <span>${getBatchMotivation(pct)}</span>
      </div>
    </section>

    <section class="card">
      <div class="inline-flex-wrap" style="justify-content: space-between;">
        <h3 style="margin: 0; font-size: 0.98rem;">🔪 Mise en Place (Antes de ligar o fogo)</h3>
        <button type="button" class="btn btn-sm btn-ghost" data-action="toggle-mise">
          ${ui.miseOpen ? `▲ Recolher (${doneMise}/${mise.length})` : `▼ Abrir (${doneMise}/${mise.length})`}
        </button>
      </div>

      ${
        ui.miseOpen
          ? `
        <div style="display: flex; flex-direction: column; gap: 8px; margin-top: 12px;">
          ${mise
            .map((item, idx) => {
              const checked = Boolean(state.batchChecked.mise[idx]);
              return `
                <div
                  class="check-row ${checked ? 'is-checked' : ''}"
                  role="checkbox"
                  aria-checked="${checked}"
                  tabindex="0"
                  data-action="toggle-mise-item"
                  data-idx="${idx}"
                >
                  <span class="big-checkbox ${checked ? 'checked' : ''}" aria-hidden="true">${checked ? '✓' : ''}</span>
                  <div class="check-body">
                    <div class="check-title">${escapeHtml(item)}</div>
                  </div>
                </div>
              `;
            })
            .join('')}
        </div>
      `
          : ''
      }
    </section>

    <div class="section-heading">
      <h2>🔥 Linha do Tempo Otimizada</h2>
      <span class="pill pill-joao">${blocos.length} blocos</span>
    </div>

    <div class="timeline">
      ${blocos
        .map((b, idx) => {
          const isDone = Boolean(state.batchChecked.blocks[idx]);
          return `
            <article class="timeline-block ${isDone ? 'is-done' : ''}">
              <div class="timeline-head">
                <div style="display: flex; flex-direction: column; gap: 6px;">
                  <div class="recipe-meta">
                    <span class="pill pill-joao">${escapeHtml(b.minuto)}</span>
                    <span class="pill pill-teal">${getEquipmentIcon(b.equipamento)} ${escapeHtml(b.equipamento)}</span>
                  </div>
                  <h3 class="recipe-title">${escapeHtml(b.titulo)}</h3>
                </div>

                <button
                  type="button"
                  class="timeline-check-btn"
                  data-action="toggle-block-item"
                  data-idx="${idx}"
                  aria-pressed="${isDone}"
                >
                  <span class="big-checkbox ${isDone ? 'checked' : ''}" style="width:20px;height:20px;font-size:0.78rem;">${isDone ? '✓' : ''}</span>
                  <span>${isDone ? 'Feito' : 'Marcar'}</span>
                </button>
              </div>

              <div class="orch-grid">
                <div class="orch-box orch-main">
                  <span class="orch-label">🔥 Ação Principal (Fogo / Aparelho)</span>
                  ${escapeHtml(b.acaoPrincipal)}
                </div>
                <div class="orch-box orch-parallel">
                  <span class="orch-label">⚡ Ação Paralela (Enquanto espera)</span>
                  ${escapeHtml(b.acaoParalela)}
                </div>
              </div>

              <div class="orch-box orch-dishes">
                <span class="orch-label">🧽 Dica de Louça &amp; Marmita</span>
                ${escapeHtml(b.dicaLoucaMarmita)}
              </div>
            </article>
          `;
        })
        .join('')}
    </div>
  `;
}

function renderConfigTab() {
  const maskedValue = apiConfig.apiKey || '';

  return `
    <section class="card" style="display: flex; flex-direction: column; gap: 14px;">
      <div>
        <h2 style="margin: 0 0 4px; font-size: 1.1rem;">🔑 Chave da API do Google Gemini</h2>
        <p class="control-hint" style="margin: 0;">
          Salva <strong>apenas localmente</strong> no navegador deste aparelho (<code>localStorage</code>). Nunca é enviada para terceiros.
        </p>
      </div>

      <div class="info-box">
        <strong>Como gerar sua chave grátis em 1 minuto:</strong>
        <ol style="margin: 6px 0 0; padding-left: 18px; display: flex; flex-direction: column; gap: 4px;">
          <li>Acesse o <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener noreferrer" style="color: var(--ana); font-weight: 700;">Google AI Studio (aistudio.google.com/apikey)</a> e entre com sua conta Google.</li>
          <li>Clique em <strong>Create API Key</strong> (plano gratuito sem cartão de crédito).</li>
          <li>Copie a chave gerada (começa com <code>AQ.</code> ou <code>AIza...</code>) e cole abaixo.</li>
        </ol>
      </div>

      <div class="field-group">
        <label class="field-label" for="api-key-input">Gemini API Key</label>
        <div style="display: flex; gap: 8px;">
          <input
            id="api-key-input"
            type="${ui.showApiKey ? 'text' : 'password'}"
            class="input"
            placeholder="AQ.... ou AIza..."
            value="${escapeHtml(maskedValue)}"
            autocomplete="off"
          />
          <button type="button" class="btn btn-ghost" data-action="toggle-show-key">
            ${ui.showApiKey ? '🙈 Ocultar' : '👁️ Mostrar'}
          </button>
        </div>
      </div>

      <div class="field-group">
        <label class="field-label" for="api-model-select">Modelo Gemini</label>
        <select id="api-model-select" class="select">
          <option value="gemini-3.5-flash-lite" ${apiConfig.model === 'gemini-3.5-flash-lite' ? 'selected' : ''}>gemini-3.5-flash-lite (Recomendado • gratuito e atual)</option>
          <option value="gemini-2.5-flash-lite" ${apiConfig.model === 'gemini-2.5-flash-lite' ? 'selected' : ''}>gemini-2.5-flash-lite (Alternativo • contas antigas)</option>
          <option value="gemini-2.5-flash" ${apiConfig.model === 'gemini-2.5-flash' ? 'selected' : ''}>gemini-2.5-flash (Legado • contas antigas)</option>
        </select>
      </div>

      <div class="inline-flex-wrap">
        <button type="button" class="btn btn-primary" data-action="save-api">💾 Salvar Chave</button>
        <button type="button" class="btn btn-ghost" data-action="test-api" ${ui.testingApi ? 'disabled' : ''}>
          ${ui.testingApi ? '<span class="spinner"></span> Testando...' : '🔌 Testar Conexão'}
        </button>
      </div>

      ${
        ui.apiTestStatus
          ? `<div class="info-box" style="border-color: ${ui.apiTestStatus.ok ? 'var(--ana-border)' : 'var(--danger-border)'}; color: ${ui.apiTestStatus.ok ? 'var(--ana)' : 'var(--danger)'};">
              ${ui.apiTestStatus.ok ? '✅ ' : '⚠️ '}${escapeHtml(ui.apiTestStatus.message)}
            </div>`
          : ''
      }
    </section>

    <section class="card" style="display: flex; flex-direction: column; gap: 12px;">
      <div>
        <h2 style="margin: 0 0 4px; font-size: 1.05rem;">🎨 Tema do Aplicativo</h2>
        <p class="control-hint" style="margin: 0;">
          Escolha o visual que preferir neste aparelho (salvo localmente no navegador).
        </p>
      </div>

      <div class="theme-selector">
        <button
          type="button"
          class="theme-choice-btn ${currentTheme === 'claro' ? 'active' : ''}"
          data-action="set-theme"
          data-theme="claro"
        >
          <span style="font-size: 1.3rem;">☀️</span>
          <div>
            <div style="font-weight: 700; font-size: 0.92rem;">Tema Claro (Ana)</div>
            <div class="control-hint">Creme suave e acolhedor</div>
          </div>
        </button>

        <button
          type="button"
          class="theme-choice-btn ${currentTheme === 'militar' ? 'active' : ''}"
          data-action="set-theme"
          data-theme="militar"
        >
          <span style="font-size: 1.3rem;">🌿</span>
          <div>
            <div style="font-weight: 700; font-size: 0.92rem;">Verde Militar (João)</div>
            <div class="control-hint">Oliva escuro e texto creme</div>
          </div>
        </button>
      </div>
    </section>

    <section class="card" style="display: flex; flex-direction: column; gap: 12px;">
      <div>
        <h2 style="margin: 0 0 4px; font-size: 1.05rem;">📦 Backup do Cardápio (JSON)</h2>
        <p class="control-hint" style="margin: 0;">
          Exporte o cardápio da semana, lista de compras e marcações para compartilhar entre o celular e o computador (a API Key não vai no arquivo por segurança).
        </p>
      </div>

      <div class="inline-flex-wrap">
        <button type="button" class="btn btn-ghost" data-action="export-json">⬇️ Exportar JSON</button>
        <label class="btn btn-ghost" style="margin: 0;">
          ⬆️ Importar JSON
          <input type="file" accept="application/json,.json" data-action="import-json" class="hidden" />
        </label>
        <button type="button" class="btn btn-danger" data-action="restore-example">↺ Restaurar Cardápio Exemplo</button>
      </div>
    </section>

    <section class="card" style="display: flex; flex-direction: column; gap: 10px;">
      <h2 style="margin: 0; font-size: 1.05rem;">📱 Instalar como App no Celular (PWA)</h2>
      ${
        ui.deferredInstallPrompt
          ? '<button type="button" class="btn btn-primary" data-action="install-pwa">📲 Instalar App na Tela Inicial</button>'
          : ''
      }
      <div class="info-box">
        <strong>Android (Chrome):</strong> Toque no menu <strong>⋮</strong> &gt; <strong>Adicionar à tela inicial</strong> (ou <em>Instalar app</em>).<br />
        <strong>iPhone (Safari):</strong> Toque em <strong>Compartilhar</strong> &gt; <strong>Adicionar à Tela de Início</strong>.
      </div>
    </section>
  `;
}

function renderActiveTab() {
  const main = document.getElementById('main-content');
  if (!main) return;

  if (state.activeTab === 'semana') {
    main.innerHTML = renderSemanaTab();
  } else if (state.activeTab === 'compras') {
    main.innerHTML = renderComprasTab();
  } else if (state.activeTab === 'batch') {
    main.innerHTML = renderBatchTab();
  } else {
    main.innerHTML = renderConfigTab();
  }
}

// === Event Delegation ===
function setupEvents() {
  document.querySelectorAll('.nav-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      switchTab(btn.dataset.tab);
    });
  });

  document.addEventListener('click', async (ev) => {
    const target = ev.target.closest('[data-action]');
    if (!target) return;
    const action = target.dataset.action;

    if (action === 'go-config') {
      switchTab('config');
      return;
    }

    if (action === 'toggle-theme') {
      applyTheme(currentTheme === 'militar' ? 'claro' : 'militar');
      return;
    }

    if (action === 'set-theme') {
      applyTheme(target.dataset.theme);
      return;
    }

    // Controles da Semana
    if (action === 'ana-dec') {
      state.controls.anaCount = Math.max(0, (Number(state.controls.anaCount) || 0) - 1);
      commitState();
    } else if (action === 'ana-inc') {
      state.controls.anaCount = Math.min(30, (Number(state.controls.anaCount) || 0) + 1);
      commitState();
    } else if (action === 'ana-zero') {
      state.controls.anaCount = 0;
      commitState();
    } else if (action === 'only-ana') {
      if ((Number(state.controls.anaCount) || 0) === 0) {
        state.controls.anaCount = 5;
      }
      if (state.controls.joaoMode === 'viagem') {
        state.controls.joaoViagemCount = 0;
      } else {
        state.controls.joaoCasaCount = 0;
      }
      commitState();
    } else if (action === 'joao-mode') {
      const mode = target.dataset.mode;
      if (mode === 'casa' || mode === 'viagem') {
        state.controls.joaoMode = mode;
        commitState();
      }
    } else if (action === 'joao-dec') {
      if (state.controls.joaoMode === 'viagem') {
        state.controls.joaoViagemCount = Math.max(0, (Number(state.controls.joaoViagemCount) || 0) - 1);
      } else {
        state.controls.joaoCasaCount = Math.max(0, (Number(state.controls.joaoCasaCount) || 0) - 1);
      }
      commitState();
    } else if (action === 'joao-inc') {
      if (state.controls.joaoMode === 'viagem') {
        state.controls.joaoViagemCount = Math.min(30, (Number(state.controls.joaoViagemCount) || 0) + 1);
      } else {
        state.controls.joaoCasaCount = Math.min(30, (Number(state.controls.joaoCasaCount) || 0) + 1);
      }
      commitState();
    } else if (action === 'joao-zero') {
      if (state.controls.joaoMode === 'viagem') {
        state.controls.joaoViagemCount = 0;
      } else {
        state.controls.joaoCasaCount = 0;
      }
      commitState();
    } else if (action === 'only-joao') {
      state.controls.anaCount = 0;
      if ((Number(getCurrentJoaoCount()) || 0) === 0) {
        if (state.controls.joaoMode === 'viagem') {
          state.controls.joaoViagemCount = 5;
        } else {
          state.controls.joaoCasaCount = 5;
        }
      }
      commitState();
    } else if (action === 'generate-week') {
      await handleGenerateWeek();
    } else if (action === 'toggle-lock') {
      const id = target.dataset.id;
      if (state.lockedIds.includes(id)) {
        state.lockedIds = state.lockedIds.filter((x) => x !== id);
      } else {
        state.lockedIds = [...state.lockedIds, id];
      }
      commitState();
    } else if (action === 'regen-recipe') {
      await handleRegenerateSingle(target.dataset.id);
    } else if (action === 'toggle-recipe-details') {
      const id = target.dataset.id;
      if (ui.expandedRecipeIds.has(id)) {
        ui.expandedRecipeIds.delete(id);
      } else {
        ui.expandedRecipeIds.add(id);
      }
      renderActiveTab();
    }

    // Fim de Semana Especial
    else if (action === 'select-special-theme') {
      state.specialTheme = target.dataset.theme;
      commitState();
    } else if (action === 'generate-special') {
      await handleGenerateSpecial();
    } else if (action === 'toggle-special-details') {
      ui.expandedSpecial = !ui.expandedSpecial;
      renderActiveTab();
    }

    // Lista de Compras
    else if (action === 'delete-custom') {
      ev.stopPropagation();
      const customId = target.dataset.id;
      state.customShoppingItems = state.customShoppingItems.filter((c) => c.id !== customId);
      delete state.shoppingChecked[`custom::${customId}`];
      commitState();
    } else if (action === 'toggle-shopping') {
      const key = target.dataset.key;
      state.shoppingChecked[key] = !state.shoppingChecked[key];
      commitState();
    } else if (action === 'uncheck-all-shopping') {
      state.shoppingChecked = {};
      commitState();
    } else if (action === 'copy-whatsapp') {
      const items = getShoppingItems();
      const text = formatShoppingListForWhatsApp(
        items,
        state.shoppingChecked,
        state.menu?.tituloSemana
      );
      try {
        await navigator.clipboard.writeText(text);
        showToast('Lista copiada! Só colar no WhatsApp.', 'success');
      } catch {
        // Fallback simples
        const ta = document.createElement('textarea');
        ta.value = text;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
        showToast('Lista copiada para a área de transferência!', 'success');
      }
    } else if (action === 'market-transport') {
      const transport = target.dataset.transport;
      if (transport === 'carro' || transport === 'ape') {
        state.marketConfig.transport = transport;
        state.marketConfig.recommendation = null;
        commitState();
      }
    } else if (action === 'search-markets-address') {
      await handleSearchMarkets(false);
    } else if (action === 'search-markets-gps') {
      await handleSearchMarkets(true);
    } else if (action === 'delete-market') {
      const idx = Number(target.dataset.idx);
      if (Number.isInteger(idx)) {
        state.marketConfig.markets.splice(idx, 1);
        state.marketConfig.recommendation = null;
        commitState();
      }
    } else if (action === 'toggle-promos') {
      ui.promosOpen = !ui.promosOpen;
      renderActiveTab();
    } else if (action === 'choose-best-market') {
      await handleChooseBestMarket();
    } else if (action === 'clear-market-rec') {
      state.marketConfig.recommendation = null;
      commitState();
    }

    // Batch Cooking
    else if (action === 'toggle-mise') {
      ui.miseOpen = !ui.miseOpen;
      renderActiveTab();
    } else if (action === 'toggle-mise-item') {
      const idx = target.dataset.idx;
      state.batchChecked.mise[idx] = !state.batchChecked.mise[idx];
      commitState();
    } else if (action === 'toggle-block-item') {
      const idx = target.dataset.idx;
      state.batchChecked.blocks[idx] = !state.batchChecked.blocks[idx];
      commitState();
    } else if (action === 'reset-batch') {
      state.batchChecked = { mise: {}, blocks: {} };
      commitState();
    } else if (action === 'toggle-wake-lock') {
      if (ui.wakeLockUnsupported) {
        showToast('Este navegador não suporta Screen Wake Lock API.', 'info');
        return;
      }
      ui.wantWakeLock = !ui.wantWakeLock;
      if (ui.wantWakeLock) {
        await acquireWakeLock();
      } else {
        await releaseWakeLock();
      }
      renderWakePillOnly();
    }

    // Config & Backup
    else if (action === 'toggle-show-key') {
      const input = document.getElementById('api-key-input');
      if (input) apiConfig.apiKey = input.value;
      ui.showApiKey = !ui.showApiKey;
      renderActiveTab();
    } else if (action === 'save-api') {
      const input = document.getElementById('api-key-input');
      const select = document.getElementById('api-model-select');
      apiConfig = {
        apiKey: (input?.value || '').trim(),
        model: select?.value || 'gemini-3.5-flash-lite'
      };
      saveApiConfig(apiConfig);
      ui.apiTestStatus = null;
      updateHeaderBadges();
      renderActiveTab();
      showToast('Configuração de API salva localmente!', 'success');
    } else if (action === 'test-api') {
      const input = document.getElementById('api-key-input');
      const select = document.getElementById('api-model-select');
      apiConfig = {
        apiKey: (input?.value || '').trim(),
        model: select?.value || 'gemini-3.5-flash-lite'
      };
      saveApiConfig(apiConfig);
      ui.testingApi = true;
      ui.apiTestStatus = null;
      renderActiveTab();
      try {
        await testGeminiConnection(apiConfig.apiKey, apiConfig.model);
        ui.apiTestStatus = {
          ok: true,
          message: `Conexão com ${apiConfig.model} funcionando perfeitamente!`
        };
      } catch (err) {
        ui.apiTestStatus = {
          ok: false,
          message: err.message || 'Falha ao conectar.'
        };
      } finally {
        ui.testingApi = false;
        updateHeaderBadges();
        renderActiveTab();
      }
    } else if (action === 'export-json') {
      const payload = buildExportPayload(state);
      const blob = new Blob([JSON.stringify(payload, null, 2)], {
        type: 'application/json'
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `marmitas-ana-joao-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('Backup exportado em JSON!', 'success');
    } else if (action === 'restore-example') {
      state.menu = structuredClone(DEFAULT_MENU);
      state.isExampleMenu = true;
      state.specialRecipe = structuredClone(DEFAULT_SPECIAL_BY_THEME.stardew);
      state.isExampleSpecial = true;
      state.lockedIds = [];
      state.shoppingChecked = {};
      state.batchChecked = { mise: {}, blocks: {} };
      commitState();
      showToast('Cardápio exemplo restaurado!', 'success');
    } else if (action === 'install-pwa' && ui.deferredInstallPrompt) {
      ui.deferredInstallPrompt.prompt();
      await ui.deferredInstallPrompt.userChoice;
      ui.deferredInstallPrompt = null;
      renderActiveTab();
    }
  });

  // Inputs e checkboxes em tempo real
  document.addEventListener('input', (ev) => {
    const el = ev.target;
    if (el.id === 'ana-count-input') {
      const val = el.value === '' ? 0 : Math.max(0, Math.min(30, Math.floor(Number(el.value) || 0)));
      state.controls.anaCount = val;
      saveAppState(state);
      updateShoppingBadge();
    } else if (el.id === 'joao-count-input') {
      const val = el.value === '' ? 0 : Math.max(0, Math.min(30, Math.floor(Number(el.value) || 0)));
      if (state.controls.joaoMode === 'viagem') {
        state.controls.joaoViagemCount = val;
      } else {
        state.controls.joaoCasaCount = val;
      }
      saveAppState(state);
      updateShoppingBadge();
    } else if (el.id === 'pantry-input') {
      state.controls.pantryText = el.value;
      saveAppState(state);
    } else if (el.id === 'budget-input') {
      state.controls.weeklyBudget = el.value;
      saveAppState(state);
    } else if (el.id === 'fuel-price-input') {
      state.marketConfig.fuelPrice = el.value;
      saveAppState(state);
    } else if (el.id === 'market-address-input') {
      state.marketConfig.addressQuery = el.value;
      saveAppState(state);
    } else if (el.id === 'promotions-input') {
      state.marketConfig.promotionsText = el.value;
      saveAppState(state);
    } else if (el.dataset.marketField) {
      const idx = Number(el.dataset.idx);
      const field = el.dataset.marketField;
      const item = state.marketConfig.markets[idx];
      if (item && ['nome', 'perfil', 'distanciaIdaVoltaKm'].includes(field)) {
        item[field] =
          field === 'distanciaIdaVoltaKm'
            ? Math.max(0, Number(el.value) || 0)
            : el.value;
        saveAppState(state);
      }
    }
  });

  document.addEventListener('change', async (ev) => {
    const target = ev.target;
    if (target.id === 'ana-count-input' || target.id === 'joao-count-input') {
      commitState();
      return;
    }
    if (target.id === 'fuel-price-input' || target.dataset.marketField === 'distanciaIdaVoltaKm') {
      state.marketConfig.recommendation = null;
      commitState();
      return;
    }
    if (target.dataset.action === 'toggle-special-shopping') {
      state.includeSpecialInShopping = target.checked;
      commitState();
      showToast(
        target.checked
          ? 'Ingredientes da receita especial incluídos na Lista de Compras!'
          : 'Receita especial removida da Lista de Compras.',
        'info'
      );
    } else if (target.dataset.action === 'import-json') {
      const file = target.files?.[0];
      if (!file) return;
      try {
        const text = await file.text();
        state = parseImportPayload(text);
        commitState();
        showToast('Backup importado com sucesso!', 'success');
      } catch (err) {
        showToast(err.message || 'Erro ao importar JSON.', 'error');
      } finally {
        target.value = '';
      }
    }
  });

  document.addEventListener('submit', (ev) => {
    const addMarketForm = ev.target.closest('form[data-action="add-manual-market"]');
    if (addMarketForm) {
      ev.preventDefault();
      const fd = new FormData(addMarketForm);
      const nome = String(fd.get('nome') || '').trim();
      const km = Math.max(0, Number(fd.get('km')) || 0);
      const perfil = String(fd.get('perfil') || '').trim() || 'Supermercado manual';
      if (!nome) return;
      state.marketConfig.markets.push({
        id: `manual-${Date.now()}`,
        nome,
        distanciaIdaVoltaKm: km,
        perfil
      });
      state.marketConfig.recommendation = null;
      commitState();
      showToast(`Mercado "${nome}" adicionado.`, 'success');
      return;
    }

    const form = ev.target.closest('form[data-action="add-custom-item"]');
    if (!form) return;
    ev.preventDefault();
    const formData = new FormData(form);
    const nome = String(formData.get('nome') || '').trim();
    const quantidadeTexto = String(formData.get('quantidadeTexto') || '').trim();
    const corredor = String(formData.get('corredor') || 'Temperos/Outros');
    if (!nome) return;

    state.customShoppingItems.push({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      nome,
      quantidadeTexto,
      corredor
    });
    commitState();
    showToast(`"${nome}" adicionado em ${corredor}.`, 'success');
  });

  // Acessibilidade teclado para checkboxes customizados
  document.addEventListener('keydown', (ev) => {
    if (ev.key !== 'Enter' && ev.key !== ' ') return;
    const row = ev.target.closest('.check-row[data-action]');
    if (!row) return;
    ev.preventDefault();
    row.click();
  });

  window.addEventListener('beforeinstallprompt', (ev) => {
    ev.preventDefault();
    ui.deferredInstallPrompt = ev;
    if (state.activeTab === 'config') renderActiveTab();
  });
}

function registerServiceWorker() {
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch((err) => {
        console.warn('Falha ao registrar Service Worker:', err);
      });
    });
  }
}

function init() {
  applyTheme(currentTheme);
  setupEvents();
  registerServiceWorker();
  switchTab(state.activeTab || 'semana');
  updateShoppingBadge();
  updateHeaderBadges();
}

init();
