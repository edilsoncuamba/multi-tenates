import { useState, useEffect } from 'react';
import { actualizarStatusPedido, enviarSmsPedido } from '../services/api';
import { tocarSucesso, tocarPedidoPronto } from '../utils/audio';
import '../styles/PedidoCard.css';

const STATUS_CONFIG = {
  aguardando: {
    cor: '#f59e0b',
    emoji: '⏳',
    label: 'Aguardando',
    proximoStatus: 'em_preparo',
    proximaAcao: 'Confirmar'
  },
  em_preparo: {
    cor: '#3b82f6',
    emoji: '👨‍🍳',
    label: 'Em Preparo',
    proximoStatus: 'pronto',
    proximaAcao: 'Marcar Pronto'
  },
  pronto: {
    cor: '#10b981',
    emoji: '✅',
    label: 'Pronto',
    proximoStatus: 'entregue',
    proximaAcao: 'Marcar Entregue'
  },
  entregue: {
    cor: '#6b7280',
    emoji: '🎉',
    label: 'Entregue',
    proximoStatus: null,
    proximaAcao: null
  }
};

function PedidoCard({ pedido, onActualizar }) {
  const [loading, setLoading] = useState(false);
  const [enviandoSms, setEnviandoSms] = useState(false);
  const [cancelando, setCancelando] = useState(false);
  const [erro, setErro] = useState(null);
  const [mostrarDetalhes, setMostrarDetalhes] = useState(false);

  // Resetar o estado de loading se o pedido mudar externamente (ex: socket)
  useEffect(() => {
    setLoading(false);
  }, [pedido.status]);

  const config = STATUS_CONFIG[pedido.status] || STATUS_CONFIG.aguardando;

  async function handleMudarStatus() {
    if (!config.proximoStatus) return;
    
    try {
      setLoading(true);
      setErro(null);
      
      await actualizarStatusPedido(pedido.id, config.proximoStatus);
      tocarSucesso();
      
      if (onActualizar) onActualizar();
      
    } catch (err) {
      setErro(err.message);
      setLoading(false);
    }
  }

  async function handleEnviarSms() {
    try {
      setEnviandoSms(true);
      setErro(null);
      
      await enviarSmsPedido(pedido.id);
      tocarSucesso();
      alert('SMS enviado com sucesso!');
      
      if (onActualizar) onActualizar();
      
    } catch (err) {
      setErro(err.message);
      alert(`Erro ao enviar SMS: ${err.message}`);
    } finally {
      setEnviandoSms(false);
    }
  }

  async function handleRecusarPedido() {
    if (!window.confirm('Tem a certeza que deseja recusar este pedido?')) {
      return;
    }

    try {
      setCancelando(true);
      setErro(null);

      await actualizarStatusPedido(pedido.id, 'cancelado');
      tocarSucesso();

      if (onActualizar) onActualizar();
    } catch (err) {
      setErro(err.message);
      alert(`Erro ao recusar pedido: ${err.message}`);
    } finally {
      setCancelando(false);
    }
  }

  const tempoDecorrido = () => {
    const agora = new Date();
    const criado = new Date(pedido.criadoEm);
    const minutos = Math.floor((agora - criado) / 1000 / 60);
    
    if (minutos < 1) return 'Agora mesmo';
    if (minutos === 1) return '1 minuto atrás';
    if (minutos < 60) return `${minutos} minutos atrás`;
    
    const horas = Math.floor(minutos / 60);
    return `${horas}h ${minutos % 60}m atrás`;
  };

  return (
    <div className="pedido-card" style={{ borderLeftColor: config.cor }}>
      <div className="pedido-header">
        <div className="pedido-ticket">
          <span className="ticket-emoji">{config.emoji}</span>
          <div>
            <h3>#{pedido.ticketNum}</h3>
            <span className="pedido-status" style={{ color: config.cor }}>
              {config.label}
            </span>
          </div>
        </div>
        
        <div className="pedido-mesa">
          {pedido.tipoPedido === 'DELIVERY' && <span className="mesa-badge" style={{ backgroundColor: '#8b5cf6', color: 'white' }}>🛵 Delivery</span>}
          {pedido.tipoPedido === 'TAKEAWAY' && <span className="mesa-badge" style={{ backgroundColor: '#f59e0b', color: 'white' }}>🛍️ Takeaway</span>}
          {(!pedido.tipoPedido || pedido.tipoPedido === 'MESA') && <span className="mesa-badge">
            {pedido.mesa?.numero === 999 ? 'No Local / Fila' : `Mesa ${pedido.mesa?.numero || 'N/A'}`}
          </span>}
          <span className="pedido-tempo">{tempoDecorrido()}</span>
        </div>
      </div>

      {pedido.tipoPedido === 'DELIVERY' && pedido.enderecoEntrega && (
        <div style={{ backgroundColor: 'var(--bg-secondary)', padding: '10px', borderRadius: '8px', marginBottom: '12px', fontSize: '13px' }}>
          <strong>📍 Endereço de Entrega:</strong><br/>
          {pedido.enderecoEntrega}
          {pedido.telefoneSms && <><br/><strong>📞 Contato:</strong> {pedido.telefoneSms}</>}
        </div>
      )}

      {erro && <div className="error-message-small">{erro}</div>}

      <div className="pedido-itens">
        {pedido.itens.map((item, index) => (
          <div key={index} className="item-linha">
            <span className="item-emoji">{item.produto.emoji}</span>
            <span className="item-qtd">{item.quantidade}x</span>
            <span className="item-nome">{item.produto.nome}</span>
            <span className="item-preco">
              {Number(item.subtotal).toFixed(2).replace('.', ',')} MT
            </span>
          </div>
        ))}
      </div>

      <div className="pedido-footer">
        <div className="pedido-info">
          <div className="info-item">
            <span className="info-label">Total:</span>
            <span className="info-valor total">
              {Number(pedido.totalMt).toFixed(2).replace('.', ',')} MT
            </span>
          </div>
          
          <div className="info-item">
            <span className="info-label">Pagamento:</span>
            <span className="info-valor">
              {pedido.formaPagamento === 'mpesa' && '📱 M-Pesa'}
              {pedido.formaPagamento === 'emola' && '💰 e-Mola'}
              {pedido.formaPagamento === 'dinheiro' && '💵 Dinheiro'}
            </span>
          </div>
          
          {pedido.smsOptIn && (
            <div className="info-item">
              <span className="info-label">SMS:</span>
              <span className="info-valor">
                {pedido.smsEnviado ? '✅ Enviado' : '⏳ Pendente'}
              </span>
            </div>
          )}
        </div>

        {pedido.observacoes && (
          <div className="pedido-observacoes">
            <strong>📝 Obs:</strong> {pedido.observacoes}
          </div>
        )}

        {pedido.avaliacaoEstrelas && (
          <div style={{ marginTop: '10px', padding: '10px', backgroundColor: '#fffbeb', borderRadius: '8px', border: '1px solid #fcd34d' }}>
            <strong style={{ color: '#d97706' }}>Avaliação do Cliente:</strong>
            <div style={{ fontSize: '16px', marginTop: '4px' }}>
              {'⭐'.repeat(pedido.avaliacaoEstrelas)}
            </div>
            {pedido.avaliacaoComentario && (
              <p style={{ fontStyle: 'italic', color: '#92400e', marginTop: '4px', fontSize: '13px' }}>
                "{pedido.avaliacaoComentario}"
              </p>
            )}
          </div>
        )}
      </div>

      <div className="pedido-acoes">
        {config.proximaAcao && (
          <button
            className="btn btn-primary btn-block"
            onClick={handleMudarStatus}
            disabled={loading}
          >
            {loading ? '⏳ A processar...' : `${config.proximaAcao} →`}
          </button>
        )}

        <div className="pedido-acoes-row">
          <button
            className="btn btn-secondary"
            onClick={() => setMostrarDetalhes(true)}
          >
            📋 Ver detalhes
          </button>

          {pedido.status === 'aguardando' && (
            <button
              className="btn btn-danger"
              onClick={handleRecusarPedido}
              disabled={cancelando}
            >
              {cancelando ? '⏳ A recusar...' : '❌ Recusar pedido'}
            </button>
          )}
        </div>
        
        {pedido.smsOptIn && !pedido.smsEnviado && (
          <button
            className="btn btn-secondary btn-sm"
            onClick={handleEnviarSms}
            disabled={enviandoSms}
          >
            {enviandoSms ? '📤 A enviar...' : '📱 Enviar SMS'}
          </button>
        )}
      </div>

      {mostrarDetalhes && (
        <div className="pedido-detalhes-modal" onClick={() => setMostrarDetalhes(false)}>
          <div className="pedido-detalhes-content" onClick={(e) => e.stopPropagation()}>
            <div className="pedido-detalhes-header">
              <div>
                <p className="pedido-detalhes-kicker">Detalhes do pedido</p>
                <h3>#{pedido.ticketNum}</h3>
              </div>
              <button
                className="btn btn-secondary btn-sm"
                onClick={() => setMostrarDetalhes(false)}
              >
                ✕
              </button>
            </div>

            <div className="pedido-detalhes-body">
              <div className="pedido-detalhes-grid">
                <div>
                  <span>Status</span>
                  <strong>{config.label}</strong>
                </div>
                <div>
                  <span>Tipo</span>
                  <strong>
                    {pedido.tipoPedido === 'DELIVERY' && 'Delivery'}
                    {pedido.tipoPedido === 'TAKEAWAY' && 'Takeaway'}
                    {(!pedido.tipoPedido || pedido.tipoPedido === 'MESA') && 'Mesa'}
                  </strong>
                </div>
                <div>
                  <span>Mesa / Fila</span>
                  <strong>
                    {pedido.tipoPedido === 'DELIVERY'
                      ? 'Entrega'
                      : pedido.mesa?.numero === 999
                        ? 'No Local / Fila'
                        : `Mesa ${pedido.mesa?.numero || 'N/A'}`}
                  </strong>
                </div>
                <div>
                  <span>Total</span>
                  <strong>{Number(pedido.totalMt).toFixed(2).replace('.', ',')} MT</strong>
                </div>
              </div>

              {pedido.tipoPedido === 'DELIVERY' && pedido.enderecoEntrega && (
                <div className="pedido-detalhes-section">
                  <h4>📍 Endereço de entrega</h4>
                  <p>{pedido.enderecoEntrega}</p>
                  {pedido.telefoneSms && <p><strong>Contato:</strong> {pedido.telefoneSms}</p>}
                </div>
              )}

              <div className="pedido-detalhes-section">
                <h4>🧾 Itens do pedido</h4>
                <div className="pedido-detalhes-itens">
                  {pedido.itens.map((item, index) => (
                    <div key={index} className="pedido-detalhes-item">
                      <span>{item.quantidade}x {item.produto.nome}</span>
                      <strong>{Number(item.subtotal).toFixed(2).replace('.', ',')} MT</strong>
                    </div>
                  ))}
                </div>
              </div>

              {pedido.observacoes && (
                <div className="pedido-detalhes-section">
                  <h4>📝 Observações</h4>
                  <p>{pedido.observacoes}</p>
                </div>
              )}

              <div className="pedido-detalhes-section">
                <h4>💳 Pagamento</h4>
                <p>
                  {pedido.formaPagamento === 'mpesa' && 'M-Pesa'}
                  {pedido.formaPagamento === 'emola' && 'e-Mola'}
                  {pedido.formaPagamento === 'dinheiro' && 'Dinheiro'}
                </p>
              </div>

              {pedido.avaliacaoEstrelas && (
                <div className="pedido-detalhes-section">
                  <h4>⭐ Avaliação do cliente</h4>
                  <p>{'⭐'.repeat(pedido.avaliacaoEstrelas)}</p>
                  {pedido.avaliacaoComentario && <p>{pedido.avaliacaoComentario}</p>}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default PedidoCard;
