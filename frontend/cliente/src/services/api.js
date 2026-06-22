import axios from 'axios';

const hostname = window.location.hostname;
const apiUrl = import.meta.env.VITE_API_URL || `http://${hostname}:3000`;
const api = axios.create({
  baseURL: apiUrl.endsWith('/') ? apiUrl + 'api' : apiUrl + '/api',
  timeout: 30000, // 30 segundos para dar tempo ao Render acordar
  headers: {
    'Content-Type': 'application/json'
  }
});

// ========================================
// 🔄 RETRY LOGIC COM EXPONENTIAL BACKOFF
// ========================================

/**
 * Aguarda um tempo antes de retry
 * @param {number} ms - Milissegundos para aguardar
 */
const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

/**
 * Calcula delay com exponential backoff
 * @param {number} retryCount - Número da tentativa atual
 * @returns {number} Delay em milissegundos
 */
const getRetryDelay = (retryCount) => {
  const baseDelay = 1000; // 1 segundo
  const maxDelay = 10000; // 10 segundos
  const delay = Math.min(baseDelay * Math.pow(2, retryCount), maxDelay);
  
  // Adicionar jitter (variação aleatória) para evitar thundering herd
  const jitter = Math.random() * 0.3 * delay;
  return delay + jitter;
};

/**
 * Verifica se o erro é retryable
 * @param {Error} error - Erro do axios
 * @returns {boolean}
 */
const isRetryableError = (error) => {
  // Erros de rede (sem resposta do servidor)
  if (!error.response) {
    return true;
  }
  
  // Status codes que podem ser retentados
  const retryableStatusCodes = [408, 429, 500, 502, 503, 504];
  return retryableStatusCodes.includes(error.response.status);
};

// Interceptor de REQUEST para adicionar retry config
api.interceptors.request.use(
  config => {
    // Inicializar contador de retry se não existir
    if (!config.retryCount) {
      config.retryCount = 0;
    }
    return config;
  },
  error => Promise.reject(error)
);

// Interceptor de RESPONSE com retry logic
api.interceptors.response.use(
  response => response,
  async error => {
    const config = error.config;
    
    // Configurações de retry
    const maxRetries = config.maxRetries || 3;
    const retryCount = config.retryCount || 0;
    
    console.error('Erro na API:', error);
    
    // Verificar se deve fazer retry
    if (retryCount < maxRetries && isRetryableError(error)) {
      config.retryCount = retryCount + 1;
      
      const delay = getRetryDelay(retryCount);
      console.log(`🔄 Retry ${config.retryCount}/${maxRetries} após ${Math.round(delay)}ms...`);
      
      await sleep(delay);
      
      // Tentar novamente
      return api(config);
    }
    
    // Tratamento de erros após todas as tentativas
    if (error.response) {
      // Erro com resposta do servidor
      const mensagem = error.response.data.erro || 'Erro ao comunicar com o servidor';
      throw new Error(mensagem);
    } else if (error.request) {
      // Erro de rede após todas as tentativas
      throw new Error('Sem conexão com o servidor. Verifica a tua internet.');
    } else {
      throw new Error('Erro inesperado');
    }
  }
);

// Validar mesa
export async function validarMesa(mesaId, token) {
  const response = await api.get(`/pedidos/mesa/${mesaId}/validar`, {
    params: { token }
  });
  return response.data;
}

// Buscar cardápio por slug da loja (SaaS)
export async function buscarCardapioDaLoja(slug) {
  const response = await api.get(`/cardapio/loja/${slug}`);
  return response.data;
}

// Buscar cardápio genérico (mantido para compatibilidade, se necessário)
export async function buscarCardapio() {
  const response = await api.get('/cardapio');
  return response.data;
}

// Criar pedido
export async function criarPedido(dados) {
  const response = await api.post('/pedidos', dados);
  return response.data;
}

// Buscar pedido pelo ticket
export async function buscarPedido(ticketNum) {
  const response = await api.get(`/pedidos/${ticketNum}`);
  return response.data;
}

export default api;
