// Configurações padrão de áudio com localStorage
export const getAudioConfig = () => {
  try {
    const config = localStorage.getItem('audioConfig');
    if (config) return JSON.parse(config);
  } catch (e) {
    console.error('Erro ao ler configs de áudio:', e);
  }
  return { volume: 1.0, muted: false };
};

export const setAudioConfig = (config) => {
  try {
    const current = getAudioConfig();
    const updated = { ...current, ...config };
    localStorage.setItem('audioConfig', JSON.stringify(updated));
    return updated;
  } catch (e) {
    console.error('Erro ao guardar configs de áudio:', e);
    return config;
  }
};

/**
 * Helper genérico para tocar áudio da pasta public/sounds
 */
function tocarArquivoAudio(nomeFicheiro, mensagemLog) {
  try {
    const { volume, muted } = getAudioConfig();
    if (muted || volume === 0) return;

    const audio = new Audio(`/sounds/${nomeFicheiro}`);
    audio.volume = volume;
    audio.play().catch(e => console.warn(`Navegador bloqueou o áudio automático (${nomeFicheiro}):`, e));
    if (mensagemLog) console.log(mensagemLog);
  } catch (error) {
    console.error(`Erro ao tocar ${nomeFicheiro}:`, error);
  }
}

/**
 * Toca som de notificação - Novo pedido chegou na fila
 */
export function tocarNotificacao() {
  tocarArquivoAudio('notificacao.mp3', '🔔 Notificação tocada');
}

/**
 * Toca som de sucesso - Ação concluída com êxito
 */
export function tocarSucesso() {
  tocarArquivoAudio('sucesso.mp3', '✅ Som de sucesso tocado');
}

/**
 * Toca som de alerta - Para situações que requerem atenção
 */
export function tocarAlerta() {
  tocarArquivoAudio('alerta.mp3', '⚠️ Som de alerta tocado');
}

/**
 * Toca som de erro - Para operações que falharam
 */
export function tocarErro() {
  tocarArquivoAudio('erro.mp3', '❌ Som de erro tocado');
}

/**
 * Toca som de pedido pronto - Som especial para quando pedido fica pronto (para a funcionária)
 */
export function tocarPedidoPronto() {
  tocarArquivoAudio('pedido_pronto_painel.mp3', '🍔 Som de pedido pronto tocado');
}

/**
 * Solicita permissão para notificações visuais do navegador
 */
export async function solicitarPermissaoNotificacao() {
  if (!('Notification' in window)) {
    console.log('Browser não suporta notificações');
    return false;
  }
  
  if (Notification.permission === 'granted') {
    return true;
  }
  
  if (Notification.permission !== 'denied') {
    const permission = await Notification.requestPermission();
    return permission === 'granted';
  }
  
  return false;
}

/**
 * Mostra notificação visual do navegador
 */
export function mostrarNotificacao(titulo, opcoes = {}) {
  if (Notification.permission === 'granted') {
    new Notification(titulo, {
      icon: '/icon-192.png',
      badge: '/icon-192.png',
      ...opcoes
    });
  }
}
