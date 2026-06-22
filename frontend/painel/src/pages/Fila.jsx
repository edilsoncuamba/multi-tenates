import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { buscarPedidosActivos } from '../services/api';
import { conectarSocket, desconectarSocket, getSocket } from '../services/socket';
import { ListTodo, RefreshCw, Clock, ChefHat, CheckCircle, MailX } from 'lucide-react';
import { tocarNotificacao, solicitarPermissaoNotificacao, mostrarNotificacao } from '../utils/audio';
import Layout from '../components/Layout';
import PedidoCard from '../components/PedidoCard';
import '../styles/Fila.css';

const FILTROS = {
  TODOS: 'todos',
  AGUARDANDO: 'aguardando',
  EM_PREPARO: 'em_preparo',
  PRONTO: 'pronto'
};

function Fila() {
  const { usuario } = useAuth();
  const [pedidos, setPedidos] = useState([]);
  const [filtro, setFiltro] = useState(FILTROS.TODOS);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState(null);
  const [ultimaActualizacao, setUltimaActualizacao] = useState(new Date());

  useEffect(() => {
    carregarPedidos();
    
    // Socket.io para tempo real (polling desativado quando socket funciona)
    const socket = conectarSocket(usuario?.lanchoneteId);
    let intervalo = null;
    
    const handleConnect = () => {
      console.log('✅ Socket conectado - polling desativado');
      if (intervalo) {
        clearInterval(intervalo);
        intervalo = null;
      }
    };

    const handleDisconnect = () => {
      console.log('⚠️ Socket desconectado - ativando polling de backup');
      if (!intervalo) {
        intervalo = setInterval(carregarPedidos, 10000); // 10s como backup
      }
    };

    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);
    
    const handleNovoPedido = (pedido) => {
      console.log('🆕 Novo pedido recebido:', pedido.ticketNum);
      
      setPedidos(prev => [pedido, ...prev]);
      tocarNotificacao();
      
      mostrarNotificacao('Novo Pedido!', {
        body: `Mesa ${pedido.mesa.numero} - ${pedido.ticketNum}`,
        tag: 'novo-pedido'
      });
    };
    socket.on('novo-pedido', handleNovoPedido);
    
    const handlePedidoAtualizado = (pedido) => {
      console.log('🔄 Pedido actualizado:', pedido.ticketNum);
      
      setPedidos(prev => 
        prev.map(p => p.id === pedido.id ? pedido : p)
      );
    };
    socket.on('pedido-actualizado', handlePedidoAtualizado);
    
    // Solicitar permissão para notificações
    solicitarPermissaoNotificacao();
    
    return () => {
      clearInterval(intervalo);
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
      socket.off('novo-pedido', handleNovoPedido);
      socket.off('pedido-actualizado', handlePedidoAtualizado);
    };
  }, []);

  async function carregarPedidos() {
    try {
      setErro(null);
      const dados = await buscarPedidosActivos();
      setPedidos(dados.pedidos);
      setUltimaActualizacao(new Date());
    } catch (err) {
      console.error('Erro ao carregar pedidos:', err);
      setErro(err.message);
    } finally {
      setLoading(false);
    }
  }

  const pedidosFiltrados = filtro === FILTROS.TODOS
    ? pedidos
    : pedidos.filter(p => p.status === filtro);

  const contadores = {
    aguardando: pedidos.filter(p => p.status === 'aguardando').length,
    em_preparo: pedidos.filter(p => p.status === 'em_preparo').length,
    pronto: pedidos.filter(p => p.status === 'pronto').length
  };

  if (loading) {
    return (
      <Layout>
        <div className="loading-container">
          <div className="spinner"></div>
          <p>A carregar pedidos...</p>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="fila-page">
        <div className="fila-header">
          <div className="header-info">
            <h1 style={{ display: 'flex', alignItems: 'center', gap: '10px' }}><ListTodo size={28} /> Fila de Pedidos</h1>
            <p className="ultima-atualizacao">
              Última actualização: {ultimaActualizacao.toLocaleTimeString('pt-PT')}
            </p>
          </div>
          
          <button 
            className="btn btn-secondary"
            onClick={carregarPedidos}
            style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
          >
            <RefreshCw size={16} /> Actualizar
          </button>
        </div>

        {erro && <div className="error-message">{erro}</div>}

        <div className="filtros-tabs">
          <button
            className={`filtro-tab ${filtro === FILTROS.TODOS ? 'activo' : ''}`}
            onClick={() => setFiltro(FILTROS.TODOS)}
          >
            Todos ({pedidos.length})
          </button>
          
          <button
            className={`filtro-tab ${filtro === FILTROS.AGUARDANDO ? 'activo' : ''}`}
            onClick={() => setFiltro(FILTROS.AGUARDANDO)}
            style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
          >
            <Clock size={16} /> Aguardando
            {contadores.aguardando > 0 && (
              <span className="badge badge-warning">{contadores.aguardando}</span>
            )}
          </button>
          
          <button
            className={`filtro-tab ${filtro === FILTROS.EM_PREPARO ? 'activo' : ''}`}
            onClick={() => setFiltro(FILTROS.EM_PREPARO)}
            style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
          >
            <ChefHat size={16} /> Em Preparo
            {contadores.em_preparo > 0 && (
              <span className="badge badge-info">{contadores.em_preparo}</span>
            )}
          </button>
          
          <button
            className={`filtro-tab ${filtro === FILTROS.PRONTO ? 'activo' : ''}`}
            onClick={() => setFiltro(FILTROS.PRONTO)}
            style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
          >
            <CheckCircle size={16} /> Pronto
            {contadores.pronto > 0 && (
              <span className="badge badge-success">{contadores.pronto}</span>
            )}
          </button>
        </div>

        <div className="pedidos-grid">
          {pedidosFiltrados.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon"><MailX size={48} color="var(--text-tertiary)" /></div>
              <h3>Nenhum pedido</h3>
              <p>
                {filtro === FILTROS.TODOS 
                  ? 'Não há pedidos activos no momento'
                  : `Não há pedidos com status "${filtro}"`
                }
              </p>
            </div>
          ) : (
            pedidosFiltrados.map(pedido => (
              <PedidoCard 
                key={pedido.id} 
                pedido={pedido}
                onActualizar={carregarPedidos}
              />
            ))
          )}
        </div>
      </div>
    </Layout>
  );
}

export default Fila;
