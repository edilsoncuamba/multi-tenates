import { useState, useEffect } from 'react';
import { buscarDashboardSuperAdmin } from '../../services/api';
import Layout from '../../components/Layout';
import { TrendingUp, Users, ShoppingBag, Building2 } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, Legend, PieChart, Pie, Cell, ResponsiveContainer } from 'recharts';

function SaaSDashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState(null);

  const [topLanchonetes, setTopLanchonetes] = useState([]);
  const [distribuicaoPlanos, setDistribuicaoPlanos] = useState([]);

  useEffect(() => {
    async function carregarDashboard() {
      try {
        const dash = await buscarDashboardSuperAdmin();
        setStats(dash.totais);
        setTopLanchonetes(dash.topLanchonetes || []);
        setDistribuicaoPlanos(dash.distribuicaoPlanos || []);
      } catch (err) {
        setErro('Erro ao carregar métricas globais');
      } finally {
        setLoading(false);
      }
    }
    carregarDashboard();
  }, []);

  if (loading) return <Layout><div className="loading-container">A carregar métricas...</div></Layout>;

  return (
    <Layout>
      <div style={{ padding: '20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <h1>📊 Visão Global (SaaS)</h1>
        </div>

        {erro && <div className="error-message">{erro}</div>}

        {stats && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px', marginTop: '20px' }}>
            <div className="card" style={{ padding: '20px', display: 'flex', alignItems: 'center', gap: '15px' }}>
              <div style={{ padding: '15px', backgroundColor: 'rgba(59, 130, 246, 0.1)', color: 'var(--primary-color)', borderRadius: '50%' }}>
                <Building2 size={24} />
              </div>
              <div>
                <div style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>Lojas Activas</div>
                <div style={{ fontSize: '24px', fontWeight: 'bold' }}>{stats.lanchonetesAtivas} <span style={{fontSize:'14px',color:'var(--text-tertiary)'}}>/ {stats.totalLanchonetes}</span></div>
              </div>
            </div>
            
            <div className="card" style={{ padding: '20px', display: 'flex', alignItems: 'center', gap: '15px' }}>
              <div style={{ padding: '15px', backgroundColor: 'rgba(16, 185, 129, 0.1)', color: 'var(--success-color)', borderRadius: '50%' }}>
                <TrendingUp size={24} />
              </div>
              <div>
                <div style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>Subscrições Pagas</div>
                <div style={{ fontSize: '24px', fontWeight: 'bold' }}>{stats.subscricoesAtivas}</div>
              </div>
            </div>
            
            <div className="card" style={{ padding: '20px', display: 'flex', alignItems: 'center', gap: '15px' }}>
              <div style={{ padding: '15px', backgroundColor: 'rgba(139, 92, 246, 0.1)', color: '#8b5cf6', borderRadius: '50%' }}>
                <ShoppingBag size={24} />
              </div>
              <div>
                <div style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>Pedidos (Total Plataforma)</div>
                <div style={{ fontSize: '24px', fontWeight: 'bold' }}>{stats.totalPedidos}</div>
              </div>
            </div>
            
            <div className="card" style={{ padding: '20px', display: 'flex', alignItems: 'center', gap: '15px' }}>
              <div style={{ padding: '15px', backgroundColor: 'rgba(245, 158, 11, 0.1)', color: 'var(--warning-color)', borderRadius: '50%' }}>
                <Users size={24} />
              </div>
              <div>
                <div style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>Utilizadores Totais</div>
                <div style={{ fontSize: '24px', fontWeight: 'bold' }}>{stats.totalUsuarios}</div>
              </div>
            </div>
          </div>
        )}

        {stats && (
          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '20px', marginTop: '20px' }}>
            <div className="card" style={{ padding: '20px' }}>
              <h2 style={{ fontSize: '18px', marginBottom: '20px' }}>Top Lojas por Volume de Pedidos</h2>
              <div style={{ height: '300px', width: '100%' }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={topLanchonetes} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                    <XAxis dataKey="nome" tick={{ fill: 'var(--text-secondary)' }} />
                    <YAxis tick={{ fill: 'var(--text-secondary)' }} />
                    <RechartsTooltip contentStyle={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border)', color: 'var(--text-primary)' }} />
                    <Legend />
                    <Bar dataKey="pedidosCount" name="Total Pedidos" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="card" style={{ padding: '20px' }}>
              <h2 style={{ fontSize: '18px', marginBottom: '20px' }}>Distribuição de Planos (Ativos)</h2>
              <div style={{ height: '300px', width: '100%' }}>
                {distribuicaoPlanos.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={distribuicaoPlanos}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={100}
                        paddingAngle={5}
                        dataKey="value"
                      >
                        {distribuicaoPlanos.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={index === 0 ? '#10b981' : '#8b5cf6'} />
                        ))}
                      </Pie>
                      <RechartsTooltip contentStyle={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border)', color: 'var(--text-primary)' }} />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div style={{ display: 'flex', height: '100%', alignItems: 'center', justifyContent: 'center', color: 'var(--text-tertiary)' }}>
                    Nenhuma subscrição ativa.
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

      </div>
    </Layout>
  );
}

export default SaaSDashboard;
