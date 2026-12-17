import {
  SYSTEM_PROMPT,
  MENU_RESPONSE_SCHEMA,
  SINGLE_RECIPE_RESPONSE_SCHEMA,
  SPECIAL_RECIPE_RESPONSE_SCHEMA,
  MARKET_CHOICE_RESPONSE_SCHEMA,
  buildWeeklyMenuPrompt,
  buildSingleRecipePrompt,
  buildSpecialRecipePrompt,
  buildMarketChoicePrompt
} from './prompts.js';

const API_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';

function parseGeminiJson(text) {
  if (!text || typeof text !== 'string') {
    throw new Error('A IA retornou uma resposta vazia.');
  }
  const cleaned = text
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start !== -1 && end > start) {
      return JSON.parse(cleaned.slice(start, end + 1));
    }
    throw new Error('Não foi possível interpretar o JSON retornado pela IA.');
  }
}

async function callGemini({
  apiKey,
  model = 'gemini-3.5-flash-lite',
  userPrompt,
  responseSchema,
  temperature = 0.7,
  useSystemInstruction = true
}) {
  if (!apiKey || !apiKey.trim()) {
    throw new Error('Chave de API do Gemini não configurada. Adicione na aba Config (API).');
  }

  const endpoint = `${API_BASE}/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey.trim())}`;

  const payloadBody = {
    contents: [
      {
        role: 'user',
        parts: [{ text: userPrompt }]
      }
    ],
    generationConfig: {
      temperature,
      responseMimeType: 'application/json',
      responseSchema
    }
  };

  if (useSystemInstruction) {
    payloadBody.systemInstruction = {
      parts: [{ text: SYSTEM_PROMPT }]
    };
  }

  let response;
  try {
    response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payloadBody)
    });
  } catch {
    throw new Error('Falha de rede ao conectar com o Google Gemini. Verifique sua internet.');
  }

  if (!response.ok) {
    let errDetail = '';
    try {
      const errJson = await response.json();
      errDetail = errJson?.error?.message || '';
    } catch {
      errDetail = '';
    }

    if (response.status === 400 || response.status === 401 || response.status === 403) {
      throw new Error(
        `Chave de API inválida ou sem permissão (${response.status}). Confira sua chave na aba Config.${errDetail ? ` Detalhe: ${errDetail}` : ''}`
      );
    }
    if (response.status === 429) {
      throw new Error(
        'Limite gratuito de requisições atingido no momento (429). Aguarde ~1 minuto ou troque o modelo na aba Config.'
      );
    }
    throw new Error(`Erro na API do Gemini (${response.status}): ${errDetail || 'tente novamente.'}`);
  }

  const data = await response.json();
  const candidate = data?.candidates?.[0];
  const rawText = candidate?.content?.parts?.map((p) => p.text || '').join('') || '';

  if (!rawText) {
    const finishReason = candidate?.finishReason || 'desconhecido';
    throw new Error(`A IA não gerou conteúdo (motivo: ${finishReason}). Tente novamente.`);
  }

  return parseGeminiJson(rawText);
}

export async function generateWeeklyMenu({
  apiKey,
  model,
  anaCount,
  joaoMode,
  joaoCount,
  pantryText,
  weeklyBudget,
  lockedRecipes,
  previousNames,
  anaHistory,
  joaoHistory
}) {
  const userPrompt = buildWeeklyMenuPrompt({
    anaCount,
    joaoMode,
    joaoCount,
    pantryText,
    weeklyBudget,
    lockedRecipes,
    previousNames,
    anaHistory,
    joaoHistory
  });

  const result = await callGemini({
    apiKey,
    model,
    userPrompt,
    responseSchema: MENU_RESPONSE_SCHEMA,
    temperature: 0.9
  });

  if (!Array.isArray(result.receitas) || !result.batchCooking?.blocos) {
    throw new Error('Estrutura de cardápio incompleta retornada pela IA.');
  }

  // Garante que nenhuma receita seja incluída para quem estiver com 0 marmitas, e gera IDs únicos
  const seen = new Set();
  result.receitas = result.receitas
    .filter((r) => {
      if (r.pessoa === 'Ana' && Number(anaCount) <= 0) return false;
      if (r.pessoa === 'João' && Number(joaoCount) <= 0) return false;
      return true;
    })
    .map((r, idx) => {
      let id = r.id || `${r.pessoa === 'Ana' ? 'ana' : 'joao'}-${idx + 1}`;
      while (seen.has(id)) {
        id = `${id}-${idx + 1}`;
      }
      seen.add(id);
      return { ...r, id };
    });

  return result;
}

export async function regenerateSingleRecipe({
  apiKey,
  model,
  targetRecipe,
  allRecipes,
  joaoMode,
  pantryText,
  weeklyBudget,
  personHistory
}) {
  const userPrompt = buildSingleRecipePrompt({
    targetRecipe,
    allRecipes,
    joaoMode,
    pantryText,
    weeklyBudget,
    personHistory
  });

  const result = await callGemini({
    apiKey,
    model,
    userPrompt,
    responseSchema: SINGLE_RECIPE_RESPONSE_SCHEMA,
    temperature: 0.9
  });

  if (!result.receita || !result.batchCooking?.blocos) {
    throw new Error('Resposta incompleta ao regenerar a receita.');
  }

  result.receita.id = targetRecipe.id;
  result.receita.pessoa = targetRecipe.pessoa;
  result.receita.rendeMarmitas = targetRecipe.rendeMarmitas;

  return result;
}

export async function generateSpecialWeekendRecipe({
  apiKey,
  model,
  themeId,
  forcedUniverse,
  pantryText,
  previousSpecialName,
  currentWeekIngredients
}) {
  const userPrompt = buildSpecialRecipePrompt({
    themeId,
    forcedUniverse,
    pantryText,
    previousSpecialName,
    currentWeekIngredients
  });

  return callGemini({
    apiKey,
    model,
    userPrompt,
    responseSchema: SPECIAL_RECIPE_RESPONSE_SCHEMA,
    temperature: 1.0
  });
}

export async function chooseBestMarket({
  apiKey,
  model,
  items,
  cartTotalBRL,
  weeklyBudget,
  transport,
  fuelPrice,
  marketsWithFuel,
  promotionsText
}) {
  const userPrompt = buildMarketChoicePrompt({
    items,
    cartTotalBRL,
    weeklyBudget,
    transport,
    fuelPrice,
    marketsWithFuel,
    promotionsText
  });

  return callGemini({
    apiKey,
    model,
    userPrompt,
    responseSchema: MARKET_CHOICE_RESPONSE_SCHEMA,
    temperature: 0.4,
    useSystemInstruction: false
  });
}

export async function testGeminiConnection(apiKey, model = 'gemini-3.5-flash-lite') {
  if (!apiKey || !apiKey.trim()) {
    throw new Error('Cole uma API Key antes de testar.');
  }
  const endpoint = `${API_BASE}/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey.trim())}`;
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: 'Responda apenas: OK' }] }],
      generationConfig: { maxOutputTokens: 10 }
    })
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body?.error?.message || `Erro HTTP ${res.status}`);
  }
  return true;
}
