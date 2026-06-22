const NodeCache = require('node-cache');

/**
 * ========================================
 * 💾 SISTEMA DE CACHE
 * ========================================
 * 
 * Reduz queries ao banco de dados para dados que mudam raramente
 */

// Cache para produtos (TTL: 10 minutos)
const produtosCache = new NodeCache({
  stdTTL: 600, // 10 minutos
  checkperiod: 120, // Verificar expiração a cada 2 minutos
  useClones: false // Melhor performance
});

// Cache para mesas (TTL: 1 hora)
const mesasCache = new NodeCache({
  stdTTL: 3600, // 1 hora
  checkperiod: 600,
  useClones: false
});

// Cache para estatísticas (TTL: 5 minutos)
const statsCache = new NodeCache({
  stdTTL: 300, // 5 minutos
  checkperiod: 60,
  useClones: false
});

// ========================================
// 📊 ESTATÍSTICAS DE CACHE
// ========================================

function getCacheStats() {
  return {
    produtos: {
      keys: produtosCache.keys().length,
      hits: produtosCache.getStats().hits,
      misses: produtosCache.getStats().misses,
      hitRate: calculateHitRate(produtosCache)
    },
    mesas: {
      keys: mesasCache.keys().length,
      hits: mesasCache.getStats().hits,
      misses: mesasCache.getStats().misses,
      hitRate: calculateHitRate(mesasCache)
    },
    stats: {
      keys: statsCache.keys().length,
      hits: statsCache.getStats().hits,
      misses: statsCache.getStats().misses,
      hitRate: calculateHitRate(statsCache)
    }
  };
}

function calculateHitRate(cache) {
  const stats = cache.getStats();
  const total = stats.hits + stats.misses;
  if (total === 0) return 0;
  return ((stats.hits / total) * 100).toFixed(2) + '%';
}

// ========================================
// 🧹 LIMPEZA DE CACHE
// ========================================

function limparCache(tipo) {
  switch (tipo) {
    case 'produtos':
      produtosCache.flushAll();
      console.log('🧹 Cache de produtos limpo');
      break;
    case 'mesas':
      mesasCache.flushAll();
      console.log('🧹 Cache de mesas limpo');
      break;
    case 'stats':
      statsCache.flushAll();
      console.log('🧹 Cache de estatísticas limpo');
      break;
    case 'all':
      produtosCache.flushAll();
      mesasCache.flushAll();
      statsCache.flushAll();
      console.log('🧹 Todo o cache limpo');
      break;
    default:
      console.log('⚠️ Tipo de cache inválido');
  }
}

// ========================================
// 🎯 HELPERS DE CACHE
// ========================================

/**
 * Wrapper genérico para cache
 * @param {NodeCache} cache - Instância do cache
 * @param {string} key - Chave do cache
 * @param {Function} fetchFn - Função para buscar dados se não estiver em cache
 * @returns {Promise<any>}
 */
async function getOrSet(cache, key, fetchFn) {
  // Tentar buscar do cache
  const cached = cache.get(key);
  if (cached !== undefined) {
    console.log(`✅ Cache HIT: ${key}`);
    return cached;
  }
  
  // Cache miss - buscar dados
  console.log(`❌ Cache MISS: ${key}`);
  const data = await fetchFn();
  
  // Salvar no cache
  cache.set(key, data);
  return data;
}

// ========================================
// 📤 EXPORTS
// ========================================

module.exports = {
  produtosCache,
  mesasCache,
  statsCache,
  getCacheStats,
  limparCache,
  getOrSet
};
