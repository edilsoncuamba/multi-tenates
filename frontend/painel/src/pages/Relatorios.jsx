import { useState, useEffect } from 'react';
import { buscarRelatorioDia } from '../services/api';
import Layout from '../components/Layout';
import { BarChart2, CalendarSearch, ListTodo, CheckCircle, XCircle, Banknote, Target, CreditCard, Smartphone, Wallet, TrendingUp, AlertTriangle } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer } from 'recharts';
import '../styles/Relatorios.css';

function Relatorios() {
  const [relatorio, setRelatorio] = useState(null);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState(null);
  const [data, setData] = useState(new Date().toISOString().split('T')[0]);

  useEffect(() => {
    carregarRelatorio();
  }, []);

  async function carregarRelatorio() {
    try {
      setLoading(true);
      setErro(null);
      
      const dados = await buscarRelatorioDia(data);
      setRelatorio(dados);
      
    } catch (err) {
      setErro(err.message);
    } finally {
      setLoading(false);
    }
  }

  function handleBuscar(e) {
    e.preventDefault();
    carregarRelatorio();
  }

  if (loading) {
    return (
      <Layout>
        <div className="loading-container">
          <div className="spinner"></div>
          <p>A carregar relatório...</p>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="relatorios-page">
        <div className="page-header">
          <h1 style={{ display: 'flex', alignItems: 'center', gap: '10px' }}><BarChart2 size={28} /> Relatórios</h1>
        </div>

        <div className="filtro-data-card">
          <form onSubmit={handleBuscar} className="filtro-data-form">
            <label>Seleccionar Data:</label>
            <input
              type="date"
              value={data}
              onChange={(e) => setData(e.target.value)}
              max={new Date().toISOString().split('T')[0]}
            />
            <button type="submit" className="btn btn-primary" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <CalendarSearch size={16} /> Buscar
            </button>
          </form>
        </div>

        {erro && <div className="error-message">{erro}</div>}

        {relatorio && (
          <>
            <div className="stats-grid">
              <div className="stat-card">
                <div className="stat-icon" style={{ color: 'var(--text-secondary)' }}><ListTodo size={24} /></div>
                <div className="stat-content">
                  <span className="stat-label">Total de Pedidos</span>
                  <span className="stat-value">{relatorio.totalPedidos}</span>
                </div>
              </div>

              <div className="stat-card">
                <div className="stat-icon" style={{ color: 'var(--success-color)' }}><CheckCircle size={24} /></div>
                <div className="stat-content">
                  <span className="stat-label">Pedidos Entregues</span>
                  <span className="stat-value">{relatorio.pedidosEntregues}</span>
                </div>
              </div>

              <div className="stat-card">
                <div className="stat-icon" style={{ color: 'var(--danger-color)' }}><XCircle size={24} /></div>
                <div className="stat-content">
                  <span className="stat-label">Pedidos Cancelados</span>
                  <span className="stat-value">{relatorio.pedidosCancelados}</span>
                </div>
              </div>

              <div className="stat-card highlight">
                <div className="stat-icon" style={{ color: 'var(--primary-color)' }}><Banknote size={24} /></div>
                <div className="stat-content">
                  <span className="stat-label">Facturação Total</span>
                  <span className="stat-value">
                    {Number(relatorio.facturacao).toFixed(2).replace('.', ',')} MT
                  </span>
                </div>
              </div>

              <div className="stat-card">
                <div className="stat-icon" style={{ color: 'var(--warning-color)' }}><Target size={24} /></div>
                <div className="stat-content">
                  <span className="stat-label">Ticket Médio</span>
                  <span className="stat-value">
                    {Number(relatorio.ticketMedio).toFixed(2).replace('.', ',')} MT
                  </span>
                </div>
              </div>
            </div>

            <div className="pagamentos-card">
              <h2 style={{ display: 'flex', alignItems: 'center', gap: '10px' }}><CreditCard size={22} /> Facturação por Forma de Pagamento</h2>
              
              <div className="pagamentos-lista">
                {Object.entries(relatorio.porFormaPagamento).map(([forma, valor]) => (
                  <div key={forma} className="pagamento-item">
                    <div className="pagamento-info">
                      <span className="pagamento-icon">
                        {forma === 'mpesa' && <Smartphone size={18} color="#10b981" />}
                        {forma === 'emola' && <Wallet size={18} color="#3b82f6" />}
                        {forma === 'dinheiro' && <Banknote size={18} color="#6b7280" />}
                      </span>
                      <span className="pagamento-nome">
                        {forma === 'mpesa' && 'M-Pesa'}
                        {forma === 'emola' && 'e-Mola'}
                        {forma === 'dinheiro' && 'Dinheiro'}
                      </span>
                    </div>
                    
                    <span className="pagamento-valor">
                      {Number(valor).toFixed(2).replace('.', ',')} MT
                    </span>
                    
                    <div className="pagamento-barra">
                      <div 
                        className="pagamento-progresso"
                        style={{ 
                          width: `${(valor / relatorio.facturacao) * 100}%`,
                          background: forma === 'mpesa' ? '#10b981' : forma === 'emola' ? '#3b82f6' : '#6b7280'
                        }}
                      />
                    </div>
                    
                    <span className="pagamento-percentagem">
                      {((valor / relatorio.facturacao) * 100).toFixed(1)}%
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="dashboard-avancado">
              <div className="grafico-card">
                <h2 style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px' }}>
                  <TrendingUp size={22} color="var(--primary-color)" /> Vendas por Hora (Horas de Pico)
                </h2>
                {relatorio.horasPico && relatorio.horasPico.length > 0 ? (
                  <div style={{ width: '100%', height: 300 }}>
                    <ResponsiveContainer>
                      <BarChart data={relatorio.horasPico} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} />
                        <XAxis dataKey="hora" fontSize={12} tickMargin={10} />
                        <YAxis allowDecimals={false} fontSize={12} />
                        <RechartsTooltip cursor={{ fill: 'var(--gray-100)' }} contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }} />
                        <Bar dataKey="pedidos" fill="var(--primary-color)" radius={[4, 4, 0, 0]} name="Qtd. Pedidos" />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <div className="empty-state">Sem dados de vendas para esta data.</div>
                )}
              </div>

              <div className="top-produtos-card">
                <h2 style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px' }}>
                  <Target size={22} color="var(--warning-color)" /> Produtos Estrela (Top 10)
                </h2>
                {relatorio.topProdutos && relatorio.topProdutos.length > 0 ? (
                  <div className="top-produtos-lista">
                    {relatorio.topProdutos.map((prod, index) => (
                      <div key={prod.id} className="top-produto-item" style={{ display: 'flex', justifyContent: 'space-between', padding: '12px', borderBottom: '1px solid var(--gray-100)' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                          <span style={{ fontWeight: 'bold', color: 'var(--gray-400)', width: '20px' }}>#{index + 1}</span>
                          <span style={{ fontWeight: '500' }}>{prod.nome}</span>
                        </div>
                        <div style={{ display: 'flex', gap: '20px', textAlign: 'right' }}>
                          <span><span style={{ color: 'var(--gray-500)', fontSize: '12px' }}>Qtd:</span> {prod.quantidade}</span>
                          <span style={{ fontWeight: '600', color: 'var(--success-color)', width: '90px' }}>{Number(prod.receita).toFixed(2)} MT</span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="empty-state">Sem produtos vendidos.</div>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </Layout>
  );
}

export default Relatorios;
