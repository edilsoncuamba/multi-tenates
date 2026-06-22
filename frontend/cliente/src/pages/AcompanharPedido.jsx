import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { buscarPedido } from '../services/api';
import io from 'socket.io-client';
import { tocarPedidoPronto } from '../utils/audio';
import { Hourglass, ChefHat, CheckCircle, PartyPopper, ClipboardList, RefreshCw, Star, MessageSquare, ArrowLeft } from 'lucide-react';
import '../styles/AcompanharPedido.css';

const STATUS_INFO = {
  aguardando: {
    emoji: <Hourglass size={64} />,
    titulo: 'Aguardando Confirmação',
    descricao: 'O teu pedido foi recebido e está na fila',
    cor: '#f59e0b'
  },
  em_preparo: {
    emoji: <ChefHat size={64} />,
    titulo: 'Em Preparação',
    descricao: 'Estamos a preparar o teu pedido',
    cor: '#3b82f6'
  },
  pronto: {
    emoji: <CheckCircle size={64} />,
    titulo: 'Pronto!',
    descricao: 'O teu pedido está pronto. Vai buscar na caixa!',
    cor: '#10b981'
  },
  entregue: {
    emoji: <PartyPopper size={64} />,
    titulo: 'Entregue',
    descricao: 'Pedido entregue. Bom apetite!',
    cor: '#6b7280'
  }
};

function AcompanharPedido() {
  const { slug, ticketNum } = useParams();
  const navigate = useNavigate();
  const [pedido, setPedido] = useState(null);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState(null);
  const [socket, setSocket] = useState(null);
  const [avaliacao, setAvaliacao] = useState({ estrelas: 0, comentario: '' });
  const [enviandoAvaliacao, setEnviandoAvaliacao] = useState(false);
  const [avaliacaoSucesso, setAvaliacaoSucesso] = useState(false);

  useEffect(() => {
    let mounted = true;
    
    async function inicializar() {
      if (!mounted) return;
      
      await carregarPedido();
      
      if (!mounted) return;
      
      // Conectar ao Socket.IO
      const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000';
      const newSocket = io(apiUrl, {
        transports: ['websocket', 'polling'],
        timeout: 20000,
        reconnection: true,
        reconnectionDelay: 1000,
        reconnectionAttempts: 5
      });
      
      newSocket.on('connect', () => {
        console.log('✅ Socket conectado para acompanhamento');
        newSocket.emit('entrar-pedido', ticketNum);
      });
      
      // Escutar atualizações de pedido
      newSocket.on('pedido-actualizado', (pedidoAtualizado) => {
        if (!mounted) return;
        
        if (pedidoAtualizado.ticketNum === ticketNum) {
          console.log('🔄 Pedido atualizado via socket:', pedidoAtualizado.status);
          
          // Recarregar o pedido inteiro para obter todos os campos (itens, posicaoFila, etc)
          carregarPedido();
          
          // Notificação visual e sonora
          if (pedidoAtualizado.status === 'pronto') {
            tocarPedidoPronto();
            
            if ('Notification' in window && Notification.permission === 'granted') {
              new Notification('Pedido Pronto! 🎉', {
                body: `Seu pedido #${ticketNum} está pronto!`,
                icon: '/icon-192.png'
              });
            }
          }
        }
      });
      
      newSocket.on('disconnect', () => {
        console.log('❌ Socket desconectado');
      });
      
      newSocket.on('connect_error', (error) => {
        console.warn('⚠️ Erro de conexão socket:', error);
      });
      
      if (mounted) {
        setSocket(newSocket);
      }
    }
    
    inicializar();
    
    // Solicitar permissão de notificação
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }
    
    // Cleanup
    return () => {
      mounted = false;
      if (socket) {
        socket.disconnect();
      }
    };
  }, [ticketNum]); // Apenas re-executar se ticketNum mudar

  async function carregarPedido() {
    try {
      setErro(null);
      const dados = await buscarPedido(ticketNum);
      setPedido(dados);
    } catch (err) {
      console.error('Erro ao carregar pedido:', err);
      setErro(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function enviarAvaliacao(e) {
    e.preventDefault();
    if (avaliacao.estrelas === 0) {
      alert('Por favor, selecione pelo menos 1 estrela.');
      return;
    }
    
    setEnviandoAvaliacao(true);
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:3000'}/api/pedidos/${ticketNum}/avaliar`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ estrelas: avaliacao.estrelas, comentario: avaliacao.comentario })
      });
      const data = await response.json();
      
      if (!response.ok) throw new Error(data.erro);
      
      setAvaliacaoSucesso(true);
      carregarPedido(); // Atualiza os dados
    } catch (err) {
      alert(err.message || 'Erro ao enviar avaliação.');
    } finally {
      setEnviandoAvaliacao(false);
    }
  }

  if (loading) {
    return (
      <div className="acompanhar-page">
        <div className="container">
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '20px' }}>
            <button 
              onClick={() => navigate(-1)} 
              className="btn-back"
              style={{ 
                background: 'var(--white)', 
                border: '1px solid var(--border)', 
                borderRadius: '8px', 
                padding: '10px', 
                cursor: 'pointer', 
                display: 'flex', 
                alignItems: 'center',
                boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
              }}
            >
              <ArrowLeft size={20} />
            </button>
            <h1 style={{ margin: 0, color: 'var(--text-primary)' }}>Acompanhar Pedido</h1>
          </div>
          <div className="status-card" style={{ textAlign: 'center', padding: '60px 40px' }}>
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '20px' }}>
              <RefreshCw size={48} className="loading-spinner" style={{ color: 'var(--primary)', animation: 'spin 1s linear infinite' }} />
            </div>
            <h2 style={{ color: 'var(--text-primary)', marginBottom: '8px' }}>A carregar pedido...</h2>
            <p style={{ color: 'var(--text-secondary)' }}>Por favor aguarda</p>
          </div>
        </div>
      </div>
    );
  }

  if (erro) {
    return (
      <div className="container" style={{ padding: '40px 20px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '20px' }}>
          <button 
            onClick={() => navigate(-1)} 
            className="btn-back"
            style={{ 
              background: 'var(--white)', 
              border: '1px solid var(--border)', 
              borderRadius: '8px', 
              padding: '8px', 
              cursor: 'pointer', 
              display: 'flex', 
              alignItems: 'center' 
            }}
          >
            <ArrowLeft size={20} />
          </button>
          <h1 style={{ margin: 0 }}>Erro no Pedido</h1>
        </div>
        <div className="error">{erro}</div>
        <button className="btn btn-primary" onClick={carregarPedido}>
          Tentar novamente
        </button>
      </div>
    );
  }

  if (!pedido) {
    return (
      <div className="container" style={{ padding: '40px 20px', textAlign: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '20px', justifyContent: 'flex-start' }}>
          <button 
            onClick={() => navigate(-1)} 
            className="btn-back"
            style={{ 
              background: 'var(--white)', 
              border: '1px solid var(--border)', 
              borderRadius: '8px', 
              padding: '8px', 
              cursor: 'pointer', 
              display: 'flex', 
              alignItems: 'center' 
            }}
          >
            <ArrowLeft size={20} />
          </button>
          <h1 style={{ margin: 0 }}>Pedido não encontrado</h1>
        </div>
        <p>Verifica o número do pedido e tenta novamente</p>
      </div>
    );
  }

  const statusInfo = STATUS_INFO[pedido.status] || STATUS_INFO.aguardando;

  return (
    <div className="acompanhar-page">
      <div className="container">
        {/* Header com botão de voltar */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '20px' }}>
          <button 
            onClick={() => navigate(-1)} 
            className="btn-back"
            title="Voltar"
            style={{ 
              background: 'var(--white)', 
              border: '1px solid var(--border)', 
              borderRadius: '8px', 
              padding: '10px', 
              cursor: 'pointer', 
              display: 'flex', 
              alignItems: 'center',
              boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
              transition: 'all 0.2s ease'
            }}
            onMouseOver={(e) => e.target.style.backgroundColor = 'var(--bg-secondary)'}
            onMouseOut={(e) => e.target.style.backgroundColor = 'var(--white)'}
          >
            <ArrowLeft size={20} />
          </button>
          <h1 style={{ margin: 0, color: 'var(--text-primary)' }}>Acompanhar Pedido</h1>
        </div>

        <div className="status-card" style={{ borderColor: statusInfo.cor }}>
          <div className="status-emoji" style={{ color: statusInfo.cor, display: 'flex', justifyContent: 'center' }}>
            {statusInfo.emoji}
          </div>
          <h1>{statusInfo.titulo}</h1>
          <p className="status-descricao">{statusInfo.descricao}</p>
          
          <div className="ticket-info">
            <span>Pedido:</span>
            <strong>#{pedido.ticketNum}</strong>
          </div>
          
          {pedido.mesaNumero !== 999 && pedido.tipoPedido === 'MESA' && (
            <div className="mesa-info-badge">
              Mesa {pedido.mesaNumero}
            </div>
          )}

          {pedido.tipoPedido === 'TAKEAWAY' && (
            <div className="mesa-info-badge" style={{ backgroundColor: '#8b5cf6', color: 'white' }}>
              Levantar (Takeaway)
            </div>
          )}

          {pedido.tipoPedido === 'DELIVERY' && (
            <div className="mesa-info-badge" style={{ backgroundColor: '#f59e0b', color: 'white', display: 'flex', flexDirection: 'column', padding: '10px' }}>
              <strong>Entrega (Delivery)</strong>
              <small style={{ fontWeight: 'normal', marginTop: '4px' }}>{pedido.enderecoEntrega}</small>
            </div>
          )}

          {(pedido.status === 'aguardando' || pedido.status === 'em_preparo') && (
            <div className="fila-info-box glass-strong">
              <div className="fila-info-linha">
                <span>Posição na Fila</span>
                <strong className={pedido.posicaoFila === 0 ? 'highlight-text' : ''}>
                  {pedido.posicaoFila === 0 ? 'O próximo!' : `${pedido.posicaoFila} pedido(s) à frente`}
                </strong>
              </div>
              <div className="fila-info-linha">
                <span>Tempo Estimado</span>
                <strong className="tempo-estimado">~{pedido.tempoEstimado} min</strong>
              </div>
            </div>
          )}
        </div>

        <div className="card">
          <h2 style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <ClipboardList size={20} /> Itens do Pedido
          </h2>
          <div className="itens-lista">
            {pedido.itens.map((item, index) => (
              <div key={index} className="item-linha">
                <span className="item-qtd">{item.quantidade}x</span>
                <span className="item-nome-acomp">{item.produto}</span>
                <span className="item-valor">
                  {Number(item.subtotal).toFixed(2).replace('.', ',')} MT
                </span>
              </div>
            ))}
          </div>
          
          <div className="total-linha">
            <span>Total:</span>
            <strong>{Number(pedido.totalMt).toFixed(2).replace('.', ',')} MT</strong>
          </div>
        </div>

        <div className="timeline">
          <div className={`timeline-item ${['aguardando', 'em_preparo', 'pronto', 'entregue'].includes(pedido.status) ? 'completed' : ''}`}>
            <div className="timeline-dot"></div>
            <div className="timeline-content">
              <strong>Pedido Recebido</strong>
              <small>{new Date(pedido.criadoEm).toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' })}</small>
            </div>
          </div>
          
          <div className={`timeline-item ${['em_preparo', 'pronto', 'entregue'].includes(pedido.status) ? 'completed' : ''}`}>
            <div className="timeline-dot"></div>
            <div className="timeline-content">
              <strong>Em Preparação</strong>
            </div>
          </div>
          
          <div className={`timeline-item ${['pronto', 'entregue'].includes(pedido.status) ? 'completed' : ''}`}>
            <div className="timeline-dot"></div>
            <div className="timeline-content">
              <strong>Pronto</strong>
            </div>
          </div>
          
          <div className={`timeline-item ${pedido.status === 'entregue' ? 'completed' : ''}`}>
            <div className="timeline-dot"></div>
            <div className="timeline-content">
              <strong>Entregue</strong>
            </div>
          </div>
        </div>

        {/* Formulário de Avaliação */}
        {pedido.status === 'entregue' && (
          <div className="card" style={{ marginTop: '20px', textAlign: 'center' }}>
            <h2 style={{ marginBottom: '15px' }}>O que achaste do pedido?</h2>
            
            {pedido.avaliacaoEstrelas || avaliacaoSucesso ? (
              <div style={{ padding: '20px', backgroundColor: 'var(--bg-secondary)', borderRadius: '12px' }}>
                <div style={{ display: 'flex', justifyContent: 'center', gap: '5px', marginBottom: '10px' }}>
                  {[1, 2, 3, 4, 5].map(star => (
                    <Star 
                      key={star} 
                      size={28} 
                      color={star <= (pedido.avaliacaoEstrelas || avaliacao.estrelas) ? '#f59e0b' : 'var(--border)'} 
                      fill={star <= (pedido.avaliacaoEstrelas || avaliacao.estrelas) ? '#f59e0b' : 'transparent'} 
                    />
                  ))}
                </div>
                <h3 style={{ color: 'var(--success-color)' }}>Obrigado pela tua avaliação!</h3>
                {(pedido.avaliacaoComentario || avaliacao.comentario) && (
                  <p style={{ marginTop: '10px', fontStyle: 'italic', color: 'var(--text-secondary)' }}>
                    "{pedido.avaliacaoComentario || avaliacao.comentario}"
                  </p>
                )}
              </div>
            ) : (
              <form onSubmit={enviarAvaliacao} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                <div style={{ display: 'flex', justifyContent: 'center', gap: '10px', cursor: 'pointer' }}>
                  {[1, 2, 3, 4, 5].map(star => (
                    <Star 
                      key={star} 
                      size={36} 
                      color={star <= avaliacao.estrelas ? '#f59e0b' : 'var(--border)'} 
                      fill={star <= avaliacao.estrelas ? '#f59e0b' : 'transparent'}
                      onClick={() => setAvaliacao({ ...avaliacao, estrelas: star })}
                      style={{ transition: 'all 0.2s' }}
                    />
                  ))}
                </div>
                <div style={{ textAlign: 'left' }}>
                  <label style={{ fontSize: '13px', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '5px' }}>
                    <MessageSquare size={16} /> Deixa um comentário (opcional)
                  </label>
                  <textarea 
                    rows="3" 
                    placeholder="Estava delicioso! O estafeta foi muito rápido..."
                    value={avaliacao.comentario}
                    onChange={(e) => setAvaliacao({ ...avaliacao, comentario: e.target.value })}
                    style={{ width: '100%', marginTop: '5px', padding: '10px', borderRadius: '8px', border: '1px solid var(--border)' }}
                  />
                </div>
                <button type="submit" className="btn btn-primary" disabled={enviandoAvaliacao}>
                  {enviandoAvaliacao ? 'A enviar...' : 'Enviar Avaliação'}
                </button>
              </form>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default AcompanharPedido;
