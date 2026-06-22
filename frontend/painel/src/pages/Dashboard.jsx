import { useState, useEffect } from 'react';
import { buscarDashboardLanchonete } from '../services/api';
import Layout from '../components/Layout';
import { TrendingUp, ShoppingBag, CheckCircle, Clock, LayoutDashboard, Package, Trophy } from 'lucide-react';

function Dashboard() {
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState(null);

  useEffect(() => {
    carregarDashboard();
  }, []);

  async function carregarDashboard() {
    try {
      setErro(null);
      const dados = await buscarDashboardLanchonete();
      setDashboard(dados);
    } catch (err) {
      setErro(err.message || 'Erro ao carregar dashboard');
    } finally {
      setLoading(false);
    }
  }

  if (loading) return <Layout><div className="loading-container">A carregar estatísticas...</div></Layout>;
  if (erro) return <Layout><div className="error-message">{erro}</div></Layout>;

  return (
    <Layout>
      <div style={{ padding: '20px' }}>
        <h1 style={{ marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '10px' }}>
          <LayoutDashboard size={28} /> Visão Geral (Hoje)
        </h1>
        
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px' }}>
          <div className="card" style={{ padding: '20px', display: 'flex', alignItems: 'center', gap: '15px' }}>
            <div style={{ padding: '15px', backgroundColor: 'rgba(59, 130, 246, 0.1)', color: 'var(--primary-color)', borderRadius: '50%' }}>
              <ShoppingBag size={24} />
            </div>
            <div>
              <div style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>Total Pedidos</div>
              <div style={{ fontSize: '24px', fontWeight: 'bold' }}>{dashboard?.resumoHoje?.totalPedidos || 0}</div>
            </div>
          </div>
          
          <div className="card" style={{ padding: '20px', display: 'flex', alignItems: 'center', gap: '15px' }}>
            <div style={{ padding: '15px', backgroundColor: 'rgba(16, 185, 129, 0.1)', color: 'var(--success-color)', borderRadius: '50%' }}>
              <TrendingUp size={24} />
            </div>
            <div>
              <div style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>Receita Estimada</div>
              <div style={{ fontSize: '24px', fontWeight: 'bold' }}>{Number(dashboard?.resumoHoje?.receita || 0).toFixed(2)} MT</div>
            </div>
          </div>
          
          <div className="card" style={{ padding: '20px', display: 'flex', alignItems: 'center', gap: '15px' }}>
            <div style={{ padding: '15px', backgroundColor: 'rgba(139, 92, 246, 0.1)', color: '#8b5cf6', borderRadius: '50%' }}>
              <CheckCircle size={24} />
            </div>
            <div>
              <div style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>Concluídos</div>
              <div style={{ fontSize: '24px', fontWeight: 'bold' }}>{dashboard?.resumoHoje?.concluidos || 0}</div>
            </div>
          </div>
          
          <div className="card" style={{ padding: '20px', display: 'flex', alignItems: 'center', gap: '15px' }}>
            <div style={{ padding: '15px', backgroundColor: 'rgba(245, 158, 11, 0.1)', color: 'var(--warning-color)', borderRadius: '50%' }}>
              <Clock size={24} />
            </div>
            <div>
              <div style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>Pendentes</div>
              <div style={{ fontSize: '24px', fontWeight: 'bold' }}>{dashboard?.resumoHoje?.pendentes || 0}</div>
            </div>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '20px', marginTop: '30px' }}>
          
          {dashboard?.plano && (
            <div className="card" style={{ padding: '20px' }}>
              <h3 style={{ marginTop: 0, marginBottom: '15px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Package size={20} /> O seu Plano: <strong style={{ textTransform: 'capitalize' }}>{dashboard.plano.tipo}</strong>
                </span>
              </h3>
              
              <div style={{ marginBottom: '10px', display: 'flex', justifyContent: 'space-between', color: 'var(--text-secondary)', fontSize: '14px' }}>
                <span>Pedidos neste mês:</span>
                <span style={{ fontWeight: 'bold', color: 'var(--text-primary)' }}>
                  {dashboard.plano.pedidosMes} {dashboard.plano.limitePedidos ? `/ ${dashboard.plano.limitePedidos}` : '(Ilimitado)'}
                </span>
              </div>
              
              {dashboard.plano.limitePedidos && (
                <div style={{ width: '100%', backgroundColor: 'var(--bg-secondary)', borderRadius: '10px', height: '10px', overflow: 'hidden' }}>
                  <div style={{ 
                    height: '100%', 
                    backgroundColor: dashboard.plano.pedidosMes >= dashboard.plano.limitePedidos ? 'var(--danger-color)' : 
                                    dashboard.plano.pedidosMes >= dashboard.plano.limitePedidos * 0.8 ? 'var(--warning-color)' : 'var(--primary-color)',
                    width: `${Math.min(100, (dashboard.plano.pedidosMes / dashboard.plano.limitePedidos) * 100)}%`,
                    transition: 'width 0.3s ease'
                  }}></div>
                </div>
              )}
              
              {dashboard.plano.limitePedidos && dashboard.plano.pedidosMes >= dashboard.plano.limitePedidos * 0.9 && (
                <div style={{ marginTop: '15px', padding: '10px', backgroundColor: 'rgba(239, 68, 68, 0.1)', color: 'var(--danger-color)', borderRadius: '8px', fontSize: '14px' }}>
                  Atenção: Está quase a atingir o limite de pedidos do seu plano. Fale com a Administração para fazer um Upgrade e evitar bloqueios.
                </div>
              )}
            </div>
          )}

          <div className="card" style={{ padding: '20px' }}>
            <h3 style={{ marginTop: 0, marginBottom: '15px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Trophy size={20} color="var(--primary-color)" /> Top Produtos Vendidos
            </h3>
            {dashboard?.topProdutos?.length > 0 ? (
              <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
                {dashboard.topProdutos.map((p, index) => (
                  <li key={p.nome} style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0', borderBottom: index < dashboard.topProdutos.length - 1 ? '1px solid var(--border)' : 'none' }}>
                    <span>{index + 1}. {p.nome}</span>
                    <span style={{ fontWeight: 'bold', color: 'var(--primary-color)' }}>{p.qtd} unid.</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p style={{ color: 'var(--text-secondary)', textAlign: 'center', padding: '20px 0' }}>Nenhum produto vendido hoje ainda.</p>
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
}

export default Dashboard;
