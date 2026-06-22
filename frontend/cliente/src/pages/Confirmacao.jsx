import { useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { CheckCircle, ClipboardList, Lightbulb, Activity, Home } from 'lucide-react';
import '../styles/Confirmacao.css';

function Confirmacao() {
  const { slug, ticketNum } = useParams();
  const navigate = useNavigate();

  useEffect(() => {
    // Limpar dados da sessão
    localStorage.removeItem('carrinho');
  }, []);

  return (
    <div className="confirmacao-page">
      <div className="container">
        <div className="confirmacao-card">
          <div className="sucesso-icon" style={{ display: 'flex', justifyContent: 'center', color: 'var(--success)' }}>
            <CheckCircle size={64} />
          </div>
          
          <h1>Pedido Confirmado!</h1>
          
          <div className="ticket-display">
            <p className="ticket-label">Número do Pedido:</p>
            <p className="ticket-numero">#{ticketNum}</p>
          </div>
          
          <div className="instrucoes">
            <h2 style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <ClipboardList size={20} /> Próximos Passos:
            </h2>
            <ol>
              <li>Aguarda a preparação do teu pedido</li>
              <li>Receberás SMS quando estiver pronto (se activaste)</li>
              <li>Vai à caixa para pagar e buscar</li>
            </ol>
          </div>
          
          <div className="info-box" style={{ display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
            <Lightbulb size={20} style={{ color: 'var(--warning)', flexShrink: 0 }} />
            <p><strong>Dica:</strong> Guarda o número do pedido para acompanhar o status</p>
          </div>
          
          <div className="acoes">
            <button
              className="btn btn-primary btn-lg"
              onClick={() => navigate(`/${slug}/pedido/${ticketNum}`)}
            >
              <Activity size={20} /> Acompanhar Pedido
            </button>
            
            <button
              className="btn btn-secondary"
              onClick={() => navigate(`/${slug}`)}
            >
              <Home size={20} /> Voltar ao Início
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Confirmacao;
