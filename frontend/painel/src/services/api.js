import axios from 'axios';

const hostname = window.location.hostname;
const apiUrl = import.meta.env.VITE_API_URL || `http://${hostname}:3000`;
const api = axios.create({
  baseURL: apiUrl.endsWith('/') ? apiUrl + 'api' : apiUrl + '/api',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Log para debug
console.log('API Base URL:', api.defaults.baseURL);

// ========================================
// 🔄 RETRY LOGIC COM EXPONENTIAL BACKOFF
// ========================================

const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

const getRetryDelay = (retryCount) => {
  const baseDelay = 1000;
  const maxDelay = 10000;
  const delay = Math.min(baseDelay * Math.pow(2, retryCount), maxDelay);
  const jitter = Math.random() * 0.3 * delay;
  return delay + jitter;
};

const isRetryableError = (error) => {
  if (!error.response) return true;
  const retryableStatusCodes = [408, 429, 500, 502, 503, 504];
  return retryableStatusCodes.includes(error.response.status);
};

// Interceptor para adicionar token e retry config
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    
    // Inicializar contador de retry
    if (!config.retryCount) {
      config.retryCount = 0;
    }
    
    return config;
  },
  (error) => Promise.reject(error)
);

// Interceptor para erros com retry logic
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const config = error.config;
    
    // Não fazer retry em erros de autenticação
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('usuario');
      window.location.href = '/login';
      return Promise.reject(error);
    }

    // Acesso bloqueado por falta de pagamento
    if (error.response?.status === 402) {
      window.location.href = '/bloqueado';
      return Promise.reject(error);
    }
    
    // Configurações de retry
    const maxRetries = config.maxRetries || 3;
    const retryCount = config.retryCount || 0;
    
    // Verificar se deve fazer retry
    if (retryCount < maxRetries && isRetryableError(error)) {
      config.retryCount = retryCount + 1;
      
      const delay = getRetryDelay(retryCount);
      console.log(`🔄 Retry ${config.retryCount}/${maxRetries} após ${Math.round(delay)}ms...`);
      
      await sleep(delay);
      return api(config);
    }
    
    const mensagem = error.response?.data?.erro || 'Erro ao comunicar com o servidor';
    throw new Error(mensagem);
  }
);

// Auth
export async function login(email, senha) {
  const response = await api.post('/auth/login', { email, senha });
  return response.data;
}

// Dashboard
export async function buscarDashboardLanchonete() {
  const response = await api.get('/painel/dashboard');
  return response.data;
}

export async function buscarPedidosActivos() {
  const response = await api.get('/painel/pedidos');
  return response.data;
}

export async function actualizarStatusPedido(pedidoId, status) {
  const response = await api.patch(`/painel/pedidos/${pedidoId}`, { status });
  return response.data;
}

export async function enviarSmsPedido(pedidoId) {
  const response = await api.post(`/painel/pedidos/${pedidoId}/notificar`);
  return response.data;
}

// Histórico
export async function buscarHistorico(filtros = {}) {
  const params = new URLSearchParams(filtros);
  const response = await api.get(`/painel/historico?${params}`);
  return response.data;
}

// Relatórios
export async function buscarRelatorioDia(data) {
  const params = data ? `?data=${data}` : '';
  const response = await api.get(`/painel/relatorios/dia${params}`);
  return response.data;
}

// Perfil da Lanchonete
export async function buscarPerfilLanchonete() {
  const response = await api.get('/painel/perfil');
  return response.data;
}

export async function atualizarPerfilLanchonete(dados) {
  const response = await api.patch('/painel/perfil', dados);
  return response.data;
}

// Cardápio
export async function buscarCardapioCompleto() {
  const response = await api.get('/cardapio/admin');
  return response.data;
}

export async function adicionarProduto(dados) {
  const response = await api.post('/cardapio', dados);
  return response.data;
}

export async function editarProduto(id, dados) {
  const response = await api.put(`/cardapio/${id}`, dados);
  return response.data;
}

export async function removerProduto(id) {
  const response = await api.delete(`/cardapio/${id}`);
  return response.data;
}

export async function buscarCategorias() {
  const response = await api.get('/categorias');
  return response.data;
}

export async function criarCategoria(dados) {
  const response = await api.post('/categorias', dados);
  return response.data;
}

export async function atualizarCategoria(id, dados) {
  const response = await api.put(`/categorias/${id}`, dados);
  return response.data;
}

export async function removerCategoria(id) {
  const response = await api.delete(`/categorias/${id}`);
  return response.data;
}

// SuperAdmin
export async function buscarDashboardSuperAdmin() {
  const response = await api.get('/superadmin/dashboard');
  return response.data;
}

export async function buscarLanchonetes() {
  const response = await api.get('/superadmin/lanchonetes');
  return response.data;
}

export async function criarLanchonete(dados) {
  const response = await api.post('/superadmin/lanchonetes', dados);
  return response.data;
}

export async function editarSubscricao(id, dados) {
  const response = await api.put(`/superadmin/lanchonetes/${id}/subscricao`, dados);
  return response.data;
}

export async function buscarUsuariosSaaS() {
  const response = await api.get('/superadmin/usuarios');
  return response.data;
}

export async function alterarStatusUsuarioSaaS(id, activo) {
  const response = await api.put(`/superadmin/usuarios/${id}/status`, { activo });
  return response.data;
}

export async function buscarFinanceiroSaaS() {
  const response = await api.get('/superadmin/financeiro');
  return response.data;
}

export async function buscarSistemaSaaS() {
  const response = await api.get('/superadmin/sistema');
  return response.data;
}

export default api;
