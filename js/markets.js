const NOMINATIM_URL = 'https://nominatim.openstreetmap.org/search';
const OVERPASS_ENDPOINTS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter'
];

function haversineKm(lat1, lon1, lat2, lon2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function inferStoreProfile(tags = {}, name = '') {
  const lower = `${name} ${tags.shop || ''} ${tags.brand || ''}`.toLowerCase();
  if (
    tags.shop === 'wholesale' ||
    lower.includes('atacad') ||
    lower.includes('assaí') ||
    lower.includes('assai') ||
    lower.includes('max ') ||
    lower.includes('fort ') ||
    lower.includes('tenda') ||
    lower.includes('roldão') ||
    lower.includes('roldao')
  ) {
    return 'Atacarejo (geralmente mais barato no conjunto)';
  }
  if (tags.shop === 'greengrocer' || lower.includes('sacolão') || lower.includes('sacolao') || lower.includes('hortifruti')) {
    return 'Hortifrúti / Sacolão (bom para verduras, pode faltar secos)';
  }
  if (tags.shop === 'convenience' || tags.shop === 'grocery' || lower.includes('mini') || lower.includes('express')) {
    return 'Mercadinho de bairro (perto, porém preços unitários maiores)';
  }
  return 'Supermercado tradicional (sortimento completo)';
}

export async function geocodeAddressOSM(addressQuery) {
  const q = String(addressQuery || '').trim();
  if (!q) {
    throw new Error('Digite um endereço, CEP ou bairro para buscar mercados.');
  }

  const url = `${NOMINATIM_URL}?format=jsonv2&limit=1&countrycodes=br&accept-language=pt-BR&q=${encodeURIComponent(q)}`;
  const res = await fetch(url, {
    headers: {
      Accept: 'application/json'
    }
  });
  if (!res.ok) {
    throw new Error(`Erro ao buscar endereço no OpenStreetMap (${res.status}).`);
  }
  const results = await res.json();
  if (!Array.isArray(results) || results.length === 0) {
    throw new Error('Endereço ou bairro não encontrado. Tente incluir cidade e estado.');
  }
  const top = results[0];
  return {
    lat: Number(top.lat),
    lon: Number(top.lon),
    label: top.display_name || q
  };
}

export function getDeviceLocation() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Geolocalização não suportada neste navegador.'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        resolve({
          lat: pos.coords.latitude,
          lon: pos.coords.longitude,
          label: 'Sua localização atual (GPS)'
        });
      },
      () => {
        reject(new Error('Permissão de localização negada. Digite seu bairro/endereço acima.'));
      },
      { enableHighAccuracy: false, timeout: 10000 }
    );
  });
}

export async function fetchNearbySupermarketsOSM(lat, lon, radiusMeters = 4500) {
  const query = `[out:json][timeout:15];
(
  node["shop"~"^(supermarket|wholesale|grocery|greengrocer)$"](around:${radiusMeters},${lat},${lon});
  way["shop"~"^(supermarket|wholesale|grocery|greengrocer)$"](around:${radiusMeters},${lat},${lon});
  relation["shop"~"^(supermarket|wholesale|grocery|greengrocer)$"](around:${radiusMeters},${lat},${lon});
);
out center tags 35;`;

  let data = null;
  let lastErr = null;

  for (const endpoint of OVERPASS_ENDPOINTS) {
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8'
        },
        body: `data=${encodeURIComponent(query)}`
      });
      if (!res.ok) {
        lastErr = new Error(`Overpass HTTP ${res.status}`);
        continue;
      }
      data = await res.json();
      break;
    } catch (err) {
      lastErr = err;
    }
  }

  if (!data) {
    throw lastErr || new Error('Não foi possível consultar o Overpass API (OpenStreetMap).');
  }

  const elements = Array.isArray(data.elements) ? data.elements : [];
  const seenNames = new Set();
  const parsed = [];

  for (const el of elements) {
    const tags = el.tags || {};
    const rawName = (tags.name || tags.brand || '').trim();
    if (!rawName) continue;

    const elLat = el.lat ?? el.center?.lat;
    const elLon = el.lon ?? el.center?.lon;
    if (!Number.isFinite(elLat) || !Number.isFinite(elLon)) continue;

    const straightKm = haversineKm(lat, lon, elLat, elLon);
    // Fator urbano ~1.3x na linha reta, multiplicado por 2 para ida e volta
    const roundTripKm = Math.max(0.4, Math.round(straightKm * 1.3 * 2 * 10) / 10);

    const normKey = rawName.toLowerCase().replace(/\s+/g, ' ');
    if (seenNames.has(normKey)) continue;
    seenNames.add(normKey);

    const street = tags['addr:street'] ? ` • ${tags['addr:street']}` : '';
    parsed.push({
      id: `osm-${el.type}-${el.id}`,
      nome: rawName,
      distanciaIdaVoltaKm: roundTripKm,
      perfil: `${inferStoreProfile(tags, rawName)}${street}`
    });
  }

  parsed.sort((a, b) => a.distanciaIdaVoltaKm - b.distanciaIdaVoltaKm);
  return parsed.slice(0, 8);
}

export function calculateFuelCostBRL(roundTripKm, transport, fuelPrice) {
  if (transport !== 'carro') return 0;
  const km = Math.max(0, Number(roundTripKm) || 0);
  const price = Math.max(0, Number(fuelPrice) || 0);
  // Consumo fixo de 10 km/l
  return Math.round(((km / 10) * price) * 100) / 100;
}

export function computeMarketsWithFuel(markets, transport, fuelPrice) {
  return (markets || [])
    .filter((m) => m && m.nome && m.nome.trim())
    .map((m) => {
      const km = Math.max(0, Number(m.distanciaIdaVoltaKm) || 0);
      const custoGasolinaBRL = calculateFuelCostBRL(km, transport, fuelPrice);
      return {
        ...m,
        distanciaIdaVoltaKm: km,
        custoGasolinaBRL
      };
    });
}

export function chooseBestMarketOffline({
  cartTotalBRL,
  weeklyBudget,
  transport,
  marketsWithFuel,
  promotionsText
}) {
  if (!marketsWithFuel || marketsWithFuel.length === 0) {
    throw new Error('Adicione ou busque ao menos 1 mercado próximo primeiro.');
  }

  const promoLower = String(promotionsText || '').toLowerCase();

  const scored = marketsWithFuel.map((m) => {
    const profileLower = `${m.nome} ${m.perfil || ''}`.toLowerCase();
    // Fator estimado no carrinho inteiro por perfil de loja
    let multiplier = 1.0;
    if (profileLower.includes('atacad')) multiplier = 0.91;
    else if (profileLower.includes('mercadinho') || profileLower.includes('bairro') || profileLower.includes('mini')) multiplier = 1.06;
    else if (profileLower.includes('sacolão') || profileLower.includes('hortifruti')) multiplier = 0.98;

    if (promoLower && promoLower.includes(m.nome.toLowerCase().split(' ')[0])) {
      multiplier -= 0.03;
    }

    const estCart = Math.round(cartTotalBRL * multiplier * 100) / 100;
    const total = Math.round((estCart + m.custoGasolinaBRL) * 100) / 100;
    return { m, estCart, total };
  });

  scored.sort((a, b) => a.total - b.total);
  const best = scored[0];
  const parsedBudget = Number(weeklyBudget);
  const hasBudget = Number.isFinite(parsedBudget) && parsedBudget > 0;

  return {
    melhorMercado: best.m.nome,
    fraseDestaque: `O melhor mercado para ir nessa semana é o ${best.m.nome}, é o melhor custo-benefício`,
    justificativa:
      transport === 'carro'
        ? `Estimativa offline considerando o carrinho inteiro (~R$ ${best.estCart.toFixed(2).replace('.', ',')}) + gasolina de ida e volta (${best.m.distanciaIdaVoltaKm} km = R$ ${best.m.custoGasolinaBRL.toFixed(2).replace('.', ',')}).`
        : `Estimativa offline considerando o carrinho inteiro (~R$ ${best.estCart.toFixed(2).replace('.', ',')}) sem custo de combustível (a pé / volta do trabalho).`,
    totalCarrinhoEstimadoMercadoBRL: best.estCart,
    custoGasolinaBRL: best.m.custoGasolinaBRL,
    totalGeralBRL: best.total,
    dentroDoTeto: hasBudget ? best.total <= parsedBudget : true,
    isOfflineEstimate: true
  };
}
