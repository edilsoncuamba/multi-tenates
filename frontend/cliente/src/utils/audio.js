export function tocarPedidoPronto() {
  try {
    const audio = new Audio('/sounds/pedido_pronto_cliente.mp3');
    audio.play().catch(e => console.warn('Navegador bloqueou o áudio automático:', e));
    console.log('🍔 Som de pedido pronto tocado');
  } catch (error) {
    console.error('Erro ao tocar pedido pronto:', error);
  }
}
